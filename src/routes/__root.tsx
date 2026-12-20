import { createRootRoute, HeadContent, Link, Outlet, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";
import no6Css from "../no6.css?url";

const TITLE = "Studio No:6 Pilates | İncek, Çankaya";
const DESC = "Reformer, Cadillac, mat ve fonksiyonel antrenman. İncek'te 250 m² butik pilates stüdyosu. Online randevu ve online dersler.";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: TITLE },
      { name: "description", content: DESC },
      { name: "theme-color", content: "#1f1a18" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "/assets/cover.jpg" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: no6Css },
      { rel: "icon", href: "/assets/favicon.svg" },
    ],
  }),
  shellComponent: Shell,
  component: () => <Outlet />,
  notFoundComponent: () => (
    <div className="n6" style={{ display: "grid", placeItems: "center", minHeight: "100vh", background: "#1f1a18", color: "#fff", textAlign: "center" }}>
      <div><h1 className="disp">Sayfa bulunamadı</h1><Link to="/" style={{ color: "#efd2c2" }}>Ana sayfaya dön</Link></div>
    </div>
  ),
});

function Shell({ children }: { children: ReactNode }) {
  return (
    <html lang="tr">
      <head><HeadContent /></head>
      <body style={{ margin: 0 }}>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
