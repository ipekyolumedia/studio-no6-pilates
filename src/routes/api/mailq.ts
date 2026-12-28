import { createFileRoute } from "@tanstack/react-router";
import { db, ensureSeed } from "../../lib/studio/core.server";

/**
 * E-posta kuyruğu: stüdyonun Google hesabındaki Apps Script bu adresi birkaç dakikada bir çağırır,
 * bekleyen e-postaları alır, Gmail ile gönderir ve sonucu bildirir. Anahtar yönetim panelinde görünür.
 */
async function authed(token: string) {
  const d = db();
  await ensureSeed(d);
  const row = await d.prepare("SELECT value FROM settings WHERE key = '__mailq'").first<{ value: string }>();
  const want = row ? (JSON.parse(row.value) as string) : "";
  return want && token && token.length === want.length && token === want ? d : null;
}

export const Route = createFileRoute("/api/mailq")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const d = await authed(url.searchParams.get("token") ?? "");
        if (!d) return Response.json({ ok: false, error: "Yetkisiz" }, { status: 401 });
        const { results } = await d.prepare("SELECT id, recipient, subject, body FROM mail_log WHERE status = 'kuyrukta' ORDER BY id LIMIT 40").all();
        return Response.json({ ok: true, mails: results ?? [] }, { headers: { "Cache-Control": "no-store" } });
      },
      POST: async ({ request }) => {
        let b: any;
        try { b = await request.json(); } catch { return Response.json({ ok: false }, { status: 400 }); }
        const d = await authed(String(b?.token ?? ""));
        if (!d) return Response.json({ ok: false, error: "Yetkisiz" }, { status: 401 });
        const now = new Date().toISOString();
        for (const r of (Array.isArray(b.results) ? b.results : []).slice(0, 100)) {
          const ok = !!r?.ok;
          await d.prepare("UPDATE mail_log SET status = ?, sent_at = ? WHERE id = ? AND status = 'kuyrukta'").bind(ok ? "gönderildi" : `hata: ${String(r?.error ?? "").slice(0, 120)}`, ok ? now : null, Number(r?.id) || 0).run();
        }
        return Response.json({ ok: true });
      },
    },
  },
});
