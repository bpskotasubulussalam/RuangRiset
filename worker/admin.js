import { safeUser } from "./auth.js";
import { jakartaDateKey } from "./learning.js";
import { toVideo, toModule } from "./resources.js";
import { toEvent } from "./community.js";
import { json, fail, readJson, cleanText, boundedNumber, parseJson, HttpError } from "./http.js";

const MAX_PDF_BYTES = 20 * 1024 * 1024;
const DAY = 24 * 60 * 60 * 1000;

const findUser = (env, id) => env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(id).first();

async function listUsers({ env, url }) {
  const query = cleanText(url.searchParams.get("q"), 120).toLocaleLowerCase("id-ID");
  const role = url.searchParams.get("role") || "all";
  const status = url.searchParams.get("status") || "all";
  if (!["all", "admin", "user"].includes(role) || !["all", "active", "suspended"].includes(status)) return fail(400, "Filter peran atau status tidak valid.");
  const page = boundedNumber(url.searchParams.get("page") || 1, 1, 1, 1000000);
  const pageSize = boundedNumber(url.searchParams.get("limit") || 20, 20, 10, 100);

  const where = `WHERE (?1 = '' OR instr(lower(u.name || ' ' || u.email), ?1) > 0)
    AND (?2 = 'all' OR u.role = ?2) AND (?3 = 'all' OR u.status = ?3)`;
  const counts = await env.DB.prepare(`SELECT COUNT(*) AS total,
      COALESCE(SUM(u.status = 'active'), 0) AS active, COALESCE(SUM(u.status = 'suspended'), 0) AS suspended
      FROM users u ${where}`).bind(query, role, status).first();
  const totalPages = Math.max(1, Math.ceil(counts.total / pageSize));
  const safePage = Math.min(page, totalPages);
  const { results } = await env.DB.prepare(`SELECT u.*, s.snapshot_json FROM users u
      LEFT JOIN learning_snapshots s ON s.user_id = u.id ${where}
      ORDER BY u.created_at DESC, u.id DESC LIMIT ?4 OFFSET ?5`)
    .bind(query, role, status, pageSize, (safePage - 1) * pageSize).all();
  const users = results.map((row) => {
    const s = parseJson(row.snapshot_json, null);
    return { ...safeUser(row), learningSummary: s ? {
      xp: s.xp || 0, modulesTotal: s.modulesTotal || 0, modulesCompleted: s.modulesCompleted || 0,
      activitiesCompleted: s.activitiesCompleted || 0, lastSeenAt: s.lastSeenAt || null,
    } : null };
  });
  return json({ users, page: safePage, pageSize, totalItems: counts.total, totalPages, activeCount: counts.active, suspendedCount: counts.suspended, total: counts.total, generatedAt: Date.now() });
}

async function changeUserStatus({ request, env, user: admin }, id) {
  const target = await findUser(env, id);
  if (!target) return fail(404, "Akun peserta tidak ditemukan.");
  if (target.role === "admin") return fail(400, "Status akun administrator tidak dapat diubah dari pengelolaan peserta.");
  const body = await readJson(request);
  if (!["active", "suspended"].includes(body.status)) return fail(400, "Status akun tidak valid.");
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET status = ?, session_version = session_version + 1, status_updated_at = ?, status_updated_by = ? WHERE id = ?")
      .bind(body.status, now, admin.id, id),
    env.DB.prepare("INSERT INTO admin_audit_logs (id, actor_id, action, entity_type, entity_id, detail_json, created_at) VALUES (?, ?, 'user.status.changed', 'user', ?, ?, ?)")
      .bind(crypto.randomUUID(), admin.id, id, JSON.stringify({ before: { status: target.status }, after: { status: body.status } }), now),
  ]);
  return json({ user: safeUser(await findUser(env, id)) });
}

