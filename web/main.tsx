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

// Yeni sürüm yayınlanınca tarayıcıda kalan eski sayfa, silinmiş dosyaları istemeye çalışabilir.
// Böyle olursa sayfa bir kez, önbelleği atlayarak yenilenir.
function freshReload() {
  const key = "n6_fresh_reload";
  const last = Number(sessionStorage.getItem(key) || 0);
  if (Date.now() - last < 60_000) return false;
  sessionStorage.setItem(key, String(Date.now()));
  const u = new URL(window.location.href);
  u.searchParams.set("v", String(Date.now()));
  window.location.replace(u.toString());
  return true;
}
const isChunkError = (e: unknown) => /dynamically imported module|Importing a module script failed|error loading dynamically|Failed to fetch/i.test(String((e as any)?.message ?? e));
window.addEventListener("vite:preloadError", (ev) => { if (freshReload()) ev.preventDefault(); });
window.addEventListener("unhandledrejection", (ev) => { if (isChunkError(ev.reason)) freshReload(); });

const router = createRouter({
  routeTree,
  basepath: import.meta.env.BASE_URL.replace(/\/$/, "") || "/",
  scrollRestoration: true,
  defaultPreloadStaleTime: 0,
  defaultPendingMs: 400,
  defaultPendingComponent: () => (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#1f1a18", color: "#efd2c2", fontFamily: "Inter, sans-serif" }}>Yükleniyor…</div>
  ),
  defaultErrorComponent: ({ error }: { error: unknown }) => (isChunkError(error) && freshReload()) ? null : (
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
