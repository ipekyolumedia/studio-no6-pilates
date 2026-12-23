import { createFileRoute } from "@tanstack/react-router";

const SITE = "https://ipekyolumedia.github.io/studio-no6-pilates/";

// Bu Worker yalnızca API'yi sunar; site GitHub Pages'te yayında.
export const Route = createFileRoute("/")({
  server: { handlers: { GET: async () => Response.redirect(SITE, 302) } },
});
