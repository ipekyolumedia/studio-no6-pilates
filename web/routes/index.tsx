import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { media, fetchSite, Chrome, Icon, t, waLink, type SiteData } from "@/components/no6/ui";
import { MapEmbed } from "@/components/no6/cookies";
import { OnlineQuick, Packages, ReviewsFlow, StudioFlow, WeekSchedule } from "@/components/no6/studio";

export const Route = createFileRoute("/")({
  loader: () => fetchSite(),
  component: Home,
});

/** Bölümler görünür olunca hafifçe belirsin (tek IntersectionObserver, ek kütüphane yok). */
function useReveal() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".n6-rv-in"));
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("on")); return; }
    const io = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("on"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
}

function Home() {
  const site = Route.useLoaderData() as SiteData;
  const s = site.settings as Record<string, any>;
  const c = s.contact as Record<string, string>;
  const sc = s.schedule as Record<string, string>;
  useReveal();
  return (
    <Chrome site={site} active="/">
      <section className="n6-hero2">
        <img className="bg" src={media(s.hero.bg || "/assets/studio/hero-bg.jpg")} alt="" fetchPriority="high" />
        <div className="wrap n6-hero2-grid solo">
          <div className="txt">
            <span className="n6-tag mono"><b />{c.hours}{t("home_tag") ? ` · ${t("home_tag")}` : ""}</span>
            <h1 className="n6-h1 disp">{s.hero.slogan}</h1>
            <p className="n6-lead">{s.hero.sub}</p>
            <div className="n6-ctas">
              {t("home_cta1") && <Link className="n6-cta-a" to="/biz-kimiz">{t("home_cta1")} <Icon n="arrow" /></Link>}
              {t("home_cta2") && <a className="n6-cta-b" href="#dersler"><Icon n="layers" />{t("home_cta2")}</a>}
              <a className="n6-cta-b" href="#online-form"><Icon n="video" />{t("oq_k")}</a>
            </div>
            <div className="n6-socials">
              {t("home_social") && <span className="mono">{t("home_social")}</span>}
              <a className="n6-soc" href={waLink(c.whatsapp, t("wa_default"))} target="_blank" rel="noopener" aria-label="WhatsApp"><Icon n="wa" /></a>
              <a className="n6-soc" href={c.instagram} target="_blank" rel="noopener" aria-label="Instagram"><Icon n="ig" /></a>
              <a className="n6-soc" href={c.maps} target="_blank" rel="noopener" aria-label="Konum"><Icon n="pin" /></a>
              <a className="n6-soc" href={`tel:+${c.whatsapp}`} aria-label="Telefon"><Icon n="phone" /></a>
            </div>
          </div>
        </div>
      </section>

      <section className="n6-sec n6-cream n6-duo" id="online">
        <div className="wrap n6-duo-g">
          <div className="n6-duo-oq"><OnlineQuick site={site} /></div>
          <ReviewsFlow site={site} embed />
        </div>
      </section>

      <StudioFlow site={site} />

      <section className="n6-sec" id="dersler">
        <div className="wrap n6-rv-in"><Packages site={site} /></div>
      </section>

      <section className="n6-sec n6-sched" id="program">
        {sc.bg && <img className="bg" src={media(sc.bg)} alt="" loading="lazy" />}
        <div className="wrap n6-rv-in">
          <div className="n6-sh">
            <div><span className="mono" style={{ color: "#efd2c2" }}>{t("pr_k")}</span><h2 className="disp">{sc.title || "Ders programı"}</h2>{sc.note && <p style={{ color: "rgba(255,255,255,.65)" }}>{sc.note}</p>}</div>
            <Link className="n6-trial" to="/randevu">{t("pr_btn")} <i><Icon n="arrow" s={16} /></i></Link>
          </div>
          <WeekSchedule rows={site.schedule as any[]} />
        </div>
      </section>

      <section className="n6-sec" id="iletisim" style={{ paddingTop: 70 }}>
        <div className="wrap n6-rv-in">
          <div className="n6-contact">
            <div className="n6-card">
              <div className="n6-li"><i><Icon n="pin" /></i><div><small>{t("ct_address")}</small><b><a href={c.maps} target="_blank" rel="noopener">{c.address}</a></b></div></div>
              <div className="n6-li"><i><Icon n="wa" /></i><div><small>{t("ct_wa")}</small><b><a href={waLink(c.whatsapp, t("wa_default"))} target="_blank" rel="noopener">{c.phone}</a></b></div></div>
              <div className="n6-li"><i><Icon n="ig" /></i><div><small>{t("ct_ig")}</small><b><a href={c.instagram} target="_blank" rel="noopener">@studiono6pilates</a></b></div></div>
              <div className="n6-li"><i><Icon n="clock" /></i><div><small>{t("ct_hours")}</small><b>{c.hours}</b></div></div>
            </div>
            <div className="n6-map">
              <MapEmbed title="Studio No:6 Pilates konum" src="https://maps.google.com/maps?q=39.832099,32.698612&z=16&output=embed" href={c.maps} />
              <a href={c.maps} target="_blank" rel="noopener"><Icon n="pin" s={18} />{t("ct_dir")}</a>
            </div>
          </div>
        </div>
      </section>
    </Chrome>
  );
}
