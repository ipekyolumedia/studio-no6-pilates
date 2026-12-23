import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";

export const Route = createRootRoute({
  head: () => ({ meta: [{ charSet: "utf-8" }, { title: "Studio No:6 Pilates API" }, { name: "robots", content: "noindex" }] }),
  shellComponent: ({ children }: { children: ReactNode }) => (
    <html lang="tr"><head><HeadContent /></head><body>{children}<Scripts /></body></html>
  ),
  component: () => <Outlet />,
  notFoundComponent: () => <p>Bulunamadı</p>,
});
