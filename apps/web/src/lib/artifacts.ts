import type { AnalysisPlan, Artifact, ArtifactVersion, Block, BlockType } from './types';

export const ARTIFACT_META: Record<BlockType, { title: string; desc: string }> = {
  masalah: { title: 'Rumusan Masalah', desc: 'Kesenjangan antara harapan dan kenyataan yang menjadi latar belakang penelitian.' },
  pertanyaan: { title: 'Pertanyaan Penelitian', desc: 'Pertanyaan spesifik yang dapat dijawab dengan data.' },
  tujuan: { title: 'Tujuan Penelitian', desc: 'Sasaran yang ingin dicapai, selaras dengan pertanyaan penelitian.' },
  hipotesis: { title: 'Hipotesis', desc: 'Dugaan sementara yang diuji: H0 dan H1.' },
  variabel: { title: 'Peta Variabel', desc: 'Variabel, definisi operasional, dan skala.' },
  desain: { title: 'Desain Penelitian', desc: 'Rancangan: partisipan, perlakuan, pembanding, dan waktu pengukuran.' },
  instrumen: { title: 'Rancangan Instrumen', desc: 'Kisi-kisi, butir, dan rencana uji validitas.' },
  analysis_plan: { title: 'Rencana Analisis', desc: 'Metode terpilih beserta alasan pemilihannya dan asumsi yang menyertainya.' },
  draft: { title: 'Draf Hasil & Naskah', desc: 'Paragraf hasil, interpretasi, dan susunan naskah.' },
  refleksi: { title: 'Refleksi Tahap', desc: 'Refleksi wajib di tiap tahap. Dilampirkan pada proposal sebagai Catatan Proses.' },
  catatan: { title: 'Catatan Modul', desc: 'Catatan pribadi yang Anda tulis saat mempelajari tiap modul.' },
  laporan: { title: 'Laporan Praktik', desc: 'Laporan otomatis dari Olah & Analisis Data dan Rancang Penelitian.' },
};

export const ARTIFACT_ORDER: BlockType[] = ['masalah', 'pertanyaan', 'tujuan', 'hipotesis', 'variabel', 'desain', 'instrumen', 'analysis_plan', 'draft', 'refleksi', 'catatan', 'laporan'];

/** Tahap tempat tiap tipe artefak diajarkan (satu sumber untuk Ruang Kerja dan penyimpanan). */
export const STAGE_FOR_TYPE: Record<BlockType, string> = {
  masalah: 's2',
  pertanyaan: 's3',
  tujuan: 's3',
  hipotesis: 's3',
  variabel: 's4',
  desain: 's4',
  instrumen: 's5',
  analysis_plan: 's7',
  draft: 's8',
  refleksi: 's1',
  catatan: 's1',
  laporan: 's6',
};

/** Pemisahan koleksi: kelompok blok `catatan` lama menurut awalan id-nya. */
export function typeForLegacyCatatanBlock(blockId: string): BlockType {
  if (blockId.startsWith('refleksi:')) return 'refleksi';
  if (blockId.startsWith('lab-report:') || blockId.startsWith('researchsim:')) return 'laporan';
  return 'catatan';
}

export const NAVIGATOR_BLOCK_ID = 'navigator-plan';

/** Rencana analisis dari Navigator disimpan sebagai blok artefak `analysis_plan` (satu sumber kebenaran). */
export function planToBlock(plan: AnalysisPlan): Block {
  return {
    id: NAVIGATOR_BLOCK_ID,
    type: 'analysis_plan',
    text: `**Metode terpilih: ${plan.methodName}**\n\nAlasan: ${plan.reason}`,
    meta: { id: plan.id, methodId: plan.methodId, methodName: plan.methodName, answers: plan.answers, reason: plan.reason, ts: plan.ts },
  };
}

function planFromBlock(b: Block): AnalysisPlan | null {
  const m = b.meta;
  if (b.id !== NAVIGATOR_BLOCK_ID || !m || typeof m.methodId !== 'string' || typeof m.methodName !== 'string') return null;
  const ts = typeof m.ts === 'number' ? m.ts : 0;
  return {
    id: typeof m.id === 'string' ? m.id : String(ts),
    methodId: m.methodId,
    methodName: m.methodName,
    answers: (m.answers && typeof m.answers === 'object' ? m.answers : {}) as Record<string, string>,
    reason: typeof m.reason === 'string' ? m.reason : '',
    ts,
  };
}

/** Riwayat rencana Navigator: blok aktif ditambah seluruh versi artefak `analysis_plan`, tanpa duplikat, lama → baru. */
export function listAnalysisPlans(artifacts: Artifact[], versions: ArtifactVersion[]): AnalysisPlan[] {
  const ids = new Set(artifacts.filter((a) => a.type === 'analysis_plan').map((a) => a.id));
  const found = new Map<string, AnalysisPlan>();
  const take = (blocks: Block[]) => {
    for (const b of blocks) {
      const p = planFromBlock(b);
      if (p && !found.has(`${p.ts}|${p.methodId}`)) found.set(`${p.ts}|${p.methodId}`, p);
    }
  };
  for (const a of artifacts) if (a.type === 'analysis_plan') take(a.blocks);
  for (const v of versions) if (ids.has(v.artifactId)) take(v.blocks);
  return [...found.values()].sort((x, y) => x.ts - y.ts);
}

export function upsertBlock(blocks: Block[], block: Block): Block[] {
  const exists = blocks.some((b) => b.id === block.id);
  return exists ? blocks.map((b) => (b.id === block.id ? block : b)) : [...blocks, block];
}

export function blocksToMarkdown(title: string, blocks: Block[]): string {
  const lines = [`# ${title}`, ''];
  for (const b of blocks) {
    if (!b.text.trim()) continue;
    lines.push(b.text.trim(), '');
  }
  return lines.join('\n');
}