import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

// GitHub Pages için statik site: https://ipekyolumedia.github.io/studio-no6-pilates/
// Üyelik, randevu ve panel verileri Cloudflare Worker API'sinden (VITE_API_BASE) gelir.
const src = fileURLToPath(new URL("./src", import.meta.url));
const out = fileURLToPath(new URL("./web-dist", import.meta.url));
// public/CNAME varsa site kendi alan adında (ör. www.studiono6pilates.com) kökten yayınlanır.
const cnameFile = fileURLToPath(new URL("./public/CNAME", import.meta.url));
const domain = existsSync(cnameFile) ? readFileSync(cnameFile, "utf8").trim() : "";
const base = domain ? "/" : "/studio-no6-pilates/";
const siteUrl = domain ? `https://${domain}/` : "https://ipekyolumedia.github.io/studio-no6-pilates/";

export default defineConfig({
  root: "web",
  base,
  publicDir: fileURLToPath(new URL("./public", import.meta.url)),
  resolve: { alias: { "@": src } },
  define: {
    "import.meta.env.VITE_API_BASE": JSON.stringify(process.env.VITE_API_BASE ?? "https://studio-no6-api.berkakoglu.com"),
  },
  build: { outDir: out, emptyOutDir: true },
  plugins: [
    tanstackRouter({
      target: "react",
      routesDirectory: fileURLToPath(new URL("./web/routes", import.meta.url)),
      generatedRouteTree: fileURLToPath(new URL("./web/routeTree.gen.ts", import.meta.url)),
      autoCodeSplitting: true,
    }),
    react(),
    { name: "site-url", transformIndexHtml: (html: string) => html.replaceAll("https://ipekyolumedia.github.io/studio-no6-pilates/", siteUrl) },
    {
      name: "pages-404",
      closeBundle() {
        const page = readFileSync(fileURLToPath(new URL("./web/public-404.html", import.meta.url)), "utf8").replace('var base = "/studio-no6-pilates/";', `var base = "${base}";`);
        writeFileSync(out + "/404.html", page);
        writeFileSync(out + "/.nojekyll", "");
      },
    },
  ],
});
