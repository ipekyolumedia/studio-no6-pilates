/**
 * GlintFit modelindeki seans tabanlı randevu sistemi.
 * Seans = takvimdeki tek bir ders (ders türü + eğitmen + tarih + saat + kapasite).
 * Üye, aktif paketinden 1 ders hakkı kullanarak seansta yer ayırır.
 */
import type { D1Database } from "@cloudflare/workers-types";
import { runFixed } from "./extra.server";
import { adminIds, getSettings, hashPassword, mailLayout, notify, queryAll, safeJson, sendMail, setSetting, studioEmail, type User } from "./core.server";

type Body = Record<string, any>;
const ok = (data: unknown = {}) => Response.json({ ok: true, ...((data as object) ?? {}) });
const fail = (msg: string, status = 400) => Response.json({ ok: false, error: msg }, { status });
const str = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const int = (v: unknown, fb = 0) => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : fb);
const num = (v: unknown, fb = 0) => (Number.isFinite(Number(v)) ? Number(v) : fb);
export const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
export const isTime = (s: string) => /^\d{2}:\d{2}$/.test(s);
const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

export const PAY_METHODS: Record<string, string> = { cash: "Nakit", card: "Kredi kartı", transfer: "Havale / EFT", other: "Diğer" };

// ---------- zaman (İstanbul) ----------
export const todayTR = () => new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
export const addDays = (iso: string, n: number) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const dayDiff = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);
export const startMs = (s: { date: string; time: string }) => Date.parse(`${s.date}T${s.time}:00+03:00`);
export const isPast = (s: { date: string; time: string }) => startMs(s) <= Date.now();
export const hoursLeft = (s: { date: string; time: string }) => (startMs(s) - Date.now()) / 3600000;
export const trDate = (iso: string) => iso.split("-").reverse().join(".");
export const DAYS = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
export const dayName = (iso: string) => DAYS[new Date(`${iso}T12:00:00Z`).getUTCDay()];
export const fDL = (iso: string) => `${trDate(iso)} ${dayName(iso)}`;

// ---------- ayarlar ----------
export const BOOKING_DEFAULTS = { cancel_hours: "12", remind_days: "5", low_lessons: "2", cal_start: "7", cal_end: "22", open_days: "21", login_mail_self: "1", login_mail_admin: "1", waitlist: "1", fixed: "1", rating: "1" };
export async function bookingSettings(d: D1Database) {
  const s = await getSettings(d);
  const b = { ...BOOKING_DEFAULTS, ...(s.booking ?? {}) } as Record<string, string>;
  return {
    cancelHours: Math.max(0, int(b.cancel_hours, 12)),
    remindDays: Math.max(1, int(b.remind_days, 5)),
    lowLessons: Math.max(1, int(b.low_lessons, 2)),
    calStart: Math.min(12, Math.max(5, int(b.cal_start, 7))),
    calEnd: Math.min(24, Math.max(13, int(b.cal_end, 22))),
    openDays: Math.min(60, Math.max(7, int(b.open_days, 21))),
    loginMailSelf: b.login_mail_self !== "0",
    loginMailAdmin: b.login_mail_admin !== "0",
    waitlist: b.waitlist !== "0",
    fixed: b.fixed !== "0",
    rating: b.rating !== "0",
  };
}
type BS = Awaited<ReturnType<typeof bookingSettings>>;

// ---------- paket durumu ----------
export type Pkg = { id: number; user_id: number; package_id: number | null; name: string; total: number; used: number; start_date: string; end_date: string; flags: string; current: number; created_at: string };
export function pkgStatus(p: Pkg | null | undefined, bs: BS) {
  if (!p) return { k: "none", label: "Paket yok", rem: 0, days: 0 };
  const rem = p.total - p.used, days = dayDiff(todayTR(), p.end_date);
  if (rem <= 0) return { k: "done", label: "Bitti", rem, days };
  if (days < 0) return { k: "late", label: `Süresi geçti · ${-days} gün`, rem, days };
  if (days <= bs.remindDays || rem <= bs.lowLessons) return { k: "soon", label: "Bitmek üzere", rem, days };
  return { k: "ok", label: "Aktif", rem, days };
}
async function currentPkg(d: D1Database, uid: number) {
  return d.prepare("SELECT * FROM member_packages WHERE user_id = ? AND current = 1 ORDER BY id DESC LIMIT 1").bind(uid).first<Pkg>();
}

// ---------- bildirim: kişi(ler) + tüm yöneticiler + stüdyo e-postası, hepsine e-posta ----------
export async function tell(d: D1Database, ids: (number | null | undefined)[], title: string, body: string) {
  const admins = await adminIds(d);
  await notify(d, [...(ids.filter(Boolean) as number[]), ...admins], title, body, true);
  const se = await studioEmail(d);
  if (se) {
    const isUser = await d.prepare("SELECT id FROM users WHERE email = ? AND role = 'admin'").bind(se.toLowerCase()).first();
    if (!isUser) await sendMail(d, se, title, mailLayout(title, [["Bilgi", body]]));
  }
}

