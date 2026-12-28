import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { path, media, fetchSite, api, Consents, Icon, Logo, Marquee, Modal, Msg, panelPath, siteHead, useMe, type SiteData, t } from "@/components/no6/ui";

export const Route = createFileRoute("/giris")({
  loader: () => fetchSite(),
  head: () => siteHead("Üye Girişi", "/giris"),
  validateSearch: (s: Record<string, unknown>): { r?: string; personel?: boolean } => ({ ...(typeof s.r === "string" ? { r: s.r } : {}), ...(s.personel ? { personel: true } : {}) }),
  component: Login,
});

type M = { t: "ok" | "err"; s: string } | null;

function Login() {
  const site = Route.useLoaderData() as SiteData;
  const s = site.settings as Record<string, any>;
  const { r, personel } = Route.useSearch();
  const { me, hasAdmin } = useMe();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [staffMode, setStaffMode] = useState<"login" | "apply" | "setup">("login");
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "" });
  const [kvkk, setKvkk] = useState(false);
  const [riza, setRiza] = useState(false);
  const [ayd, setAyd] = useState(false);
  const [contract, setContract] = useState(false);
  const [showContract, setShowContract] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<M>(null);
  const [smsg, setSmsg] = useState<M>(null);

  const go = (role: string) => {
    const target = r && r.startsWith("/") && !r.startsWith("//") ? r : panelPath(role);
    window.location.href = path(target);
  };

  const submitMember = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    const res = mode === "login" ? await api<{ role: string }>("login", { email: f.email, password: f.password }) : await api<{ role: string }>("register", { ...f, kvkk, aydinlatma: ayd, riza });
    setBusy(false);
    if (res.ok) go(res.role); else setMsg({ t: "err", s: res.error ?? "İşlem başarısız" });
  };

  const submitStaff = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setSmsg(null);
    let res: any;
    if (staffMode === "login") res = await api("login", { email: f.email, password: f.password, staff: true });
    else if (staffMode === "apply") res = await api("registerInstructor", { ...f, kvkk, aydinlatma: ayd, riza, contract });
    else res = await api("setupAdmin", { ...f, kvkk, aydinlatma: ayd, riza });
    setBusy(false);
    if (!res.ok) return setSmsg({ t: "err", s: res.error ?? "İşlem başarısız" });
    if (res.pending) { setSmsg({ t: "ok", s: "Başvurunuz alındı. Yönetici onayından sonra eğitmen girişi yapabilirsiniz." }); return; }
    go(res.role);
  };

  const field = (k: keyof typeof f, label: string, type = "text", auto?: string) => (
    <label>{label}<input className="n6-in" type={type} autoComplete={auto} required={k !== "phone"} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>
  );

  return (
    <div className="n6">
      <Marquee m={s.marquee} />
      <div className="n6-auth">
        <div className="side">
          <img src={media(s.hero?.image || "/assets/reformer.jpg")} alt="" />
          <Link to="/"><Logo /></Link>
          <div><span className="mono" style={{ color: "#efd2c2" }}>{t("gi_k")}</span><h2 className="disp" style={{ marginTop: 14 }}>{t("gi_title")}</h2><p style={{ color: "rgba(255,255,255,.7)", lineHeight: 1.6, maxWidth: 420 }}>{t("gi_text")}</p></div>
          <span className="mono" style={{ color: "rgba(255,255,255,.5)" }}>{t("gi_loc")}</span>
        </div>
        <div className="main">
          <Link to="/" className="n6-btn ghost" style={{ alignSelf: "flex-start" }}><Icon n="arrowl" s={16} />Ana sayfa</Link>
          <div className="logoc"><Logo w={220} /></div>
          {me ? (
            <div className="n6-msg ok">{me.name} olarak giriş yaptınız. <Link to={panelPath(me.role)} className="n6-link">Hesabınıza gidin</Link></div>
          ) : null}
          {!personel ? (<>
          <div className="n6-seg2" role="tablist">
            <button role="tab" aria-selected={mode === "login"} onClick={() => { setMode("login"); setMsg(null); }}>{t("gi_tab_login")}</button>
            <button role="tab" aria-selected={mode === "register"} onClick={() => { setMode("register"); setMsg(null); }}>{t("gi_tab_reg")}</button>
          </div>
          <form className="n6-form" onSubmit={submitMember}>
            {mode === "register" && field("name", "Ad Soyad", "text", "name")}
            {field("email", "E-posta", "email", "email")}
            {mode === "register" && field("phone", "Telefon", "tel", "tel")}
            {field("password", mode === "register" ? "Şifre (en az 8 karakter)" : "Şifre", "password", mode === "register" ? "new-password" : "current-password")}
            {mode === "register" && <Consents texts={s.texts} kvkk={kvkk} setKvkk={setKvkk} ayd={ayd} setAyd={setAyd} riza={riza} setRiza={setRiza} />}
            <Msg m={msg} />
            <button className="n6-submit" disabled={busy}><Icon n={mode === "login" ? "lock" : "user"} />{mode === "login" ? "Giriş Yap" : "Üye Ol"}</button>
          </form>

          </>) : (
          <div className="n6-staffbox open">
            <h3 className="n6-staffh">{t("gi_staff")}</h3>
            {(
              <form className="n6-form" style={{ marginTop: 16 }} onSubmit={submitStaff}>
                <div className="n6-row">
                  <button type="button" className={`n6-btn ${staffMode === "login" ? "" : "ghost"}`} onClick={() => setStaffMode("login")}>Giriş</button>
                  <button type="button" className={`n6-btn ${staffMode === "apply" ? "" : "ghost"}`} onClick={() => setStaffMode("apply")}>Eğitmen olarak kayıt ol</button>
                  {!hasAdmin && <button type="button" className={`n6-btn ${staffMode === "setup" ? "" : "ghost"}`} onClick={() => setStaffMode("setup")}>İlk yönetici hesabını oluştur</button>}
                </div>
                {staffMode !== "login" && field("name", "Ad Soyad", "text", "name")}
                {field("email", "E-posta", "email", "email")}
                {staffMode !== "login" && field("phone", "Telefon", "tel", "tel")}
                {field("password", "Şifre", "password", staffMode === "login" ? "current-password" : "new-password")}
                {staffMode !== "login" && <Consents texts={s.texts} kvkk={kvkk} setKvkk={setKvkk} ayd={ayd} setAyd={setAyd} riza={riza} setRiza={setRiza} />}
                {staffMode === "apply" && (
                  <label className="n6-chk"><input type="checkbox" checked={contract} onChange={(e) => setContract(e.target.checked)} /><span><button type="button" className="n6-link" onClick={() => setShowContract(true)}>Eğitmen Hizmet ve Gizlilik Sözleşmesi</button>'ni okudum, elektronik ortamda kabul ediyorum.</span></label>
                )}
                <Msg m={smsg} />
                <button className="n6-submit" disabled={busy}>{staffMode === "login" ? "Yönetici / Eğitmen Girişi" : staffMode === "apply" ? "Eğitmen Başvurusu Gönder" : "Yönetici Hesabı Oluştur"}</button>
              </form>
            )}
            <Link to="/giris" className="n6-link" style={{ display: "inline-block", marginTop: 14, fontSize: 13 }}>Üye girişine dön</Link>
          </div>
          )}
        </div>
      </div>
      {showContract && <Modal title="Eğitmen Hizmet ve Gizlilik Sözleşmesi" onClose={() => setShowContract(false)}>{s.texts?.contract}</Modal>}
    </div>
  );
}
