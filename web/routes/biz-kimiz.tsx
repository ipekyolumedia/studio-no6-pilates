import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { media, fetchSite, Chrome, Icon, Lightbox, Modal, siteHead, t, type SiteData } from "@/components/no6/ui";
import { Packages } from "@/components/no6/studio";

export const Route = createFileRoute("/biz-kimiz")({
  loader: () => fetchSite(),
  head: () => siteHead("Biz Kimiz", "/biz-kimiz"),
  component: About,
});

function About() {
  const site = Route.useLoaderData() as SiteData;
  const a = (site.settings as any).about as Record<string, string>;
  const cats = site.staffCategories as any[];
  const [tab, setTab] = useState<number | null>(cats[0]?.id ?? null);
  const [certsOf, setCertsOf] = useState<any>(null);
  const [lb, setLb] = useState<number | null>(null);
  const people = (site.staff as any[]).filter((p) => p.category_id === tab);
  return (
    <Chrome site={site} solid active="/biz-kimiz">
      <section className="n6-phero">
        <div className="wrap">
          <span className="mono" style={{ color: "#efd2c2" }}>{t("ab_k")}</span>
          <h1 className="disp">Studio No:<span className="six">6</span> Pilates</h1>
          {t("ab_lead") && <p>{t("ab_lead")}</p>}
          <div className="n6-tabsh" style={{ marginTop: 26 }}>
            {[["hakkimizda", t("ab_tab1")], ["misyon", t("ab_tab2")], ["kadromuz", t("ab_tab3")], ["derslerimiz", t("ab_tab4")]].filter(([, l]) => l).map(([h, l]) => (
              <a key={h} href={`#${h}`} className="n6-btn ghost" style={{ color: "#fff", borderColor: "rgba(255,255,255,.2)" }}>{l}</a>
            ))}
          </div>
        </div>
      </section>

      <section className="n6-sec" id="hakkimizda">
        <div className="wrap n6-about">
          <div><span className="mono k">{t("ab_about_k")}</span><h2 className="disp" style={{ fontSize: "clamp(32px,4vw,50px)", lineHeight: 1.05, margin: "12px 0 18px" }}>{t("ab_about_title")}</h2><p>{a.about}</p></div>
          {a.image && <img src={media(a.image)} alt="Studio No:6 Pilates" />}
        </div>
      </section>

      <section className="n6-sec tight n6-cream" id="misyon">
        <div className="wrap n6-mv">
          <div><span className="mono k">{t("ab_mis_k")}</span><h3 className="disp">{t("ab_mis_title")}</h3><p>{a.mission}</p></div>
          <div><span className="mono" style={{ color: "#efd2c2" }}>{t("ab_vis_k")}</span><h3 className="disp">{t("ab_vis_title")}</h3><p>{a.vision}</p></div>
        </div>
      </section>

      <section className="n6-sec" id="kadromuz">
        <div className="wrap">
          <div className="n6-sh"><div><span className="mono k">{t("ab_team_k")}</span><h2 className="disp">{t("ab_team_title")}</h2></div></div>
          {cats.length > 0 && (
            <div className="n6-tabsh" role="tablist">
              {cats.map((c) => (<button key={c.id} role="tab" aria-selected={tab === c.id} onClick={() => setTab(c.id)}>{c.name}</button>))}
            </div>
          )}
          {people.length ? (
            <div className="n6-staff">
              {people.map((p) => (
                <article className="n6-person" key={p.id}>
                  <div className="ph">{p.photo ? <img src={media(p.photo)} alt={p.name} loading="lazy" /> : <span className="ini six">{p.name?.[0] ?? "6"}</span>}</div>
                  <div className="b">
                    <span className="ttl">{p.title}</span>
                    <h3 className="disp">{p.name}</h3>
                    <p>{p.bio}</p>
                    {p.certificates?.length > 0 && (<button className="certs" onClick={() => setCertsOf(p)}><Icon n="doc" s={16} />Sertifikalar ({p.certificates.length})</button>)}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="n6-emptyc">{t("ab_team_empty")}</div>
          )}
        </div>
      </section>

      <section className="n6-sec n6-cream" id="derslerimiz">
        <div className="wrap">
          <div className="n6-sh"><div><span className="mono k">{t("ab_les_k")}</span><h2 className="disp">{t("ab_les_title")}</h2>{t("ab_les_note") && <p>{t("ab_les_note")}</p>}</div></div>
          <Packages site={site} title={false} />
        </div>
      </section>

      {certsOf && (
        <Modal title={`${certsOf.name} · Sertifikalar`} onClose={() => setCertsOf(null)}>
          <div className="n6-certs">
            {certsOf.certificates.map((c: any, i: number) => (
              <button key={i} onClick={() => setLb(i)}>{c.image ? <img src={media(c.image)} alt={c.title} /> : null}<span>{c.title}</span></button>
            ))}
          </div>
        </Modal>
      )}
      {certsOf && lb !== null && (
        <Lightbox free items={certsOf.certificates.filter((c: any) => c.image).map((c: any) => ({ image: c.image, caption: c.title }))} index={lb} onClose={() => setLb(null)} />
      )}
    </Chrome>
  );
}
