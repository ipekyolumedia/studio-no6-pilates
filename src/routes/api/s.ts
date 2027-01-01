import { createFileRoute } from "@tanstack/react-router";
import {
  adminIds, clearCookie, createSession, preflight, withCors, currentUser, db, ensureSeed, getSettings, hashPassword, mailLayout,
  notify, publicData, queryAll, safeJson, sendMail, setSetting, studioEmail, timingSafeEqual, tokenFrom, type User,
} from "../../lib/studio/core.server";
import { bookingAction } from "../../lib/studio/booking.server";
import { extraAction, loginNotice } from "../../lib/studio/extra.server";
import { bindings } from "../../lib/bindings.server";

type Body = Record<string, any>;
const ok = (data: unknown = {}, headers?: HeadersInit) => Response.json({ ok: true, ...((data as object) ?? {}) }, { headers });
const fail = (msg: string, status = 400) => Response.json({ ok: false, error: msg }, { status });

const str = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const int = (v: unknown, fb = 0) => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : fb);
const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

const TABLES: Record<string, string[]> = {
  staff_categories: ["name", "sort"],
  staff: ["category_id", "name", "title", "bio", "photo", "certificates", "sort"],
  lesson_categories: ["name", "description", "image", "dur", "cap", "sort"],
  lessons: ["category_id", "name", "description", "image", "sort"],
  online_cards: ["title", "text", "image", "sort"],
  gallery: ["image", "caption", "sort"],
  reviews: ["author", "rating", "text", "date", "photo", "sort"],
  schedule: ["day", "time", "lesson", "instructor", "sort"],
  policies: ["slug", "title", "body", "footer", "sort"],
};
const SETTING_KEYS = ["marquee", "hero", "about", "online", "schedule", "contact", "google", "notify_email", "texts", "copy", "booking", "progress", "auth"];
const ROLE_TR: Record<string, string> = { member: "Üye", instructor: "Eğitmen", admin: "Yönetici" };
const STATUS_TR: Record<string, string> = { pending: "Onay bekliyor", approved: "Onaylandı", cancelled: "İptal edildi" };

export const Route = createFileRoute("/api/s")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => preflight(request),
      POST: async ({ request }) => withCors(request, await main(request)),
    },
  },
});

async function main(request: Request): Promise<Response> {
        let body: Body;
        try { body = (await request.json()) as Body; } catch { return fail("Geçersiz istek"); }
        const action = str(body.action, 40);
        const d = db();
        await ensureSeed(d);
        const me = await currentUser(d, request);
        try {
          return await handle(action, body, me, request, d);
        } catch (e) {
          console.error(e);
          return fail("Beklenmeyen bir hata oluştu", 500);
        }
}

