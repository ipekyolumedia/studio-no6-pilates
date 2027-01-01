import type { D1Database } from "@cloudflare/workers-types";
import { bindings } from "../bindings.server";
import { DEFAULT_SETTINGS, PUBLIC_KEYS, SEED_SQL } from "./defaults";

export type Role = "member" | "instructor" | "admin";
export type User = {
  id: number; email: string; name: string; phone: string | null; role: Role; active: number;
  credits: number; online_access: number; contract_at: string | null; created_at: string;
  pw_set?: number; google?: number; olcum_riza_at?: string | null;
};

export function db(): D1Database {
  const { DB } = bindings();
  if (!DB) throw new Error("Veritabanı bağlı değil");
  return DB;
}

// ---------- settings + seed ----------
export async function ensureSeed(d: D1Database) {
  const row = await d.prepare("SELECT value FROM settings WHERE key='__seeded'").first<{ value: string }>();
  if (row) return;
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
    await d.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)").bind(k, JSON.stringify(v)).run();
  }
  for (const sql of SEED_SQL) await d.prepare(sql).run();
  await d.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('__seeded', '1')").run();
}

export async function getSettings(d: D1Database): Promise<Record<string, any>> {
  const { results } = await d.prepare("SELECT key, value FROM settings").all<{ key: string; value: string }>();
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) out[k] = structuredClone(v);
  for (const r of results ?? []) {
    try {
      const parsed = JSON.parse(r.value);
      out[r.key] = typeof parsed === "object" && parsed && !Array.isArray(parsed) ? { ...(out[r.key] ?? {}), ...parsed } : parsed;
    } catch { /* ignore */ }
  }
  return out;
}

export async function setSetting(d: D1Database, key: string, value: unknown) {
  await d.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
    .bind(key, JSON.stringify(value)).run();
}

async function all<T = any>(d: D1Database, sql: string, ...args: unknown[]) {
  const { results } = await d.prepare(sql).bind(...args).all<T>();
  return results ?? [];
}
export { all as queryAll };

