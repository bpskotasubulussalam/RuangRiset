import { create } from 'zustand';
import { clearCurrentUserData, getDbScope, loadState, saveState } from './db';
import {
  BADGES,
  XP,
  leitnerNext,
  levelFromXp,
  masteryLevel,
  newlyEarnedBadges,
  readinessFromScores,
  uid,
} from './engine';
import { addEdge, alignmentAllGreen, editNode, releaseNode, removeEdge, removeNode, syncAlignment } from './alignment';
import { ARTIFACT_META, STAGE_FOR_TYPE, planToBlock, upsertBlock } from './artifacts';
import { celebrate } from './celebrate';
import { migrateState } from './migrate';
import { ENRICHMENT_DEFS, type EnrichmentId } from './enrichment';
import { PERSIST_KEYS, defaultState } from './state';
import type {
  AlignEdge,
  AlignNode,
  Alignment,
  AnalysisPlan,
  Artifact,
  Block,
  BlockType,
  PersistedState,
  Project,
  Settings,
} from './types';

export interface Toast {
  id: string;
  msg: string;
  kind: 'info' | 'success' | 'badge' | 'level';
}

interface Store extends PersistedState {
  hydrated: boolean;
  toasts: Toast[];
  hydrate: () => Promise<void>;
  flushPersist: () => Promise<void>;
  toast: (msg: string, kind?: Toast['kind']) => void;
  dismissToast: (id: string) => void;
  addEvent: (name: string, props?: Record<string, unknown>) => void;
  awardXp: (amount: number, reason: string) => void;
  finishOnboarding: (name: string, goal: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  finishDiagnostic: (scores: Record<string, number>, recommendedStart: string) => void;
  completeActivity: (id: string, opts?: { score?: number; xp?: number }) => void;
  completeEnrichment: (id: EnrichmentId) => void;
  startActivity: (id: string) => void;
  recordQuizItem: (itemId: string, skill: string, correct: boolean, source?: string) => void;
  saveArtifact: (type: BlockType, stageId: string, title: string, blocks: Block[], note?: string) => void;
  addAlignNode: (node: Omit<AlignNode, 'id'>) => string;
  updateAlignNode: (id: string, patch: Partial<AlignNode>) => void;
  removeAlignNode: (id: string) => void;
  addAlignEdge: (edge: AlignEdge) => void;
  removeAlignEdge: (from: string, to: string) => void;
  /** Mengembalikan elemen otomatis yang sudah disunting agar kembali mengikuti artefak. */
  releaseAlignNode: (id: string) => void;
  /** Menyinkronkan ulang peta keselarasan dari artefak (isian manual tetap menang). */
  syncAlignmentFromArtifacts: () => void;
  /** Mengganti seluruh data dengan hasil impor portofolio; data lama dicadangkan lebih dulu. */
  importState: (next: PersistedState) => Promise<void>;
  saveAnalysisPlan: (plan: Omit<AnalysisPlan, 'id' | 'ts'>) => void;
  setLessonPos: (moduleId: string, pos: number) => void;
  recordModuleView: (moduleId: string) => void;
  resetAll: () => Promise<void>;
}

const defaults: PersistedState = defaultState();

function slice(s: Store): PersistedState {
  const out = {} as PersistedState;
  for (const k of PERSIST_KEYS) (out as unknown as Record<string, unknown>)[k] = s[k];
  return out;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let pendingPersist: { state: PersistedState; scope: string } | null = null;
async function flushScheduledPersist() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = null;
  const pending = pendingPersist;
  pendingPersist = null;
  if (pending) {
    try { await saveState('state', pending.state, pending.scope); }
    catch (error) { pendingPersist = pending; throw error; }
  }
}
function schedulePersist(get: () => Store) {
  // Capture both the account scope and the state snapshot when the change occurs.
  // A later login must never redirect a pending write into another user's namespace.
  pendingPersist = { state: slice(get()), scope: getDbScope() };
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { void flushScheduledPersist(); }, 400);
}

