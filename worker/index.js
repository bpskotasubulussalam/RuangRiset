import { handleAuth, requireAuth } from "./auth.js";
import { handleLearning } from "./learning.js";
import { handleCommunity } from "./community.js";
import { handleResources, serveModuleFile } from "./resources.js";
import { handleAdmin } from "./admin.js";
import { json, fail, assertAllowedOrigin } from "./http.js";

const WRITE_METHODS = ["POST", "PUT", "PATCH", "DELETE"];

async function route(request, env, ctx, url) {
  const { pathname } = url;
  if (pathname.startsWith("/uploads/")) return serveModuleFile(request, env, url);

  if (pathname === "/api/health") {
    await env.DB.prepare("SELECT 1").first();
    return json({ ok: true });
  }
  if (WRITE_METHODS.includes(request.method)) assertAllowedOrigin(request, env, url);

  if (pathname.startsWith("/api/auth/")) {
    return (await handleAuth(request, env, ctx, url)) || fail(404, "Endpoint tidak ditemukan.");
  }

  // Semua endpoint di bawah ini wajib login.
  const user = await requireAuth(request, env);
  const context = { request, env, ctx, url, user, route: `${request.method} ${pathname}` };

  let handler = null;
  if (pathname.startsWith("/api/learning/")) handler = handleLearning;
  else if (pathname.startsWith("/api/community/")) handler = handleCommunity;
  else if (pathname === "/api/resources") handler = handleResources;
  else if (pathname.startsWith("/api/admin/")) handler = handleAdmin;

  return (handler && (await handler(context))) || fail(404, "Endpoint tidak ditemukan.");
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/") && !url.pathname.startsWith("/uploads/")) {
      return env.ASSETS.fetch(request);
    }
    try {
      return await route(request, env, ctx, url);
    } catch (error) {
      if (error.status && error.status < 500) return fail(error.status, error.message);
      console.error("[server]", error?.stack || error);
      return fail(500, "Terjadi kesalahan pada server.");
    }
  },
};
