import { migrateState } from './migrate';
import { PERSIST_KEYS, SCHEMA_VERSION, defaultState } from './state';
import type { Alignment, Artifact, ArtifactVersion, Block, BlockType, PersistedState, Project } from './types';
import { ENRICHMENT_DEFS } from './enrichment';

export const PORTFOLIO_APP = 'Ruang Riset';
const LEGACY_PORTFOLIO_APPS = new Set(['Pojok Statistik']);
export const MAX_PORTFOLIO_BYTES = 8 * 1024 * 1024;

export function buildPortfolio(state: PersistedState, now: Date = new Date()): Record<string, unknown> {
  const out: Record<string, unknown> = { app: PORTFOLIO_APP, exportedAt: now.toISOString(), schemaVersion: SCHEMA_VERSION };
  for (const k of PERSIST_KEYS) if (k !== 'schemaVersion') out[k] = state[k];
  return out;
}

export interface ImportSummary {
  exportedAt?: string;
  fromVersion: number;
  projects: number;
  artifacts: number;
  filledArtifacts: number;
  versions: number;
  completedItems: number;
  xp: number;
  badges: number;
}

export type ParseResult =
  | { ok: true; state: PersistedState; warnings: string[]; summary: ImportSummary }
  | { ok: false; error: string };

const BLOCK_TYPES: BlockType[] = ['masalah', 'pertanyaan', 'tujuan', 'hipotesis', 'variabel', 'desain', 'instrumen', 'analysis_plan', 'draft', 'refleksi', 'catatan', 'laporan'];
const NODE_TYPES = ['masalah', 'pertanyaan', 'tujuan', 'hipotesis', 'variabel', 'metode'];
const EDGE_KINDS = ['menjawab', 'mengukur', 'menguji', 'menganalisis', 'mendukung'];
const FORBIDDEN = new Set(['__proto__', 'constructor', 'prototype']);

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d);
const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/** Salin record dengan nilai tervalidasi; kunci berbahaya dan nilai tak valid dibuang (dihitung di `dropped`). */
function record<T>(v: unknown, pick: (x: unknown) => T | null, dropped: { n: number }): Record<string, T> {
  const out: Record<string, T> = {};
  if (!isObj(v)) return out;
  for (const [k, x] of Object.entries(v)) {
    const y = FORBIDDEN.has(k) ? null : pick(x);
    if (y === null) dropped.n++;
    else out[k] = y;
  }
  return out;
}

function cleanBlock(b: unknown): Block | null {
  if (!isObj(b) || typeof b.id !== 'string' || typeof b.text !== 'string') return null;
  const type = BLOCK_TYPES.includes(b.type as BlockType) ? (b.type as BlockType) : 'catatan';
  const block: Block = { id: b.id, type, text: b.text };
  if (isObj(b.meta)) block.meta = JSON.parse(JSON.stringify(b.meta));
  return block;
}

function cleanAlignment(a: unknown): Alignment {
  const out: Alignment = { nodes: [], edges: [] };
  if (!isObj(a)) return out;
  if (Array.isArray(a.nodes)) {
    for (const n of a.nodes) {
      if (!isObj(n) || typeof n.id !== 'string' || !NODE_TYPES.includes(n.type as string)) continue;
      out.nodes.push({
        id: n.id,
        type: n.type as Alignment['nodes'][number]['type'],
        text: str(n.text),
        ...(n.manual === true ? { manual: true } : {}),
        ...(['numeric', 'ordinal', 'categorical'].includes(n.scale as string) ? { scale: n.scale as 'numeric' | 'ordinal' | 'categorical' } : {}),
        ...(typeof n.groups === 'number' ? { groups: n.groups } : {}),
        ...(['komparasi', 'asosiasi', 'prediksi', 'deskriptif', 'lain'].includes(n.methodFamily as string) ? { methodFamily: n.methodFamily as 'komparasi' } : {}),
      });
    }
  }
  const ids = new Set(out.nodes.map((n) => n.id));
  if (Array.isArray(a.edges)) {
    for (const e of a.edges) {
      if (!isObj(e) || typeof e.from !== 'string' || typeof e.to !== 'string' || !ids.has(e.from) || !ids.has(e.to) || !EDGE_KINDS.includes(e.kind as string)) continue;
      out.edges.push({ from: e.from, to: e.to, kind: e.kind as Alignment['edges'][number]['kind'], ...(e.auto === true ? { auto: true } : {}) });
    }
  }
  if (Array.isArray(a.dismissed)) {
    const d = a.dismissed.filter((x): x is string => typeof x === 'string');
    if (d.length > 0) out.dismissed = d;
  }
  return out;
}