export const useStore = create<Store>((set, get) => {
  /** Isi peta keselarasan proyek aktif dari artefaknya (elemen yang disunting manual tidak ditimpa). */
  const syncProject = () => {
    const s = get();
    const p = s.projects[0];
    if (!p) return;
    const next = syncAlignment(p.alignment, s.artifacts.filter((a) => a.projectId === p.id));
    if (next !== p.alignment) set({ projects: s.projects.map((x, i) => (i === 0 ? { ...x, alignment: next } : x)) });
  };
  const mutateAlignment = (fn: (a: Alignment) => Alignment) =>
    set((s) => ({ projects: s.projects.map((p, i) => (i === 0 ? { ...p, alignment: fn(p.alignment) } : p)) }));

  const afterChange = () => {
    const s = get();
    const earned = newlyEarnedBadges(s);
    if (earned.length > 0) {
      set({ badges: [...s.badges, ...earned.map((b) => ({ id: b.id, ts: Date.now() }))] });
      for (const b of earned) get().toast(`Lencana kompetensi diperoleh: ${b.name}`, 'badge');
      celebrate(false);
    }
    schedulePersist(get);
  };

  return {
    ...defaults,
    hydrated: false,
    toasts: [],
    flushPersist: flushScheduledPersist,

    hydrate: async () => {
      const saved = await loadState<unknown>('state');
      if (saved) {
        const { state, fromVersion, migrated } = migrateState(saved);
        // Cadangan data lama sebelum migrasi pertama; tulis dulu agar tidak ada jalur yang menghilangkan data.
        if (migrated) await saveState(`state:backup:v${fromVersion}`, saved).catch(() => undefined);
        set({ ...defaultState(), ...state, hydrated: true });
        syncProject();
        if (migrated || get().projects[0]?.alignment !== state.projects[0]?.alignment) void saveState('state', slice(get()));
      } else {
        set({ ...defaultState(), hydrated: true });
      }
    },

    toast: (msg, kind = 'info') => {
      const id = uid();
      set((s) => ({ toasts: [...s.toasts.slice(-3), { id, msg, kind }] }));
      setTimeout(() => get().dismissToast(id), 4200);
    },

    dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

    addEvent: (name, props = {}) => {
      set((s) => ({
        events: [...s.events.slice(-499), { id: uid(), name, props, ts: Date.now() }],
      }));
      schedulePersist(get);
    },

    awardXp: (amount, reason) => {
      const before = levelFromXp(get().xp).level;
      set((s) => ({ xp: s.xp + amount }));
      get().addEvent('xp', { amount, reason });
      const after = levelFromXp(get().xp);
      if (after.level > before) {
        get().toast(`Anda naik ke Tingkat Kompetensi ${after.name}.`, 'level');
        celebrate(true);
      }
      afterChange();
    },

    finishOnboarding: (name, goal) => {
      const project: Project = {
        id: uid(),
        title: 'Penelitian Pertamaku',
        track: 'quant',
        status: 'aktif',
        createdAt: Date.now(),
        alignment: { nodes: [], edges: [] },
      };
      set((s) => ({
        profile: { ...s.profile, name, goal, onboarded: true, createdAt: Date.now() },
        projects: [project],
      }));
      get().addEvent('onboarding', { goal });
      afterChange();
    },

    updateSettings: (patch) => {
      set((s) => ({ settings: { ...s.settings, ...patch } }));
      // Langsung tulis: navigasi cepat bisa mendahului debounce dan membatalkan perubahan.
      void saveState('state', slice(get()));
    },

    finishDiagnostic: (scores, recommendedStart) => {
      set((s) => ({
        profile: {
          ...s.profile,
          diagnostic: {
            scores,
            readiness: readinessFromScores(scores),
            recommendedStart,
            takenAt: Date.now(),
          },
        },
      }));
      for (const [skill, score] of Object.entries(scores)) {
        const prev = get().mastery[skill];
        const evidence = [...(prev?.evidence ?? []), { source: 'diagnostic', score, ts: Date.now() }];
        set((s) => ({
          mastery: { ...s.mastery, [skill]: { level: masteryLevel(evidence), evidence, box: prev?.box ?? 1, dueAt: prev?.dueAt ?? null } },
        }));
      }
      get().awardXp(XP.diagnosticFinish, 'diagnostic');
      get().addEvent('diagnostic', { readiness: readinessFromScores(scores) });
      afterChange();
    },

    startActivity: (id) => {
      if (get().progress[id]) return;
      set((s) => ({
        progress: { ...s.progress, [id]: { state: 'in_progress', attempts: 0, updatedAt: Date.now() } },
      }));
      schedulePersist(get);
    },

    completeActivity: (id, opts = {}) => {
      const prev = get().progress[id];
      const wasDone = prev?.state === 'done';
      const bestScore = opts.score === undefined
        ? prev?.score
        : Math.max(prev?.score ?? Number.NEGATIVE_INFINITY, opts.score);
      set((s) => ({
        progress: {
          ...s.progress,
          [id]: {
            state: 'done',
            score: bestScore,
            attempts: (prev?.attempts ?? 0) + 1,
            updatedAt: Date.now(),
          },
        },
      }));
      // Nilai terbaik tidak pernah ditimpa percobaan yang lebih rendah; XP penyelesaian hanya sekali.
      if (opts.xp && !wasDone) get().awardXp(opts.xp, id);
      get().addEvent('activity_done', { id, score: opts.score, bestScore });
      afterChange();
    },

    completeEnrichment: (id) => {
      const definition = ENRICHMENT_DEFS.find((item) => item.id === id);
      if (!definition || get().enrichment[id]) return;
      const completedAt = Date.now();
      set((s) => ({ enrichment: { ...s.enrichment, [id]: { completedAt } } }));
      get().addEvent('enrichment_complete', { id, points: definition.points, title: definition.title });
      get().toast(`Capaian pengayaan: ${definition.title} · +${definition.points} nilai sertifikat.`, 'success');
      afterChange();
    },

    recordQuizItem: (itemId, skill, correct, source = 'quiz') => {
      const now = Date.now();
      const prev = get().mastery[skill];
      const evidence = [...(prev?.evidence ?? []), { source: `${source}:${itemId}`, score: correct ? 1 : 0, ts: now }].slice(-30);
      const existing = get().review.find((r) => r.id === itemId);
      const { box, dueAt } = leitnerNext(existing?.box ?? 1, correct, now);
      set((s) => ({
        mastery: {
          ...s.mastery,
          [skill]: { level: masteryLevel(evidence), evidence, box: s.mastery[skill]?.box ?? 1, dueAt: s.mastery[skill]?.dueAt ?? null },
        },
        review: correct && existing && existing.box >= 5
          ? s.review.filter((r) => r.id !== itemId)
          : [
              ...s.review.filter((r) => r.id !== itemId),
              { id: itemId, skill, box, dueAt, lastResult: correct ? 'benar' : 'salah' },
            ],
      }));
      get().awardXp(correct ? (source === 'review' ? XP.reviewCorrect : XP.quizCorrectFirst) : 0, `quiz:${itemId}`);
      if (source === 'review' && correct) get().addEvent('review_correct', { itemId });
      afterChange();
    },

    saveArtifact: (type, stageId, title, blocks, note = 'Perubahan disimpan') => {
      const project = get().projects[0];
      if (!project) return;
      const existing = get().artifacts.find((a) => a.projectId === project.id && a.type === type);
      const id = existing?.id ?? uid();
      const artifact: Artifact = {
        id,
        projectId: project.id,
        type,
        stageId,
        title,
        blocks,
        updatedAt: Date.now(),
      };
      set((s) => ({
        artifacts: existing ? s.artifacts.map((a) => (a.id === id ? artifact : a)) : [...s.artifacts, artifact],
        versions: [...s.versions, { id: uid(), artifactId: id, blocks, ts: Date.now(), note }].slice(-200),
      }));
      get().addEvent('artifact_saved', { type, blocks: blocks.length });
      if (!existing) get().awardXp(XP.artifactSave, 'artifact');
      syncProject();
      afterChange();
    },

    addAlignNode: (node) => {
      const id = uid();
      mutateAlignment((a) => ({ ...a, nodes: [...a.nodes, { ...node, id }] }));
      afterChange();
      return id;
    },

    updateAlignNode: (id, patch) => {
      mutateAlignment((a) => editNode(a, id, patch));
      afterChange();
    },

    removeAlignNode: (id) => {
      mutateAlignment((a) => removeNode(a, id));
      afterChange();
    },

    addAlignEdge: (edge) => {
      const p = get().projects[0];
      if (!p || p.alignment.edges.some((e) => e.from === edge.from && e.to === edge.to)) return;
      mutateAlignment((a) => addEdge(a, edge));
      if (alignmentAllGreen(get().projects[0].alignment)) {
        get().addEvent('alignment_all_green', {});
        get().toast('Semua indikator hubungan otomatis terpenuhi. Tetap tinjau alasan metodologisnya.', 'success');
        celebrate(false);
      }
      afterChange();
    },

    removeAlignEdge: (from, to) => {
      mutateAlignment((a) => removeEdge(a, from, to));
      afterChange();
    },

    releaseAlignNode: (id) => {
      mutateAlignment((a) => releaseNode(a, id));
      syncProject();
      afterChange();
    },

    syncAlignmentFromArtifacts: () => {
      syncProject();
      afterChange();
    },

    saveAnalysisPlan: (plan) => {
      const full: AnalysisPlan = { ...plan, id: uid(), ts: Date.now() };
      const project = get().projects[0];
      const existing = project ? get().artifacts.find((a) => a.projectId === project.id && a.type === 'analysis_plan') : undefined;
      // Satu sumber kebenaran: rencana disimpan sebagai blok artefak `analysis_plan`; riwayatnya adalah versi artefak.
      get().saveArtifact(
        'analysis_plan',
        STAGE_FOR_TYPE.analysis_plan,
        ARTIFACT_META.analysis_plan.title,
        upsertBlock(existing?.blocks ?? [], planToBlock(full)),
        'Disusun melalui Navigator Analisis',
      );
      get().awardXp(XP.navigatorFinish, 'navigator');
      get().addEvent('analysis_plan', { method: plan.methodId });
      afterChange();
    },

    setLessonPos: (moduleId, pos) => {
      if (get().lessonPos[moduleId] === pos) return;
      set((s) => ({ lessonPos: { ...s.lessonPos, [moduleId]: pos } }));
      schedulePersist(get);
    },

    recordModuleView: (moduleId) => {
      if (!moduleId) return;
      set((s) => ({ moduleViews: { ...s.moduleViews, [moduleId]: (s.moduleViews[moduleId] || 0) + 1 } }));
      get().addEvent('module_open', { moduleId });
      schedulePersist(get);
    },

    importState: async (next) => {
      await flushScheduledPersist().catch(() => { pendingPersist = null; });
      // Cadangan data saat ini agar impor yang keliru masih bisa dipulihkan.
      await saveState('state:backup:before-import', slice(get())).catch(() => undefined);
      set({ ...defaultState(), ...next, hydrated: true });
      syncProject();
      await saveState('state', slice(get()));
    },

    resetAll: async () => {
      await flushScheduledPersist().catch(() => { pendingPersist = null; });
      await clearCurrentUserData();
      set({ ...defaults, hydrated: true, toasts: [] });
    },
  };
});

export function useCurrentProject(): Project | undefined {
  return useStore((s) => s.projects[0]);
}

// Tulisan tertunda (debounce 400ms) harus tetap selamat saat tab ditutup atau pindah halaman.
function flushPersist() {
  void flushScheduledPersist().catch(() => undefined);
}
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushPersist);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushPersist();
  });
}

export const BADGE_DEFS = BADGES;