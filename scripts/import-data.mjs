// Memindahkan data aplikasi lama (store.json + PDF) ke D1 dan R2.
// Cek saja       : node scripts/import-data.mjs
// Uji di komputer: node scripts/import-data.mjs --local
// Produksi       : node scripts/import-data.mjs --remote
// Folder data lain: tambahkan --data="D:\lokasi\data"
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const DB = "ruang-riset-db";
const BUCKET = "ruang-riset-files";
const args = process.argv.slice(2);
const target = args.find((a) => a === "--local" || a === "--remote");
const dataDir = path.resolve(args.find((a) => a.startsWith("--data="))?.slice(7) || "data");
const stop = (message) => { console.error(message); process.exit(1); };

const storeFile = path.join(dataDir, "store.json");
if (!fs.existsSync(storeFile)) stop(`Tidak ditemukan: ${storeFile}`);
const store = JSON.parse(fs.readFileSync(storeFile, "utf8"));
const list = (value) => (Array.isArray(value) ? value : []);

const demoPassword = (u) => u.role === "admin" && /^[a-f0-9]{128}$/i.test(u.passwordHash || "") &&
  crypto.scryptSync("AdminDemo2026!", u.salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }).toString("hex") === u.passwordHash;

const uploads = [];
const missing = [];
for (const m of list(store.modules)) {
  const name = m.file?.match(/^\/uploads\/modules\/([A-Za-z0-9_-]+\.pdf)$/)?.[1];
  if (!name) continue;
  const file = path.join(dataDir, "uploads", "modules", name);
  (fs.existsSync(file) ? uploads : missing).push({ name, file });
}

console.log(`Sumber: ${storeFile}`);
console.table({
  pengguna: list(store.users).length,
  diskusi: list(store.threads).length,
  balasan: list(store.threads).reduce((n, t) => n + list(t.replies).length, 0),
  event: list(store.events).length,
  video: list(store.videos).length,
  modul: list(store.modules).length,
  "PDF diunggah": uploads.length,
  progres: Object.keys(store.learningSnapshots || {}).length,
  "log admin": list(store.adminAuditLogs).length,
});
if (missing.length) stop(`PDF tidak ditemukan: ${missing.map((m) => m.name).join(", ")}. Lengkapi dulu sebelum impor.`);
if (!target) { console.log("Ini hanya pemeriksaan. Tambahkan --local atau --remote untuk mengimpor."); process.exit(0); }