// ---------- paket hatırlatmaları (en fazla saatte bir) ----------
export async function runReminders(d: D1Database, onlyUser?: number) {
  const bs = await bookingSettings(d);
  if (!onlyUser) {
    const row = await d.prepare("SELECT value FROM settings WHERE key = '__remind_at'").first<{ value: string }>();
    if (row && Date.now() - Number(row.value) < 3600 * 1000) return;
    await setSetting(d, "__remind_at", Date.now());
  }
  const rows = await queryAll<Pkg & { uname: string }>(d,
    `SELECT mp.*, u.name AS uname FROM member_packages mp JOIN users u ON u.id = mp.user_id WHERE mp.current = 1 AND u.active = 1 ${onlyUser ? "AND mp.user_id = ?" : ""}`,
    ...(onlyUser ? [onlyUser] : []));
  for (const p of rows) {
    const f = safeJson<Record<string, number>>(p.flags, {});
    const st = pkgStatus(p, bs);
    const msgs: [string, string, string][] = [];
    if (st.rem > 0 && st.days >= 0 && st.days <= bs.remindDays && !f.d) msgs.push(["d", `Paketinin bitmesine ${st.days ? st.days + " gün" : "son gün"} kaldı`, `${p.uname}: ${p.name} paketi ${trDate(p.end_date)} tarihinde bitiyor · kalan ${st.rem} ders.`]);
    if (st.rem > 0 && st.rem <= bs.lowLessons && !f.l) msgs.push(["l", `Son ${st.rem} dersin kaldı`, `${p.uname}: ${p.name} paketinde ${st.rem} ders hakkı kaldı.`]);
    if (st.k === "late" && !f.x) msgs.push(["x", "Paket süresi doldu", `${p.uname}: ${p.name} paketi ${trDate(p.end_date)} tarihinde bitti, ${st.rem} ders kullanılmadı.`]);
    if (st.k === "done" && !f.z) msgs.push(["z", "Paketin tamamlandı", `${p.uname}: ${p.name} paketindeki tüm dersler kullanıldı.`]);
    if (!msgs.length) continue;
    for (const [k] of msgs) f[k] = 1;
    await d.prepare("UPDATE member_packages SET flags = ? WHERE id = ?").bind(JSON.stringify(f), p.id).run();
    for (const [, t, body] of msgs) await tell(d, [p.user_id], t, body);
  }
}

// ---------- seans sorguları ----------
const SESS_SQL = `SELECT cs.id, cs.date, cs.time, cs.lesson_id, cs.instructor_id, COALESCE(cs.cap, lc.cap) AS cap, lc.name AS lesson, lc.dur, u.name AS instructor, u.color,
  (SELECT COUNT(*) FROM bookings b WHERE b.session_id = cs.id AND b.status != 'cx') AS booked
  FROM class_sessions cs JOIN lesson_categories lc ON lc.id = cs.lesson_id JOIN users u ON u.id = cs.instructor_id`;
export type Sess = { id: number; date: string; time: string; lesson_id: number; instructor_id: number; cap: number; lesson: string; dur: number; instructor: string; color: string | null; booked: number };
export async function getSess(d: D1Database, id: number) {
  return d.prepare(`${SESS_SQL} WHERE cs.id = ?`).bind(id).first<Sess>();
}

async function instructorsList(d: D1Database) {
  return queryAll<{ id: number; name: string; color: string | null; email: string; active: number }>(d, "SELECT id, name, color, email, active FROM users WHERE role IN ('instructor','admin') AND active = 1 AND (role = 'instructor' OR id IN (SELECT DISTINCT instructor_id FROM class_sessions)) ORDER BY name");
}

// ---------- eylemler ----------
export async function doBook(d: D1Database, me: User, sid: number, mid: number, byAdmin: boolean, fixedId: number | null = null) {
  const s = await getSess(d, sid);
  if (!s) return fail("Ders bulunamadı");
  if (isPast(s)) return fail("Bu ders başladı");
  if (s.booked >= s.cap) return fail("Bu ders dolu");
  const M = await d.prepare("SELECT id, name, email, active FROM users WHERE id = ?").bind(mid).first<{ id: number; name: string; email: string; active: number }>();
  if (!M || !M.active) return fail("Üye bulunamadı");
  const already = await d.prepare("SELECT id FROM bookings WHERE session_id = ? AND user_id = ? AND status != 'cx'").bind(sid, mid).first();
  if (already) return fail(byAdmin ? "Üye zaten bu derste" : "Zaten bu derstesin");
  const clash = await d.prepare(`SELECT b.id FROM bookings b JOIN class_sessions cs ON cs.id = b.session_id WHERE b.user_id = ? AND b.status != 'cx' AND cs.date = ? AND cs.time = ?`).bind(mid, s.date, s.time).first();
  if (clash) return fail(byAdmin ? "Üyenin aynı saatte başka randevusu var" : "Aynı saatte başka randevun var");
  const bs = await bookingSettings(d);
  const P = await currentPkg(d, mid);
  const st = pkgStatus(P, bs);
  let paid = 1;
  if (!P || st.rem <= 0 || s.date > P.end_date || s.date < P.start_date) {
    if (!byAdmin) return fail(!P ? "Aktif paketin yok. Paket tanımlanınca randevu alabilirsin." : st.rem <= 0 ? "Ders hakkın kalmadı." : `Bu ders paketinin tarih aralığı dışında (bitiş ${trDate(P.end_date)}).`);
    paid = 0;
  }
  const r = await d.prepare("INSERT INTO bookings (session_id, user_id, status, paid, package_id, fixed_id) VALUES (?, ?, 'ok', ?, ?, ?)").bind(sid, mid, paid, paid && P ? P.id : null, fixedId).run();
  await d.prepare("DELETE FROM waits WHERE session_id = ? AND user_id = ?").bind(sid, mid).run();
  if (paid && P) await d.prepare("UPDATE member_packages SET used = used + 1 WHERE id = ?").bind(P.id).run();
  await tell(d, [mid, s.instructor_id], fixedId ? "Sabit rezervasyon: yerin ayrıldı" : "Yeni randevu", `${M.name} · ${s.lesson} — ${fDL(s.date)} ${s.time} · ${s.instructor}${byAdmin ? " · Ekleyen: " + me.name : ""}${fixedId ? " · Haftalık sabit rezervasyon" : ""}${paid ? "" : " · Paket dışı"}`);
  await runReminders(d, mid);
  return ok({ id: Number(r.meta.last_row_id), paid: !!paid });
}

