import { NAVIGATOR_BLOCK_ID } from './artifacts';
import type { BadgeEarn, MasteryEntry, PersistedState, ReviewItem } from './types';

export const LEVELS = [
  { xp: 0, name: 'Peserta' },
  { xp: 100, name: 'Statistisi Pertama' },
  { xp: 300, name: 'Statistisi Muda' },
  { xp: 700, name: 'Statistisi Madya' },
  { xp: 1500, name: 'Statistisi Utama' },
] as const;

export function levelFromXp(xp: number) {
  let idx = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i].xp) idx = i;
  }
  const current = LEVELS[idx];
  const next = LEVELS[idx + 1] ?? null;
  const progress = next ? (xp - current.xp) / (next.xp - current.xp) : 1;
  return { level: idx + 1, name: current.name, xp, next, progress: Math.min(1, Math.max(0, progress)) };
}

export const XP = {
  quizCorrectFirst: 10,
  quizCorrectRetry: 5,
  quizFinish: 15,
  simCheckpoint: 8,
  simFinish: 20,
  lessonFinish: 12,
  reflect: 12,
  deliverable: 25,
  artifactSave: 5,
  cleaningFinish: 20,
  navigatorFinish: 15,
  diagnosticFinish: 20,
  reviewCorrect: 8,
} as const;

export function masteryLevel(evidence: { score: number }[]): number {
  if (evidence.length === 0) return 0;
  const recent = evidence.slice(-8);
  const avg = recent.reduce((a, e) => a + e.score, 0) / recent.length;
  if (recent.length < 2) return avg >= 0.8 ? 2 : 1;
  if (avg < 0.4) return 1;
  if (avg < 0.6) return 2;
  if (avg < 0.8) return 3;
  return 4;
}

export const MASTERY_LABELS = ['Pemula', 'Dasar', 'Menengah', 'Mahir', 'Ahli'];

export const LEITNER_INTERVALS_DAYS = [1, 3, 7, 14, 30];
const DAY = 24 * 60 * 60 * 1000;

export function leitnerNext(box: number, correct: boolean, now: number): { box: number; dueAt: number } {
  const nextBox = correct ? Math.min(5, box + 1) : 1;
  const days = LEITNER_INTERVALS_DAYS[nextBox - 1];
  return { box: nextBox, dueAt: now + days * DAY };
}

export function dueReviews(review: ReviewItem[], now: number): ReviewItem[] {
  return review.filter((r) => r.dueAt <= now).sort((a, b) => a.dueAt - b.dueAt);
}

export interface BadgeDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  earned: (s: PersistedState) => boolean;
}

const doneCount = (s: PersistedState, type?: string) =>
  Object.entries(s.progress).filter(([, p]) => p.state === 'done' && (!type || p.attempts > 0)).length;

export const BADGES: BadgeDef[] = [
  {
    id: 'langkah-pertama',
    name: 'Orientasi Program',
    description: 'Menyelesaikan aktivitas pembelajaran pertama.',
    icon: 'Footprints',
    earned: (s) => doneCount(s) >= 1,
  },
  {
    id: 'diagnostik',
    name: 'Asesmen Awal',
    description: 'Menyelesaikan asesmen diagnostik kesiapan awal.',
    icon: 'Compass',
    earned: (s) => !!s.profile.diagnostic,
  },
  {
    id: 'penjelajah-lab',
    name: 'Eksplorasi Simulasi',
    description: 'Mencoba tiga simulasi statistik yang berbeda.',
    icon: 'FlaskConical',
    earned: (s) => new Set(Object.keys(s.progress).filter((k) => k.startsWith('sim:'))).size >= 3,
  },
  {
    id: 'ahli-kuis',
    name: 'Kompetensi Kuis',
    description: 'Mencapai rata-rata skor kuis ≥ 80% (minimal 10 soal).',
    icon: 'Brain',
    earned: (s) => {
      const entries = Object.values(s.mastery).flatMap((m) => m.evidence.filter((e) => e.source.startsWith('quiz:')));
      return entries.length >= 10 && entries.reduce((a, e) => a + e.score, 0) / entries.length >= 0.8;
    },
  },
  {
    id: 'pembersih-data',
    name: 'Penjaminan Mutu Data',
    description: 'Menyelesaikan seluruh alur pembersihan data pada menu Olah & Analisis Data.',
    icon: 'Sparkles',
    earned: (s) => Object.keys(s.progress).some((k) => k.startsWith('lab:') && s.progress[k].state === 'done'),
  },
  {
    id: 'navigator',
    name: 'Perencana Analisis',
    description: 'Menyusun rencana analisis pertama.',
    icon: 'Signpost',
    earned: (s) => s.artifacts.some((a) => a.type === 'analysis_plan' && a.blocks.some((b) => b.id === NAVIGATOR_BLOCK_ID && !!b.meta)),
  },
  {
    id: 'penulis',
    name: 'Penulis Ilmiah',
    description: 'Menulis artefak penelitian pertama.',
    icon: 'PenLine',
    earned: (s) => s.artifacts.some((a) => a.blocks.some((b) => b.text.trim().length > 0)),
  },
  {
    id: 'selaras',
    name: 'Keterkaitan Rancangan',
    description: 'Seluruh indikator hubungan antarbagian rancangan terpenuhi.',
    icon: 'Link2',
    earned: (s) => s.events.some((e) => e.name === 'alignment_all_green'),
  },
  {
    id: 'level-3',
    name: 'Statistisi Muda',
    description: 'Mencapai Tingkat Kompetensi 3.',
    icon: 'TrendingUp',
    earned: (s) => levelFromXp(s.xp).level >= 3,
  },
  {
    id: 'peninjau',
    name: 'Tinjauan Konsisten',
    description: 'Menjawab benar lima soal dalam Tinjauan Berkala.',
    icon: 'RefreshCw',
    earned: (s) => s.events.filter((e) => e.name === 'review_correct').length >= 5,
  },
];

export function newlyEarnedBadges(s: PersistedState): BadgeDef[] {
  const have = new Set(s.badges.map((b: BadgeEarn) => b.id));
  return BADGES.filter((b) => !have.has(b.id) && b.earned(s));
}

export function readinessFromScores(scores: Record<string, number>): 'pemula' | 'menengah' | 'lanjut' {
  const vals = Object.values(scores);
  if (vals.length === 0) return 'pemula';
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  if (avg < 0.4) return 'pemula';
  if (avg < 0.7) return 'menengah';
  return 'lanjut';
}

/** Satu aturan tunggal: kesiapan hasil asesmen → tahap awal yang direkomendasikan. */
export function startStageForReadiness(readiness: 'pemula' | 'menengah' | 'lanjut'): 's1' | 's2' | 's3' {
  return readiness === 'lanjut' ? 's3' : readiness === 'menengah' ? 's2' : 's1';
}

/** Menjepit posisi kartu tersimpan ke rentang valid (0..total-1); nilai rusak → 0. */
export function clampLessonPos(pos: unknown, total: number): number {
  if (typeof pos !== 'number' || !Number.isFinite(pos) || total <= 0) return 0;
  return Math.min(Math.max(Math.trunc(pos), 0), total - 1);
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}