// ---------- google reviews (optional Places API) ----------
async function googleReviews(d: D1Database, s: Record<string, any>) {
  const key = bindings().GOOGLE_PLACES_API_KEY;
  const placeId = s.google?.place_id;
  if (!key || !placeId) return null;
  const cached = s.__greviews as { at: number; data: any } | undefined;
  if (cached && Date.now() - cached.at < 6 * 3600 * 1000) return cached.data;
  try {
    const r = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=tr`, {
      headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": "rating,userRatingCount,reviews,googleMapsUri" },
    });
    if (!r.ok) return cached?.data ?? null;
    const j: any = await r.json();
    const data = {
      rating: j.rating ?? null,
      count: j.userRatingCount ?? null,
      url: j.googleMapsUri ?? null,
      reviews: (j.reviews ?? []).map((v: any) => ({
        author: v.authorAttribution?.displayName ?? "Google kullanıcısı",
        photo: v.authorAttribution?.photoUri ?? null,
        rating: v.rating ?? 5,
        text: v.text?.text ?? v.originalText?.text ?? "",
        date: v.relativePublishTimeDescription ?? "",
      })),
    };
    await setSetting(d, "__greviews", { at: Date.now(), data });
    return data;
  } catch {
    return cached?.data ?? null;
  }
}

export async function publicData() {
  const d = db();
  await ensureSeed(d);
  const s = await getSettings(d);
  const settings: Record<string, any> = {};
  for (const k of PUBLIC_KEYS) settings[k] = s[k];
  const [staffCategories, staff, lessonCategories, lessons, onlineCards, gallery, reviews, schedule, google, policies] = await Promise.all([
    all(d, "SELECT * FROM staff_categories ORDER BY sort, id"),
    all(d, "SELECT * FROM staff ORDER BY sort, id"),
    all(d, "SELECT * FROM lesson_categories ORDER BY sort, id"),
    all(d, "SELECT * FROM lessons ORDER BY sort, id"),
    all(d, "SELECT * FROM online_cards ORDER BY sort, id"),
    all(d, "SELECT * FROM gallery ORDER BY sort, id"),
    all(d, "SELECT * FROM reviews ORDER BY sort, id"),
    all(d, "SELECT * FROM schedule ORDER BY sort, id"),
    googleReviews(d, s),
    all(d, "SELECT id, slug, title, body, footer, sort, updated_at FROM policies ORDER BY sort, id").catch(() => []),
  ]);
  return {
    settings,
    staffCategories,
    staff: staff.map((x: any) => ({ ...x, certificates: safeJson(x.certificates, []) })),
    lessonCategories, lessons, onlineCards, gallery, schedule, google, policies,
    reviews: reviews.map((x: any) => ({ ...x, images: safeJson<string[]>(x.images, []) })),
  };
}

export function safeJson<T>(v: unknown, fb: T): T {
  if (typeof v !== "string") return fb;
  try { return JSON.parse(v) as T; } catch { return fb; }
}

// ---------- passwords + sessions ----------
const enc = new TextEncoder();
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

export async function hashPassword(pw: string, saltHex?: string) {
  const salt = saltHex ?? hex(crypto.getRandomValues(new Uint8Array(16)));
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 100000 }, key, 256);
  return { hash: hex(bits), salt };
}

export function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

const COOKIE = "n6_session";
export async function createSession(d: D1Database, userId: number) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  const expires = Date.now() + 30 * 24 * 3600 * 1000;
  await d.prepare("INSERT INTO sessions (token, user_id, expires) VALUES (?, ?, ?)").bind(token, userId, expires).run();
  return { token, cookie: `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${30 * 24 * 3600}` };
}
export const clearCookie = `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

export function tokenFrom(req: Request) {
  const auth = req.headers.get("authorization") ?? "";
  const b = auth.match(/^Bearer ([a-f0-9]{64})$/);
  if (b) return b[1];
  const c = req.headers.get("cookie") ?? "";
  const m = c.match(new RegExp(`(?:^|; )${COOKIE}=([a-f0-9]{64})`));
  return m?.[1] ?? null;
}

export async function currentUser(d: D1Database, req: Request): Promise<User | null> {
  const t = tokenFrom(req);
  if (!t) return null;
  const u = await d.prepare(
    `SELECT u.id, u.email, u.name, u.phone, u.role, u.active, u.credits, u.online_access, u.contract_at, u.created_at, u.pw_set, (u.google_sub IS NOT NULL) AS google, u.olcum_riza_at
     FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires > ?`,
  ).bind(t, Date.now()).first<User>();
  if (!u || !u.active) return null;
  return u;
}

// ---------- email + notifications ----------
export function esc(s: unknown) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function mailLayout(title: string, rows: [string, string][] , intro = "") {
  const body = rows.map(([k, v]) => `<tr><td style="padding:8px 12px;color:#6f625c;width:160px;vertical-align:top">${esc(k)}</td><td style="padding:8px 12px;color:#1f1a18">${esc(v).replace(/\n/g, "<br>")}</td></tr>`).join("");
  return `<div style="font-family:Arial,sans-serif;background:#f6efe9;padding:24px"><div style="max-width:560px;margin:auto;background:#fff;border-radius:14px;overflow:hidden"><div style="background:#1f1a18;color:#efd2c2;padding:18px 22px;font-size:18px">Studio No:6 Pilates</div><div style="padding:22px"><h2 style="margin:0 0 10px;color:#1f1a18;font-size:20px">${esc(title)}</h2>${intro ? `<p style="color:#6f625c;line-height:1.6">${esc(intro)}</p>` : ""}<table style="width:100%;border-collapse:collapse;font-size:14px">${body}</table></div></div></div>`;
}

export async function sendMail(d: D1Database, to: string | null | undefined, subject: string, html: string) {
  if (!to) return false;
  const { BREVO_API_KEY, MAIL_FROM_EMAIL, MAIL_FROM_NAME } = bindings();
  // Brevo anahtarı yoksa e-posta kuyruğa yazılır; stüdyonun Google hesabındaki Apps Script kuyruğu düzenli gönderir.
  let status = "kuyrukta";
  if (BREVO_API_KEY) {
    try {
      const r = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          sender: { email: MAIL_FROM_EMAIL || "bilgi@ipekyolumedia.com", name: MAIL_FROM_NAME || "Studio No:6 Pilates" },
          to: [{ email: to }],
          subject,
          htmlContent: html,
        }),
      });
      status = r.ok ? "gönderildi" : `hata ${r.status}`;
    } catch {
      status = "hata";
    }
  }
  await d.prepare("INSERT INTO mail_log (recipient, subject, body, status, sent_at) VALUES (?, ?, ?, ?, ?)").bind(to, subject, html, status, status === "gönderildi" ? new Date().toISOString() : null).run();
  return status === "gönderildi";
}

export async function studioEmail(d: D1Database) {
  const s = await getSettings(d);
  return (s.notify_email?.email as string) || null;
}

export async function notify(d: D1Database, userIds: number[], title: string, body: string, email = true) {
  const ids = [...new Set(userIds.filter(Boolean))];
  for (const id of ids) {
    await d.prepare("INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)").bind(id, title, body).run();
    if (email) {
      const u = await d.prepare("SELECT email FROM users WHERE id = ?").bind(id).first<{ email: string }>();
      if (u) await sendMail(d, u.email, title, mailLayout(title, [["Bilgi", body]]));
    }
  }
}

export async function adminIds(d: D1Database) {
  return (await all<{ id: number }>(d, "SELECT id FROM users WHERE role='admin' AND active=1")).map((r) => r.id);
}

// ---------- CORS (site is served from GitHub Pages, API from this Worker) ----------
const ALLOWED_ORIGINS = ["https://ipekyolumedia.github.io", "https://www.studiono6pilates.com", "https://studiono6pilates.com", "http://www.studiono6pilates.com", "http://studiono6pilates.com"];
export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  const ok = ALLOWED_ORIGINS.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  if (!ok) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}
export function preflight(req: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(req) });
}
export function withCors(req: Request, res: Response) {
  const h = new Headers(res.headers);
  for (const [k, v] of Object.entries(corsHeaders(req))) h.set(k, v);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}
