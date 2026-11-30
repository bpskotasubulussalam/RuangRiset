import { json, fail, readJson, cleanText, parseJson } from "./http.js";

const CATEGORIES = ["Metodologi", "Sampling", "Analisis Data", "Instrumen", "Penulisan"];

export const toEvent = (r) => ({
  id: r.id, title: r.title, summary: r.summary, description: r.description, category: r.category,
  mode: r.mode, speaker: r.speaker, location: r.location, startAt: r.start_at, endAt: r.end_at,
  capacity: r.capacity, registrationUrl: r.registration_url, status: r.status,
  createdAt: r.created_at, updatedAt: r.updated_at, createdBy: r.created_by,
});

const toReply = (r) => ({
  id: r.id, author: r.author, authorId: r.author_id, body: r.body, createdAt: r.created_at,
  ...(r.is_expert ? { isExpert: true } : {}),
});

// Ambil satu thread (threadId diisi) atau seluruhnya, lengkap dengan balasan.
async function loadThreads(env, userId, threadId = null) {
  const [threads, replies, votes] = await env.DB.batch([
    env.DB.prepare("SELECT * FROM community_threads WHERE ?1 IS NULL OR id = ?1 ORDER BY created_at DESC").bind(threadId),
    env.DB.prepare("SELECT * FROM community_replies WHERE ?1 IS NULL OR thread_id = ?1 ORDER BY created_at, rowid").bind(threadId),
    env.DB.prepare("SELECT thread_id FROM community_votes WHERE user_id = ?").bind(userId),
  ]);
  const liked = new Set(votes.results.map((v) => v.thread_id));
  const grouped = new Map();
  for (const r of replies.results) {
    if (!grouped.has(r.thread_id)) grouped.set(r.thread_id, []);
    grouped.get(r.thread_id).push(toReply(r));
  }
  return threads.results.map((t) => ({
    id: t.id, title: t.title, body: t.body, category: t.category, author: t.author, authorId: t.author_id,
    createdAt: t.created_at, votes: t.votes, solved: t.solved === 1, tags: parseJson(t.tags_json, []),
    isDemo: t.is_demo === 1, replies: grouped.get(t.id) || [], liked: liked.has(t.id),
  }));
}

const findThread = (env, id) => env.DB.prepare("SELECT * FROM community_threads WHERE id = ?").bind(id).first();
const notFound = () => fail(404, "Diskusi tidak ditemukan.");

export async function handleCommunity({ request, env, url, user, route }) {
  if (route === "GET /api/community/threads") return json({ threads: await loadThreads(env, user.id) });

  if (route === "GET /api/community/events") {
    const isAdmin = user.role === "admin";
    const { results } = await env.DB
      .prepare("SELECT * FROM events WHERE ?1 = 1 OR status = 'published'")
      .bind(isAdmin ? 1 : 0).all();
    const events = results.map(toEvent).sort((a, b) => a.startAt - b.startAt || a.title.localeCompare(b.title, "id"));
    return json({ events: isAdmin ? events : events.map(({ createdBy, ...event }) => event) });
  }

  if (route === "POST /api/community/threads") {
    const body = await readJson(request);
    const title = cleanText(body.title, 120);
    const detail = cleanText(body.body, 1400);
    const category = cleanText(body.category, 60);
    if (title.length < 12 || detail.length < 30 || !CATEGORIES.includes(category)) return fail(400, "Judul, detail, atau kategori pertanyaan belum memenuhi ketentuan.");
    const tags = Array.isArray(body.tags) ? body.tags.map((tag) => cleanText(tag, 30)).filter(Boolean).slice(0, 4) : [];
    const id = crypto.randomUUID();
    await env.DB.prepare(`INSERT INTO community_threads (id, title, body, category, author, author_id, created_at, tags_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).bind(id, title, detail, category, user.name, user.id, Date.now(), JSON.stringify(tags)).run();
    const [thread] = await loadThreads(env, user.id, id);
    return json({ thread }, 201);
  }

  const match = url.pathname.match(/^\/api\/community\/threads\/([^/]+)\/(replies|vote|solved)$/);
  if (!match) return null;
  const [, id, action] = match;

  if (request.method === "POST" && action === "replies") {
    const body = await readJson(request);
    if (!(await findThread(env, id))) return notFound();
    const detail = cleanText(body.body, 1400);
    if (detail.length < 3) return fail(400, "Tanggapan minimal 3 karakter.");
    const reply = { id: crypto.randomUUID(), author: user.name, authorId: user.id, body: detail, createdAt: Date.now() };
    await env.DB.prepare("INSERT INTO community_replies (id, thread_id, author, author_id, body, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(reply.id, id, reply.author, reply.authorId, reply.body, reply.createdAt).run();
    return json({ reply }, 201);
  }

  if (request.method === "POST" && action === "vote") {
    if (!(await findThread(env, id))) return notFound();
    // Satu batch = satu transaksi: ubah jumlah, tandai suara lama, tambah jika belum ada, hapus yang ditandai.
    await env.DB.batch([
      env.DB.prepare(`UPDATE community_threads SET votes = CASE
          WHEN EXISTS (SELECT 1 FROM community_votes WHERE thread_id = ?1 AND user_id = ?2) THEN MAX(0, votes - 1)
          ELSE votes + 1 END WHERE id = ?1`).bind(id, user.id),
      env.DB.prepare("UPDATE community_votes SET created_at = -1 WHERE thread_id = ? AND user_id = ?").bind(id, user.id),
      env.DB.prepare("INSERT OR IGNORE INTO community_votes (thread_id, user_id, created_at) VALUES (?, ?, ?)").bind(id, user.id, Date.now()),
      env.DB.prepare("DELETE FROM community_votes WHERE thread_id = ? AND user_id = ? AND created_at = -1").bind(id, user.id),
    ]);
    const [thread] = await loadThreads(env, user.id, id);
    return json({ thread });
  }

  if (request.method === "PATCH" && action === "solved") {
    const body = await readJson(request);
    const found = await findThread(env, id);
    if (!found) return notFound();
    if (found.author_id !== user.id && user.role !== "admin") return fail(403, "Hanya penanya yang dapat mengubah status diskusi.");
    await env.DB.prepare("UPDATE community_threads SET solved = ? WHERE id = ?").bind(body.solved ? 1 : 0, id).run();
    const [thread] = await loadThreads(env, user.id, id);
    return json({ thread });
  }
  return null;
}
