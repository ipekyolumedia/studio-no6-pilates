import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import { copyFileSync, writeFileSync } from "node:fs";

// GitHub Pages için statik site: https://ipekyolumedia.github.io/studio-no6-pilates/
// Üyelik, randevu ve panel verileri Cloudflare Worker API'sinden (VITE_API_BASE) gelir.
const src = fileURLToPath(new URL("./src", import.meta.url));
const out = fileURLToPath(new URL("./web-dist", import.meta.url));

export default defineConfig({
  root: "web",
  base: "/studio-no6-pilates/",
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
    {
      name: "pages-404",
      closeBundle() {
        copyFileSync(fileURLToPath(new URL("./web/public-404.html", import.meta.url)), out + "/404.html");
        writeFileSync(out + "/.nojekyll", "");
      },
    },
  ],
});
