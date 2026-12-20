import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { getSiteData } from "../lib/studio/site.functions";
import { Chrome, Icon, Lightbox, Rail, RailArrows, waLink, type SiteData } from "../components/no6/ui";
import { DAYS, LessonsAccordion } from "../components/no6/blocks";

export const Route = createFileRoute("/")({
  loader: () => getSiteData(),
  head: () => ({ links: [{ rel: "canonical", href: "https://studio-no6-pilates.higgsfield.app/" }] }),
  component: Home,
});


function Home() {
  const site = Route.useLoaderData() as SiteData;
  const s = site.settings as Record<string, any>;
  const c = s.contact as Record<string, string>;
  return (
    <Chrome site={site} active="/">
      <section className="n6-hero">
        <div className="wrap n6-hero-grid">
          <div>
            <span className="n6-tag mono"><b />{c.hours} · İncek, Çankaya</span>
            <h1 className="n6-h1 disp">{s.hero.slogan}</h1>
            <p className="n6-lead">{s.hero.sub}</p>
            <div className="n6-ctas">
              <Link className="n6-cta-a" to="/biz-kimiz">Biz Kimiz <Icon n="arrow" /></Link>
              <Link className="n6-cta-b" to="/online-dersler"><Icon n="video" />Online Derslerimiz için Bilgi Al</Link>
            </div>
            <div className="n6-socials">
              <span className="mono">Bize ulaş</span>
              <a className="n6-soc" href={waLink(c.whatsapp, "Merhaba, bilgi almak istiyorum.")} target="_blank" rel="noopener" aria-label="WhatsApp"><Icon n="wa" /></a>
              <a className="n6-soc" href={c.instagram} target="_blank" rel="noopener" aria-label="Instagram"><Icon n="ig" /></a>
              <a className="n6-soc" href={c.maps} target="_blank" rel="noopener" aria-label="Konum"><Icon n="pin" /></a>
              <a className="n6-soc" href={`tel:+${c.whatsapp}`} aria-label="Telefon"><Icon n="phone" /></a>
            </div>
          </div>
          <div className="n6-stage">
            <div className="n6-photo"><img src={s.hero.image || "/assets/reformer.jpg"} alt="Studio No:6 Pilates stüdyo" /></div>
            <div className="n6-float n6-f1">
              <div className="mono" style={{ color: "#9a5c4b", marginBottom: 6 }}>Derslerimiz</div>
              {site.lessonCategories.slice(0, 4).map((x: any) => (
                <div className="row" key={x.id}><span>{x.name}</span><span className="n6-pill">{x.name.includes("Bireysel") ? "1:1" : "Grup"}</span></div>
              ))}
            </div>
            <div className="n6-float n6-f2"><span className="big six">250</span><span style={{ fontSize: 13, lineHeight: 1.35 }}>m² ferah,<br />aydınlık stüdyo</span></div>
            <a className="n6-float n6-f3" href={c.instagram} target="_blank" rel="noopener"><i><Icon n="ig" s={16} /></i>@studiono6pilates</a>
          </div>
        </div>
      </section>

      <Reviews site={site} />
      <Schedule site={site} />
      <Lessons site={site} />
      <Gallery site={site} />

      <section className="n6-sec" id="iletisim" style={{ paddingTop: 20 }}>
        <div className="wrap">
          <div className="n6-contact">
            <div className="n6-card">
              <div className="n6-li"><i><Icon n="pin" /></i><div><small>Adres</small><b><a href={c.maps} target="_blank" rel="noopener">{c.address}</a></b></div></div>
              <div className="n6-li"><i><Icon n="wa" /></i><div><small>WhatsApp ve telefon</small><b><a href={waLink(c.whatsapp, "Merhaba, bilgi almak istiyorum.")} target="_blank" rel="noopener">{c.phone}</a></b></div></div>
              <div className="n6-li"><i><Icon n="ig" /></i><div><small>Instagram</small><b><a href={c.instagram} target="_blank" rel="noopener">@studiono6pilates</a></b></div></div>
              <div className="n6-li"><i><Icon n="clock" /></i><div><small>Çalışma saatleri</small><b>{c.hours}</b></div></div>
            </div>
            <div className="n6-map">
              <iframe title="Studio No:6 Pilates konum" src="https://maps.google.com/maps?q=39.832099,32.698612&z=16&output=embed" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
              <a href={c.maps} target="_blank" rel="noopener"><Icon n="pin" s={18} />Yol tarifi al</a>
            </div>
          </div>
        </div>
      </section>
    </Chrome>
  );
}

function initials(n: string) {
  return n.split(/\s+/).map((x) => x[0]).slice(0, 2).join("").toUpperCase();
}

