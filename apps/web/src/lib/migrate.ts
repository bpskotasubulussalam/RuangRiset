import { STAGE_FOR_TYPE, NAVIGATOR_BLOCK_ID, planToBlock, typeForLegacyCatatanBlock } from './artifacts';
import { PERSIST_KEYS, SCHEMA_VERSION, defaultState } from './state';
import type { AnalysisPlan, Artifact, ArtifactVersion, Block, BlockType, PersistedState } from './types';

export interface MigrationResult {
  state: PersistedState;
  fromVersion: number;
  migrated: boolean;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Pencocokan versi riwayat yang dibuat Navigator lama (tanpa meta) dengan rencana yang sama. */
const SAME_SAVE_WINDOW_MS = 10_000;

function attachLegacyPlans(artifacts: Artifact[], versions: ArtifactVersion[], projectId: string | undefined, plans: AnalysisPlan[]) {
  if (!projectId || plans.length === 0) return { artifacts, versions };
  const sorted = [...plans].sort((a, b) => a.ts - b.ts);
  let arts = artifacts;
  let vers = versions;

  let art = arts.find((a) => a.projectId === projectId && a.type === 'analysis_plan');
  if (!art) {
    art = { id: `${projectId}-analysis_plan`, projectId, type: 'analysis_plan', stageId: STAGE_FOR_TYPE.analysis_plan, title: 'Rencana Analisis', blocks: [], updatedAt: sorted[sorted.length - 1].ts };
    arts = [...arts, art];
  }
  const artId = art.id;

  // Rencana terbaru menjadi blok aktif; teks yang sudah disunting pengguna dipertahankan.
  const latest = sorted[sorted.length - 1];
  const latestBlock = planToBlock(latest);
  arts = arts.map((a) => {
    if (a.id !== artId) return a;
    const has = a.blocks.find((b) => b.id === NAVIGATOR_BLOCK_ID);
    const blocks = has
      ? a.blocks.map((b) => (b.id === NAVIGATOR_BLOCK_ID ? { ...b, meta: latestBlock.meta } : b))
      : [...a.blocks, latestBlock];
    return { ...a, blocks };
  });

  // Rencana yang lebih lama menjadi entri riwayat (versi artefak), tanpa menggandakan versi hasil simpan yang sama.
  for (const plan of sorted) {
    const block = planToBlock(plan);
    const idx = vers.findIndex(
      (v) => v.artifactId === artId && Math.abs(v.ts - plan.ts) <= SAME_SAVE_WINDOW_MS && v.blocks.some((b) => b.id === NAVIGATOR_BLOCK_ID && !b.meta),
    );
    if (idx >= 0) {
      vers = vers.map((v, i) =>
        i === idx ? { ...v, blocks: v.blocks.map((b) => (b.id === NAVIGATOR_BLOCK_ID ? { ...b, meta: block.meta } : b)) } : v,
      );
    } else if (!vers.some((v) => v.artifactId === artId && v.blocks.some((b) => b.id === NAVIGATOR_BLOCK_ID && b.meta?.ts === plan.ts))) {
      vers = [...vers, { id: `${artId}-plan-${plan.ts}`, artifactId: artId, blocks: [block], ts: plan.ts, note: 'Disusun melalui Navigator Analisis (dimigrasikan)' }];
    }
  }
  return { artifacts: arts, versions: vers };
}

/** Memisahkan blok `catatan` lama menjadi refleksi, catatan modul, dan laporan praktik. */
function splitCatatan(artifacts: Artifact[]): Artifact[] {
  const out: Artifact[] = [];
  const extra = new Map<string, Artifact>(); // `${projectId}|${type}` → artefak baru
  const existing = (projectId: string, type: BlockType) =>
    artifacts.find((a) => a.projectId === projectId && a.type === type) ?? extra.get(`${projectId}|${type}`);

  for (const a of artifacts) {
    if (a.type !== 'catatan') {
      out.push(a);
      continue;
    }
    const keep: Block[] = [];
    for (const b of a.blocks) {
      const t = typeForLegacyCatatanBlock(b.id);
      if (t === 'catatan') {
        keep.push(b);
        continue;
      }
      let target = existing(a.projectId, t);
      if (!target) {
        target = { id: `${a.id}-${t}`, projectId: a.projectId, type: t, stageId: STAGE_FOR_TYPE[t], title: t === 'refleksi' ? 'Refleksi Tahap' : 'Laporan Praktik', blocks: [], updatedAt: a.updatedAt };
        extra.set(`${a.projectId}|${t}`, target);
      }
      if (!target.blocks.some((x) => x.id === b.id)) target.blocks = [...target.blocks, { ...b, type: t }];
    }
    if (keep.length > 0) out.push({ ...a, title: 'Catatan Modul', blocks: keep });
  }
  // Artefak baru hasil pemisahan; artefak `refleksi`/`laporan` yang sudah ada ikut dalam `out` dan tidak digandakan.
  for (const a of extra.values()) if (!out.some((o) => o.id === a.id)) out.push(a);
  return out;
}

/** Membawa data tersimpan (versi apa pun) ke skema terbaru. Tidak mengubah objek masukan. */
export function migrateState(raw: unknown): MigrationResult {
  const base = defaultState();
  if (!isObj(raw)) return { state: base, fromVersion: SCHEMA_VERSION, migrated: false };

  const fromVersion = typeof raw.schemaVersion === 'number' ? raw.schemaVersion : 1;
  const state = { ...base } as unknown as Record<string, unknown>;
  for (const k of PERSIST_KEYS) if (k in raw && raw[k] !== undefined) state[k] = raw[k];
  const s = state as unknown as PersistedState;
  // Tetapkan tipe record secara eksplisit agar cabang `{}` tidak mempersempit
  // hasil inferensi TypeScript menjadi tipe kosong yang tidak memiliki key `consents`.
  const rawSettings: Record<string, unknown> = isObj(s.settings) ? s.settings : {};
  const rawConsents: Record<string, unknown> = isObj(rawSettings.consents) ? rawSettings.consents : {};
  s.settings = {
    ...base.settings,
    ...rawSettings,
    consents: { ...base.settings.consents, ...rawConsents },
  } as PersistedState['settings'];

  if (fromVersion >= SCHEMA_VERSION) {
    s.schemaVersion = fromVersion;
    return { state: s, fromVersion, migrated: false };
  }

  let artifacts = Array.isArray(s.artifacts) ? s.artifacts : [];
  let versions = Array.isArray(s.versions) ? s.versions : [];
  const projects = Array.isArray(s.projects) ? s.projects : [];

  // v1 → v2 (a): rencana analisis hanya di artefak.
  const legacyPlans = Array.isArray(raw.analysisPlans) ? (raw.analysisPlans as AnalysisPlan[]) : [];
  ({ artifacts, versions } = attachLegacyPlans(artifacts, versions, projects[0]?.id, legacyPlans));

  // v1 → v2 (b): pisahkan refleksi / catatan / laporan.
  artifacts = splitCatatan(artifacts);

  s.artifacts = artifacts;
  s.versions = versions;
  s.schemaVersion = SCHEMA_VERSION;
  return { state: s, fromVersion, migrated: true };
}
