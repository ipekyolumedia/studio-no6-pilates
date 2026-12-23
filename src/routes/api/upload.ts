import { createFileRoute } from "@tanstack/react-router";
import { currentUser, db, preflight, withCors } from "../../lib/studio/core.server";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif" };
const MAX = 1_800_000; // D1 satır sınırı 2 MB; görseller tarayıcıda küçültülerek gönderilir.

export const Route = createFileRoute("/api/upload")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => preflight(request),
      POST: async ({ request }) => withCors(request, await handle(request)),
    },
  },
});

async function handle(request: Request): Promise<Response> {
        const d = db();
        const me = await currentUser(d, request);
        if (me?.role !== "admin") return Response.json({ ok: false, error: "Yetkiniz yok" }, { status: 403 });
        const form = await request.formData();
        const file = form.get("file");
        if (!(file instanceof File)) return Response.json({ ok: false, error: "Dosya yok" }, { status: 400 });
        const ext = TYPES[file.type];
        if (!ext) return Response.json({ ok: false, error: "Yalnızca JPG, PNG, WEBP görsel yükleyin" }, { status: 400 });
        if (file.size > MAX) return Response.json({ ok: false, error: "Görsel çok büyük (en fazla 1,8 MB)" }, { status: 400 });
        const key = `u/${crypto.randomUUID()}.${ext}`;
        await d.prepare("INSERT INTO media (key, type, data) VALUES (?, ?, ?)").bind(key, file.type, new Uint8Array(await file.arrayBuffer())).run();
        return Response.json({ ok: true, url: `/api/img?k=${encodeURIComponent(key)}` });
}