async function handle(action: string, b: Body, me: User | null, req: Request, d: ReturnType<typeof db>): Promise<Response> {
  const needAdmin = () => (me?.role === "admin" ? null : fail("Yetkiniz yok", 403));

  switch (action) {
    // ---------------- auth ----------------
    case "me":
      return ok({ user: me, hasAdmin: (await adminIds(d)).length > 0 });

    case "register":
    case "registerInstructor":
    case "setupAdmin": {
      const name = str(b.name, 80), email = str(b.email, 120).toLowerCase(), phone = str(b.phone, 30), pw = String(b.password ?? "");
      if (!name || !emailOk(email)) return fail("Ad soyad ve geçerli bir e-posta girin");
      if (pw.length < 8) return fail("Şifre en az 8 karakter olmalı");
      if (!b.kvkk || !b.aydinlatma) return fail("Aydınlatma Metni'ni okuduğunuzu ve onayladığınızı işaretleyin");
      const s = await getSettings(d);
      let role = "member", active = 1, contractAt: string | null = null, contractText: string | null = null;
      if (action === "registerInstructor") {
        if (!b.contract) return fail("Eğitmen sözleşmesini onaylamanız gerekli");
        role = "instructor"; active = 0; contractAt = new Date().toISOString(); contractText = s.texts?.contract ?? "";
      }
      if (action === "setupAdmin") {
        if ((await adminIds(d)).length > 0) return fail("Yönetici hesabı zaten oluşturulmuş", 403);
        role = "admin";
      }
      const exists = await d.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
      if (exists) return fail("Bu e-posta ile kayıtlı bir hesap var");
      const { hash, salt } = await hashPassword(pw);
      const now = new Date().toISOString();
      const r = await d.prepare(
        `INSERT INTO users (email, pass, salt, name, phone, role, active, kvkk_at, aydinlatma_at, contract_at, contract_text, riza_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      ).bind(email, hash, salt, name, phone, role, active, now, now, contractAt, contractText, b.riza ? now : null).run();
      const id = Number(r.meta.last_row_id);
      if (role === "instructor") {
        await notify(d, await adminIds(d), "Yeni eğitmen başvurusu", `${name} (${email}) eğitmen olarak kayıt oldu ve sözleşmeyi onayladı. Hesabı Yönetim > Kullanıcılar bölümünden aktif edebilirsiniz.`);
        await sendMail(d, email, "Eğitmen başvurunuz alındı", mailLayout("Eğitmen başvurunuz alındı", [["Ad Soyad", name], ["Sözleşme onayı", new Date(now).toLocaleString("tr-TR")]], "Hesabınız yönetici onayından sonra aktif olacaktır."));
        return ok({ pending: true });
      }
      await sendMail(d, email, "Studio No:6 Pilates üyeliğiniz oluşturuldu", mailLayout("Hoş geldiniz", [["Ad Soyad", name], ["E-posta", email]], "Üyeliğiniz oluşturuldu. Artık web sitemizden randevu oluşturabilirsiniz."));
      const sess = await createSession(d, id);
      return ok({ role, token: sess.token }, { "Set-Cookie": sess.cookie });
    }

    case "login": {
      const email = str(b.email, 120).toLowerCase(), pw = String(b.password ?? "");
      const u = await d.prepare("SELECT id, pass, salt, role, active FROM users WHERE email = ?").bind(email)
        .first<{ id: number; pass: string; salt: string; role: string; active: number }>();
      if (!u) return fail("E-posta veya şifre hatalı");
      const { hash } = await hashPassword(pw, u.salt);
      if (!timingSafeEqual(hash, u.pass)) return fail("E-posta veya şifre hatalı");
      if (!u.active) return fail(u.role === "instructor" ? "Eğitmen hesabınız yönetici onayı bekliyor" : "Hesabınız pasif durumda");
      if (b.staff && u.role === "member") return fail("Bu giriş yönetici ve eğitmenler içindir; üye girişini kullanın");
      const sess = await createSession(d, u.id);
      await loginNotice(d, u.id, req, "E-posta ve şifre ile");
      return ok({ role: u.role, token: sess.token }, { "Set-Cookie": sess.cookie });
    }

    case "logout": {
      const t = tokenFrom(req);
      if (t) await d.prepare("DELETE FROM sessions WHERE token = ?").bind(t).run();
      return ok({}, { "Set-Cookie": clearCookie });
    }

    // ---------------- public forms ----------------
    case "onlineRequest": {
      const name = str(b.name, 80), email = str(b.email, 120), phone = str(b.phone, 30), message = str(b.message, 2000);
      if (!name || (!emailOk(email) && !phone)) return fail("Ad soyad ve e-posta ya da telefon girin");
      if (!b.kvkk || !b.aydinlatma) return fail("Aydınlatma Metni'ni okuduğunuzu ve onayladığınızı işaretleyin");
      await d.prepare("INSERT INTO online_requests (name, email, phone, message, riza) VALUES (?,?,?,?,?)").bind(name, email, phone, message, b.riza ? 1 : 0).run();
      const html = mailLayout("Yeni online ders talebi", [["Ad Soyad", name], ["E-posta", email], ["Telefon", phone], ["Mesaj", message], ["Aydınlatma Metni", "Okundu ve onaylandı"], ["Açık rıza", b.riza ? "Verildi" : "Verilmedi"]]);
      await sendMail(d, await studioEmail(d), "Yeni online ders talebi: " + name, html);
      if (emailOk(email)) await sendMail(d, email, "Online ders talebiniz alındı", mailLayout("Talebiniz alındı", [["Ad Soyad", name]], "Ekibimiz en kısa sürede program ve ücret bilgisiyle size dönüş yapacak."));
      await notify(d, await adminIds(d), "Yeni online ders talebi", `${name} · ${email || phone}`, false);
      return ok();
    }

    // ---------------- member ----------------
    case "book": {
      if (!me) return fail("Randevu için giriş yapmalısınız", 401);
      const lesson = str(b.lesson, 120), date = str(b.date, 10), time = str(b.time, 5), note = str(b.note, 1000);
      if (!lesson || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return fail("Ders, tarih ve saat seçin");
      if (new Date(`${date}T${time}:00+03:00`).getTime() < Date.now()) return fail("Geçmiş bir tarih seçilemez");
      if (!b.kvkk || !b.aydinlatma) return fail("Aydınlatma Metni'ni okuduğunuzu ve onayladığınızı işaretleyin");
      const r = await d.prepare("INSERT INTO appointments (user_id, lesson, date, time, note) VALUES (?,?,?,?,?)").bind(me.id, lesson, date, time, note).run();
      const rows: [string, string][] = [["Üye", me.name], ["E-posta", me.email], ["Telefon", me.phone ?? ""], ["Ders", lesson], ["Tarih", trDate(date)], ["Saat", time], ["Not", note], ["Kalan kullanım hakkı", String(me.credits)], ["KVKK / Aydınlatma", "Okundu ve onaylandı"]];
      await sendMail(d, await studioEmail(d), `Yeni randevu talebi: ${me.name} · ${trDate(date)} ${time}`, mailLayout("Yeni randevu talebi", rows));
      await sendMail(d, me.email, "Randevu talebiniz alındı", mailLayout("Randevu talebiniz alındı", rows.slice(3, 7), "Talebiniz stüdyomuza iletildi. Onaylandığında size bildirim gönderilecek."));
      await notify(d, await adminIds(d), "Yeni randevu talebi", `${me.name} · ${lesson} · ${trDate(date)} ${time}`, false);
      return ok({ id: Number(r.meta.last_row_id) });
    }

    case "myData": {
      if (!me) return fail("Giriş yapın", 401);
      const appointments = await queryAll(d, `SELECT a.*, u.name AS instructor_name FROM appointments a LEFT JOIN users u ON u.id = a.instructor_id WHERE a.user_id = ? ORDER BY a.date DESC, a.time DESC LIMIT 100`, me.id);
      const notifications = await queryAll(d, "SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 50", me.id);
      let extra: Record<string, unknown> = {};
      if (me.role === "instructor" || me.role === "admin") {
        extra.teaching = await queryAll(d, `SELECT a.*, u.name AS member_name, u.phone AS member_phone FROM appointments a JOIN users u ON u.id = a.user_id WHERE a.instructor_id = ? ORDER BY a.date DESC, a.time DESC LIMIT 200`, me.id);
      }
      if (me.role === "instructor" || me.online_access) {
        const s = await getSettings(d);
        extra.online = { settings: s.online, cards: await queryAll(d, "SELECT * FROM online_cards ORDER BY sort, id") };
      }
      return ok({ user: me, appointments, notifications, ...extra });
    }

    case "cancelMine": {
      if (!me) return fail("Giriş yapın", 401);
      const a = await d.prepare("SELECT * FROM appointments WHERE id = ? AND user_id = ?").bind(int(b.id), me.id).first<any>();
      if (!a || a.status === "cancelled") return fail("Randevu bulunamadı");
      await setApptStatus(d, a, "cancelled", a.instructor_id, `${me.name} randevusunu iptal etti`);
      return ok();
    }

    case "markRead": {
      if (!me) return fail("Giriş yapın", 401);
      await d.prepare("UPDATE notifications SET read = 1 WHERE user_id = ?").bind(me.id).run();
      return ok();
    }

    case "acceptContract": {
      if (!me || me.role !== "instructor") return fail("Yetkiniz yok", 403);
      if (!b.contract) return fail("Sözleşmeyi onaylamanız gerekli");
      const s = await getSettings(d);
      await d.prepare("UPDATE users SET contract_at = ?, contract_text = ? WHERE id = ?").bind(new Date().toISOString(), s.texts?.contract ?? "", me.id).run();
      await notify(d, await adminIds(d), "Eğitmen sözleşmesi onaylandı", `${me.name} eğitmen sözleşmesini onayladı.`, false);
      return ok();
    }

    case "contract": {
      if (!me) return fail("Giriş yapın", 401);
      const id = me.role === "admin" ? int(b.id) : me.id;
      const u = await d.prepare("SELECT id, name, email, phone, role, contract_at, contract_text, created_at FROM users WHERE id = ?").bind(id).first<any>();
      if (!u || !u.contract_at) return fail("Bu kullanıcı için sözleşme kaydı yok");
      return ok({ contract: u });
    }

    // ---------------- admin ----------------
    case "adminData": {
      const deny = needAdmin(); if (deny) return deny;
      const s = await getSettings(d);
      delete s.__greviews; delete s.__seeded; delete s.__mailq; delete s.__remind_at;
      const pub = await publicData();
      const users = await queryAll(d, "SELECT id, email, name, phone, role, active, credits, online_access, contract_at, created_at FROM users ORDER BY created_at DESC");
      const appointments = await queryAll(d, `SELECT a.*, u.name AS member_name, u.email AS member_email, u.phone AS member_phone, u.credits AS member_credits, i.name AS instructor_name
        FROM appointments a JOIN users u ON u.id = a.user_id LEFT JOIN users i ON i.id = a.instructor_id ORDER BY a.date DESC, a.time DESC LIMIT 300`);
      const requests = await queryAll(d, "SELECT * FROM online_requests ORDER BY id DESC LIMIT 200");
      const mails = await queryAll(d, "SELECT id, recipient, subject, status, created_at FROM mail_log ORDER BY id DESC LIMIT 60");
      return ok({ ...pub, settings: s, users, appointments, requests, mails, me: { id: me!.id, name: me!.name } });
    }

    case "saveSetting": {
      const deny = needAdmin(); if (deny) return deny;
      const key = str(b.key, 40);
      if (!SETTING_KEYS.includes(key) || typeof b.value !== "object" || !b.value) return fail("Geçersiz ayar");
      const clean: Record<string, string> = {};
      for (const [k, v] of Object.entries(b.value as object)) clean[k.slice(0, 40)] = String(v ?? "").slice(0, 20000);
      await setSetting(d, key, clean);
      if (key === "google") await d.prepare("DELETE FROM settings WHERE key='__greviews'").run();
      return ok();
    }

    case "saveRow": {
      const deny = needAdmin(); if (deny) return deny;
      const table = str(b.table, 40), cols = TABLES[table];
      if (!cols) return fail("Geçersiz tablo");
      const row = (b.row ?? {}) as Record<string, unknown>;
      const vals = cols.map((c) => {
        const v = row[c];
        if (c === "certificates") return JSON.stringify(Array.isArray(v) ? v.slice(0, 30).map((x: any) => ({ title: String(x?.title ?? "").slice(0, 200), image: String(x?.image ?? "").slice(0, 500) })) : safeJson(String(v ?? "[]"), []));
        if (c === "slug") return slugify(String(v ?? "") || String(row.title ?? "")) || `sayfa-${Date.now()}`;
        if (c === "footer") return v === "0" || v === 0 || v === false ? 0 : 1;
        if (c === "body" && table === "policies") return String(v ?? "").slice(0, 60000);
        if (c === "dur") return Math.min(240, Math.max(10, int(v, 50)));
        if (c === "cap") return Math.min(50, Math.max(1, int(v, 4)));
        if (c === "sort" || c === "rating" || c === "category_id") return v === "" || v == null ? (c === "category_id" ? null : 0) : int(v);
        return String(v ?? "").slice(0, 8000);
      });
      if (table === "policies") {
        const dup = await d.prepare("SELECT id FROM policies WHERE slug = ? AND id != ?").bind(vals[0], int(row.id)).first();
        if (dup) return fail("Bu bağlantı adı başka bir sayfada kullanılıyor");
      }
      if (row.id) {
        await d.prepare(`UPDATE ${table} SET ${cols.map((c) => `${c} = ?`).join(", ")}${table === "policies" ? ", updated_at = datetime('now')" : ""} WHERE id = ?`).bind(...vals, int(row.id)).run();
        return ok({ id: int(row.id) });
      }
      const r = await d.prepare(`INSERT INTO ${table} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`).bind(...vals).run();
      return ok({ id: Number(r.meta.last_row_id) });
    }

    case "deleteRow": {
      const deny = needAdmin(); if (deny) return deny;
      const table = str(b.table, 40);
      if (!TABLES[table]) return fail("Geçersiz tablo");
      await d.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(int(b.id)).run();
      if (table === "lesson_categories") await d.prepare("DELETE FROM lessons WHERE category_id = ?").bind(int(b.id)).run();
      return ok();
    }

    case "updateUser": {
      const deny = needAdmin(); if (deny) return deny;
      const id = int(b.id);
      const u = await d.prepare("SELECT * FROM users WHERE id = ?").bind(id).first<any>();
      if (!u) return fail("Kullanıcı bulunamadı");
      const role = ["member", "instructor", "admin"].includes(b.role) ? b.role : u.role;
      if (id === me!.id && role !== "admin") return fail("Kendi yönetici yetkinizi kaldıramazsınız");
      const active = b.active === undefined ? u.active : b.active ? 1 : 0;
      await d.prepare("UPDATE users SET name=?, phone=?, role=?, active=?, credits=?, online_access=? WHERE id=?")
        .bind(str(b.name, 80) || u.name, str(b.phone, 30), role, active, Math.max(0, int(b.credits, u.credits)), b.online_access ? 1 : 0, id).run();
      if (!u.active && active) await notify(d, [id], "Hesabınız aktif edildi", `${ROLE_TR[role]} hesabınız yönetici tarafından onaylandı. Giriş yapabilirsiniz.`);
      if (u.credits !== int(b.credits, u.credits)) await notify(d, [id], "Kullanım hakkınız güncellendi", `Güncel kullanım hakkınız: ${Math.max(0, int(b.credits))} ders.`, false);
      return ok();
    }

    case "createUser": {
      const deny = needAdmin(); if (deny) return deny;
      const name = str(b.name, 80), email = str(b.email, 120).toLowerCase(), pw = String(b.password ?? "");
      const role = ["member", "instructor", "admin"].includes(b.role) ? b.role : "member";
      if (!name || !emailOk(email) || pw.length < 8) return fail("Ad, geçerli e-posta ve en az 8 karakterli şifre girin");
      if (await d.prepare("SELECT id FROM users WHERE email = ?").bind(email).first()) return fail("Bu e-posta kayıtlı");
      const { hash, salt } = await hashPassword(pw);
      const s = await getSettings(d);
      await d.prepare("INSERT INTO users (email, pass, salt, name, phone, role, active, credits, contract_text) VALUES (?,?,?,?,?,?,1,?,?)")
        .bind(email, hash, salt, name, str(b.phone, 30), role, Math.max(0, int(b.credits)), role === "instructor" ? s.texts?.contract ?? "" : null).run();
      await sendMail(d, email, "Studio No:6 Pilates hesabınız oluşturuldu", mailLayout("Hesabınız oluşturuldu", [["Ad Soyad", name], ["Rol", ROLE_TR[role]], ["E-posta", email]],
        role === "instructor" ? "Giriş yaptıktan sonra eğitmen sözleşmesini onaylamanız istenecektir." : "Web sitemizden giriş yapabilirsiniz. Şifrenizi yöneticiden öğrenebilirsiniz."));
      return ok();
    }

    case "deleteUser": {
      const deny = needAdmin(); if (deny) return deny;
      const id = int(b.id);
      if (id === me!.id) return fail("Kendi hesabınızı silemezsiniz");
      await d.batch([
        d.prepare("DELETE FROM sessions WHERE user_id = ?").bind(id),
        d.prepare("DELETE FROM notifications WHERE user_id = ?").bind(id),
        d.prepare("UPDATE appointments SET instructor_id = NULL WHERE instructor_id = ?").bind(id),
        d.prepare("DELETE FROM appointments WHERE user_id = ?").bind(id),
        d.prepare("DELETE FROM bookings WHERE user_id = ?").bind(id),
        d.prepare("DELETE FROM member_packages WHERE user_id = ?").bind(id),
        d.prepare("DELETE FROM payments WHERE user_id = ?").bind(id),
        d.prepare("DELETE FROM member_notes WHERE user_id = ?").bind(id),
        d.prepare("DELETE FROM users WHERE id = ?").bind(id),
      ]);
      return ok();
    }

    case "updateAppt": {
      const deny = needAdmin(); if (deny) return deny;
      const a = await d.prepare("SELECT * FROM appointments WHERE id = ?").bind(int(b.id)).first<any>();
      if (!a) return fail("Randevu bulunamadı");
      const status = ["pending", "approved", "cancelled"].includes(b.status) ? b.status : a.status;
      const instructorId = b.instructor_id ? int(b.instructor_id) : null;
      await setApptStatus(d, a, status, instructorId, str(b.reason, 300) ? `Açıklama: ${str(b.reason, 300)}` : "");
      return ok();
    }

    case "broadcast": {
      const deny = needAdmin(); if (deny) return deny;
      const title = str(b.title, 120), text = str(b.body, 2000);
      if (!title) return fail("Başlık girin");
      let ids: number[] = [];
      if (b.target === "members") ids = (await queryAll<{ id: number }>(d, "SELECT id FROM users WHERE role='member' AND active=1")).map((r) => r.id);
      else if (b.target === "instructors") ids = (await queryAll<{ id: number }>(d, "SELECT id FROM users WHERE role='instructor' AND active=1")).map((r) => r.id);
      else if (b.target === "all") ids = (await queryAll<{ id: number }>(d, "SELECT id FROM users WHERE active=1")).map((r) => r.id);
      else if (b.target === "date") {
        ids = (await queryAll<{ user_id: number; instructor_id: number | null }>(d, "SELECT user_id, instructor_id FROM appointments WHERE date = ? AND status != 'cancelled'", str(b.date, 10)))
          .flatMap((r) => [r.user_id, r.instructor_id ?? 0]);
      } else ids = [int(b.target)];
      await notify(d, ids, title, text, !!b.email);
      return ok({ count: new Set(ids.filter(Boolean)).size });
    }

    case "mailSetup": {
      const deny = needAdmin(); if (deny) return deny;
      let row = await d.prepare("SELECT value FROM settings WHERE key = '__mailq'").first<{ value: string }>();
      let token = row ? JSON.parse(row.value) as string : "";
      if (!token || b.renew) {
        token = [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, "0")).join("");
        await setSetting(d, "__mailq", token);
      }
      const q = await d.prepare("SELECT COUNT(*) AS n FROM mail_log WHERE status = 'kuyrukta'").first<{ n: number }>();
      const last = await d.prepare("SELECT MAX(sent_at) AS t FROM mail_log WHERE status = 'gönderildi'").first<{ t: string | null }>();
      return ok({ token, queued: q?.n ?? 0, lastSent: last?.t ?? null, brevo: !!bindings().BREVO_API_KEY });
    }

    default: {
      const x = await extraAction(action, b, me, d, req);
      if (x) return x;
      const r = await bookingAction(action, b, me, d);
      if (r) return r;
      return fail("Bilinmeyen işlem", 404);
    }
  }
}

function slugify(s: string) {
  const map: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", Ç: "c", Ğ: "g", İ: "i", Ö: "o", Ş: "s", Ü: "u" };
  return s.replace(/[çğıöşüÇĞİÖŞÜ]/g, (c) => map[c]).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

function trDate(iso: string) {
  const [y, m, dd] = iso.split("-");
  return `${dd}.${m}.${y}`;
}

async function setApptStatus(d: ReturnType<typeof db>, a: any, status: string, instructorId: number | null, extra: string) {
  let charged = a.charged;
  if (status === "approved" && !a.charged) {
    const u = await d.prepare("SELECT credits FROM users WHERE id = ?").bind(a.user_id).first<{ credits: number }>();
    if (u && u.credits > 0) {
      await d.prepare("UPDATE users SET credits = credits - 1 WHERE id = ?").bind(a.user_id).run();
      charged = 1;
    }
  }
  if (status !== "approved" && a.charged) {
    await d.prepare("UPDATE users SET credits = credits + 1 WHERE id = ?").bind(a.user_id).run();
    charged = 0;
  }
  await d.prepare("UPDATE appointments SET status = ?, instructor_id = ?, charged = ? WHERE id = ?").bind(status, instructorId, charged, a.id).run();
  const when = `${trDate(a.date)} ${a.time}`;
  const info = `${a.lesson} · ${when}${extra ? `. ${extra}` : ""}`;
  const insChanged = instructorId && instructorId !== a.instructor_id;
  if (status !== a.status) {
    if (status === "cancelled") {
      await notify(d, [a.user_id], "Ders iptali", `Randevunuz iptal edildi: ${info}`);
      if (instructorId) await notify(d, [instructorId], "Ders iptali", `Size atanan ders iptal edildi: ${info}`);
      await notify(d, await adminIds(d), "Ders iptali", info, false);
    } else if (status === "approved") {
      await notify(d, [a.user_id], "Randevunuz onaylandı", info);
      if (instructorId) await notify(d, [instructorId], "Size yeni ders atandı", info);
    } else {
      await notify(d, [a.user_id], "Randevu durumu güncellendi", `${info} · Durum: ${STATUS_TR[status]}`);
    }
  } else if (insChanged) {
    await notify(d, [instructorId], "Size yeni ders atandı", info);
  }
}
