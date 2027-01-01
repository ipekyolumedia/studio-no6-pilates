/**
 * Glint Pilates'ten gelen ek özellikler:
 * Google ile giriş, e-posta kodlu şifre sıfırlama, giriş bildirimleri, bekleme listesi, haftalık sabit rezervasyon,
 * ders değerlendirme, eğitmen izin / yerine hoca talepleri, kalıcı bildirim kutusu, üye gelişim tablosu.
 */
import type { D1Database } from "@cloudflare/workers-types";
import { adminIds, createSession, getSettings, hashPassword, mailLayout, notify, queryAll, sendMail, setSetting, timingSafeEqual, type User } from "./core.server";
import { addDays, bookingSettings, DAYS, doBook, fDL, getSess, isDate, isPast, isTime, ownsSession, todayTR } from "./booking.server";

type Body = Record<string, any>;
const ok = (data: unknown = {}, headers?: HeadersInit) => Response.json({ ok: true, ...((data as object) ?? {}) }, { headers });
const fail = (msg: string, status = 400) => Response.json({ ok: false, error: msg }, { status });
const str = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const int = (v: unknown, fb = 0) => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : fb);
const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const ROLE_TR: Record<string, string> = { member: "Üye", instructor: "Eğitmen", admin: "Yönetici" };

// ---------------------------------------------------------------- Google kimlik doğrulama
let jwks: { at: number; keys: any[] } | null = null;
const b64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

async function googleKeys(force = false) {
  if (!force && jwks && Date.now() - jwks.at < 3600_000) return jwks.keys;
  const r = await fetch("https://www.googleapis.com/oauth2/v3/certs");
  const j: any = await r.json();
  jwks = { at: Date.now(), keys: j.keys ?? [] };
  return jwks.keys;
}

export async function verifyGoogleToken(token: string, clientId: string) {
  const parts = token.split(".");
  if (parts.length !== 3 || !clientId) return null;
  const header = JSON.parse(new TextDecoder().decode(b64u(parts[0])));
  const payload = JSON.parse(new TextDecoder().decode(b64u(parts[1])));
  let jwk = (await googleKeys()).find((k: any) => k.kid === header.kid);
  if (!jwk) jwk = (await googleKeys(true)).find((k: any) => k.kid === header.kid);
  if (!jwk || header.alg !== "RS256") return null;
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
  if (!valid) return null;
  if (!["accounts.google.com", "https://accounts.google.com"].includes(payload.iss)) return null;
  if (payload.aud !== clientId || Number(payload.exp) * 1000 < Date.now()) return null;
  if (!payload.email || payload.email_verified !== true) return null;
  return { email: String(payload.email).toLowerCase(), name: String(payload.name ?? payload.email), sub: String(payload.sub) };
}

// ---------------------------------------------------------------- giriş bildirimi
function device(ua: string) {
  const b = /Edg\//.test(ua) ? "Edge" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /OPR\//.test(ua) ? "Opera" : /Firefox\//.test(ua) ? "Firefox" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Tarayıcı";
  const o = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "bilinmeyen cihaz";
  return `${b} · ${o}`;
}
const nowTR = () => new Date().toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" });

export async function loginNotice(d: D1Database, userId: number, req: Request, how: string) {
  try {
    const u = await d.prepare("SELECT id, name, email, role FROM users WHERE id = ?").bind(userId).first<{ id: number; name: string; email: string; role: string }>();
    if (!u) return;
    const bs = await bookingSettings(d);
    const info = `${nowTR()} · ${device(req.headers.get("user-agent") ?? "")} · ${how}`;
    await notify(d, [u.id], "Hesabına giriş yapıldı", `${info}. Bu giriş sana ait değilse şifreni hemen değiştir ve stüdyoya haber ver.`, bs.loginMailSelf);
    const admins = (await adminIds(d)).filter((id) => id !== u.id);
    if (admins.length) await notify(d, admins, `${ROLE_TR[u.role] ?? "Kullanıcı"} girişi: ${u.name}`, `${u.name} (${u.email}) · ${info}`, bs.loginMailAdmin);
  } catch (e) { console.error("loginNotice", e); }
}