async function learningAnalytics({ env }) {
  const [learnerCount, rows] = await env.DB.batch([
    env.DB.prepare("SELECT COUNT(*) AS total FROM users WHERE role = 'user'"),
    env.DB.prepare("SELECT u.id, u.name, s.snapshot_json FROM learning_snapshots s JOIN users u ON u.id = s.user_id WHERE u.role = 'user'"),
  ]);
  const snapshots = rows.results.map((r) => ({ user: r, snapshot: parseJson(r.snapshot_json, null) })).filter((r) => r.snapshot);
  const now = Date.now();
  const activeSince = (days) => snapshots.filter(({ snapshot }) => (snapshot.lastSeenAt || 0) >= now - days * DAY).length;
  const sample = snapshots.filter(({ snapshot }) => (snapshot.modulesTotal || 0) > 0);

  const phases = ["A", "B", "C"].map((phase) => {
    const list = snapshots.map(({ snapshot }) => snapshot.phaseProgress?.find((p) => p.phase === phase)).filter((p) => p && p.totalModules > 0);
    const sum = (key) => list.reduce((total, p) => total + p[key], 0);
    return { phase, learners: list.length, totalModules: sum("totalModules"), completedModules: sum("completedModules"), averageCompletion: list.length ? Math.round(sum("completionRate") / list.length) : 0 };
  });

  const moduleMap = new Map();
  const skillMap = new Map();
  for (const { snapshot } of snapshots) {
    for (const m of snapshot.moduleProgress || []) {
      if (!m.started && !m.completed && !m.accessCount) continue;
      if (!moduleMap.has(m.id)) moduleMap.set(m.id, { id: m.id, title: m.title, phase: m.phase, learners: 0, completed: 0, totalViews: 0 });
      const row = moduleMap.get(m.id);
      row.learners += 1;
      row.totalViews += boundedNumber(m.accessCount, 0, 0, 1000000);
      if (m.completed) row.completed += 1;
    }
    for (const skill of snapshot.skillMastery || []) {
      if (!skill.evidenceCount) continue;
      if (!skillMap.has(skill.id)) skillMap.set(skill.id, { id: skill.id, name: skill.name, group: skill.group, levelTotal: 0, learners: 0 });
      const row = skillMap.get(skill.id);
      row.levelTotal += skill.level;
      row.learners += 1;
    }
  }
  const topModules = [...moduleMap.values()]
    .map((m) => ({ ...m, completionRate: m.learners ? Math.round((m.completed / m.learners) * 100) : 0 }))
    .sort((a, b) => b.totalViews - a.totalViews || b.learners - a.learners || b.completed - a.completed).slice(0, 8);
  const skillMastery = [...skillMap.values()]
    .map(({ levelTotal, ...s }) => ({ id: s.id, name: s.name, group: s.group, averageLevel: s.learners ? Math.round((levelTotal / s.learners) * 10) / 10 : 0, learners: s.learners }))
    .sort((a, b) => b.averageLevel - a.averageLevel || b.learners - a.learners).slice(0, 10);
  const activeDays = Array.from({ length: 14 }, (_, i) => {
    const date = jakartaDateKey(now - (13 - i) * DAY);
    return { date, activeLearners: snapshots.filter(({ snapshot }) => (snapshot.activeDays || []).includes(date)).length };
  });
  const recentLearners = [...snapshots].sort((a, b) => (b.snapshot.lastSeenAt || 0) - (a.snapshot.lastSeenAt || 0)).slice(0, 8)
    .map(({ user, snapshot }) => ({ id: user.id, name: user.name, lastSeenAt: snapshot.lastSeenAt || null, modulesCompleted: snapshot.modulesCompleted || 0, modulesTotal: snapshot.modulesTotal || 0 }));

  return json({
    sourceType: "client-reported",
    interpretation: "Ringkasan progres dilaporkan browser dan belum diverifikasi sebagai event aktivitas server.",
    latestReceivedAt: snapshots.reduce((max, { snapshot }) => Math.max(max, snapshot.receivedAt || snapshot.updatedAt || 0), 0),
    totalLearners: learnerCount.results[0].total, trackedLearners: snapshots.length,
    activeLearners7d: activeSince(7), activeLearners30d: activeSince(30),
    learnersWithProgress: snapshots.filter(({ snapshot }) => (snapshot.modulesCompleted || 0) > 0 || (snapshot.activitiesCompleted || 0) > 0).length,
    averageModuleCompletion: sample.length ? Math.round(sample.reduce((t, { snapshot }) => t + (snapshot.modulesCompleted / snapshot.modulesTotal) * 100, 0) / sample.length) : 0,
    totalModulesCompleted: snapshots.reduce((t, { snapshot }) => t + (snapshot.modulesCompleted || 0), 0),
    phases, topModules, activeDays, recentLearners, skillMastery, generatedAt: now,
  });
}

