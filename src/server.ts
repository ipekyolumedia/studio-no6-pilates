type ServerEntry = { fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response };
let entry: Promise<ServerEntry> | undefined;
const getEntry = () =>
  (entry ??= import("@tanstack/react-start/server-entry").then((m) => (m.default ?? m) as ServerEntry));

function secure(res: Response) {
  const h = new Headers(res.headers);
  h.set(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
      "font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self'; " +
      "frame-src https://www.google.com https://maps.google.com; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",
  );
  h.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains");
  h.set("X-Content-Type-Options", "nosniff");
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

const ERROR_HTML = `<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Studio No:6 Pilates</title><body style="font-family:system-ui;background:#1f1a18;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0"><div style="text-align:center"><h1>Sayfa şu an yüklenemedi</h1><p><a style="color:#efd2c2" href="/">Ana sayfaya dön</a></p></div>`;

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const url = new URL(request.url);
    if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
      url.pathname = url.pathname.replace(/\/+$/, "");
      return Response.redirect(url.toString(), 301);
    }
    try {
      const handler = await getEntry();
      return secure(await handler.fetch(request, env, ctx));
    } catch (error) {
      console.error(error);
      return secure(new Response(ERROR_HTML, { status: 500, headers: { "content-type": "text/html; charset=utf-8" } }));
    }
  },
};