// ---------------------------------------------------------------- haftalık sabit rezervasyon
export async function runFixed(d: D1Database, onlyUser?: number) {
  const bs = await bookingSettings(d);
  if (!bs.fixed) return 0;
  if (!onlyUser) {
    const row = await d.prepare("SELECT value FROM settings WHERE key = '__fixed_at'").first<{ value: string }>();
    if (row && Date.now() - Number(row.value) < 3600 * 1000) return 0;
    await setSetting(d, "__fixed_at", Date.now());
  }
  const slots = await queryAll<any>(d, `SELECT f.* FROM fixed_slots f JOIN users u ON u.id = f.user_id WHERE f.active = 1 AND u.active = 1 AND u.role = 'member' ${onlyUser ? "AND f.user_id = ?" : ""}`, ...(onlyUser ? [onlyUser] : []));
  const t = todayTR(), to = addDays(t, bs.openDays);
  let added = 0;
  for (const f of slots) {
    const me = await d.prepare("SELECT * FROM users WHERE id = ?").bind(f.user_id).first<User>();
    if (!me) continue;
    const S = await queryAll<{ id: number; date: string; time: string }>(d,
      `SELECT id, date, time FROM class_sessions WHERE date BETWEEN ? AND ? AND time = ? AND lesson_id = ? AND CAST(strftime('%w', date) AS INTEGER) = ? ${f.instructor_id ? "AND instructor_id = ?" : ""} ORDER BY date`,
      t, to, f.time, f.lesson_id, f.weekday, ...(f.instructor_id ? [f.instructor_id] : []));
    let err: string | null = null;
    for (const s of S) {
      if (isPast(s)) continue;
      const had = await d.prepare("SELECT id FROM bookings WHERE session_id = ? AND user_id = ?").bind(s.id, f.user_id).first();
      if (had) continue; // daha önce ayrılmış ya da üye iptal etmiş: tekrar ayırma
      const r = await doBook(d, me, s.id, f.user_id, false, f.id);
      const j: any = await r.json();
      if (j.ok) { added++; continue; }
      if (/dolu/i.test(j.error)) {
        await d.prepare("INSERT OR IGNORE INTO waits (session_id, user_id) VALUES (?, ?)").bind(s.id, f.user_id).run();
        continue;
      }
      if (/paket|hakkın|tarih aralığı/i.test(j.error)) { err = j.error; break; }
    }
    if (err !== (f.last_error ?? null)) {
      await d.prepare("UPDATE fixed_slots SET last_error = ? WHERE id = ?").bind(err, f.id).run();
      if (err) await notify(d, [f.user_id], "Sabit rezervasyon yapılamadı", `${DAYS[f.weekday]} ${f.time}: ${err}`, true);
    }
  }
  return added;
}

// ---------------------------------------------------------------- gelişim tablosu
const DEFAULT_FIELDS = "Kilo (kg)\nBel (cm)\nKalça (cm)\nGöğüs (cm)\nKol (cm)\nBacak (cm)\nYağ oranı (%)\nEsneklik – otur-uzan (cm)\nPlank (sn)";
function slug(s: string) {
  const map: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", Ç: "c", Ğ: "g", İ: "i", Ö: "o", Ş: "s", Ü: "u" };
  return s.replace(/[çğıöşüÇĞİÖŞÜ]/g, (c) => map[c]).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 30);
}
export function progressFields(s: Record<string, any>) {
  const txt = String(s.progress?.fields || DEFAULT_FIELDS);
  const out: { k: string; label: string; unit: string }[] = [];
  for (const line of txt.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 24)) {
    const m = line.match(/^(.*?)\s*\(([^)]*)\)\s*$/);
    const label = (m ? m[1] : line).trim(), unit = m ? m[2].trim() : "";
    const k = slug(label);
    if (k && !out.some((f) => f.k === k)) out.push({ k, label, unit });
  }
  return out;
}

/** Eğitmen yalnızca kendi derslerine kayıtlı üyeleri görür. */
async function insSeesMember(d: D1Database, insId: number, memberId: number) {
  return !!(await d.prepare("SELECT b.id FROM bookings b JOIN class_sessions cs ON cs.id = b.session_id WHERE b.user_id = ? AND cs.instructor_id = ? LIMIT 1").bind(memberId, insId).first());
}
async function canSeeProgress(d: D1Database, me: User, memberId: number) {
  if (me.role === "admin") return true;
  if (me.role === "instructor") return insSeesMember(d, me.id, memberId);
  return me.id === memberId;
}