function Reviews({ site }: { site: SiteData }) {
  const c = (site.settings as any).contact as Record<string, string>;
  const g = site.google as null | { rating: number | null; count: number | null; url: string | null; reviews: any[] };
  const list = [...(g?.reviews ?? []), ...site.reviews.map((r: any) => ({ author: r.author, rating: r.rating, text: r.text, date: r.date, photo: null }))];
  const url = g?.url || c.google_reviews_url || c.maps;
  return (
    <section className="n6-sec n6-cream">
      <div className="wrap">
        <div className="n6-sh">
          <div>
            <span className="mono k">Google yorumları</span>
            <h2 className="disp">Üyelerimiz ne diyor?</h2>
            {g?.rating ? <p><span className="n6-gbadge"><Icon n="google" /> {g.rating.toFixed(1)} <span style={{ color: "#e0a43c" }}>★★★★★</span> <span style={{ color: "var(--muted)", fontWeight: 400 }}>{g.count} yorum</span></span></p> : null}
          </div>
          {list.length > 1 && <RailArrows id="rv-rail" />}
        </div>
        <Rail id="rv-rail">
          {list.map((r, i) => (
            <article className="n6-rv" key={i}>
              <div className="stars" aria-label={`${r.rating} yıldız`}>{"★".repeat(Math.max(1, Math.min(5, r.rating || 5)))}</div>
              <p>{r.text}</p>
              <div className="who"><i>{r.photo ? <img src={r.photo} alt="" referrerPolicy="no-referrer" /> : initials(r.author || "G")}</i><span><b>{r.author}</b><small>{r.date || "Google"}</small></span><span style={{ marginLeft: "auto" }}><Icon n="google" s={18} /></span></div>
            </article>
          ))}
          <div className="n6-gcta">
            <div><Icon n="google" s={28} /><h3 className="disp" style={{ marginTop: 14 }}>{list.length ? "Tüm yorumları Google'da okuyun" : "Yorumlarımızı Google'da okuyun"}</h3></div>
            <a href={url} target="_blank" rel="noopener">Google profilimiz <Icon n="arrow" s={18} /></a>
          </div>
        </Rail>
      </div>
    </section>
  );
}

function Schedule({ site }: { site: SiteData }) {
  const sc = (site.settings as any).schedule as Record<string, string>;
  const byDay = useMemo(() => DAYS.map((d) => ({ d, rows: site.schedule.filter((r: any) => r.day === d).sort((a: any, b: any) => String(a.time).localeCompare(String(b.time))) })), [site.schedule]);
  return (
    <section className="n6-sec n6-sched" id="program">
      {sc.bg && <img className="bg" src={sc.bg} alt="" />}
      <div className="wrap">
        <div className="n6-sh">
          <div><span className="mono" style={{ color: "#efd2c2" }}>Haftalık program</span><h2 className="disp">{sc.title || "Ders programı"}</h2>{sc.note && <p style={{ color: "rgba(255,255,255,.65)" }}>{sc.note}</p>}</div>
          <Link className="n6-trial" to="/randevu">Randevu Al <i><Icon n="arrow" s={16} /></i></Link>
        </div>
        <div className="n6-days">
          {byDay.map(({ d, rows }) => (
            <div className="n6-day" key={d}>
              <h4>{d}</h4>
              {rows.length ? rows.map((r: any) => (
                <div className="n6-slot" key={r.id}><b>{r.time}</b>{r.lesson}{r.instructor ? <><br /><small>{r.instructor}</small></> : null}</div>
              )) : <div className="empty">Ders yok</div>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Lessons({ site }: { site: SiteData }) {
  return (
    <section className="n6-sec" id="dersler">
      <div className="wrap">
        <div className="n6-sh">
          <div><span className="mono k">Derslerimiz</span><h2 className="disp">Bir derse dokun, alt başlıkları keşfet.</h2></div>
          <Link className="n6-btn ghost" to="/biz-kimiz" hash="derslerimiz">Tüm dersler <Icon n="arrow" s={16} /></Link>
        </div>
        <LessonsAccordion site={site} />
      </div>
    </section>
  );
}

function Gallery({ site }: { site: SiteData }) {
  const [idx, setIdx] = useState<number | null>(null);
  const items = site.gallery as { image: string; caption: string | null; id: number }[];
  if (!items.length) return null;
  return (
    <section className="n6-sec n6-dark" id="galeri">
      <div className="wrap">
        <div className="n6-sh">
          <div><span className="mono" style={{ color: "#efd2c2" }}>Stüdyomuzdan kareler</span><h2 className="disp">Aydınlık, sakin ve tam donanımlı.</h2></div>
          <RailArrows id="g-rail" />
        </div>
        <Rail id="g-rail">
          {items.map((g, i) => (
            <button className="n6-g916" key={g.id} onClick={() => setIdx(i)} aria-label={g.caption ?? "Görseli aç"}>
              <img src={g.image} alt={g.caption ?? "Stüdyo görseli"} loading="lazy" />
              {g.caption && <span>{g.caption}</span>}
            </button>
          ))}
        </Rail>
      </div>
      {idx !== null && <Lightbox items={items} index={idx} onClose={() => setIdx(null)} />}
    </section>
  );
}
