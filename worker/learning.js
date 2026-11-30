import catalog from "./catalog.json";
import { json, fail, readJson, cleanText, parseJson } from "./http.js";

const POLICY_VERSION = "2026-11-v1";
const MODULES = new Map(catalog.modules.map((m) => [m.id, m]));
const SKILLS = new Map(catalog.skills.map((s) => [s.id, s]));
const isCount = (value, max) => Number.isInteger(value) && value >= 0 && value <= max;

export function jakartaDateKey(timestamp) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(timestamp);
  const v = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${v.year}-${v.month}-${v.day}`;
}

const removeSnapshot = (env, id) => env.DB.prepare("DELETE FROM learning_snapshots WHERE user_id = ?").bind(id);

export async function handleLearning({ request, env, user, route }) {
  const learner = user.role === "user";

  if (route === "GET /api/learning/consent") return json({ enabled: learner && user.learning_analytics_consent === 1 });

  const known = ["PUT /api/learning/consent", "DELETE /api/learning/snapshot", "POST /api/learning/snapshot"];
  if (!known.includes(route)) return null;
  if (!learner) return json({ ok: true, skipped: true });

  if (route === "PUT /api/learning/consent") {
    const body = await readJson(request);
    if (typeof body.enabled !== "boolean") return fail(400, "Status persetujuan analitik tidak valid.");
    const version = env.LEARNING_CONSENT_POLICY_VERSION || POLICY_VERSION;
    if (body.enabled) {
      await env.DB.prepare(`UPDATE users SET learning_analytics_consent = 1, learning_consent_at = ?,
        learning_consent_policy_version = ?, learning_revoked_at = NULL WHERE id = ?`).bind(Date.now(), version, user.id).run();
    } else {
      await env.DB.batch([
        env.DB.prepare("UPDATE users SET learning_analytics_consent = 0, learning_revoked_at = ? WHERE id = ?").bind(Date.now(), user.id),
        removeSnapshot(env, user.id),
      ]);
    }
    return json({ ok: true, enabled: body.enabled, deleted: !body.enabled, policyVersion: body.enabled ? version : user.learning_consent_policy_version || version });
  }

  if (route === "DELETE /api/learning/snapshot") {
    await env.DB.batch([
      env.DB.prepare("UPDATE users SET learning_analytics_consent = 0, learning_revoked_at = ? WHERE id = ?").bind(Date.now(), user.id),
      removeSnapshot(env, user.id),
    ]);
    return json({ ok: true, deleted: true });
  }

  if (user.learning_analytics_consent !== 1) return fail(403, "Aktifkan persetujuan ringkasan progres belajar terlebih dahulu.");
  const body = await readJson(request);
  const moduleInput = Array.isArray(body.moduleProgress) ? body.moduleProgress : null;
  const skillInput = Array.isArray(body.skillMastery) ? body.skillMastery : null;
  if (!moduleInput || moduleInput.length !== MODULES.size) return fail(400, "Snapshot harus memuat seluruh modul pada katalog resmi.");
  if (!skillInput || skillInput.length !== SKILLS.size) return fail(400, "Snapshot harus memuat seluruh kompetensi pada katalog resmi.");

  const moduleIds = new Set();
  const moduleProgress = [];
  for (const item of moduleInput) {
    const id = cleanText(item?.id, 40);
    const canonical = MODULES.get(id);
    if (!canonical || moduleIds.has(id)) return fail(400, "ID modul tidak dikenal atau terduplikasi.");
    if (typeof item.completed !== "boolean" || typeof item.started !== "boolean") return fail(400, "Status modul pada snapshot tidak valid.");
    const { totalActivities, completedActivities, accessCount } = item;
    if (totalActivities !== canonical.totalActivities || !isCount(completedActivities, totalActivities) || !isCount(accessCount, 1000000)) return fail(400, "Jumlah aktivitas atau frekuensi akses modul tidak konsisten.");
    moduleIds.add(id);
    moduleProgress.push({ id, title: canonical.title, phase: canonical.phase, completed: item.completed, started: item.started || item.completed, accessCount, totalActivities, completedActivities });
  }

  const skillIds = new Set();
  const skillMastery = [];
  for (const item of skillInput) {
    const id = cleanText(item?.id, 60);
    const canonical = SKILLS.get(id);
    if (!canonical || skillIds.has(id)) return fail(400, "ID kompetensi tidak dikenal atau terduplikasi.");
    const { level, evidenceCount } = item;
    if (!isCount(level, 4) || !isCount(evidenceCount, 1000)) return fail(400, "Level atau jumlah bukti kompetensi tidak valid.");
    skillIds.add(id);
    skillMastery.push({ id, name: canonical.name, group: canonical.group, level, evidenceCount });
  }

  const now = Date.now();
  if (!isCount(body.lastProgressAt, now)) return fail(400, "Waktu progres tidak valid.");
  if (!isCount(body.activitiesInProgress, 10000)) return fail(400, "Jumlah aktivitas berjalan tidak valid.");
  const phaseProgress = ["A", "B", "C"].map((phase) => {
    const rows = moduleProgress.filter((m) => m.phase === phase);
    const done = rows.filter((m) => m.completed).length;
    return { phase, totalModules: rows.length, completedModules: done, completionRate: rows.length ? Math.round((done / rows.length) * 100) : 0 };
  });

  const stored = await env.DB.prepare("SELECT snapshot_json FROM learning_snapshots WHERE user_id = ?").bind(user.id).first();
  const previous = parseJson(stored?.snapshot_json, {});
  const activeDays = [...new Set([...(Array.isArray(previous.activeDays) ? previous.activeDays : []), jakartaDateKey(now)])].sort().slice(-30);
  const snapshot = {
    userId: user.id, schemaVersion: 1, sourceType: "client-reported",
    xp: isCount(body.xp, 100000000) ? body.xp : 0,
    modulesTotal: MODULES.size,
    modulesCompleted: moduleProgress.filter((m) => m.completed).length,
    activitiesCompleted: moduleProgress.reduce((sum, m) => sum + m.completedActivities, 0),
    activitiesInProgress: body.activitiesInProgress,
    phaseProgress, moduleProgress, skillMastery,
    lastProgressAt: body.lastProgressAt,
    firstSyncedAt: previous.firstSyncedAt || now,
    lastSeenAt: now, receivedAt: now, activeDays, updatedAt: now,
  };
  await env.DB.prepare(`INSERT INTO learning_snapshots (user_id, snapshot_json, updated_at) VALUES (?1, ?2, ?3)
    ON CONFLICT(user_id) DO UPDATE SET snapshot_json = ?2, updated_at = ?3`).bind(user.id, JSON.stringify(snapshot), now).run();
  return json({ ok: true, updatedAt: now, sourceType: snapshot.sourceType });
}
