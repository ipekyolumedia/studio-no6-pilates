/**
 * Çerez onayı: ilk ziyarette alt bilgi çubuğu (Kabul et / Reddet aynı boyutta + Tercihleri düzenle),
 * kategori bazında düzenleme, alt bilgideki "Çerez ayarları" ile yeniden açma.
 * Zorunlu kayıtlar her zaman açık; harici içerik (Google Haritalar) yalnız izinle yüklenir.
 */
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Icon, t } from "./ui";

const KEY = "n6_consent";
const VERSION = 1;
export type Consent = { v: number; external: boolean; at: string };

export function getConsent(): Consent | null {
  try {
    const c = JSON.parse(window.localStorage.getItem(KEY) || "null") as Consent | null;
    if (!c || c.v !== VERSION) return null;
    // 12 ay sonra yeniden sorulur
    if (Date.now() - Date.parse(c.at) > 365 * 86400000) return null;
    return c;
  } catch { return null; }
}
export function saveConsent(external: boolean) {
  const c: Consent = { v: VERSION, external, at: new Date().toISOString() };
  try { window.localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* özel mod */ }
  window.dispatchEvent(new CustomEvent("n6-consent", { detail: c }));
}
export const openCookieSettings = () => window.dispatchEvent(new Event("n6-cookie-open"));

export function useConsent() {
  const [c, setC] = useState<Consent | null>(null);
  useEffect(() => {
    setC(getConsent());
    const on = (e: Event) => setC((e as CustomEvent).detail ?? getConsent());
    window.addEventListener("n6-consent", on);
    return () => window.removeEventListener("n6-consent", on);
  }, []);
  return c;
}

export function CookieBanner() {
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(false);
  const [ext, setExt] = useState(false);
  const [, force] = useState(0);
  useEffect(() => {
    const c = getConsent();
    if (!c) setOpen(true); else setExt(c.external);
    const reopen = () => { const cur = getConsent(); setExt(!!cur?.external); setEdit(true); setOpen(true); };
    const copy = () => force((n) => n + 1);
    window.addEventListener("n6-cookie-open", reopen);
    window.addEventListener("n6-copy", copy);
    return () => { window.removeEventListener("n6-cookie-open", reopen); window.removeEventListener("n6-copy", copy); };
  }, []);
  if (!open) return null;
  const done = (external: boolean) => { saveConsent(external); setExt(external); setOpen(false); setEdit(false); };
  return (
    <div className={`ck-wrap${edit ? " edit" : ""}`} role="dialog" aria-modal={edit} aria-labelledby="ck-title">
      <div className="ck-box">
        <div className="ck-head">
          <span className="ck-ic"><Icon n="info" s={18} /></span>
          <h2 id="ck-title">{t("ck_title")}</h2>
          {edit && getConsent() && <button className="ck-x" aria-label="Kapat" onClick={() => { setOpen(false); setEdit(false); }}><Icon n="x" s={16} /></button>}
        </div>
        <p className="ck-text">{t("ck_text")}</p>
        {edit && t("ck_abroad") && <p className="ck-abroad"><Icon n="pin" s={14} />{t("ck_abroad")}</p>}
        <p className="ck-links"><Link to="/politika/$slug" params={{ slug: "cerez-politikasi" }} onClick={() => setOpen(false)}>{t("ck_policy")}</Link><span>·</span><Link to="/politika/$slug" params={{ slug: "aydinlatma-metni" }} onClick={() => setOpen(false)}>Aydınlatma Metni</Link></p>
        {edit && (
          <div className="ck-cats">
            <label className="ck-cat on"><span><b>{t("ck_nec_t")}</b><small>{t("ck_nec_d")}</small></span><span className="ck-sw locked" aria-label="Her zaman açık"><i /></span><input type="checkbox" checked disabled hidden readOnly /></label>
            <label className={`ck-cat${ext ? " on" : ""}`}><span><b>{t("ck_ext_t")}</b><small>{t("ck_ext_d")}</small></span><span className={`ck-sw${ext ? " on" : ""}`}><i /></span><input type="checkbox" checked={ext} onChange={(e) => setExt(e.target.checked)} className="ck-hide" /></label>
            <div className="ck-cat off"><span><b>{t("ck_ana_t")}</b><small>{t("ck_ana_d")}</small></span><span className="ck-sw locked off"><i /></span></div>
          </div>
        )}
        <div className="ck-btns">
          <button className="ck-b" onClick={() => done(false)}>{t("ck_reject")}</button>
          <button className="ck-b" onClick={() => done(true)}>{t("ck_accept")}</button>
          {edit
            ? <button className="ck-b alt" onClick={() => done(ext)}>{t("ck_save")}</button>
            : <button className="ck-b alt" onClick={() => setEdit(true)}>{t("ck_edit")}</button>}
        </div>
      </div>
    </div>
  );
}

/** Google Haritalar: yalnız harici içerik izni varsa yüklenir. */
export function MapEmbed({ src, title, href }: { src: string; title: string; href: string }) {
  const c = useConsent();
  if (c?.external) return <iframe title={title} src={src} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />;
  return (
    <div className="ck-map">
      <Icon n="pin" s={30} />
      <p>{t("map_off")}</p>
      <div className="n6-row" style={{ justifyContent: "center" }}>
        <button className="n6-btn" onClick={() => saveConsent(true)}>{t("map_btn")}</button>
        <a className="n6-btn ghost" href={href} target="_blank" rel="noopener">Google Haritalar'da aç</a>
      </div>
    </div>
  );
}