export async function doCancel(d: D1Database, me: User, bid: number, reason: string, silent = false) {
  const b = await d.prepare("SELECT * FROM bookings WHERE id = ?").bind(bid).first<any>();
  if (!b || b.status === "cx") return fail("Randevu bulunamadı");
  const s = await getSess(d, b.session_id);
  if (!s) return fail("Ders bulunamadı");
  if (me.role === "member" && b.user_id !== me.id) return fail("Yetkiniz yok", 403);
  if (me.role === "instructor" && s.instructor_id !== me.id && b.user_id !== me.id) return fail("Yetkiniz yok", 403);
  if (me.role === "member" && isPast(s)) return fail("Geçmiş bir ders iptal edilemez");
  const bs = await bookingSettings(d);
  const refund = !!b.paid && (me.role !== "member" || hoursLeft(s) >= bs.cancelHours);
  await d.prepare("UPDATE bookings SET status = 'cx', cx_at = ?, cx_by = ?, reason = ?, paid = ? WHERE id = ?")
    .bind(new Date().toISOString(), me.name, reason, refund ? 0 : b.paid, bid).run();
  if (refund && b.package_id) await d.prepare("UPDATE member_packages SET used = MAX(0, used - 1) WHERE id = ?").bind(b.package_id).run();
  const M = await d.prepare("SELECT name FROM users WHERE id = ?").bind(b.user_id).first<{ name: string }>();
  await tell(d, [b.user_id, s.instructor_id], "Randevu iptal edildi",
    `${M?.name ?? "Üye"} · ${s.lesson} — ${fDL(s.date)} ${s.time} · ${s.instructor} · İptal eden: ${me.name}${reason ? " · " + reason : ""}${refund ? " · Ders hakkı iade edildi" : b.paid ? ` · ${bs.cancelHours} saatten az kaldığı için iade yok` : ""}`);
  if (!silent && !isPast(s)) await notifyWaiters(d, s);
  if (silent) return null;
  return ok({ refund });
}

/** Dolu derste yer açılınca bekleme listesindekilere haber ver (ilk gelen yerini alır). */
async function notifyWaiters(d: D1Database, s: Sess) {
  const W = await queryAll<{ id: number; user_id: number }>(d, "SELECT id, user_id FROM waits WHERE session_id = ? AND notified = 0 ORDER BY id", s.id);
  if (!W.length) return;
  await notify(d, W.map((w) => w.user_id), "Bekleme listesi: yer açıldı", `${s.lesson} — ${fDL(s.date)} ${s.time} · ${s.instructor}. İlk yer ayıran alır; hemen randevu sayfasından yerini ayırabilirsin.`, true);
  await d.prepare("UPDATE waits SET notified = 1 WHERE session_id = ?").bind(s.id).run();
}

export function ownsSession(me: User, s: Sess) {
  return me.role === "admin" || (me.role === "instructor" && s.instructor_id === me.id);
}

