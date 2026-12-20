import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "../../lib/bindings.server";
import { currentUser, db } from "../../lib/studio/core.server";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif" };

export const Route = createFileRoute("/api/upload")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const me = await currentUser(db(), request);
        if (me?.role !== "admin") return Response.json({ ok: false, error: "Yetkiniz yok" }, { status: 403 });
        const { STORAGE } = bindings();
        if (!STORAGE) return Response.json({ ok: false, error: "Depolama bağlı değil" }, { status: 500 });
        const form = await request.formData();
        const file = form.get("file");
        if (!(file instanceof File)) return Response.json({ ok: false, error: "Dosya yok" }, { status: 400 });
        const ext = TYPES[file.type];
        if (!ext) return Response.json({ ok: false, error: "Yalnızca JPG, PNG, WEBP görsel yükleyin" }, { status: 400 });
        if (file.size > 10 * 1024 * 1024) return Response.json({ ok: false, error: "Görsel 10 MB'tan küçük olmalı" }, { status: 400 });
        const key = `u/${crypto.randomUUID()}.${ext}`;
        await STORAGE.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
        return Response.json({ ok: true, url: `/api/img?k=${encodeURIComponent(key)}` });
      },
    },
  },
});
