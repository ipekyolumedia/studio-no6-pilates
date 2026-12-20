import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { getSiteData } from "../lib/studio/site.functions";
import { api, Chrome, Consents, Icon, Msg, Rail, RailArrows, siteHead, type SiteData } from "../components/no6/ui";

export const Route = createFileRoute("/online-dersler")({
  loader: () => getSiteData(),
  head: () => siteHead("Online Dersler", "/online-dersler"),
  component: Online,
});

function Online() {
  const site = Route.useLoaderData() as SiteData;
  const s = site.settings as Record<string, any>;
  const o = s.online as Record<string, string>;
  const [f, setF] = useState({ name: "", email: "", phone: "", message: "" });
  const [kvkk, setKvkk] = useState(false);
  const [ayd, setAyd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: "ok" | "err"; s: string } | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const r = await api("onlineRequest", { ...f, kvkk, aydinlatma: ayd });
    setBusy(false);
    if (r.ok) { setMsg({ t: "ok", s: "Talebiniz alındı. Ekibimiz en kısa sürede size dönüş yapacak." }); setF({ name: "", email: "", phone: "", message: "" }); setKvkk(false); setAyd(false); }
    else setMsg({ t: "err", s: r.error ?? "Gönderilemedi" });
  };
  const lines = String(o.details ?? "").split("\n").filter(Boolean);
  return (
    <Chrome site={site} solid active="/online-dersler">
      <section className="n6-phero" style={{ paddingBottom: 40 }}>
        <div className="wrap">
          <span className="mono" style={{ color: "#efd2c2" }}>Online dersler</span>
          <h1 className="disp">{o.title}</h1>
          <p>{o.intro}</p>
        </div>
      </section>
      <section className="n6-dark" style={{ paddingBottom: 60 }}>
        <div className="wrap">
          <div className="n6-sh" style={{ marginBottom: 20 }}><span className="mono" style={{ color: "rgba(255,255,255,.55)" }}>Kaydırarak keşfet</span><RailArrows id="o-rail" /></div>
          <Rail id="o-rail">
            {(site.onlineCards as any[]).map((c, i) => (
              <article className="n6-ocard" key={c.id}>
                {c.image && <img src={c.image} alt={c.title} loading="lazy" />}
                <span className="num mono">{String(i + 1).padStart(2, "0")}</span>
                <div className="c"><h3 className="disp">{c.title}</h3><p>{c.text}</p></div>
              </article>
            ))}
          </Rail>
        </div>
      </section>
      <section className="n6-sec">
        <div className="wrap n6-odet">
          <div>
            <span className="mono k">Nasıl işliyor</span>
            <h2 className="disp" style={{ fontSize: "clamp(30px,3.6vw,46px)", lineHeight: 1.05, margin: "12px 0 24px" }}>Online derslerimiz hakkında</h2>
            <ul>{lines.map((l, i) => (<li key={i}><Icon n="check" s={18} />{l}</li>))}</ul>
          </div>
          <form className="n6-panelbox n6-form" onSubmit={submit}>
            <h3 className="disp" style={{ margin: 0, fontSize: 26 }}>Bilgi al</h3>
            <label>Ad Soyad<input className="n6-in" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
            <div className="n6-two">
              <label>E-posta<input className="n6-in" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
              <label>Telefon<input className="n6-in" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
            </div>
            <label>Mesajınız<textarea className="n6-in" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder="Seviyeniz, hedefiniz, uygun olduğunuz saatler" /></label>
            <Consents texts={s.texts} kvkk={kvkk} setKvkk={setKvkk} ayd={ayd} setAyd={setAyd} />
            <Msg m={msg} />
            <button className="n6-submit" disabled={busy}><Icon n="mail" />{busy ? "Gönderiliyor" : "Talebimi Gönder"}</button>
          </form>
        </div>
      </section>
    </Chrome>
  );
}
