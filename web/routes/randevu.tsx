import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { fetchSite, Chrome, Icon, siteHead, t, useMe, type SiteData } from "@/components/no6/ui";
import { DayAgenda, PkgCard } from "@/components/no6/booking";

type Search = { ders?: string; gun?: string; saat?: string };

export const Route = createFileRoute("/randevu")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    ders: typeof s.ders === "string" ? s.ders : undefined,
    gun: typeof s.gun === "string" ? s.gun : undefined,
    saat: typeof s.saat === "string" ? s.saat : undefined,
  }),
  loader: () => fetchSite(),
  head: () => siteHead("Randevu Al", "/randevu"),
  component: Booking,
});

function Booking() {
  const site = Route.useLoaderData() as SiteData;
  const q = Route.useSearch();
  const { me, loaded } = useMe();
  const [pkg, setPkg] = useState<any>(undefined);
  const onPkg = useCallback((p: any) => setPkg(p), []);
  const role = me?.role ?? null;
  return (
    <Chrome site={site} solid active="/randevu">
      <section className="n6-phero" style={{ paddingBottom: 40 }}>
        <div className="wrap bk-hero">
          <div>
            <span className="mono" style={{ color: "#efd2c2" }}>{t("bk_k")}</span>
            <h1 className="disp">{t("bk_title")}</h1>
            {t("bk_lead") && <p>{t("bk_lead")}</p>}
          </div>
          {loaded && (
            role === "member" ? (pkg !== undefined && <PkgCard pkg={pkg} compact />)
              : role ? (
                <div className="bk-side"><b>{me!.name}</b><p>Yer ayırma üye hesabıyla yapılır. Dersleri ve katılımcıları panelinden yönetebilirsin.</p><Link className="n6-btn" to={role === "admin" ? "/yonetim" : "/hesabim"}><Icon n="calendar" s={16} />Panele git</Link></div>
              ) : (
                <div className="bk-side"><b>Yerini ayırmak için giriş yap</b>{t("bk_guest") && <p>{t("bk_guest")}</p>}<div className="n6-row"><Link className="n6-submit" style={{ padding: "0 22px" }} to="/giris" search={{ r: "/randevu" }}><Icon n="user" />Giriş yap / Üye ol</Link></div></div>
              )
          )}
        </div>
      </section>
      <section className="n6-sec" style={{ paddingTop: 34 }}>
        <div className="wrap">
          {loaded ? <DayAgenda role={role} initialLesson={q.ders} initialDay={q.gun} initialTime={q.saat} onPkg={onPkg} /> : <div className="n6-panelbox">Yükleniyor</div>}
        </div>
      </section>
    </Chrome>
  );
}
