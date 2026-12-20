import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// SSR bundle runs as a Cloudflare Worker: bundle every npm dependency,
// keep the workerd built-in `cloudflare:*` modules external.
export default defineConfig({
  ssr: { noExternal: true, external: ["cloudflare:workers"] },
  build: { rollupOptions: { external: [/^cloudflare:/] } },
  plugins: [tanstackStart({ server: { entry: "server" } }), react()],
});
