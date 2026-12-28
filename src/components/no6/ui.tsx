import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { publicData } from "../../lib/studio/core.server";
import { setCopy, t } from "../../lib/studio/copy";
export { t };


export type SiteData = Awaited<ReturnType<typeof publicData>>;
export type Me = { id: number; email: string; name: string; phone: string | null; role: "member" | "instructor" | "admin"; credits: number; online_access: number; contract_at: string | null } | null;

// API (Cloudflare Worker) ayrı bir adreste; site GitHub Pages'ten yayınlanır.
export const API: string = (import.meta.env.VITE_API_BASE as string | undefined) ?? "";
export const BASE: string = import.meta.env.BASE_URL || "/";
const TOKEN_KEY = "n6_token";
function getToken() {
  try { return typeof window !== "undefined" ? window.localStorage.getItem(TOKEN_KEY) : null; } catch { return null; }
}
function setToken(t: string | null) {
  try { if (t) window.localStorage.setItem(TOKEN_KEY, t); else window.localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
}
export function authHeader(): Record<string, string> {
  const t = getToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}
/** Uygulama içi yol (ör. "/giris") -> sitenin bulunduğu alt klasörle birlikte tam yol. */
export function path(p: string) {
  return BASE.replace(/\/$/, "") + p;
}
/** Görsel adresi: yüklenen görseller API'den, hazır görseller sitenin kendi klasöründen. */
export function media(u: string | null | undefined): string {
  if (!u) return "";
  if (u.startsWith("/api/")) return API + u;
  if (u.startsWith("/assets/")) return path(u);
  return u;
}

export async function api<T = any>(action: string, body: Record<string, unknown> = {}): Promise<T & { ok: boolean; error?: string }> {
  try {
    const r = await fetch(API + "/api/s", { method: "POST", headers: { "Content-Type": "application/json", ...authHeader() }, body: JSON.stringify({ action, ...body }) });
    const j = (await r.json()) as T & { ok: boolean; error?: string; token?: string };
    if (j.ok && j.token) setToken(j.token);
    if (action === "logout") setToken(null);
    if (r.status === 401 && action !== "login") setToken(null);
    return j;
  } catch {
    return { ok: false, error: "Bağlantı hatası, tekrar deneyin" } as T & { ok: boolean; error?: string };
  }
}

export type Policy = { id: number; slug: string; title: string; body: string; footer: number; sort: number; updated_at?: string };
let POLICIES: Policy[] = [];
export const getPolicies = () => POLICIES;

export async function fetchSite(): Promise<SiteData> {
  const r = await fetch(API + "/api/public");
  if (!r.ok) throw new Error("Site verisi alınamadı");
  const data = (await r.json()) as SiteData;
  setCopy((data.settings as any)?.copy);
  POLICIES = ((data as any).policies ?? []) as Policy[];
  if (typeof window !== "undefined") window.dispatchEvent(new Event("n6-copy"));
  return data;
}

export function useMe() {
  const [me, setMe] = useState<Me>(null);
  const [hasAdmin, setHasAdmin] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const reload = useCallback(async () => {
    const r = await api<{ user: Me; hasAdmin: boolean }>("me");
    setMe(r.ok ? r.user : null);
    setHasAdmin(r.ok ? r.hasAdmin : true);
    setLoaded(true);
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  return { me, loaded, hasAdmin, reload };
}

export const panelPath = (role?: string) => (role === "admin" ? "/yonetim" : "/hesabim");

export type IconName = "wa" | "ig" | "pin" | "arrow" | "arrowl" | "clock" | "phone" | "check" | "reformer" | "mat" | "bolt" | "user" | "calendar" | "x" | "menu" | "chev" | "star" | "users" | "bell" | "logout" | "plus" | "trash" | "upload" | "doc" | "mail" | "settings" | "image" | "layers" | "info" | "video" | "lock" | "heart" | "google" | "search" | "eye" | "edit" | "mailq";
export function Icon({ n, s = 20 }: { n: IconName; s?: number }) {
  const p = { width: s, height: s, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (n) {
    case "wa": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12.04 2C6.6 2 2.17 6.42 2.17 11.86c0 1.74.46 3.44 1.32 4.94L2.1 22l5.33-1.38a9.9 9.9 0 0 0 4.6 1.17h.01c5.44 0 9.87-4.42 9.87-9.86A9.85 9.85 0 0 0 12.04 2Zm0 18.1h-.01a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.16.82.85-3.08-.2-.32a8.2 8.2 0 0 1-1.26-4.33c0-4.53 3.7-8.22 8.26-8.22a8.2 8.2 0 0 1 8.25 8.23c0 4.53-3.7 8.23-8.25 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.7-.8-.22-.08-.39-.12-.55.13-.17.24-.64.8-.78.96-.14.17-.29.19-.54.06a6.7 6.7 0 0 1-3.36-2.93c-.25-.44.25-.41.72-1.35.08-.16.04-.3-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47a.9.9 0 0 0-.66.31c-.22.25-.86.85-.86 2.06s.88 2.38 1 2.55c.13.16 1.74 2.66 4.21 3.73 1.56.67 2.17.73 2.95.62.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.08.15-1.18-.06-.11-.23-.17-.48-.3Z"/></svg>);
    case "google": return (<svg width={s} height={s} viewBox="0 0 24 24" aria-hidden><path fill="#4285F4" d="M21.6 12.23c0-.7-.06-1.37-.18-2.02H12v3.83h5.38a4.6 4.6 0 0 1-2 3.02v2.5h3.24c1.9-1.75 2.98-4.32 2.98-7.33Z"/><path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.43l-3.24-2.5c-.9.6-2.04.95-3.38.95-2.6 0-4.8-1.75-5.59-4.11H3.07v2.58A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.41 13.91A6 6 0 0 1 6.1 12c0-.66.11-1.31.31-1.91V7.51H3.07A10 10 0 0 0 2 12c0 1.61.39 3.14 1.07 4.49l3.34-2.58Z"/><path fill="#EA4335" d="M12 5.98c1.47 0 2.79.5 3.83 1.5l2.87-2.87A9.6 9.6 0 0 0 12 2 10 10 0 0 0 3.07 7.51l3.34 2.58C7.2 7.73 9.4 5.98 12 5.98Z"/></svg>);
    case "ig": return (<svg {...p}><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r=".9" fill="currentColor" stroke="none"/></svg>);
    case "pin": return (<svg {...p}><path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.6"/></svg>);
    case "arrow": return (<svg {...p}><path d="M5 12h14M13 6l6 6-6 6"/></svg>);
    case "arrowl": return (<svg {...p}><path d="M19 12H5M11 6l-6 6 6 6"/></svg>);
    case "clock": return (<svg {...p}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>);
    case "phone": return (<svg {...p}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/></svg>);
    case "check": return (<svg {...p}><path d="m5 12.5 4.2 4.2L19 7"/></svg>);
    case "reformer": return (<svg {...p}><rect x="2.5" y="12" width="19" height="4" rx="1.2"/><path d="M5 16v3M19 16v3M7 12V9h5v3M17.5 12V6.5M15.5 6.5h4"/></svg>);
    case "mat": return (<svg {...p}><path d="M4 7h12a4 4 0 0 1 0 8H4z"/><path d="M4 7v8M4 19h16"/></svg>);
    case "bolt": return (<svg {...p}><path d="M13 2 4.5 13.5H11L10 22l9-12h-6.5L13 2Z"/></svg>);
    case "user": return (<svg {...p}><circle cx="12" cy="7.5" r="3.5"/><path d="M5 20.5c.8-3.8 3.6-6 7-6s6.2 2.2 7 6"/></svg>);
    case "users": return (<svg {...p}><circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.4 3-5.4 6-5.4s5.4 2 6 5.4M16 4.8a3.2 3.2 0 0 1 0 6.4M17.5 14.8c2 .6 3.2 2.4 3.5 5.2"/></svg>);
    case "calendar": return (<svg {...p}><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>);
    case "x": return (<svg {...p}><path d="m6 6 12 12M18 6 6 18"/></svg>);
    case "search": return (<svg {...p}><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>);
    case "eye": return (<svg {...p}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/></svg>);
    case "edit": return (<svg {...p}><path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4"/></svg>);
    case "mailq": return (<svg {...p}><rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>);
    case "menu": return (<svg {...p}><path d="M4 7h16M4 12h16M4 17h16"/></svg>);
    case "chev": return (<svg {...p}><path d="m9 6 6 6-6 6"/></svg>);
    case "star": return (<svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>);
    case "bell": return (<svg {...p}><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2.2 2.2 0 0 0 4 0"/></svg>);
    case "logout": return (<svg {...p}><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 8l-4 4 4 4M6 12h10"/></svg>);
    case "plus": return (<svg {...p}><path d="M12 5v14M5 12h14"/></svg>);
    case "trash": return (<svg {...p}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>);
    case "upload": return (<svg {...p}><path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>);
    case "doc": return (<svg {...p}><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>);
    case "mail": return (<svg {...p}><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>);
    case "settings": return (<svg {...p}><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.2 6.2l2.1 2.1M17.7 15.7l2.1 2.1M2.5 12h3M18.5 12h3M4.2 17.8l2.1-2.1M17.7 8.3l2.1-2.1"/></svg>);
    case "image": return (<svg {...p}><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m4 18 5-5 4 4 3-3 4 4"/></svg>);
    case "layers": return (<svg {...p}><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/></svg>);
    case "info": return (<svg {...p}><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>);
    case "video": return (<svg {...p}><rect x="3" y="6" width="13" height="12" rx="3"/><path d="m16 10.5 5-3v9l-5-3"/></svg>);
    case "lock": return (<svg {...p}><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>);
    case "heart": return (<svg {...p}><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20Z"/></svg>);
  }
}

export function Logo({ dark = false, w = 184 }: { dark?: boolean; w?: number }) {
  const ink = dark ? "#1f1a18" : "#ffffff";
  return (
    <span className="n6-logo" aria-label="Studio No:6 Pilates">
      <svg width={w} height={(w * 44) / 184} viewBox="0 0 184 44" aria-hidden>
        <path d="M78 33c-9 2-15-3-13-10 2-7 12-9 17-4 5 5 3 12-4 14Z" fill="#efd2c2" opacity=".55" />
        <path d="M94 35c-10 2-17-3-15-11 2-8 14-10 19-4 5 6 3 13-4 15Z" fill="#bcaea8" opacity=".55" />
        <path d="M108 32c-8 2-13-2-12-8 2-7 11-8 15-4 4 5 3 10-3 12Z" fill="#b5715e" opacity=".7" />
        <text x="0" y="27" fontFamily="Inter Tight, sans-serif" fontSize="12" letterSpacing="2.4" fill={ink}>STUDIO</text>
        <text x="72" y="18" fontFamily="Inter Tight, sans-serif" fontSize="7" letterSpacing=".5" fill={ink}>No</text>
        <text x="83" y="34" fontFamily="Bodoni Moda, Georgia, serif" fontSize="34" fill={ink}>6</text>
        <text x="112" y="27" fontFamily="Inter Tight, sans-serif" fontSize="12" letterSpacing="2.4" fill={ink}>PILATES</text>
      </svg>
    </span>
  );
}

export const waLink = (num: string, msg: string) => `https://wa.me/${num.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`;

export function Marquee({ m }: { m: { text?: string; bg?: string; color?: string } }) {
  const text = m?.text || "";
  if (!text) return null;
  return (
    <div className="n6-mq n6-noprint" style={{ background: m.bg || "#b5715e", color: m.color || "#fff" }} aria-label={text}>
      <div className="n6-mq-track" aria-hidden>
        {[0, 1, 2, 3].map((i) => (<span key={i}>{text}</span>))}
      </div>
    </div>
  );
}

const NAV = () => [
  { to: "/", label: t("nav_home") },
  { to: "/biz-kimiz", label: t("nav_about") },
  { to: "/online-dersler", label: t("nav_online") },
  { to: "/randevu", label: t("nav_booking") },
];

export function Header({ solid = false, active = "/" }: { solid?: boolean; active?: string }) {
  const { me } = useMe();
  const [open, setOpen] = useState(false);
  return (
    <header className={`n6-head n6-noprint${solid ? " solid" : ""}`}>
      <div className="wrap" style={{ position: "relative" }}>
        <Link to="/" aria-label="Ana sayfa"><Logo /></Link>
        <nav className="n6-nav">
          {NAV().map((n) => (<Link key={n.to} to={n.to} className={active === n.to ? "on" : ""}>{n.label}</Link>))}
        </nav>
        <div className="n6-hr">
          <Link className="n6-login" to={me ? panelPath(me.role) : "/giris"}><Icon n="user" s={18} /><span className="t">{me ? (me.role === "admin" ? "Yönetim" : t("btn_account")) : t("btn_login")}</span></Link>
          <Link className="n6-trial" to="/randevu">{t("btn_book")} <i><Icon n="arrow" s={16} /></i></Link>
          <button className="n6-burger" aria-label="Menü" onClick={() => setOpen(!open)}><Icon n={open ? "x" : "menu"} /></button>
        </div>
        <div className={`n6-mnav${open ? " open" : ""}`}>
          {NAV().map((n) => (<Link key={n.to} to={n.to} onClick={() => setOpen(false)}>{n.label}</Link>))}
          <Link to={me ? panelPath(me.role) : "/giris"} onClick={() => setOpen(false)}>{me ? t("btn_account") : t("foot_login")}</Link>
        </div>
      </div>
    </header>
  );
}

export function Footer({ c }: { c: Record<string, string> }) {
  return (
    <footer className="n6-foot n6-noprint">
      <div className="wrap">
        <div className="top">
          <div>
            <Logo />
            <p style={{ maxWidth: 380, lineHeight: 1.6, marginTop: 16 }}>{c.address}<br />{c.hours}</p>
            <nav className="pol">
              {POLICIES.filter((p) => p.footer).map((p) => <Link key={p.id} to="/politika/$slug" params={{ slug: p.slug }}>{p.title}</Link>)}
              <button type="button" onClick={() => window.dispatchEvent(new Event("n6-cookie-open"))}>{t("ck_foot")}</button>
              <Link to="/giris" search={{ personel: true }} className="staff">{t("foot_staff")}</Link>
            </nav>
            <nav>
              <Link to="/biz-kimiz">{t("nav_about")}</Link><Link to="/online-dersler">{t("nav_online")}</Link><Link to="/randevu">{t("btn_book")}</Link><Link to="/giris">{t("foot_login")}</Link>
            </nav>
          </div>
          <div className="big disp">Studio No:<span className="six">6</span></div>
        </div>
        <div className="bot">
          <span>© {new Date().getFullYear()} Studio No:6 Pilates</span>
          <span>By <a href="https://www.ipekyolumedia.com" target="_blank" rel="noopener">İpekyolu Media</a></span>
        </div>
      </div>
    </footer>
  );
}

export function Dock({ c }: { c: Record<string, string> }) {
  return (
    <div className="n6-dock n6-noprint">
      <a className="w" href={waLink(c.whatsapp, t("wa_default"))} target="_blank" rel="noopener" aria-label="WhatsApp"><Icon n="wa" s={26} /></a>
      <a className="i" href={c.instagram} target="_blank" rel="noopener" aria-label="Instagram"><Icon n="ig" s={24} /></a>
      <a className="m" href={c.maps} target="_blank" rel="noopener" aria-label="Konum"><Icon n="pin" s={24} /></a>
    </div>
  );
}

export function Chrome({ site, children, solid, active, dock = true }: { site: SiteData; children: ReactNode; solid?: boolean; active?: string; dock?: boolean }) {
  const s = site.settings as Record<string, any>;
  return (
    <div className="n6">
      <Marquee m={s.marquee} />
      <Header solid={solid} active={active} />
      {children}
      <Footer c={s.contact} />
      {dock && <Dock c={s.contact} />}
    </div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="n6-modal" role="dialog" aria-modal="true" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()}>
        <header><span>{title}</span><button aria-label="Kapat" onClick={onClose}><Icon n="x" s={18} /></button></header>
        <div className="body">{children}</div>
      </div>
    </div>
  );
}

export function Lightbox({ items, index, onClose, free = false, natural = false }: { items: { image: string; caption?: string | null }[]; index: number; onClose: () => void; free?: boolean; natural?: boolean }) {
  const [i, setI] = useState(index);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setI((x) => (x + 1) % items.length);
      if (e.key === "ArrowLeft") setI((x) => (x - 1 + items.length) % items.length);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [items.length, onClose]);
  const it = items[i];
  if (!it) return null;
  return (
    <div className={`n6-lb${free ? " free" : ""}${natural ? " nat" : ""}`} onClick={onClose} role="dialog" aria-modal="true">
      <img src={media(it.image)} alt={it.caption ?? ""} onClick={(e) => e.stopPropagation()} />
      {it.caption && <div className="cap">{it.caption}</div>}
      <button className="x" aria-label="Kapat" onClick={onClose}><Icon n="x" /></button>
      {items.length > 1 && (<>
        <button className="p" aria-label="Önceki" onClick={(e) => { e.stopPropagation(); setI((i - 1 + items.length) % items.length); }}><Icon n="arrowl" /></button>
        <button className="n" aria-label="Sonraki" onClick={(e) => { e.stopPropagation(); setI((i + 1) % items.length); }}><Icon n="arrow" /></button>
      </>)}
    </div>
  );
}

/**
 * Onay kutuları: 1) Aydınlatma Metni'ni okudum (zorunlu), 2) Aydınlatma Metni'ni onaylıyorum (zorunlu),
 * 3) KVKK Açık Rıza Metni kapsamında açık rıza (isteğe bağlı). "ayd" = okudum, "kvkk" = onaylıyorum, "riza" = açık rıza.
 */
type Slug = "acik-riza-metni" | "aydinlatma-metni";
export function Consents({ texts, kvkk, setKvkk, ayd, setAyd, riza, setRiza }: { texts: Record<string, string>; kvkk: boolean; setKvkk: (v: boolean) => void; ayd: boolean; setAyd: (v: boolean) => void; riza?: boolean; setRiza?: (v: boolean) => void }) {
  const [show, setShow] = useState<null | Slug>(null);
  const pol = (slug: string) => POLICIES.find((p) => p.slug === slug);
  const title = (slug: Slug) => pol(slug)?.title ?? (slug === "acik-riza-metni" ? "KVKK Açık Rıza Metni" : "Aydınlatma Metni");
  const body = (slug: Slug) => pol(slug)?.body ?? texts?.[slug === "acik-riza-metni" ? "kvkk" : "aydinlatma"] ?? "";
  const withLinks = (txt: string) => txt.split(/(\{aydinlatma\}|\{acikriza\})/).map((x, i) =>
    x === "{aydinlatma}" ? <button key={i} type="button" className="n6-link" onClick={() => setShow("aydinlatma-metni")}>{title("aydinlatma-metni")}</button>
      : x === "{acikriza}" ? <button key={i} type="button" className="n6-link" onClick={() => setShow("acik-riza-metni")}>{title("acik-riza-metni")}</button>
        : <span key={i}>{x}</span>);
  return (
    <>
      <label className="n6-chk"><input type="checkbox" checked={ayd} onChange={(e) => { setAyd(e.target.checked); if (!e.target.checked) setKvkk(false); }} /><span>{withLinks(t("cs_read"))}</span></label>
      <label className={`n6-chk${ayd ? "" : " dim"}`}><input type="checkbox" checked={kvkk} disabled={!ayd} onChange={(e) => setKvkk(e.target.checked)} /><span>{withLinks(t("cs_ok"))}{!ayd && <small className="n6-chk-hint"> Önce metni okuduğunuzu işaretleyin.</small>}</span></label>
      {setRiza && <label className="n6-chk opt"><input type="checkbox" checked={!!riza} onChange={(e) => setRiza(e.target.checked)} /><span>{withLinks(t("cs_riza"))}</span></label>}
      {show && (<Modal title={title(show)} onClose={() => setShow(null)}>{body(show)}</Modal>)}
    </>
  );
}

export function Msg({ m }: { m: { t: "ok" | "err"; s: string } | null }) {
  if (!m) return null;
  return <div className={`n6-msg ${m.t}`} role="status">{m.s}</div>;
}

export function scrollRail(id: string, dir: 1 | -1) {
  const el = document.getElementById(id);
  if (el) el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.85, 760), behavior: "smooth" });
}

export function Rail({ id, children }: { id: string; children: ReactNode }) {
  return <div className="n6-rail" id={id}>{children}</div>;
}

export function RailArrows({ id }: { id: string }) {
  return (
    <div className="n6-arrows">
      <button aria-label="Geri" onClick={() => scrollRail(id, -1)}><Icon n="arrowl" /></button>
      <button aria-label="İleri" onClick={() => scrollRail(id, 1)}><Icon n="arrow" /></button>
    </div>
  );
}

export function siteHead(title: string, p: string) {
  return {
    meta: [{ title: `${title} | Studio No:6 Pilates` }],
    links: [{ rel: "canonical", href: `https://ipekyolumedia.github.io/studio-no6-pilates${p}` }],
  };
}