async function overview({ env }) {
  const now = Date.now();
  const repliesCount = "(SELECT COUNT(*) FROM community_replies r WHERE r.thread_id = t.id)";
  const [totals, forum, recentUsers, recentThreads] = await env.DB.batch([
    env.DB.prepare(`SELECT
      (SELECT COUNT(*) FROM users) AS users,
      (SELECT COUNT(*) FROM users WHERE role != 'admin') AS participantUsers,
      (SELECT COUNT(*) FROM users WHERE role != 'admin' AND created_at >= ?) AS newUsers7d,
      (SELECT COUNT(*) FROM videos) AS videos,
      (SELECT COUNT(*) FROM modules) AS modules,
      (SELECT COUNT(*) FROM events WHERE status = 'published') AS events`).bind(now - 7 * DAY),
    env.DB.prepare(`SELECT
      COALESCE(SUM(is_demo = 0), 0) AS threads,
      COALESCE(SUM(is_demo = 1), 0) AS demoThreads,
      COALESCE(SUM(CASE WHEN is_demo = 0 THEN ${repliesCount} ELSE 0 END), 0) AS replies,
      COALESCE(SUM(is_demo = 0 AND solved = 1), 0) AS solvedThreads,
      COALESCE(SUM(is_demo = 0 AND solved = 0 AND ${repliesCount} = 0), 0) AS unansweredThreads
      FROM community_threads t`),
    env.DB.prepare("SELECT id, name, email, role, status, created_at AS createdAt FROM users WHERE role != 'admin' ORDER BY created_at DESC LIMIT 6"),
    env.DB.prepare(`SELECT id, title, author, created_at AS createdAt, ${repliesCount} AS replies, solved
      FROM community_threads t WHERE is_demo = 0 ORDER BY created_at DESC LIMIT 8`),
  ]);
  const f = forum.results[0];
  return json({
    ...totals.results[0], ...f,
    openThreads: f.threads - f.solvedThreads,
    solvedRate: f.threads ? Math.round((f.solvedThreads / f.threads) * 100) : 0,
    recentUsers: recentUsers.results,
    recentThreads: recentThreads.results.map((t) => ({ ...t, solved: t.solved === 1, isDemo: false })),
    generatedAt: now,
  });
}

async function createEvent({ request, env, user }) {
  const body = await readJson(request);
  const title = cleanText(body.title, 140);
  const summary = cleanText(body.summary, 240);
  const description = cleanText(body.description, 1800);
  const category = cleanText(body.category, 30);
  const mode = cleanText(body.mode, 20);
  const speaker = cleanText(body.speaker, 120);
  const location = cleanText(body.location, 160);
  const startAt = Number(body.startAt);
  const endAt = Number(body.endAt);
  const capacity = body.capacity === null || body.capacity === "" || body.capacity === undefined ? null : Number(body.capacity);
  const registrationUrl = cleanText(body.registrationUrl, 500);
  if (title.length < 5 || summary.length < 12 || description.length < 20) return fail(400, "Judul minimal 5 karakter, ringkasan 12 karakter, dan deskripsi 20 karakter.");
  if (!["Webinar", "Pelatihan", "Workshop", "Seminar"].includes(category)) return fail(400, "Jenis event tidak valid.");
  if (!["Online", "Offline"].includes(mode)) return fail(400, "Format event tidak valid.");
  if (!Number.isSafeInteger(startAt) || !Number.isSafeInteger(endAt) || startAt <= 0 || endAt <= startAt) return fail(400, "Tanggal mulai dan selesai event tidak valid.");
  if (mode === "Offline" && location.length < 3) return fail(400, "Lokasi wajib diisi untuk event tatap muka.");
  if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1 || capacity > 100000)) return fail(400, "Kapasitas peserta harus berupa bilangan 1–100.000.");
  if (registrationUrl) {
    let protocol = "";
    try { protocol = new URL(registrationUrl).protocol; } catch { /* ditolak di bawah */ }
    if (!["http:", "https:"].includes(protocol)) return fail(400, "Tautan pendaftaran harus berupa URL HTTP atau HTTPS yang valid.");
  }
  if (!["draft", "published"].includes(body.status ?? "draft")) return fail(400, "Status publikasi event tidak valid.");
  const now = Date.now();
  const row = await env.DB.prepare(`INSERT INTO events (id, title, summary, description, category, mode, speaker, location,
      start_at, end_at, capacity, registration_url, status, created_at, updated_at, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`)
    .bind(crypto.randomUUID(), title, summary, description, category, mode, speaker, location, startAt, endAt, capacity,
      registrationUrl, body.status === "published" ? "published" : "draft", now, now, user.id).first();
  return json({ event: toEvent(row) }, 201);
}