/**
 * Memvalidasi berkas portofolio JSON dan membawanya ke skema terbaru.
 * Tidak pernah melempar galat; kegagalan dikembalikan sebagai `{ ok: false, error }`.
 */
export function parsePortfolio(text: string): ParseResult {
  if (text.length > MAX_PORTFOLIO_BYTES) return { ok: false, error: 'Berkas terlalu besar (maksimal 8 MB).' };
  let root: unknown;
  try {
    root = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Berkas bukan JSON yang valid.' };
  }
  if (!isObj(root)) return { ok: false, error: 'Isi berkas tidak dikenali sebagai portofolio Ruang Riset.' };
  if ('app' in root && root.app !== PORTFOLIO_APP && !(typeof root.app === 'string' && LEGACY_PORTFOLIO_APPS.has(root.app))) return { ok: false, error: 'Berkas ini bukan portofolio Ruang Riset.' };
  if (!['profile', 'progress', 'projects', 'artifacts'].some((k) => k in root)) {
    return { ok: false, error: 'Tidak ada data portofolio yang dikenali di dalam berkas.' };
  }

  const warnings: string[] = [];
  const dropped = { n: 0 };
  const d = defaultState();
  const raw: Record<string, unknown> = {};

  raw.schemaVersion = typeof root.schemaVersion === 'number' ? root.schemaVersion : 1;

  // profile
  const p = isObj(root.profile) ? root.profile : {};
  const diag = isObj(p.diagnostic) ? p.diagnostic : null;
  raw.profile = {
    name: str(p.name),
    goal: str(p.goal),
    onboarded: p.onboarded === true,
    createdAt: num(p.createdAt),
    ...(diag && ['pemula', 'menengah', 'lanjut'].includes(diag.readiness as string)
      ? { diagnostic: { scores: record(diag.scores, (x) => (typeof x === 'number' ? x : null), dropped), readiness: diag.readiness, recommendedStart: str(diag.recommendedStart, 's1'), takenAt: num(diag.takenAt) } }
      : {}),
  };

  // settings
  const st = isObj(root.settings) ? root.settings : {};
  const co = isObj(st.consents) ? st.consents : {};
  raw.settings = {
    theme: ['system', 'light', 'dark'].includes(st.theme as string) ? st.theme : d.settings.theme,
    dataSaver: st.dataSaver === true,
    reducedMotion: st.reducedMotion === true,
    consents: { analytics: typeof co.analytics === 'boolean' ? co.analytics : d.settings.consents.analytics, ai: co.ai === true, learningAnalytics: false },
  };

  raw.progress = record(root.progress, (x) => (isObj(x) && (x.state === 'done' || x.state === 'in_progress') ? { state: x.state, ...(typeof x.score === 'number' ? { score: x.score } : {}), attempts: num(x.attempts), updatedAt: num(x.updatedAt) } : null), dropped);
  raw.mastery = record(root.mastery, (x) =>
    isObj(x) && Array.isArray(x.evidence)
      ? { level: num(x.level), box: num(x.box, 1), dueAt: typeof x.dueAt === 'number' ? x.dueAt : null, evidence: x.evidence.filter(isObj).map((e) => ({ source: str(e.source), score: num(e.score), ts: num(e.ts) })) }
      : null, dropped);
  raw.xp = Math.max(0, num(root.xp));
  raw.badges = Array.isArray(root.badges) ? root.badges.filter((b): b is Record<string, unknown> => isObj(b) && typeof b.id === 'string').map((b) => ({ id: b.id as string, ts: num(b.ts) })) : [];
  raw.review = Array.isArray(root.review)
    ? root.review.filter((r): r is Record<string, unknown> => isObj(r) && typeof r.id === 'string' && typeof r.skill === 'string').map((r) => ({ id: r.id as string, skill: r.skill as string, box: num(r.box, 1), dueAt: num(r.dueAt), lastResult: r.lastResult === 'benar' ? 'benar' : 'salah' }))
    : [];
  raw.lessonPos = record(root.lessonPos, (x) => (typeof x === 'number' && x >= 0 ? Math.floor(x) : null), dropped);
  raw.moduleViews = record(root.moduleViews, (x) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? Math.floor(x) : null), dropped);
  const knownEnrichmentIds = new Set<string>(ENRICHMENT_DEFS.map((item) => item.id));
  raw.enrichment = record(root.enrichment, (x) => (isObj(x) && typeof x.completedAt === 'number' && Number.isFinite(x.completedAt) ? { completedAt: x.completedAt } : null), dropped);
  raw.enrichment = Object.fromEntries(Object.entries(raw.enrichment as Record<string, { completedAt: number }>).filter(([id]) => knownEnrichmentIds.has(id)));
  raw.events = Array.isArray(root.events)
    ? root.events.filter((e): e is Record<string, unknown> => isObj(e) && typeof e.name === 'string').slice(-500).map((e) => ({ id: str(e.id, String(num(e.ts))), name: e.name as string, props: isObj(e.props) ? e.props : {}, ts: num(e.ts) }))
    : [];

  // projects
  const projects: Project[] = Array.isArray(root.projects)
    ? root.projects.filter((x): x is Record<string, unknown> => isObj(x) && typeof x.id === 'string').map((x) => ({ id: x.id as string, title: str(x.title, 'Penelitian Pertamaku'), track: 'quant' as const, status: x.status === 'selesai' ? 'selesai' as const : 'aktif' as const, createdAt: num(x.createdAt), alignment: cleanAlignment(x.alignment) }))
    : [];
  raw.projects = projects;
  const projectIds = new Set(projects.map((x) => x.id));

  // artifacts + versions
  const artifacts: Artifact[] = [];
  if (Array.isArray(root.artifacts)) {
    for (const a of root.artifacts) {
      if (!isObj(a) || typeof a.id !== 'string' || !BLOCK_TYPES.includes(a.type as BlockType) || !Array.isArray(a.blocks)) {
        dropped.n++;
        continue;
      }
      let projectId = str(a.projectId);
      if (!projectIds.has(projectId)) {
        if (projects[0]) projectId = projects[0].id;
        else {
          dropped.n++;
          continue;
        }
      }
      artifacts.push({
        id: a.id, projectId, type: a.type as BlockType, stageId: str(a.stageId, 's1'), title: str(a.title), updatedAt: num(a.updatedAt),
        blocks: a.blocks.map(cleanBlock).filter((b): b is Block => b !== null),
      });
    }
  }
  raw.artifacts = artifacts;
  const artifactIds = new Set(artifacts.map((a) => a.id));
  raw.versions = Array.isArray(root.versions)
    ? root.versions.filter((v): v is Record<string, unknown> => isObj(v) && typeof v.id === 'string' && typeof v.artifactId === 'string' && artifactIds.has(v.artifactId) && Array.isArray(v.blocks)).map((v): ArtifactVersion => ({ id: v.id as string, artifactId: v.artifactId as string, blocks: (v.blocks as unknown[]).map(cleanBlock).filter((b): b is Block => b !== null), ts: num(v.ts), note: str(v.note) })).slice(-200)
    : [];

  // rencana analisis berformat lama
  if (Array.isArray(root.analysisPlans)) {
    raw.analysisPlans = root.analysisPlans
      .filter((x): x is Record<string, unknown> => isObj(x) && typeof x.methodId === 'string' && typeof x.methodName === 'string')
      .map((x) => ({ id: str(x.id, String(num(x.ts))), methodId: x.methodId as string, methodName: x.methodName as string, answers: record(x.answers, (y) => (typeof y === 'string' ? y : null), dropped), reason: str(x.reason), ts: num(x.ts) }));
  }

  if (dropped.n > 0) warnings.push(`${dropped.n} entri yang tidak valid dilewati.`);
  if (artifacts.length > 0 && projects.length === 0) warnings.push('Artefak ditemukan tanpa proyek.');

  const { state, fromVersion } = migrateState(raw);
  if (fromVersion < SCHEMA_VERSION) warnings.push('Berkas berformat lama; data dibawa ke format terbaru saat diimpor.');

  return {
    ok: true,
    state,
    warnings,
    summary: {
      exportedAt: typeof root.exportedAt === 'string' ? root.exportedAt : undefined,
      fromVersion,
      projects: state.projects.length,
      artifacts: state.artifacts.length,
      filledArtifacts: state.artifacts.filter((a) => a.blocks.some((b) => b.text.trim())).length,
      versions: state.versions.length,
      completedItems: Object.values(state.progress).filter((x) => x.state === 'done').length,
      xp: state.xp,
      badges: state.badges.length,
    },
  };
}
