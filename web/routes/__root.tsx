import { createRootRoute, Link, Outlet } from "@tanstack/react-router";
import { CookieBanner } from "@/components/no6/cookies";

export const Route = createRootRoute({
  component: () => (<><Outlet /><CookieBanner /></>),
  notFoundComponent: () => (
    <div className="n6" style={{ display: "grid", placeItems: "center", minHeight: "100vh", background: "#1f1a18", color: "#fff", textAlign: "center" }}>
      <div><h1 className="disp">Sayfa bulunamadı</h1><Link to="/" style={{ color: "#efd2c2" }}>Ana sayfaya dön</Link></div>
    </div>
  ),
});
