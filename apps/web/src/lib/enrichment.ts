import type { EnrichmentAward } from './types';

/**
 * Capaian pengayaan yang memiliki bukti penyelesaian nyata.
 * XP tidak dipakai sebagai nilai sertifikat; setiap misi bernilai tetap dan hanya dihitung sekali.
 */
export const ENRICHMENT_DEFS = [
  {
    id: 'sampling-lab',
    phase: 'B',
    title: 'Laboratorium Metode Sampling',
    description: 'Menyelesaikan prediksi, observasi, dan penjelasan pada simulasi metode sampling.',
    points: 2,
  },
  {
    id: 'research-sim',
    phase: 'C',
    title: 'Rancang Penelitian',
    description: 'Menuntaskan seluruh delapan tahap rancangan penelitian dan menyimpan laporan.',
    points: 2,
  },
  {
    id: 'alignment-builder',
    phase: 'B',
    title: 'Peta Hubungan Antarbagian',
    description: 'Melengkapi indikator hubungan masalah, pertanyaan, tujuan, variabel, dan metode pada peta hubungan antarbagian.',
    points: 2,
  },
  {
    id: 'statlab-analysis',
    phase: 'C',
    title: 'Analisis StatLab',
    description: 'Berhasil menjalankan satu analisis StatLab setelah pemeriksaan prasyarat data.',
    points: 2,
  },
  {
    id: 'proposal-complete',
    phase: 'C',
    title: 'Draf Proposal Terhimpun',
    description: 'Seluruh bagian wajib sudah memiliki bahan awal dari artefak dan refleksi; mutu ilmiah tetap perlu ditinjau.',
    points: 2,
  },
] as const;

export type EnrichmentId = (typeof ENRICHMENT_DEFS)[number]['id'];
export const ENRICHMENT_MAX_POINTS = ENRICHMENT_DEFS.reduce((sum, item) => sum + item.points, 0);

export function enrichmentSummary(awards: Record<string, EnrichmentAward>, phase?: 'A' | 'B' | 'C') {
  const relevant = ENRICHMENT_DEFS.filter((item) => !phase || item.phase === phase);
  const completed = relevant.filter((item) => Boolean(awards[item.id]));
  const maxPoints = relevant.reduce((sum, item) => sum + item.points, 0);
  const points = completed.reduce((sum, item) => sum + item.points, 0);
  return { completed, points, maxPoints, relevant };
}