function youtubeId(value) {
  const valid = (id) => { const text = cleanText(id, 32); return /^[A-Za-z0-9_-]{11}$/.test(text) ? text : null; };
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (host === "youtu.be" || host.endsWith(".youtu.be")) return valid(url.pathname.split("/").filter(Boolean)[0]);
    const isYoutube = ["youtube.com", "youtube-nocookie.com"].some((d) => host === d || host.endsWith(`.${d}`));
    return isYoutube ? valid(url.searchParams.get("v") || url.pathname.match(/\/(?:embed|shorts|live)\/([^/?]+)/)?.[1]) : null;
  } catch { return valid(value); }
}

async function createVideo({ request, env }) {
  const body = await readJson(request);
  const title = cleanText(body.title, 140);
  const category = cleanText(body.category, 60);
  const videoId = youtubeId(body.url || body.youtubeId);
  if (title.length < 3 || !category || !videoId) return fail(400, "Judul, kategori, dan tautan YouTube yang valid wajib diisi.");
  const tags = Array.isArray(body.tags) ? body.tags.map((t) => cleanText(t, 30)).filter(Boolean).slice(0, 8) : [];
  const row = await env.DB.prepare("INSERT INTO videos (id, title, creator, category, description, youtube_id, tags_json) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *")
    .bind(crypto.randomUUID(), title, cleanText(body.creator, 100) || "Sumber video", category, cleanText(body.description, 500), videoId, JSON.stringify(tags)).first();
  return json({ video: toVideo(row) }, 201);
}

function decodeMetadata(request) {
  const header = request.headers.get("x-module-metadata");
  if (!header || header.length > 8000) throw new HttpError(400, "Metadata upload tidak tersedia atau terlalu besar.");
  const parsed = parseJson(Buffer.from(header, "base64url").toString("utf8"), null);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new HttpError(400, "Format metadata upload tidak valid.");
  return parsed;
}

async function readPdf(request) {
  if (!(request.headers.get("content-type") || "").toLowerCase().startsWith("application/pdf")) throw new HttpError(415, "Content-Type upload harus application/pdf.");
  const tooLarge = () => new HttpError(413, "Ukuran PDF maksimal 20 MB.");
  if (Number(request.headers.get("content-length") || 0) > MAX_PDF_BYTES) throw tooLarge();
  const chunks = [];
  let size = 0;
  if (request.body) {
    for await (const chunk of request.body) {
      size += chunk.byteLength;
      if (size > MAX_PDF_BYTES) throw tooLarge();
      chunks.push(chunk);
    }
  }
  const bytes = Buffer.concat(chunks);
  if (bytes.length < 8 || bytes.toString("ascii", 0, 5) !== "%PDF-") throw new HttpError(400, "Berkas bukan PDF yang valid.");
  return bytes;
}

async function uploadModule({ request, env }) {
  const meta = decodeMetadata(request);
  const title = cleanText(meta.title, 140);
  const description = cleanText(meta.description, 600);
  const topic = cleanText(meta.topic, 60);
  if (title.length < 3 || description.length < 10 || !topic) return fail(400, "Judul, deskripsi, dan topik wajib diisi.");
  const bytes = await readPdf(request);
  const id = crypto.randomUUID();
  const key = `modules/${id}.pdf`;
  const sha256 = Buffer.from(await crypto.subtle.digest("SHA-256", bytes)).toString("hex");
  const pages = Number(meta.pages);
  await env.MODULE_FILES.put(key, bytes, { httpMetadata: { contentType: "application/pdf" } });
  try {
    const row = await env.DB.prepare(`INSERT INTO modules (id, title, description, topic, file, file_size, pages, level, badge,
        reading_time, outcomes, sha256, size_bytes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Materi baru', ?, ?, ?, ?) RETURNING *`)
      .bind(id, title, description, topic, `/uploads/modules/${id}.pdf`, `${Math.max(1, Math.round(bytes.length / 1024))} KB`,
        Number.isFinite(pages) ? Math.max(1, Math.min(500, Math.floor(pages))) : 1,
        ["Dasar", "Menengah", "Lanjutan"].includes(meta.level) ? meta.level : "Dasar",
        cleanText(meta.readingTime, 30) || "10 menit", cleanText(meta.outcomes, 300), sha256, bytes.length).first();
    return json({ module: toModule(row) }, 201);
  } catch (error) {
    await env.MODULE_FILES.delete(key); // jangan tinggalkan berkas yatim
    throw error;
  }
}

