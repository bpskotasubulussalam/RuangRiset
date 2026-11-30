import stagesJson from '@content/stages.json';
import skillsJson from '@content/skills.json';
import diagnosticJson from '@content/diagnostic.json';
import m1 from '@content/modules/m1.json';
import m2 from '@content/modules/m2.json';
import m3 from '@content/modules/m3.json';
import m4 from '@content/modules/m4.json';
import m5 from '@content/modules/m5.json';
import m6 from '@content/modules/m6.json';
import m7 from '@content/modules/m7.json';
import m8 from '@content/modules/m8.json';
import m9 from '@content/modules/m9.json';
import m10 from '@content/modules/m10.json';
import m11 from '@content/modules/m11.json';
import m12 from '@content/modules/m12.json';
import m13 from '@content/modules/m13.json';
import m14 from '@content/modules/m14.json';
import quizA from '@content/quizzes/A.json';
import quizB from '@content/quizzes/B.json';
import quizC from '@content/quizzes/C.json';
import type { ModuleDef, PhaseQuiz, QuizItem, SkillDef, StageDef } from './types';

export const stages = stagesJson as StageDef[];
export const skills = skillsJson as SkillDef[];
export const diagnosticItems = diagnosticJson as QuizItem[];
export const modules: ModuleDef[] = [m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12, m13, m14] as ModuleDef[];
export const phaseQuizzes: PhaseQuiz[] = [quizA, quizB, quizC] as unknown as PhaseQuiz[];
export const phaseQuizByPhase = new Map(phaseQuizzes.map((q) => [q.phase, q]));

export const stageById = new Map(stages.map((s) => [s.id, s]));
export const moduleById = new Map(modules.map((m) => [m.id, m]));
export const skillById = new Map(skills.map((s) => [s.id, s]));

export const PHASES: Record<string, { name: string; color: string; stages: string; desc: string }> = {
  A: { name: 'Fondasi Penelitian', color: 'var(--color-phase-a)', stages: 'Tahap 1–2', desc: 'Kesiapan meneliti serta identifikasi topik dan masalah penelitian.' },
  B: { name: 'Perancangan Penelitian', color: 'var(--color-phase-b)', stages: 'Tahap 3–5', desc: 'Pertanyaan, tujuan, hipotesis, desain, serta rencana pengumpulan data.' },
  C: { name: 'Analisis & Penulisan', color: 'var(--color-phase-c)', stages: 'Tahap 6–9', desc: 'Pengolahan data, analisis statistik, interpretasi, hingga naskah utuh.' },
};

export function allQuizItems(): QuizItem[] {
  return phaseQuizzes.flatMap((q) => q.items);
}

export function quizItemById(id: string): QuizItem | undefined {
  return allQuizItems().find((q) => q.id === id) ?? diagnosticItems.find((q) => q.id === id);
}

export function phaseQuizFor(phase: string): PhaseQuiz | undefined {
  return phaseQuizzes.find((q) => q.phase === phase);
}

export function stageModules(stageId: string): ModuleDef[] {
  return modules.filter((m) => m.stageId === stageId).sort((a, b) => a.order - b.order);
}

// Setiap modul harus ditandai selesai setelah seluruh kartu dan aktivitas dituntaskan.
// Refleksi tahap tetap menjadi syarat wajib terpisah dari modul.
export const stageRefleksiId = (stageId: string) => `reflect:${stageId}`;

export function stageRequiredKeys(stageId: string): string[] {
  const mods = stageModules(stageId);
  return [
    ...mods.flatMap((mod) => [`module:${mod.id}`, ...mod.activities.map((activity) => activity.id)]),
    stageRefleksiId(stageId),
  ];
}

export function stageProgress(stageId: string, progress: Record<string, { state: string }>): number {
  const keys = stageRequiredKeys(stageId);
  if (keys.length === 0) return 0;
  const done = keys.filter((id) => progress[id]?.state === 'done').length;
  return done / keys.length;
}

/** Tahap yang berada sebelum tahap awal rekomendasi asesmen: boleh dilewati (informasi saja, tidak dikunci). */
export function skippableStageIds(recommendedStart?: string): string[] {
  const startIdx = stages.findIndex((s) => s.id === recommendedStart);
  return startIdx > 0 ? stages.slice(0, startIdx).map((s) => s.id) : [];
}

/**
 * Tahap aktif untuk tombol "Lanjutkan": tahap pertama yang belum tuntas, dimulai dari
 * tahap awal rekomendasi asesmen. Tahap yang dilewati baru ditawarkan setelah tahap-tahap
 * di depannya tuntas.
 */
export function currentStageId(progress: Record<string, { state: string }>, recommendedStart?: string): string {
  const startIdx = Math.max(0, stages.findIndex((s) => s.id === recommendedStart));
  const ordered = [...stages.slice(startIdx), ...stages.slice(0, startIdx)];
  for (const s of ordered) {
    if (stageProgress(s.id, progress) < 1) return s.id;
  }
  return stages[stages.length - 1].id;
}

export const SIM_META: Record<string, { title: string; desc: string; icon: string; skills: string[] }> = {
  'descriptive-stats': { title: 'Pemusatan & Penyebaran Data', desc: 'Tambahkan pencilan dan bandingkan reaksi rata-rata, median, simpangan baku, serta IQR.', icon: 'Calculator', skills: ['deskriptif'] },
  'power-lab': { title: 'Galat Uji & Kuasa Uji', desc: 'Lihat galat tipe I, galat tipe II, dan kuasa uji berubah mengikuti efek, ukuran sampel, dan α.', icon: 'FlaskConical', skills: ['ujihipotesis', 'sampling'] },
  'normal-distribution': { title: 'Distribusi Normal', desc: 'Geser μ dan σ, lalu prediksikan luas area di bawah kurva lonceng.', icon: 'Bell', skills: ['distribusi'] },
  'sampling-clt': { title: 'Teorema Limit Pusat', desc: 'Ambil sampel berulang dan amati distribusi rata-rata sampel mendekati normal.', icon: 'Layers', skills: ['sampling', 'distribusi'] },
  'correlation-guess': { title: 'Estimasi Korelasi', desc: 'Amati scatter plot, estimasikan nilai r, lalu geser titik dan amati perubahan r secara langsung.', icon: 'ScatterChart', skills: ['korelasi'] },
  'regression-play': { title: 'Regresi Interaktif', desc: 'Geser titik data dan amati garis OLS, residual, serta R² berubah secara langsung.', icon: 'TrendingUp', skills: ['regresi'] },
  'pvalue-lab': { title: 'Laboratorium Nilai-p', desc: 'Geser statistik observasi, amati area p, dan pahami kapan H0 ditolak.', icon: 'Gauge', skills: ['ujihipotesis'] },
  'ci-capture': { title: 'Selang Kepercayaan', desc: 'Tarik sampel berulang dan amati proporsi selang kepercayaan yang menangkap μ.', icon: 'Target', skills: ['ujihipotesis'] },
  'sampling-methods': { title: 'Laboratorium Metode Sampling', desc: 'Bandingkan acak sederhana, sistematis, berstrata, dan klaster melalui sampel serta distribusi estimasinya.', icon: 'Grid3X3', skills: ['sampling'] },
};