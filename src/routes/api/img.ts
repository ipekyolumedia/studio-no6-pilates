import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../../lib/bindings.server";

export const Route = createFileRoute("/api/img")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const k = new URL(request.url).searchParams.get("k") ?? "";
        if (!/^u\/[0-9a-f-]{36}\.(jpg|png|webp|gif|avif)$/.test(k)) return new Response("Not found", { status: 404 });
        const obj = await bindings().STORAGE?.get(k);
        if (!obj) return new Response("Not found", { status: 404 });
        return new Response(obj.body as unknown as ReadableStream, {
          headers: { "Content-Type": obj.httpMetadata?.contentType ?? "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable" },
        });
      },
    },
  },
});
