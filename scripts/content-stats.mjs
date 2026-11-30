// Menghitung angka ringkasan kurikulum langsung dari content/*.json.
// Pakai: node scripts/content-stats.mjs   (tambahkan --json untuk keluaran mesin)
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'content');
const read = (p) => JSON.parse(readFileSync(path.join(root, p), 'utf8'));
const stages = read('stages.json');
const modules = readdirSync(path.join(root, 'modules'))
  .filter((f) => /^m\d+\.json$/.test(f))
  .map((f) => read(`modules/${f}`))
  .sort((a, b) => a.order - b.order);

const byStage = stages.map((s) => {
  const mods = modules.filter((m) => m.stageId === s.id);
  return {
    stage: s.id,
    title: s.short,
    modules: mods.map((m) => m.id),
    minutes: mods.reduce((a, m) => a + (m.estMinutes ?? 0), 0),
    activities: mods.reduce((a, m) => a + m.activities.length, 0),
  };
});
const totals = {
  stages: stages.length,
  modules: modules.length,
  minutes: byStage.reduce((a, s) => a + s.minutes, 0),
  moduleActivities: byStage.reduce((a, s) => a + s.activities, 0),
  stageReflections: stages.length, // satu refleksi wajib per tahap
};
totals.requiredTasks = totals.moduleActivities + totals.stageReflections;

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ totals, byStage }, null, 2));
} else {
  console.log(`Tahap ${totals.stages} · Modul ${totals.modules} · ${totals.minutes} menit (~${(totals.minutes / 60).toFixed(1)} jam)`);
  console.log(`Aktivitas modul ${totals.moduleActivities} + refleksi tahap ${totals.stageReflections} = ${totals.requiredTasks} tugas wajib`);
  for (const s of byStage) console.log(`  ${s.stage}  ${String(s.minutes).padStart(3)}'  ${s.activities} akt.  ${s.modules.join(', ')}  ${s.title}`);
}
