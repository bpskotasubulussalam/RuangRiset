export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    // Cek koneksi ke D1
    if (pathname === "/api/health") {
      await env.DB.prepare("SELECT 1").first();
      return Response.json({ ok: true });
    }

    // Endpoint lain belum dipindahkan
    if (pathname.startsWith("/api/") || pathname.startsWith("/uploads/")) {
      return Response.json({ error: "Endpoint belum tersedia" }, { status: 404 });
    }

    return env.ASSETS.fetch(request);
  },
};