async function memberStats(d: D1Database, uid: number, bs: BS) {
  const L = await queryAll<any>(d, `SELECT b.id, b.status, b.paid, b.created_at, b.cx_at, b.cx_by, b.reason, b.rating, b.rating_text, cs.id AS session_id, cs.date, cs.time, cs.instructor_id, lc.name AS lesson, u.name AS instructor
    FROM bookings b JOIN class_sessions cs ON cs.id = b.session_id LEFT JOIN lesson_categories lc ON lc.id = cs.lesson_id LEFT JOIN users u ON u.id = cs.instructor_id
    WHERE b.user_id = ? ORDER BY cs.date DESC, cs.time DESC`, uid);
  const rows = L.map((x) => ({ ...x, st: x.status === "cx" ? "cx" : x.status === "noshow" ? "noshow" : x.status === "came" || isPast(x) ? "came" : "up" }));
  const came = rows.filter((x) => x.st === "came"), no = rows.filter((x) => x.st === "noshow"), cx = rows.filter((x) => x.st === "cx"), up = rows.filter((x) => x.st === "up");
  const lateCx = cx.filter((x) => x.paid);
  const first = came.length ? came[came.length - 1].date : null, last = came.length ? came[0].date : null;
  const weeks = first ? Math.max(1, dayDiff(first, todayTR()) / 7) : 1;
  const top = (arr: string[]) => { const m: Record<string, number> = {}; arr.forEach((k) => { if (k) m[k] = (m[k] ?? 0) + 1; }); const e = Object.entries(m).sort((a, b) => b[1] - a[1])[0]; return e ? { name: e[0], n: e[1] } : null; };
  void bs;
  return {
    rows, came: came.length, noshow: no.length, cx: cx.length, lateCx: lateCx.length, up: up.length, first, last,
    perWeek: came.length / weeks, favIns: top(came.map((x) => x.instructor)), favLesson: top(came.map((x) => x.lesson)), favHour: top(came.map((x) => x.time)),
  };
}