function wrangler(command, capture = false) {
  const result = spawnSync(`npx wrangler ${command}`, { shell: true, encoding: "utf8", stdio: capture ? ["ignore", "pipe", "inherit"] : "inherit", maxBuffer: 64 * 1024 * 1024 });
  if (result.status !== 0) stop(`Perintah gagal: wrangler ${command}\n${result.stdout || ""}`);
  return result.stdout;
}
function query(sql) {
  const out = wrangler(`d1 execute ${DB} ${target} --json --command="${sql}"`, true);
  return JSON.parse(out.slice(out.search(/^\[/m)))[0].results;
}

// Akun yang emailnya sudah ada di D1 tidak ditimpa; riwayatnya dihubungkan ke akun D1 tersebut.
const existing = new Map(query("SELECT id, email FROM users").map((u) => [u.email.toLowerCase(), u.id]));

const q = (v) => {
  if (v === undefined || v === null) return "NULL";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "NULL";
  if (typeof v === "boolean") return v ? "1" : "0";
  return `'${String(v).replace(/\u0000/g, "").replace(/'/g, "''")}'`;
};
const sql = [];
const insert = (table, row, suffix = "") =>
  sql.push(`INSERT OR IGNORE INTO ${table} (${Object.keys(row).join(", ")}) ${suffix ? `SELECT ${Object.values(row).map(q).join(", ")} ${suffix}` : `VALUES (${Object.values(row).map(q).join(", ")})`};`);

const ids = new Map();
for (const u of list(store.users)) {
  const email = String(u.email || "").trim().toLowerCase();
  if (existing.has(email)) { ids.set(u.id, existing.get(email)); continue; }
  if (demoPassword(u)) { console.warn(`Dilewati (memakai kata sandi demo): ${email}`); continue; }
  ids.set(u.id, u.id);
  insert("users", {
    id: u.id, name: u.name, email, salt: u.salt, password_hash: u.passwordHash,
    role: u.role === "admin" ? "admin" : "user", status: u.status === "suspended" ? "suspended" : "active",
    session_version: u.sessionVersion || 0, created_at: u.createdAt || Date.now(), last_login_at: u.lastLoginAt ?? null,
    learning_analytics_consent: u.learningAnalyticsConsent === true,
    learning_consent_at: u.learningAnalyticsConsentAt, learning_consent_policy_version: u.learningAnalyticsConsentPolicyVersion,
    learning_revoked_at: u.learningAnalyticsRevokedAt, status_updated_at: u.statusUpdatedAt,
    status_updated_by: u.statusUpdatedBy,
  });
}
const userId = (id) => ids.get(id) ?? id ?? null;

for (const t of list(store.threads)) {
  insert("community_threads", {
    id: t.id, title: t.title, body: t.body, category: t.category, author: t.author, author_id: userId(t.authorId),
    created_at: t.createdAt, votes: t.votes || 0, solved: Boolean(t.solved), tags_json: JSON.stringify(list(t.tags)), is_demo: Boolean(t.isDemo),
  });
  for (const r of list(t.replies)) {
    insert("community_replies", { id: r.id, thread_id: t.id, author: r.author, author_id: userId(r.authorId), body: r.body, created_at: r.createdAt, is_expert: Boolean(r.isExpert) });
  }
  for (const voter of list(t.voterIds)) {
    if (ids.has(voter)) insert("community_votes", { thread_id: t.id, user_id: ids.get(voter), created_at: t.createdAt });
  }
}
for (const e of list(store.events)) {
  insert("events", {
    id: e.id, title: e.title, summary: e.summary, description: e.description, category: e.category, mode: e.mode,
    speaker: e.speaker, location: e.location, start_at: e.startAt, end_at: e.endAt, capacity: e.capacity,
    registration_url: e.registrationUrl, status: e.status, created_at: e.createdAt, updated_at: e.updatedAt,
    created_by: ids.get(e.createdBy) ?? null,
  });
}
// Dibalik agar urutan tampil sama dengan aplikasi lama.
for (const v of [...list(store.videos)].reverse()) {
  insert("videos", { id: v.id, title: v.title, creator: v.creator, category: v.category, description: v.description, youtube_id: v.youtubeId, tags_json: JSON.stringify(list(v.tags)) });
}
for (const m of [...list(store.modules)].reverse()) {
  insert("modules", {
    id: m.id, title: m.title, description: m.description, topic: m.topic, file: m.file, file_size: m.fileSize, pages: m.pages,
    level: m.level, badge: m.badge, reading_time: m.readingTime, outcomes: m.outcomes, sha256: m.sha256, size_bytes: m.sizeBytes,
  }, `WHERE NOT EXISTS (SELECT 1 FROM modules WHERE file = ${q(m.file)})`);
}
for (const [id, snapshot] of Object.entries(store.learningSnapshots || {})) {
  if (!ids.has(id)) continue;
  insert("learning_snapshots", { user_id: ids.get(id), snapshot_json: JSON.stringify({ ...snapshot, userId: ids.get(id) }), updated_at: snapshot.updatedAt || Date.now() });
}
for (const a of list(store.adminAuditLogs)) {
  insert("admin_audit_logs", { id: a.id, actor_id: userId(a.actorId), action: a.action, entity_type: a.targetType, entity_id: userId(a.targetId), detail_json: JSON.stringify({ before: a.before, after: a.after }), created_at: a.createdAt });
}

for (const { name, file } of uploads) {
  wrangler(`r2 object put "${BUCKET}/modules/${name}" --file="${file}" --content-type=application/pdf ${target}`);
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rr-import-"));
const sqlFile = path.join(dir, "import.sql");
fs.writeFileSync(sqlFile, sql.join("\n") + "\n", { mode: 0o600 });
try { wrangler(`d1 execute ${DB} ${target} --yes --file="${sqlFile}"`); }
finally { fs.rmSync(dir, { recursive: true, force: true }); }

console.log("\nJumlah baris di D1 setelah impor:");
for (const table of ["users", "community_threads", "community_replies", "community_votes", "events", "videos", "modules", "learning_snapshots", "admin_audit_logs"]) {
  console.log(`  ${table}: ${query(`SELECT COUNT(*) AS n FROM ${table}`)[0].n}`);
}
