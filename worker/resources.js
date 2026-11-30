import { requireAuth } from "./auth.js";
import { json, fail, parseJson } from "./http.js";

export const toVideo = (r) => ({
  id: r.id, title: r.title, creator: r.creator, category: r.category,
  description: r.description, youtubeId: r.youtube_id, tags: parseJson(r.tags_json, []),
});

export const toModule = (r) => ({
  id: r.id, title: r.title, description: r.description, topic: r.topic, file: r.file,
  fileSize: r.file_size, pages: r.pages, level: r.level, badge: r.badge,
  readingTime: r.reading_time, outcomes: r.outcomes,
  ...(r.sha256 ? { sha256: r.sha256 } : {}),
  ...(r.size_bytes ? { sizeBytes: r.size_bytes } : {}),
});

export async function handleResources({ env, route }) {
  if (route !== "GET /api/resources") return null;
  const [videos, modules] = await env.DB.batch([
    env.DB.prepare("SELECT * FROM videos ORDER BY rowid DESC"),
    // Unggahan admin (terbaru dulu), lalu modul bawaan sesuai urutan awal.
    env.DB.prepare(`SELECT * FROM modules ORDER BY
      CASE WHEN file LIKE '/uploads/%' THEN 0 ELSE 1 END,
      CASE WHEN file LIKE '/uploads/%' THEN -rowid ELSE rowid END`),
  ]);
  return json({ videos: videos.results.map(toVideo), modules: modules.results.map(toModule) });
}

// PDF unggahan hanya bisa dibaca pengguna yang sudah login.
export async function serveModuleFile(request, env, url) {
  if (!["GET", "HEAD"].includes(request.method)) return fail(405, "Metode tidak diizinkan.");
  await requireAuth(request, env);
  const name = url.pathname.match(/^\/uploads\/modules\/([A-Za-z0-9_-]+\.pdf)$/)?.[1];
  if (!name) return fail(404, "Berkas tidak ditemukan.");
  const object = await env.MODULE_FILES.get(`modules/${name}`);
  if (!object) return fail(404, "Berkas tidak ditemukan.");
  return new Response(request.method === "HEAD" ? null : object.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Length": String(object.size),
      "Content-Disposition": "inline",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
