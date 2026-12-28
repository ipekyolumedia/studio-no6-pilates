import { createFileRoute, Link } from "@tanstack/react-router";
import { fetchSite, Chrome, Icon, siteHead, type SiteData } from "@/components/no6/ui";
import { openCookieSettings } from "@/components/no6/cookies";

export const Route = createFileRoute("/politika/$slug")({
  loader: () => fetchSite(),
  head: () => siteHead("Politikalar", "/politika"),
  component: PolicyPage,
});

function PolicyPage() {
  const site = Route.useLoaderData() as SiteData;
  const { slug } = Route.useParams();
  const list = ((site as any).policies ?? []) as { id: number; slug: string; title: string; body: string; updated_at?: string }[];
  const p = list.find((x) => x.slug === slug);
  return (
    <Chrome site={site} solid>
      <section className="n6-phero" style={{ paddingBottom: 36 }}>
        <div className="wrap">
          <span className="mono" style={{ color: "#efd2c2" }}>Politikalar</span>
          <h1 className="disp">{p?.title ?? "Sayfa bulunamadı"}</h1>
          {p?.updated_at && <p>Son güncelleme: {new Date(p.updated_at.replace(" ", "T") + "Z").toLocaleDateString("tr-TR")}</p>}
        </div>
      </section>
      <section className="n6-sec" style={{ paddingTop: 36 }}>
        <div className="wrap pol-wrap">
          <aside className="pol-nav" aria-label="Politika sayfaları">
            {list.map((x) => <Link key={x.id} to="/politika/$slug" params={{ slug: x.slug }} className={x.slug === slug ? "on" : ""}>{x.title}</Link>)}
            <button type="button" onClick={openCookieSettings}><Icon n="settings" s={15} />Çerez ayarları</button>
          </aside>
          <article className="pol-body">
            {p ? p.body : <p>Aradığınız sayfa kaldırılmış olabilir. <Link to="/" className="n6-link">Ana sayfaya dönün</Link>.</p>}
          </article>
        </div>
      </section>
    </Chrome>
  );
}