// ---------------------------------------------------------------- yönlendirici
export async function extraAction(action: string, b: Body, me: User | null, d: D1Database, req: Request): Promise<Response | null> {
  switch (action) {
    // ------------------------------ Google ile giriş / kayıt
    case "googleLogin": {
      const s = await getSettings(d);
      const clientId = String(s.auth?.google_client_id ?? "");
      if (!clientId) return fail("Google ile giriş henüz ayarlanmadı");
      const g = await verifyGoogleToken(str(b.credential, 4000), clientId).catch(() => null);
      if (!g) return fail("Google doğrulaması başarısız. Lütfen tekrar deneyin.");
      let u = await d.prepare("SELECT id, role, active, google_sub FROM users WHERE google_sub = ? OR email = ? ORDER BY google_sub = ? DESC LIMIT 1").bind(g.sub, g.email, g.sub)
        .first<{ id: number; role: string; active: number; google_sub: string | null }>();
      if (u) {
        if (!u.active) return fail(u.role === "instructor" ? "Eğitmen hesabınız yönetici onayı bekliyor" : "Hesabınız pasif durumda");
        if (!u.google_sub) await d.prepare("UPDATE users SET google_sub = ? WHERE id = ?").bind(g.sub, u.id).run();
        const sess = await createSession(d, u.id);
        await loginNotice(d, u.id, req, "Google ile");
        return ok({ role: u.role, token: sess.token }, { "Set-Cookie": sess.cookie });
      }
      if (!b.kvkk || !b.aydinlatma) return ok({ needConsent: true, name: g.name, email: g.email });
      const rnd = [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, "0")).join("");
      const { hash, salt } = await hashPassword(rnd);
      const now = new Date().toISOString();
      const r = await d.prepare(`INSERT INTO users (email, pass, salt, name, phone, role, active, kvkk_at, aydinlatma_at, riza_at, google_sub, pw_set) VALUES (?,?,?,?,?, 'member', 1, ?, ?, ?, ?, 0)`)
        .bind(g.email, hash, salt, str(b.name, 80) || g.name, str(b.phone, 30), now, now, b.riza ? now : null, g.sub).run();
      const id = Number(r.meta.last_row_id);
      await sendMail(d, g.email, "Studio No:6 Pilates üyeliğiniz oluşturuldu", mailLayout("Hoş geldiniz", [["Ad Soyad", g.name], ["E-posta", g.email], ["Giriş", "Google hesabınla"]], "Üyeliğin oluşturuldu. Artık web sitemizden randevu alabilirsin."));
      await notify(d, await adminIds(d), "Yeni üye", `${g.name} (${g.email}) Google ile üye oldu.`, false);
      const sess = await createSession(d, id);
      return ok({ role: "member", token: sess.token }, { "Set-Cookie": sess.cookie });
    }

    // ------------------------------ şifre sıfırlama (6 haneli kod, 15 dk)
    case "resetRequest": {
      const email = str(b.email, 120).toLowerCase();
      if (!emailOk(email)) return fail("Geçerli bir e-posta girin");
      const u = await d.prepare("SELECT id, name, active FROM users WHERE email = ?").bind(email).first<{ id: number; name: string; active: number }>();
      const prev = await d.prepare("SELECT sent_at FROM reset_codes WHERE email = ?").bind(email).first<{ sent_at: number }>();
      if (prev && Date.now() - prev.sent_at < 60_000) return fail("Yeni kod için 1 dakika bekleyin");
      if (u && u.active) {
        const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
        const { hash, salt } = await hashPassword(code);
        await d.prepare("INSERT INTO reset_codes (email, code_hash, salt, expires, tries, sent_at) VALUES (?, ?, ?, ?, 0, ?) ON CONFLICT(email) DO UPDATE SET code_hash = excluded.code_hash, salt = excluded.salt, expires = excluded.expires, tries = 0, sent_at = excluded.sent_at")
          .bind(email, hash, salt, Date.now() + 15 * 60_000, Date.now()).run();
        await sendMail(d, email, `Şifre sıfırlama kodun: ${code}`, mailLayout("Şifre sıfırlama", [["Kod", code], ["Geçerlilik", "15 dakika"]], `Merhaba ${u.name}, şifreni sıfırlamak için bu kodu sitedeki ekrana gir. Bu isteği sen yapmadıysan bu e-postayı dikkate alma; şifren değişmez.`));
      }
      // Hesabın var olup olmadığı dışarıya söylenmez.
      return ok({ sent: true });
    }

    case "resetConfirm": {
      const email = str(b.email, 120).toLowerCase(), code = str(b.code, 10).replace(/\D/g, ""), pw = String(b.password ?? "");
      if (pw.length < 8) return fail("Yeni şifre en az 8 karakter olmalı");
      const row = await d.prepare("SELECT * FROM reset_codes WHERE email = ?").bind(email).first<any>();
      if (!row || row.expires < Date.now()) return fail("Kodun süresi dolmuş. Yeni kod isteyin.");
      if (row.tries >= 5) return fail("Çok fazla hatalı deneme. Yeni kod isteyin.");
      const { hash } = await hashPassword(code, row.salt);
      if (!timingSafeEqual(hash, row.code_hash)) {
        await d.prepare("UPDATE reset_codes SET tries = tries + 1 WHERE email = ?").bind(email).run();
        return fail("Kod hatalı");
      }
      const u = await d.prepare("SELECT id FROM users WHERE email = ?").bind(email).first<{ id: number }>();
      if (!u) return fail("Hesap bulunamadı");
      const np = await hashPassword(pw);
      await d.batch([
        d.prepare("UPDATE users SET pass = ?, salt = ?, pw_set = 1 WHERE id = ?").bind(np.hash, np.salt, u.id),
        d.prepare("DELETE FROM reset_codes WHERE email = ?").bind(email),
        d.prepare("DELETE FROM sessions WHERE user_id = ?").bind(u.id),
      ]);
      await notify(d, [u.id], "Şifren değiştirildi", `${nowTR()} · Şifren e-posta koduyla sıfırlandı. Bunu sen yapmadıysan stüdyoya haber ver.`, true);
      return ok();
    }

    case "changePassword": {
      if (!me) return fail("Giriş yapın", 401);
      const pw = String(b.password ?? ""), cur = String(b.current ?? "");
      if (pw.length < 8) return fail("Yeni şifre en az 8 karakter olmalı");
      const u = await d.prepare("SELECT pass, salt, pw_set FROM users WHERE id = ?").bind(me.id).first<{ pass: string; salt: string; pw_set: number }>();
      if (!u) return fail("Hesap bulunamadı");
      if (u.pw_set) {
        const { hash } = await hashPassword(cur, u.salt);
        if (!timingSafeEqual(hash, u.pass)) return fail("Mevcut şifre hatalı");
      }
      const np = await hashPassword(pw);
      await d.prepare("UPDATE users SET pass = ?, salt = ?, pw_set = 1 WHERE id = ?").bind(np.hash, np.salt, me.id).run();
      await notify(d, [me.id], "Şifren değiştirildi", `${nowTR()} · Şifren profil sayfasından değiştirildi.`, true);
      return ok();
    }

    // ------------------------------ bildirim kutusu
    case "notifRead": {
      if (!me) return fail("Giriş yapın", 401);
      if (int(b.id)) await d.prepare("UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?").bind(int(b.id), me.id).run();
      else await d.prepare("UPDATE notifications SET read = 1 WHERE user_id = ?").bind(me.id).run();
      return ok();
    }
    case "notifDel": {
      if (!me) return fail("Giriş yapın", 401);
      if (int(b.id)) await d.prepare("DELETE FROM notifications WHERE id = ? AND user_id = ?").bind(int(b.id), me.id).run();
      else if (b.read) await d.prepare("DELETE FROM notifications WHERE user_id = ? AND read = 1").bind(me.id).run();
      return ok();
    }
    case "notifList": {
      if (!me) return fail("Giriş yapın", 401);
      const notifications = await queryAll(d, "SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 100", me.id);
      return ok({ notifications });
    }

    // ------------------------------ bekleme listesi
    case "waitJoin": {
      if (!me) return fail("Giriş yapın", 401);
      if (me.role !== "member") return fail("Bekleme listesine üye hesabıyla katılabilirsiniz");
      const bs = await bookingSettings(d);
      if (!bs.waitlist) return fail("Bekleme listesi kapalı");
      const s = await getSess(d, int(b.id));
      if (!s || isPast(s)) return fail("Ders bulunamadı");
      if (s.booked < s.cap) return fail("Bu derste yer var, doğrudan yer ayırabilirsin");
      if (await d.prepare("SELECT id FROM bookings WHERE session_id = ? AND user_id = ? AND status != 'cx'").bind(s.id, me.id).first()) return fail("Zaten bu derstesin");
      await d.prepare("INSERT OR IGNORE INTO waits (session_id, user_id) VALUES (?, ?)").bind(s.id, me.id).run();
      const n = (await d.prepare("SELECT COUNT(*) AS n FROM waits WHERE session_id = ?").bind(s.id).first<{ n: number }>())?.n ?? 1;
      return ok({ position: n });
    }
    case "waitLeave": {
      if (!me) return fail("Giriş yapın", 401);
      await d.prepare("DELETE FROM waits WHERE session_id = ? AND user_id = ?").bind(int(b.id), me.id).run();
      return ok();
    }

    // ------------------------------ haftalık sabit rezervasyon
    case "fixedList": {
      if (!me) return fail("Giriş yapın", 401);
      const uid = me.role === "admin" && int(b.userId) ? int(b.userId) : me.id;
      const slots = await queryAll(d, `SELECT f.*, lc.name AS lesson, u.name AS instructor FROM fixed_slots f LEFT JOIN lesson_categories lc ON lc.id = f.lesson_id LEFT JOIN users u ON u.id = f.instructor_id WHERE f.user_id = ? ORDER BY f.weekday, f.time`, uid);
      const bs = await bookingSettings(d);
      return ok({ slots, enabled: bs.fixed, days: DAYS });
    }
    case "fixedAdd": {
      if (!me) return fail("Giriş yapın", 401);
      const uid = me.role === "admin" && int(b.userId) ? int(b.userId) : me.id;
      const target = await d.prepare("SELECT role FROM users WHERE id = ?").bind(uid).first<{ role: string }>();
      if (target?.role !== "member") return fail("Sabit rezervasyon üyeler içindir");
      const bs = await bookingSettings(d);
      if (!bs.fixed) return fail("Sabit rezervasyon kapalı");
      const wd = int(b.weekday, -1), time = str(b.time, 5), lid = int(b.lesson_id), iid = int(b.instructor_id) || null;
      if (wd < 0 || wd > 6 || !isTime(time)) return fail("Gün ve saat seçin");
      if (!(await d.prepare("SELECT id FROM lesson_categories WHERE id = ?").bind(lid).first())) return fail("Ders seçin");
      const cnt = (await d.prepare("SELECT COUNT(*) AS n FROM fixed_slots WHERE user_id = ?").bind(uid).first<{ n: number }>())?.n ?? 0;
      if (cnt >= 7) return fail("En fazla 7 sabit rezervasyon eklenebilir");
      if (await d.prepare("SELECT id FROM fixed_slots WHERE user_id = ? AND weekday = ? AND time = ?").bind(uid, wd, time).first()) return fail("Bu gün ve saatte zaten sabit rezervasyonun var");
      await d.prepare("INSERT INTO fixed_slots (user_id, lesson_id, instructor_id, weekday, time) VALUES (?, ?, ?, ?, ?)").bind(uid, lid, iid, wd, time).run();
      const added = await runFixed(d, uid);
      return ok({ added });
    }
    case "fixedDel": {
      if (!me) return fail("Giriş yapın", 401);
      const f = await d.prepare("SELECT user_id FROM fixed_slots WHERE id = ?").bind(int(b.id)).first<{ user_id: number }>();
      if (!f || (f.user_id !== me.id && me.role !== "admin")) return fail("Bulunamadı");
      await d.prepare("DELETE FROM fixed_slots WHERE id = ?").bind(int(b.id)).run();
      return ok();
    }

    // ------------------------------ ders değerlendirme
    case "rateBooking": {
      if (!me) return fail("Giriş yapın", 401);
      const bk = await d.prepare("SELECT * FROM bookings WHERE id = ? AND user_id = ?").bind(int(b.id), me.id).first<any>();
      if (!bk || bk.status === "cx" || bk.status === "noshow") return fail("Bu ders değerlendirilemez");
      const s = await getSess(d, bk.session_id);
      if (!s || !isPast(s)) return fail("Ders bittikten sonra değerlendirebilirsin");
      const rating = Math.min(5, Math.max(1, int(b.rating, 0)));
      if (!int(b.rating)) return fail("Puan seçin");
      await d.prepare("UPDATE bookings SET rating = ?, rating_text = ?, rated_at = ? WHERE id = ?").bind(rating, str(b.text, 600) || null, new Date().toISOString(), bk.id).run();
      await notify(d, [s.instructor_id], `Ders değerlendirmesi: ${"★".repeat(rating)}`, `${s.lesson} — ${fDL(s.date)} ${s.time}${str(b.text, 600) ? ` · "${str(b.text, 600)}"` : ""}`, false);
      return ok();
    }

    case "insStats": {
      if (!me || me.role === "member") return fail("Yetkiniz yok", 403);
      const iid = me.role === "admin" && int(b.id) ? int(b.id) : me.id;
      const agg = await d.prepare(`SELECT ROUND(AVG(b.rating), 1) AS avg, COUNT(b.rating) AS n FROM bookings b JOIN class_sessions cs ON cs.id = b.session_id WHERE cs.instructor_id = ? AND b.rating IS NOT NULL`).bind(iid).first<{ avg: number | null; n: number }>();
      const recent = await queryAll(d, `SELECT b.rating, b.rating_text, b.rated_at, cs.date, cs.time, lc.name AS lesson FROM bookings b JOIN class_sessions cs ON cs.id = b.session_id LEFT JOIN lesson_categories lc ON lc.id = cs.lesson_id WHERE cs.instructor_id = ? AND b.rating IS NOT NULL ORDER BY b.rated_at DESC LIMIT 20`, iid);
      const t = todayTR(), from = addDays(t, -30);
      const att = await d.prepare(`SELECT SUM(CASE WHEN b.status = 'came' OR (b.status = 'ok' AND cs.date < ?) THEN 1 ELSE 0 END) AS came, SUM(CASE WHEN b.status = 'noshow' THEN 1 ELSE 0 END) AS noshow, COUNT(DISTINCT cs.id) AS lessons
        FROM class_sessions cs LEFT JOIN bookings b ON b.session_id = cs.id AND b.status != 'cx' WHERE cs.instructor_id = ? AND cs.date BETWEEN ? AND ?`).bind(t, iid, from, t).first<any>();
      return ok({ rating: agg?.avg ?? null, ratings: agg?.n ?? 0, recent, last30: { came: att?.came ?? 0, noshow: att?.noshow ?? 0, lessons: att?.lessons ?? 0 } });
    }

    // ------------------------------ eğitmen talepleri: izin / yerine hoca
    case "reqCreate": {
      if (!me || me.role === "member") return fail("Yetkiniz yok", 403);
      const kind = b.kind === "sub" ? "sub" : "leave", note = str(b.note, 600);
      if (kind === "leave") {
        const from = str(b.from, 10), to = str(b.to, 10) || from;
        if (!isDate(from) || !isDate(to) || to < from) return fail("İzin tarihlerini seçin");
        await d.prepare("INSERT INTO staff_requests (user_id, kind, date_from, date_to, note) VALUES (?, 'leave', ?, ?, ?)").bind(me.id, from, to, note).run();
        await notify(d, await adminIds(d), "İzin talebi", `${me.name}: ${fDL(from)}${to !== from ? " – " + fDL(to) : ""}${note ? " · " + note : ""}`, true);
        return ok();
      }
      const s = await getSess(d, int(b.session_id));
      if (!s || !ownsSession(me, s) || isPast(s)) return fail("Gelecekteki derslerinden birini seçin");
      const sub = int(b.sub_id) ? await d.prepare("SELECT id, name FROM users WHERE id = ? AND role IN ('instructor','admin') AND active = 1").bind(int(b.sub_id)).first<{ id: number; name: string }>() : null;
      await d.prepare("INSERT INTO staff_requests (user_id, kind, session_id, sub_id, note) VALUES (?, 'sub', ?, ?, ?)").bind(me.id, s.id, sub?.id ?? null, note).run();
      await notify(d, await adminIds(d), "Yerine hoca talebi", `${me.name}: ${s.lesson} — ${fDL(s.date)} ${s.time}${sub ? " · Önerilen: " + sub.name : ""}${note ? " · " + note : ""}`, true);
      return ok();
    }
    case "reqList": {
      if (!me || me.role === "member") return fail("Yetkiniz yok", 403);
      const rows = await queryAll(d, `SELECT r.*, u.name AS user_name, su.name AS sub_name, cs.date, cs.time, lc.name AS lesson
        FROM staff_requests r JOIN users u ON u.id = r.user_id LEFT JOIN users su ON su.id = r.sub_id LEFT JOIN class_sessions cs ON cs.id = r.session_id LEFT JOIN lesson_categories lc ON lc.id = cs.lesson_id
        ${me.role === "admin" ? "" : "WHERE r.user_id = ?"} ORDER BY r.status = 'wait' DESC, r.id DESC LIMIT 100`, ...(me.role === "admin" ? [] : [me.id]));
      const instructors = await queryAll(d, "SELECT id, name FROM users WHERE role IN ('instructor','admin') AND active = 1 ORDER BY name");
      const t = todayTR();
      const mySessions = await queryAll(d, `SELECT cs.id, cs.date, cs.time, lc.name AS lesson FROM class_sessions cs JOIN lesson_categories lc ON lc.id = cs.lesson_id WHERE cs.instructor_id = ? AND cs.date BETWEEN ? AND ? ORDER BY cs.date, cs.time`, me.id, t, addDays(t, 30));
      return ok({ requests: rows, instructors, sessions: mySessions });
    }
    case "reqCancel": {
      if (!me) return fail("Giriş yapın", 401);
      await d.prepare("DELETE FROM staff_requests WHERE id = ? AND user_id = ? AND status = 'wait'").bind(int(b.id), me.id).run();
      return ok();
    }
    case "reqDecide": {
      if (me?.role !== "admin") return fail("Yetkiniz yok", 403);
      const r = await d.prepare("SELECT * FROM staff_requests WHERE id = ?").bind(int(b.id)).first<any>();
      if (!r || r.status !== "wait") return fail("Talep bulunamadı");
      const status = b.status === "ok" ? "ok" : "no", answer = str(b.answer, 600);
      const subId = int(b.sub_id) || r.sub_id;
      await d.prepare("UPDATE staff_requests SET status = ?, answer = ?, decided_by = ?, decided_at = ?, sub_id = ? WHERE id = ?").bind(status, answer || null, me.name, new Date().toISOString(), subId ?? null, r.id).run();
      let info = r.kind === "leave" ? `İzin: ${fDL(r.date_from)}${r.date_to !== r.date_from ? " – " + fDL(r.date_to) : ""}` : "Yerine hoca";
      if (status === "ok" && r.kind === "sub" && r.session_id && subId) {
        const s = await getSess(d, r.session_id);
        const sub = await d.prepare("SELECT id, name FROM users WHERE id = ?").bind(subId).first<{ id: number; name: string }>();
        if (s && sub && !isPast(s)) {
          await d.prepare("UPDATE class_sessions SET instructor_id = ? WHERE id = ?").bind(sub.id, s.id).run();
          info = `${s.lesson} — ${fDL(s.date)} ${s.time} dersine ${sub.name} girecek`;
          await notify(d, [sub.id], "Sana ders atandı", `${info} (${s.instructor} yerine).`, true);
          const P = await queryAll<{ user_id: number }>(d, "SELECT user_id FROM bookings WHERE session_id = ? AND status != 'cx'", s.id);
          if (P.length) await notify(d, P.map((p) => p.user_id), "Dersinin hocası değişti", `${s.lesson} — ${fDL(s.date)} ${s.time}: dersine ${sub.name} girecek.`, true);
        }
      }
      await notify(d, [r.user_id], status === "ok" ? "Talebin onaylandı" : "Talebin reddedildi", `${info}${answer ? " · " + answer : ""}`, true);
      return ok();
    }

    // ------------------------------ üye gelişim tablosu
    case "progData": {
      if (!me) return fail("Giriş yapın", 401);
      const uid = me.role === "member" ? me.id : int(b.userId);
      if (!(await canSeeProgress(d, me, uid))) return fail("Bu üyenin gelişim tablosunu göremezsiniz", 403);
      const m = await d.prepare("SELECT id, name, olcum_riza_at, olcum_riza_by FROM users WHERE id = ? AND role = 'member'").bind(uid).first<any>();
      if (!m) return fail("Üye bulunamadı");
      const s = await getSettings(d);
      const rows = m.olcum_riza_at ? (await queryAll<any>(d, "SELECT id, date, data, note, by_id, by_name, created_at FROM measurements WHERE user_id = ? ORDER BY date, id", uid)).map((r) => ({ ...r, data: JSON.parse(r.data || "{}") })) : [];
      const memberAdd = s.progress?.member_add === "1";
      return ok({ member: m, fields: progressFields(s), rows, canEdit: me.role !== "member" || memberAdd, memberAdd, intro: String(s.progress?.intro ?? "") });
    }
    case "progSave": {
      if (!me) return fail("Giriş yapın", 401);
      const uid = me.role === "member" ? me.id : int(b.userId);
      if (!(await canSeeProgress(d, me, uid))) return fail("Yetkiniz yok", 403);
      const s = await getSettings(d);
      if (me.role === "member" && s.progress?.member_add !== "1") return fail("Ölçümler stüdyo tarafından girilir");
      const m = await d.prepare("SELECT olcum_riza_at FROM users WHERE id = ? AND role = 'member'").bind(uid).first<{ olcum_riza_at: string | null }>();
      if (!m) return fail("Üye bulunamadı");
      if (!m.olcum_riza_at) return fail("Üyenin ölçüm verileri için açık rızası yok");
      const date = str(b.date, 10);
      if (!isDate(date)) return fail("Tarih seçin");
      const data: Record<string, number> = {};
      for (const f of progressFields(s)) {
        const raw = String(b.data?.[f.k] ?? "").replace(",", ".").trim();
        if (raw === "") continue;
        const v = Number(raw);
        if (!Number.isFinite(v) || Math.abs(v) > 100000) return fail(`${f.label} için geçerli bir sayı girin`);
        data[f.k] = v;
      }
      if (!Object.keys(data).length && !str(b.note, 500)) return fail("En az bir ölçüm girin");
      if (int(b.id)) {
        const row = await d.prepare("SELECT by_id FROM measurements WHERE id = ? AND user_id = ?").bind(int(b.id), uid).first<{ by_id: number }>();
        if (!row || (me.role === "member" && row.by_id !== me.id)) return fail("Kayıt bulunamadı");
        await d.prepare("UPDATE measurements SET date = ?, data = ?, note = ? WHERE id = ?").bind(date, JSON.stringify(data), str(b.note, 500) || null, int(b.id)).run();
      } else {
        await d.prepare("INSERT INTO measurements (user_id, date, data, note, by_id, by_name) VALUES (?, ?, ?, ?, ?, ?)").bind(uid, date, JSON.stringify(data), str(b.note, 500) || null, me.id, me.name).run();
        if (me.id !== uid) await notify(d, [uid], "Yeni ölçümün eklendi", `${fDL(date)} tarihli ölçümlerin gelişim tablona eklendi.`, false);
      }
      return ok();
    }
    case "progDel": {
      if (!me) return fail("Giriş yapın", 401);
      const row = await d.prepare("SELECT user_id, by_id FROM measurements WHERE id = ?").bind(int(b.id)).first<{ user_id: number; by_id: number }>();
      if (!row) return fail("Kayıt bulunamadı");
      const allowed = me.role === "admin" || (me.role === "instructor" && (await insSeesMember(d, me.id, row.user_id))) || (me.role === "member" && row.user_id === me.id && row.by_id === me.id);
      if (!allowed) return fail("Yetkiniz yok", 403);
      await d.prepare("DELETE FROM measurements WHERE id = ?").bind(int(b.id)).run();
      return ok();
    }
    case "progConsent": {
      if (!me || me.role !== "member") return fail("Yetkiniz yok", 403);
      if (b.on) {
        await d.prepare("UPDATE users SET olcum_riza_at = ?, olcum_riza_by = 'Üye (web sitesi)' WHERE id = ?").bind(new Date().toISOString(), me.id).run();
      } else {
        await d.batch([
          d.prepare("UPDATE users SET olcum_riza_at = NULL, olcum_riza_by = NULL WHERE id = ?").bind(me.id),
          d.prepare("DELETE FROM measurements WHERE user_id = ?").bind(me.id),
        ]);
        await notify(d, await adminIds(d), "Ölçüm rızası geri alındı", `${me.name} ölçüm verileri için verdiği açık rızayı geri aldı; ölçümleri silindi.`, false);
      }
      return ok();
    }
    case "progConsentAdmin": {
      if (me?.role !== "admin") return fail("Yetkiniz yok", 403);
      const uid = int(b.userId);
      if (b.on) await d.prepare("UPDATE users SET olcum_riza_at = ?, olcum_riza_by = ? WHERE id = ? AND role = 'member'").bind(new Date().toISOString(), `Stüdyoda yazılı olarak (${me.name})`, uid).run();
      else await d.batch([
        d.prepare("UPDATE users SET olcum_riza_at = NULL, olcum_riza_by = NULL WHERE id = ?").bind(uid),
        d.prepare("DELETE FROM measurements WHERE user_id = ?").bind(uid),
      ]);
      return ok();
    }
    case "progMembers": {
      if (!me || me.role === "member") return fail("Yetkiniz yok", 403);
      const rows = me.role === "admin"
        ? await queryAll(d, "SELECT id, name, olcum_riza_at FROM users WHERE role = 'member' AND active = 1 ORDER BY name")
        : await queryAll(d, `SELECT DISTINCT u.id, u.name, u.olcum_riza_at FROM users u JOIN bookings b ON b.user_id = u.id JOIN class_sessions cs ON cs.id = b.session_id WHERE cs.instructor_id = ? AND u.active = 1 ORDER BY u.name`, me.id);
      return ok({ members: rows });
    }

    default:
      return null;
  }
}
