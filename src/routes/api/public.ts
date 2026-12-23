import { createFileRoute } from "@tanstack/react-router";
import { preflight, publicData, withCors } from "../../lib/studio/core.server";

export const Route = createFileRoute("/api/public")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => preflight(request),
      GET: async ({ request }) => {
        const data = await publicData();
        return withCors(request, Response.json(data, { headers: { "Cache-Control": "no-store" } }));
      },
    },
  },
});
