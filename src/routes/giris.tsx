import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { getSiteData } from "../lib/studio/site.functions";
import { api, Consents, Icon, Logo, Marquee, Modal, Msg, panelPath, siteHead, useMe, type SiteData } from "../components/no6/ui";

export const Route = createFileRoute("/giris")({
  loader: () => getSiteData(),
  head: () => siteHead("Üye Girişi", "/giris"),
  validateSearch: (s: Record<string, unknown>): { r?: string } => (typeof s.r === "string" ? { r: s.r } : {}),
  component: Login,
});

type M = { t: "ok" | "err"; s: string } | null;

function Login() {
  const site = Route.useLoaderData() as SiteData;
  const s = site.settings as Record<string, any>;
  const { r } = Route.useSearch();
  const { me, hasAdmin } = useMe();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [staffMode, setStaffMode] = useState<null | "login" | "apply" | "setup">(null);
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "" });
  const [kvkk, setKvkk] = useState(false);
  const [ayd, setAyd] = useState(false);
  const [contract, setContract] = useState(false);
  const [showContract, setShowContract] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<M>(null);
  const [smsg, setSmsg] = useState<M>(null);

  const go = (role: string) => {
    const target = r && r.startsWith("/") && !r.startsWith("//") ? r : panelPath(role);
    window.location.href = target;
  };

  const submitMember = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    const res = mode === "login" ? await api<{ role: string }>("login", { email: f.email, password: f.password }) : await api<{ role: string }>("register", { ...f, kvkk, aydinlatma: ayd });
    setBusy(false);
    if (res.ok) go(res.role); else setMsg({ t: "err", s: res.error ?? "İşlem başarısız" });
  };

  const submitStaff = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setSmsg(null);
    let res: any;
    if (staffMode === "login") res = await api("login", { email: f.email, password: f.password, staff: true });
    else if (staffMode === "apply") res = await api("registerInstructor", { ...f, kvkk, aydinlatma: ayd, contract });
    else res = await api("setupAdmin", { ...f, kvkk, aydinlatma: ayd });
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
          <img src={s.hero?.image || "/assets/reformer.jpg"} alt="" />
          <Link to="/"><Logo /></Link>
          <div><span className="mono" style={{ color: "#efd2c2" }}>Üyelik</span><h2 className="disp" style={{ marginTop: 14 }}>Yerini ayırt, ilerlemeni takip et.</h2><p style={{ color: "rgba(255,255,255,.7)", lineHeight: 1.6, maxWidth: 420 }}>Üye olduktan sonra web sitemizden randevu oluşturabilir, ders iptali ve değişikliklerinden anında haberdar olabilirsin.</p></div>
          <span className="mono" style={{ color: "rgba(255,255,255,.5)" }}>İncek · Çankaya / Ankara</span>
        </div>
        <div className="main">
          <Link to="/" className="n6-btn ghost" style={{ alignSelf: "flex-start" }}><Icon n="arrowl" s={16} />Ana sayfa</Link>
          <div className="logoc"><Logo w={220} /></div>
          {me ? (
            <div className="n6-msg ok">{me.name} olarak giriş yaptınız. <Link to={panelPath(me.role)} className="n6-link">Hesabınıza gidin</Link></div>
          ) : null}
          <div className="n6-seg2" role="tablist">
            <button role="tab" aria-selected={mode === "login"} onClick={() => { setMode("login"); setMsg(null); }}>Üye Girişi</button>
            <button role="tab" aria-selected={mode === "register"} onClick={() => { setMode("register"); setMsg(null); }}>Üye Ol</button>
          </div>
          <form className="n6-form" onSubmit={submitMember}>
            {mode === "register" && field("name", "Ad Soyad", "text", "name")}
            {field("email", "E-posta", "email", "email")}
            {mode === "register" && field("phone", "Telefon", "tel", "tel")}
            {field("password", mode === "register" ? "Şifre (en az 8 karakter)" : "Şifre", "password", mode === "register" ? "new-password" : "current-password")}
            {mode === "register" && <Consents texts={s.texts} kvkk={kvkk} setKvkk={setKvkk} ayd={ayd} setAyd={setAyd} />}
            <Msg m={msg} />
            <button className="n6-submit" disabled={busy}><Icon n={mode === "login" ? "lock" : "user"} />{mode === "login" ? "Giriş Yap" : "Üye Ol"}</button>
          </form>

          <div className="n6-staffbox">
            <button onClick={() => { setStaffMode(staffMode ? null : "login"); setSmsg(null); }}>Yönetici ve eğitmen girişi <Icon n="chev" s={16} /></button>
            {staffMode && (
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
                {staffMode !== "login" && <Consents texts={s.texts} kvkk={kvkk} setKvkk={setKvkk} ayd={ayd} setAyd={setAyd} />}
                {staffMode === "apply" && (
                  <label className="n6-chk"><input type="checkbox" checked={contract} onChange={(e) => setContract(e.target.checked)} /><span><button type="button" className="n6-link" onClick={() => setShowContract(true)}>Eğitmen Hizmet ve Gizlilik Sözleşmesi</button>'ni okudum, elektronik ortamda kabul ediyorum.</span></label>
                )}
                <Msg m={smsg} />
                <button className="n6-submit" disabled={busy}>{staffMode === "login" ? "Yönetici / Eğitmen Girişi" : staffMode === "apply" ? "Eğitmen Başvurusu Gönder" : "Yönetici Hesabı Oluştur"}</button>
              </form>
            )}
          </div>
        </div>
      </div>
      {showContract && <Modal title="Eğitmen Hizmet ve Gizlilik Sözleşmesi" onClose={() => setShowContract(false)}>{s.texts?.contract}</Modal>}
    </div>
  );
}