export async function handleAdmin(context) {
  const { request, env, ctx, url, user, route } = context;
  if (user.role !== "admin") return fail(403, "Akses khusus administrator.");
  const path = url.pathname;
  const method = request.method;

  if (route === "GET /api/admin/users") return listUsers(context);
  if (route === "GET /api/admin/overview") return overview(context);
  if (route === "GET /api/admin/learning-analytics") return learningAnalytics(context);
  if (route === "POST /api/admin/community/events") return createEvent(context);
  if (route === "POST /api/admin/videos") return createVideo(context);
  if (route === "POST /api/admin/modules") return uploadModule(context);

  let match = path.match(/^\/api\/admin\/users\/([^/]+)$/);
  if (match && method === "GET") {
    const target = await findUser(env, match[1]);
    if (!target) return fail(404, "Akun peserta tidak ditemukan.");
    const stored = await env.DB.prepare("SELECT snapshot_json FROM learning_snapshots WHERE user_id = ?").bind(match[1]).first();
    return json({ user: safeUser(target), learning: parseJson(stored?.snapshot_json, null) });
  }
  if (match && method === "PATCH") return changeUserStatus(context, match[1]);

  match = path.match(/^\/api\/admin\/community\/events\/([^/]+)$/);
  if (match && method === "PATCH") {
    const body = await readJson(request);
    if (!["published", "draft", "cancelled"].includes(body.status)) return fail(400, "Status event tidak valid.");
    const row = await env.DB.prepare("UPDATE events SET status = ?, updated_at = ? WHERE id = ? RETURNING *").bind(body.status, Date.now(), match[1]).first();
    return row ? json({ event: toEvent(row) }) : fail(404, "Event tidak ditemukan.");
  }
  if (match && method === "DELETE") {
    const row = await env.DB.prepare("DELETE FROM events WHERE id = ? RETURNING id").bind(match[1]).first();
    return row ? json({ ok: true }) : fail(404, "Event tidak ditemukan.");
  }

  match = path.match(/^\/api\/admin\/videos\/([^/]+)$/);
  if (match && method === "DELETE") {
    const row = await env.DB.prepare("DELETE FROM videos WHERE id = ? RETURNING id").bind(match[1]).first();
    return row ? json({ ok: true }) : fail(404, "Video tidak ditemukan.");
  }

  match = path.match(/^\/api\/admin\/modules\/([^/]+)$/);
  if (match && method === "DELETE") {
    const row = await env.DB.prepare("DELETE FROM modules WHERE id = ? RETURNING file").bind(match[1]).first();
    if (!row) return fail(404, "Modul tidak ditemukan.");
    const name = row.file.match(/^\/uploads\/modules\/([A-Za-z0-9_-]+\.pdf)$/)?.[1];
    if (name) ctx.waitUntil(env.MODULE_FILES.delete(`modules/${name}`));
    return json({ ok: true });
  }

  // Hapus diskusi: /api/admin/community/<id>
  if (method === "DELETE" && path.startsWith("/api/admin/community/")) {
    const id = decodeURIComponent(path.slice("/api/admin/community/".length));
    const results = await env.DB.batch([
      env.DB.prepare("DELETE FROM community_votes WHERE thread_id = ?").bind(id),
      env.DB.prepare("DELETE FROM community_replies WHERE thread_id = ?").bind(id),
      env.DB.prepare("DELETE FROM community_threads WHERE id = ? RETURNING id").bind(id),
    ]);
    return results[2].results.length ? json({ ok: true }) : fail(404, "Diskusi tidak ditemukan.");
  }
  return null;
}