// ---------- ana yönlendirici ----------
export async function bookingAction(action: string, b: Body, me: User | null, d: D1Database): Promise<Response | null> {
  switch (action) {
    // Takvim: herkes görür; üye kendi randevularını işaretli görür. Katılımcı isimleri yalnız yetkililere.
    case "calendar": {
      const bs = await bookingSettings(d);
      const from = isDate(str(b.from, 10)) ? str(b.from, 10) : addDays(todayTR(), -7);
      const to0 = isDate(str(b.to, 10)) ? str(b.to, 10) : addDays(todayTR(), bs.openDays);
      const to = dayDiff(from, to0) > 62 ? addDays(from, 62) : to0;
      const scope = int(b.instructor);
      const sessions = await queryAll<Sess>(d, `${SESS_SQL} WHERE cs.date BETWEEN ? AND ? AND u.active = 1 ${scope ? "AND cs.instructor_id = ?" : ""} ORDER BY cs.date, cs.time, u.name`, from, to, ...(scope ? [scope] : []));
      let mine: Record<number, number> = {};
      let waits: number[] = [];
      let pkg: any = null;
      if (me) {
        const mb = await queryAll<{ id: number; session_id: number }>(d, `SELECT b.id, b.session_id FROM bookings b JOIN class_sessions cs ON cs.id = b.session_id WHERE b.user_id = ? AND b.status != 'cx' AND cs.date BETWEEN ? AND ?`, me.id, from, to);
        mine = Object.fromEntries(mb.map((x) => [x.session_id, x.id]));
        waits = (await queryAll<{ session_id: number }>(d, "SELECT session_id FROM waits WHERE user_id = ?", me.id)).map((x) => x.session_id);
        if (me.role === "member") { const P = await currentPkg(d, me.id); pkg = P ? { ...P, status: pkgStatus(P, bs) } : null; }
      }
      const instructors = (await instructorsList(d)).map((i) => ({ id: i.id, name: i.name, color: i.color }));
      return ok({ sessions, mine, waits, pkg, instructors, settings: bs, today: todayTR() });
    }

    case "sessionDetail": {
      const s = await getSess(d, int(b.id));
      if (!s) return fail("Ders bulunamadı");
      const bs = await bookingSettings(d);
      const out: Record<string, unknown> = { session: { ...s, past: isPast(s), hoursLeft: hoursLeft(s) }, settings: bs };
      if (me) {
        const mine = await d.prepare("SELECT id, status, paid FROM bookings WHERE session_id = ? AND user_id = ? AND status != 'cx'").bind(s.id, me.id).first();
        out.mine = mine ?? null;
        out.wait = { mine: !!(await d.prepare("SELECT id FROM waits WHERE session_id = ? AND user_id = ?").bind(s.id, me.id).first()), count: (await d.prepare("SELECT COUNT(*) AS n FROM waits WHERE session_id = ?").bind(s.id).first<{ n: number }>())?.n ?? 0 };
        if (me.role === "member") { const P = await currentPkg(d, me.id); out.pkg = P ? { ...P, status: pkgStatus(P, bs) } : null; }
        if (ownsSession(me, s)) {
          out.participants = await queryAll(d, `SELECT b.id, b.status, b.paid, u.id AS user_id, u.name, u.phone, u.email FROM bookings b JOIN users u ON u.id = b.user_id WHERE b.session_id = ? AND b.status != 'cx' ORDER BY b.id`, s.id);
          if (me.role === "admin") {
            const ms = await queryAll<any>(d, `SELECT u.id, u.name, (SELECT total - used FROM member_packages mp WHERE mp.user_id = u.id AND mp.current = 1 ORDER BY id DESC LIMIT 1) AS rem FROM users u WHERE u.role = 'member' AND u.active = 1 AND u.id NOT IN (SELECT user_id FROM bookings WHERE session_id = ? AND status != 'cx') ORDER BY u.name`, s.id);
            out.members = ms;
          }
        }
      }
      return ok(out);
    }

    case "bookSession": {
      if (!me) return fail("Randevu için giriş yapmalısınız", 401);
      if (me.role !== "member") return fail("Randevuyu üye hesabıyla alabilirsiniz");
      return doBook(d, me, int(b.id), me.id, false);
    }

    case "adminBook": {
      if (me?.role !== "admin") return fail("Yetkiniz yok", 403);
      return doBook(d, me, int(b.id), int(b.userId), true);
    }

    case "cancelBooking": {
      if (!me) return fail("Giriş yapın", 401);
      return (await doCancel(d, me, int(b.id), str(b.reason, 200))) ?? ok();
    }

    case "attend": {
      if (!me || me.role === "member") return fail("Yetkiniz yok", 403);
      const bk = await d.prepare("SELECT * FROM bookings WHERE id = ?").bind(int(b.id)).first<any>();
      if (!bk || bk.status === "cx") return fail("Kayıt bulunamadı");
      const s = await getSess(d, bk.session_id);
      if (!s || !ownsSession(me, s)) return fail("Yetkiniz yok", 403);
      if (!isPast(s)) return fail("Yoklama ders başladıktan sonra alınır");
      const st = b.status === "noshow" ? "noshow" : "came";
      await d.prepare("UPDATE bookings SET status = ? WHERE id = ?").bind(st, bk.id).run();
      return ok();
    }

    case "addSessions": {
      if (!me || me.role === "member") return fail("Yetkiniz yok", 403);
      const lesson = await d.prepare("SELECT id, name FROM lesson_categories WHERE id = ?").bind(int(b.lesson_id)).first<{ id: number; name: string }>();
      if (!lesson) return fail("Ders türü seçin");
      const iid = me.role === "admin" ? int(b.instructor_id) : me.id;
      const ins = await d.prepare("SELECT id, name FROM users WHERE id = ? AND role IN ('instructor','admin') AND active = 1").bind(iid).first<{ id: number; name: string }>();
      if (!ins) return fail("Eğitmen seçin");
      const date = str(b.date, 10), time = str(b.time, 5);
      if (!isDate(date) || !isTime(time)) return fail("Tarih ve saat seçin");
      const weeks = Math.min(12, Math.max(1, int(b.weeks, 1)));
      const cap = b.cap === "" || b.cap == null ? null : Math.min(50, Math.max(1, int(b.cap, 1)));
      let added = 0, skipped = 0;
      for (let w = 0; w < weeks; w++) {
        const dt = addDays(date, w * 7);
        if (Date.parse(`${dt}T${time}:00+03:00`) < Date.now()) { skipped++; continue; }
        const dup = await d.prepare("SELECT id FROM class_sessions WHERE instructor_id = ? AND date = ? AND time = ?").bind(iid, dt, time).first();
        if (dup) { skipped++; continue; }
        await d.prepare("INSERT INTO class_sessions (lesson_id, instructor_id, date, time, cap) VALUES (?, ?, ?, ?, ?)").bind(lesson.id, iid, dt, time, cap).run();
        added++;
      }
      return ok({ added, skipped });
    }

    case "deleteSession": {
      if (!me || me.role === "member") return fail("Yetkiniz yok", 403);
      const s = await getSess(d, int(b.id));
      if (!s || !ownsSession(me, s)) return fail("Yetkiniz yok", 403);
      const L = await queryAll<{ id: number }>(d, "SELECT id FROM bookings WHERE session_id = ? AND status != 'cx'", s.id);
      for (const x of L) await doCancel(d, me, x.id, "Ders kaldırıldı", true);
      await d.prepare("DELETE FROM class_sessions WHERE id = ?").bind(s.id).run();
      await d.prepare("DELETE FROM waits WHERE session_id = ?").bind(s.id).run();
      await tell(d, [s.instructor_id], "Ders kaldırıldı", `${s.instructor} · ${s.lesson} — ${fDL(s.date)} ${s.time} · Kaldıran: ${me.name}${L.length ? ` · ${L.length} üyeye bildirildi` : ""}`);
      return ok({ cancelled: L.length });
    }

    case "myBookings": {
      if (!me) return fail("Giriş yapın", 401);
      await runReminders(d);
      if (me.role === "member") await runFixed(d, me.id); else await runFixed(d);
      const bs = await bookingSettings(d);
      const P = await currentPkg(d, me.id);
      const L = await queryAll<any>(d, `SELECT b.id, b.status, b.paid, b.rating, b.rating_text, b.fixed_id, cs.id AS session_id, cs.date, cs.time, lc.name AS lesson, lc.dur, u.name AS instructor, u.color
        FROM bookings b JOIN class_sessions cs ON cs.id = b.session_id LEFT JOIN lesson_categories lc ON lc.id = cs.lesson_id LEFT JOIN users u ON u.id = cs.instructor_id
        WHERE b.user_id = ? ORDER BY cs.date DESC, cs.time DESC LIMIT 200`, me.id);
      const withPast = L.map((x) => ({ ...x, past: isPast(x), hoursLeft: hoursLeft(x) }));
      const history = await queryAll(d, "SELECT * FROM member_packages WHERE user_id = ? ORDER BY id DESC LIMIT 20", me.id);
      const lessons = await queryAll(d, "SELECT id, name FROM lesson_categories ORDER BY sort, id");
      const instructors = (await instructorsList(d)).map((i) => ({ id: i.id, name: i.name }));
      return ok({ pkg: P ? { ...P, status: pkgStatus(P, bs) } : null, bookings: withPast, history, settings: bs, lessons, instructors });
    }

    case "updateProfile": {
      if (!me) return fail("Giriş yapın", 401);
      // Şifre değişikliği ayrı: "changePassword" (mevcut şifre sorulur).
      const name = str(b.name, 80), phone = str(b.phone, 30);
      if (!name) return fail("Ad soyad girin");
      await d.prepare("UPDATE users SET name = ?, phone = ? WHERE id = ?").bind(name, phone, me.id).run();
      return ok();
    }

    // Eğitmen: derslerim
    case "insLessons": {
      if (!me || me.role === "member") return fail("Yetkiniz yok", 403);
      const t = todayTR();
      const L = await queryAll<Sess>(d, `${SESS_SQL} WHERE cs.instructor_id = ? AND cs.date BETWEEN ? AND ? ORDER BY cs.date, cs.time`, me.id, addDays(t, -14), addDays(t, 13));
      const ids = L.map((s) => s.id);
      const parts = ids.length ? await queryAll<any>(d, `SELECT b.id, b.session_id, b.status, u.name FROM bookings b JOIN users u ON u.id = b.user_id WHERE b.status != 'cx' AND b.session_id IN (${ids.map(() => "?").join(",")})`, ...ids) : [];
      const sessions = L.map((s) => ({ ...s, past: isPast(s), people: parts.filter((p) => p.session_id === s.id) }));
      return ok({ sessions, today: t });
    }

    default:
      break;
  }

  // ---------------- yönetici ----------------
  if (!action.startsWith("bk")) return null;
  if (me?.role !== "admin") return fail("Yetkiniz yok", 403);
  const bs = await bookingSettings(d);

  switch (action) {
    case "bkAdmin": {
      await runReminders(d);
      await runFixed(d);
      const t = todayTR();
      const mon = addDays(t, -((new Date(`${t}T12:00:00Z`).getUTCDay() + 6) % 7));
      const near = await queryAll<Sess>(d, `${SESS_SQL} WHERE cs.date BETWEEN ? AND ? ORDER BY cs.date, cs.time`, addDays(t, -7), addDays(mon, 13));
      const members = await queryAll<any>(d, `SELECT u.id, u.name, u.email, u.phone, u.byear, u.job, u.active, u.created_at, u.kvkk_at,
          mp.id AS pkg_id, mp.name AS pkg_name, mp.total, mp.used, mp.start_date, mp.end_date, mp.flags,
          (SELECT MAX(cs.date) FROM bookings b JOIN class_sessions cs ON cs.id = b.session_id WHERE b.user_id = u.id AND (b.status = 'came' OR (b.status = 'ok' AND cs.date < ?))) AS last_came,
          (SELECT COUNT(*) FROM member_notes n WHERE n.user_id = u.id) AS notes
        FROM users u LEFT JOIN member_packages mp ON mp.id = (SELECT id FROM member_packages WHERE user_id = u.id AND current = 1 ORDER BY id DESC LIMIT 1)
        WHERE u.role = 'member' ORDER BY u.name`, t);
      const mem = members.map((m) => ({ ...m, status: pkgStatus(m.pkg_id ? ({ ...m, id: m.pkg_id } as any) : null, bs) }));
      const packages = await queryAll(d, "SELECT * FROM packages ORDER BY sort, id");
      const lessons = await queryAll(d, "SELECT id, name, dur, cap, image FROM lesson_categories ORDER BY sort, id");
      const instructors = await queryAll(d, `SELECT u.id, u.name, u.email, u.phone, u.color, u.role, u.active,
          (SELECT ROUND(AVG(b.rating), 1) FROM bookings b JOIN class_sessions cs ON cs.id = b.session_id WHERE cs.instructor_id = u.id AND b.rating IS NOT NULL) AS rating,
          (SELECT COUNT(b.rating) FROM bookings b JOIN class_sessions cs ON cs.id = b.session_id WHERE cs.instructor_id = u.id AND b.rating IS NOT NULL) AS ratings
        FROM users u WHERE u.role IN ('instructor','admin') ORDER BY u.role DESC, u.name`);
      const notifs = await queryAll(d, "SELECT title, body, created_at FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 8", me.id);
      const s = await getSettings(d);
      const reqWait = (await d.prepare("SELECT COUNT(*) AS n FROM staff_requests WHERE status = 'wait'").first<{ n: number }>())?.n ?? 0;
      return ok({ reqWait, sessions: near.map((x) => ({ ...x, past: isPast(x) })), members: mem, packages, lessons, instructors, notifs, settings: bs, raw: { ...BOOKING_DEFAULTS, ...(s.booking ?? {}) }, today: t, methods: PAY_METHODS });
    }

    case "bkMemberFile": {
      const id = int(b.id);
      const m = await d.prepare("SELECT id, name, email, phone, byear, job, active, created_at, kvkk_at, aydinlatma_at, riza_at FROM users WHERE id = ? AND role = 'member'").bind(id).first<any>();
      if (!m) return fail("Üye bulunamadı");
      const stats = await memberStats(d, id, bs);
      const pkgs = await queryAll<Pkg>(d, "SELECT * FROM member_packages WHERE user_id = ? ORDER BY id DESC", id);
      const payments = await queryAll(d, "SELECT * FROM payments WHERE user_id = ? ORDER BY date DESC, id DESC", id);
      const notes = await queryAll(d, "SELECT * FROM member_notes WHERE user_id = ? ORDER BY id DESC", id);
      const cur = pkgs.find((p) => p.current);
      return ok({ member: m, stats, packages: pkgs, current: cur ? { ...cur, status: pkgStatus(cur, bs) } : null, payments, notes, methods: PAY_METHODS });
    }

    case "bkSaveMember": {
      const id = int(b.id), name = str(b.name, 80), email = str(b.email, 120).toLowerCase(), phone = str(b.phone, 30), pw = String(b.password ?? "");
      const byear = b.byear ? Math.min(2020, Math.max(1920, int(b.byear))) : null, job = str(b.job, 80) || null;
      if (!name || !emailOk(email)) return fail("Ad soyad ve geçerli bir e-posta girin");
      const ex = await d.prepare("SELECT id FROM users WHERE email = ?").bind(email).first<{ id: number }>();
      if (ex && ex.id !== id) return fail("Bu e-posta başka bir hesapta kayıtlı");
      if (pw && pw.length < 8) return fail("Şifre en az 8 karakter olmalı");
      if (id) {
        await d.prepare("UPDATE users SET name = ?, email = ?, phone = ?, byear = ?, job = ? WHERE id = ? AND role = 'member'").bind(name, email, phone, byear, job, id).run();
        if (pw) { const { hash, salt } = await hashPassword(pw); await d.prepare("UPDATE users SET pass = ?, salt = ? WHERE id = ?").bind(hash, salt, id).run(); }
        return ok({ id });
      }
      if (!pw) return fail("Geçici şifre girin (en az 8 karakter)");
      const { hash, salt } = await hashPassword(pw);
      const r = await d.prepare("INSERT INTO users (email, pass, salt, name, phone, role, active, byear, job) VALUES (?,?,?,?,?, 'member', 1, ?, ?)").bind(email, hash, salt, name, phone, byear, job).run();
      await sendMail(d, email, "Studio No:6 Pilates üyeliğiniz oluşturuldu", mailLayout("Üyeliğiniz oluşturuldu", [["Ad Soyad", name], ["E-posta", email]], "Web sitemizden giriş yapıp randevu alabilirsiniz. Geçici şifrenizi stüdyodan öğrenebilir, giriş yaptıktan sonra Hesabım > Profil bölümünden değiştirebilirsiniz."));
      return ok({ id: Number(r.meta.last_row_id) });
    }

    case "bkAssignPackage": {
      const uid = int(b.userId);
      const m = await d.prepare("SELECT id, name FROM users WHERE id = ? AND role = 'member'").bind(uid).first<{ id: number; name: string }>();
      if (!m) return fail("Üye bulunamadı");
      const def = await d.prepare("SELECT * FROM packages WHERE id = ?").bind(int(b.package_id)).first<any>();
      const name = str(b.name, 80) || def?.name || "Paket";
      const start = str(b.start, 10), end = str(b.end, 10);
      let total = Math.min(500, Math.max(1, int(b.total, def?.lessons ?? 8)));
      if (!isDate(start) || !isDate(end) || end < start) return fail("Başlangıç ve bitiş tarihlerini kontrol edin");
      const old = await currentPkg(d, uid);
      let carry = 0;
      if (old) {
        if (b.carry) carry = Math.max(0, old.total - old.used);
        await d.prepare("UPDATE member_packages SET current = 0 WHERE user_id = ? AND current = 1").bind(uid).run();
      }
      total += carry;
      await d.prepare("INSERT INTO member_packages (user_id, package_id, name, total, used, start_date, end_date) VALUES (?, ?, ?, ?, 0, ?, ?)").bind(uid, def?.id ?? null, name, total, start, end).run();
      const amt = num(b.amt);
      if (amt > 0) await d.prepare("INSERT INTO payments (user_id, date, amount, method, pkg) VALUES (?, ?, ?, ?, ?)").bind(uid, todayTR(), amt, PAY_METHODS[b.method] ? b.method : "other", name).run();
      await tell(d, [uid], old ? "Paketin yenilendi" : "Paketin tanımlandı", `${m.name}: ${name} · ${total} ders${carry ? ` (${carry} ders önceki paketten)` : ""} · ${trDate(start)} – ${trDate(end)}. Artık takvimden randevu alabilirsin.`);
      return ok();
    }

    case "bkEditPackage": {
      const p = await d.prepare("SELECT * FROM member_packages WHERE id = ?").bind(int(b.id)).first<Pkg>();
      if (!p) return fail("Paket bulunamadı");
      const total = Math.min(500, Math.max(0, int(b.total, p.total))), used = Math.min(total, Math.max(0, int(b.used, p.used)));
      const start = isDate(str(b.start, 10)) ? str(b.start, 10) : p.start_date, end = isDate(str(b.end, 10)) ? str(b.end, 10) : p.end_date;
      await d.prepare("UPDATE member_packages SET total = ?, used = ?, start_date = ?, end_date = ?, flags = '{}' WHERE id = ?").bind(total, used, start, end, p.id).run();
      return ok();
    }

    case "bkPayment": {
      if (b.delete) { await d.prepare("DELETE FROM payments WHERE id = ?").bind(int(b.id)).run(); return ok(); }
      const uid = int(b.userId), date = str(b.date, 10), amt = num(b.amount);
      if (!isDate(date) || !(amt > 0)) return fail("Tarih ve tutar girin");
      await d.prepare("INSERT INTO payments (user_id, date, amount, method, pkg, note) VALUES (?, ?, ?, ?, ?, ?)").bind(uid, date, amt, PAY_METHODS[b.method] ? b.method : "other", str(b.pkg, 80) || null, str(b.note, 300) || null).run();
      return ok();
    }

    case "bkNote": {
      if (b.delete) { await d.prepare("DELETE FROM member_notes WHERE id = ?").bind(int(b.id)).run(); return ok(); }
      const text = str(b.text, 2000);
      if (!text) return fail("Not yazın");
      await d.prepare("INSERT INTO member_notes (user_id, text) VALUES (?, ?)").bind(int(b.userId), text).run();
      return ok();
    }

    case "bkPackageDef": {
      if (b.delete) { await d.prepare("DELETE FROM packages WHERE id = ?").bind(int(b.id)).run(); return ok(); }
      const name = str(b.name, 80);
      if (!name) return fail("Paket adı girin");
      const vals = [name, Math.max(1, int(b.lessons, 8)), Math.max(1, int(b.days, 45)), Math.max(0, num(b.price)), int(b.sort)];
      if (int(b.id)) await d.prepare("UPDATE packages SET name = ?, lessons = ?, days = ?, price = ?, sort = ? WHERE id = ?").bind(...vals, int(b.id)).run();
      else await d.prepare("INSERT INTO packages (name, lessons, days, price, sort) VALUES (?, ?, ?, ?, ?)").bind(...vals).run();
      return ok();
    }

    case "bkLessonMeta": {
      await d.prepare("UPDATE lesson_categories SET dur = ?, cap = ? WHERE id = ?").bind(Math.min(240, Math.max(10, int(b.dur, 50))), Math.min(50, Math.max(1, int(b.cap, 4))), int(b.id)).run();
      return ok();
    }

    case "bkInstructorColor": {
      const c = str(b.color, 9);
      if (!/^#[0-9a-fA-F]{6}$/.test(c)) return fail("Renk seçin");
      await d.prepare("UPDATE users SET color = ? WHERE id = ? AND role IN ('instructor','admin')").bind(c, int(b.id)).run();
      return ok();
    }

    case "bkFromSchedule": {
      const weeks = Math.min(12, Math.max(1, int(b.weeks, 4)));
      const defIns = int(b.instructor_id);
      const rows = await queryAll<any>(d, "SELECT * FROM schedule ORDER BY sort, id");
      const lessons = await queryAll<any>(d, "SELECT id, name FROM lesson_categories");
      const inst = await queryAll<any>(d, "SELECT id, name FROM users WHERE role IN ('instructor','admin') AND active = 1");
      const norm = (s: string) => s.toLocaleLowerCase("tr").replace(/\s+/g, " ").trim();
      const t = todayTR();
      let added = 0, skipped = 0;
      for (const r of rows) {
        const L = lessons.find((l) => norm(l.name) === norm(r.lesson)) ?? lessons.find((l) => norm(l.name).includes(norm(r.lesson)) || norm(r.lesson).includes(norm(l.name)));
        const I = (r.instructor && inst.find((i) => norm(i.name).includes(norm(r.instructor)) || norm(r.instructor).includes(norm(i.name)))) || inst.find((i) => i.id === defIns);
        if (!L || !I) { skipped++; continue; }
        const wd = DAYS.indexOf(r.day);
        if (wd < 0 || !isTime(r.time)) { skipped++; continue; }
        let first = t;
        while (new Date(`${first}T12:00:00Z`).getUTCDay() !== wd) first = addDays(first, 1);
        for (let w = 0; w < weeks; w++) {
          const dt = addDays(first, w * 7);
          if (Date.parse(`${dt}T${r.time}:00+03:00`) < Date.now()) continue;
          const dup = await d.prepare("SELECT id FROM class_sessions WHERE instructor_id = ? AND date = ? AND time = ?").bind(I.id, dt, r.time).first();
          if (dup) { skipped++; continue; }
          await d.prepare("INSERT INTO class_sessions (lesson_id, instructor_id, date, time) VALUES (?, ?, ?, ?)").bind(L.id, I.id, dt, r.time).run();
          added++;
        }
      }
      return ok({ added, skipped });
    }

    default:
      return fail("Bilinmeyen işlem", 404);
  }
}
