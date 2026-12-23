import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import "@/no6.css";

// GitHub Pages 404.html yönlendirmesinden gelen derin linki geri yükle.
const saved = sessionStorage.getItem("n6_redirect");
if (saved) {
  sessionStorage.removeItem("n6_redirect");
  window.history.replaceState(null, "", saved);
}

const router = createRouter({
  routeTree,
  basepath: import.meta.env.BASE_URL.replace(/\/$/, "") || "/",
  scrollRestoration: true,
  defaultPreloadStaleTime: 0,
  defaultPendingMs: 400,
  defaultPendingComponent: () => (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#1f1a18", color: "#efd2c2", fontFamily: "Inter, sans-serif" }}>Yükleniyor…</div>
  ),
  defaultErrorComponent: () => (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#1f1a18", color: "#fff", fontFamily: "Inter, sans-serif", textAlign: "center", padding: 20 }}>
      <div><h1>Sayfa şu an yüklenemedi</h1><p>Lütfen bağlantınızı kontrol edip sayfayı yenileyin.</p><button onClick={() => window.location.reload()} style={{ padding: "12px 18px", borderRadius: 12, border: 0, background: "#b5715e", color: "#fff", fontWeight: 600 }}>Yenile</button></div>
    </div>
  ),
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

createRoot(document.getElementById("app")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
