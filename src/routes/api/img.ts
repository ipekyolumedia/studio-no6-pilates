import { createFileRoute } from "@tanstack/react-router";
import { db } from "../../lib/studio/core.server";

export const Route = createFileRoute("/api/img")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const k = new URL(request.url).searchParams.get("k") ?? "";
        if (!/^u\/[0-9a-f-]{36}\.(jpg|png|webp|gif|avif)$/.test(k)) return new Response("Not found", { status: 404 });
        const row = await db().prepare("SELECT type, data FROM media WHERE key = ?").bind(k).first<{ type: string; data: ArrayBuffer | number[] | Uint8Array }>();
        if (!row) return new Response("Not found", { status: 404 });
        const bytes = row.data instanceof Uint8Array ? row.data : new Uint8Array(row.data as ArrayBuffer);
        return new Response(bytes as unknown as BodyInit, { headers: { "Content-Type": row.type, "Cache-Control": "public, max-age=31536000, immutable" } });
      },
    },
  },
});
