import { handleAuth } from "./auth.js";
import { json, fail } from "./http.js";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname } = url;

    if (!pathname.startsWith("/api/") && !pathname.startsWith("/uploads/")) {
      return env.ASSETS.fetch(request);
    }

    try {
      if (pathname === "/api/health") {
        await env.DB.prepare("SELECT 1").first();
        return json({ ok: true });
      }
      if (pathname.startsWith("/api/auth/")) {
        const response = await handleAuth(request, env, ctx, url);
        if (response) return response;
      }
      // Endpoint lain belum dipindahkan
      return fail(404, "Endpoint belum tersedia");
    } catch (error) {
      if (error.status && error.status < 500) return fail(error.status, error.message);
      console.error("[server]", error?.stack || error);
      return fail(500, "Terjadi kesalahan pada server.");
    }
  },
};
