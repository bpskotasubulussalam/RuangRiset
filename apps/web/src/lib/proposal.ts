import type { Artifact, BlockType } from './types';
import { readStructuredReflection, reflectionProposalFragments } from '../features/learn/refleksi';

/**
 * Proposal dirangkai dari artefak pembelajaran, refleksi terstruktur, dan bagian penguatan
 * yang ditulis langsung oleh pengguna. Kelengkapan teks tidak sama dengan validitas ilmiah.
 */

export type SectionStatus = 'kosong' | 'sebagian' | 'lengkap' | 'tidak_diperlukan';

export interface SectionDef {
  id: string;
  title: string;
  /** Petunjuk singkat isi bagian ini. */
  guide: string;
  /** Artefak utama pengisi bagian ini. */
  artifact?: BlockType;
  /** Id isian khusus proposal yang disimpan sebagai blok terpisah pada artefak draft. */
  fieldId?: string;
  /** Id blok yang tidak boleh ikut (blok hasil rakitan otomatis atau di luar lingkup proposal). */
  excludeBlocks?: string[];
  /** Refleksi tahap yang mengisi bagian ini bila artefaknya belum ada (atau sebagai pelengkap). */
  reflectionStage?: string;
  /** Bila true, refleksi dihitung sebagai sumber utama (tidak ada artefak khusus untuk bagian ini). */
  reflectionIsPrimary?: boolean;
  /** primary = sumber utama; fallback = hanya jika artefak kosong; append = selalu ditambahkan sebagai pelengkap. */
  reflectionMode?: 'primary' | 'fallback' | 'append';
  /** Kata minimum agar bagian dianggap lengkap. */
  minWords: number;
  moduleId: string;
  moduleLabel: string;
}

/** Blok yang dihasilkan otomatis atau melampaui proposal: tidak dipakai sebagai isi bagian. */
export const GENERATED_BLOCK_IDS = ['proposal:pratinjau'];

export const PROPOSAL_SECTIONS: SectionDef[] = [
  { id: 'latar', title: 'Latar Belakang', guide: 'Bangun alur dari konteks umum ke masalah spesifik dengan data awal, bukti, dan alasan penelitian perlu dilakukan.', reflectionStage: 's2', reflectionIsPrimary: true, minWords: 25, moduleId: 'm2', moduleLabel: 'Modul 2' },
  { id: 'rumusan', title: 'Rumusan Masalah', guide: 'Jelaskan kesenjangan antara kondisi yang diharapkan dan kondisi nyata, atau hal yang belum diketahui.', artifact: 'masalah', minWords: 12, moduleId: 'm2', moduleLabel: 'Modul 2' },
  { id: 'pertanyaan', title: 'Pertanyaan Penelitian', guide: 'Tuliskan pertanyaan spesifik yang dapat dijawab oleh data dan batasi populasi, konteks, serta periode bila relevan.', artifact: 'pertanyaan', minWords: 6, moduleId: 'm3', moduleLabel: 'Modul 3' },
  { id: 'tujuan', title: 'Tujuan Penelitian', guide: 'Pasangkan setiap tujuan dengan pertanyaan penelitian. Gunakan kata kerja yang tepat untuk keluaran yang hendak diperoleh.', artifact: 'tujuan', minWords: 6, moduleId: 'm3', moduleLabel: 'Modul 3' },
  { id: 'manfaat', title: 'Manfaat Penelitian', guide: 'Bedakan kontribusi akademik, manfaat praktis, dan implikasi kebijakan. Hindari menjanjikan dampak yang tidak dapat dihasilkan oleh desain.', fieldId: 'benefits', minWords: 25, moduleId: 'm2', moduleLabel: 'Panduan Proposal' },
  { id: 'tinjauan', title: 'Tinjauan Pustaka dan Celah Penelitian', guide: 'Sintesis konsep dan penelitian terdahulu. Bandingkan temuan, konteks, metode, dan keterbatasan; jangan hanya menumpuk ringkasan artikel.', fieldId: 'literature', minWords: 60, moduleId: 'm2', moduleLabel: 'Panduan Proposal' },
  { id: 'kerangka', title: 'Landasan Teori dan Kerangka Konseptual', guide: 'Jelaskan teori/konstruk utama dan alur hubungan antarvariabel. Setiap panah dalam kerangka perlu memiliki alasan konseptual atau bukti.', fieldId: 'framework', minWords: 35, moduleId: 'm5', moduleLabel: 'Panduan Proposal' },
  { id: 'hipotesis', title: 'Hipotesis', guide: 'Rumuskan H0 dan H1 hanya jika pertanyaan penelitian memerlukan pengujian hipotesis. Penelitian deskriptif/eksploratif tidak harus memiliki hipotesis statistik.', artifact: 'hipotesis', minWords: 6, moduleId: 'm3', moduleLabel: 'Modul 3' },
  { id: 'variabel', title: 'Variabel dan Definisi Operasional', guide: 'Untuk setiap variabel, jelaskan konstruk, peran, indikator, definisi operasional, cara ukur, satuan/kategori, dan skala pengukuran.', artifact: 'variabel', minWords: 6, moduleId: 'm5', moduleLabel: 'Modul 5' },
  { id: 'desain', title: 'Desain Penelitian', guide: 'Jelaskan pendekatan, jenis desain, unit analisis, lokasi/periode, waktu pengukuran, pembanding/perlakuan, serta batas klaim yang diizinkan desain.', artifact: 'desain', minWords: 12, moduleId: 'm4', moduleLabel: 'Modul 4' },
  { id: 'sampel', title: 'Populasi, Sampel, dan Instrumen', guide: 'Jelaskan populasi sasaran, kerangka sampel, kriteria, teknik pemilihan, dasar ukuran sampel, sumber data/instrumen, dan rencana pengujian instrumen.', artifact: 'instrumen', reflectionStage: 's5', reflectionMode: 'append', minWords: 12, moduleId: 'm7', moduleLabel: 'Modul 7' },
  { id: 'prosedur', title: 'Prosedur Pengumpulan dan Pengendalian Mutu Data', guide: 'Uraikan urutan kerja, perekrutan/pemilihan unit, pelatihan petugas, uji coba, pengumpulan/ekstraksi, pemeriksaan kualitas, dan dokumentasi.', fieldId: 'procedure', minWords: 40, moduleId: 'm7', moduleLabel: 'Panduan Proposal' },
  { id: 'etika', title: 'Etika Penelitian dan Perlindungan Data', guide: 'Terangkan persetujuan partisipan, sifat sukarela, kerahasiaan, keamanan penyimpanan, izin, risiko, dan penanganan data pribadi.', fieldId: 'ethics', minWords: 30, moduleId: 'm7', moduleLabel: 'Panduan Proposal' },
  { id: 'analisis', title: 'Rencana Analisis Data', guide: 'Hubungkan setiap pertanyaan dengan variabel, estimand/keluaran, metode, asumsi, diagnostik, penanganan data hilang, serta ukuran efek/ketidakpastian.', artifact: 'analysis_plan', minWords: 10, moduleId: 'm10', moduleLabel: 'Modul 10' },
  { id: 'interpretasi', title: 'Rencana Interpretasi', guide: 'Rencanakan cara melaporkan estimasi, ukuran efek, interval kepercayaan, nilai-p bila relevan, serta batas kesimpulan. Bedakan hasil, interpretasi, dan dugaan.', artifact: 'draft', excludeBlocks: ['a-m14-deliverable'], reflectionStage: 's8', reflectionMode: 'append', minWords: 12, moduleId: 'm13', moduleLabel: 'Modul 13' },
  { id: 'jadwal', title: 'Jadwal Penelitian', guide: 'Susun tahapan dan rentang waktu yang realistis: telaah pustaka, perizinan, instrumen, uji coba, pengumpulan, pengolahan, analisis, dan penulisan.', fieldId: 'timeline', minWords: 18, moduleId: 'm14', moduleLabel: 'Panduan Proposal' },
  { id: 'referensi', title: 'Daftar Pustaka Awal', guide: 'Cantumkan hanya sumber yang benar-benar dibaca dan dikutip. Pastikan identitas bibliografi dapat diverifikasi dan gaya sitasi konsisten.', fieldId: 'references', minWords: 12, moduleId: 'm2', moduleLabel: 'Panduan Proposal' },
];

export interface ProposalSection {
  id: string;
  number: number;
  title: string;
  guide: string;
  text: string;
  words: number;
  status: SectionStatus;
  /** Asal isi: artefak, refleksi tahap, atau keduanya. */
  origin: 'artefak' | 'refleksi' | 'campuran' | null;
  /** Catatan asal turunan, mis. bagian yang dipisahkan otomatis dari satu blok Modul 3. */
  note?: string;
  moduleId: string;
  moduleLabel: string;
  /** Tahap refleksi yang dipakai sebagai isi bagian ini. */
  reflectionUsed?: string;
}

export interface AppendixEntry {
  stageId: string;
  title: string;
  text: string;
}

export interface Proposal {
  sections: ProposalSection[];
  /** Jumlah bagian yang memenuhi ambang kelengkapan awal. */
  completeCount: number;
  /** Jumlah bagian lengkap; bagian yang tidak diperlukan tidak dihitung sebagai kekurangan. */
  requiredCount: number;
  notRequiredCount: number;
  /** 0–100; bagian sebagian dihitung setengah dan bagian yang tidak diperlukan dikeluarkan dari penyebut. */
  percent: number;
  /** Bagian pertama yang belum lengkap, atau null. */
  firstIncomplete: ProposalSection | null;
  /** Catatan Proses: refleksi tahap yang tidak menjadi isi bagian utama. */
  appendix: AppendixEntry[];
}

export const STAGE_TITLES: Record<string, string> = {
  s1: 'Kesiapan Peneliti',
  s2: 'Latar Belakang dan Rumusan Masalah',
  s3: 'Pertanyaan, Tujuan, dan Manfaat',
  s4: 'Desain dan Variabel Penelitian',
  s5: 'Subjek, Teknik Pengambilan Sampel, dan Instrumen',
  s6: 'Pengumpulan dan Pengolahan Data',
  s7: 'Metode Analisis',
  s8: 'Rencana Interpretasi Hasil',
  s9: 'Kesimpulan dan Rencana Tulisan',
};

export function countWords(text: string): number {
  // Hanya token yang memuat huruf/angka yang dihitung (tanda baca dan penanda markdown tidak).
  return text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

/* ---------- Pemisahan blok gabungan Modul 3 ---------- */

export interface Bundle {
  pertanyaan: string;
  tujuan: string;
  hipotesis: string;
}

const MARKER = /^[\s>*_#\-•\d.)]*(?:\*\*)?\s*(tujuan|hipotesis|pertanyaan)\b/i;
const HYPOTHESIS_LINE = /^[\s>*_\-•]*(?:\*\*)?\s*H[01]\b/;

/**
 * Modul 3 meminta pertanyaan, tujuan, dan hipotesis ditulis dalam satu blok. Fungsi ini memisahkannya
 * menurut penanda baris ("Tujuan…", "Hipotesis…", "H0/H1…", "Pertanyaan…"). Tanpa penanda, seluruh teks
 * tetap menjadi pertanyaan, jadi tidak ada isi yang hilang.
 */
export function splitPertanyaanBundle(text: string): Bundle {
  const out: Record<keyof Bundle, string[]> = { pertanyaan: [], tujuan: [], hipotesis: [] };
  let current: keyof Bundle = 'pertanyaan';
  for (const line of text.split(/\r?\n/)) {
    if (HYPOTHESIS_LINE.test(line)) current = 'hipotesis';
    else {
      const m = MARKER.exec(line);
      if (m) current = m[1].toLowerCase() as keyof Bundle;
    }
    out[current].push(line);
  }
  const join = (l: string[]) => l.join('\n').trim();
  return { pertanyaan: join(out.pertanyaan), tujuan: join(out.tujuan), hipotesis: join(out.hipotesis) };
}

/* ---------- Pengambilan teks dari artefak ---------- */

function blocksText(a: Artifact | undefined, exclude: string[] = []): string[] {
  if (!a) return [];
  return a.blocks
    .filter((b) => b.text.trim() && !GENERATED_BLOCK_IDS.includes(b.id) && !b.id.startsWith('proposal-field:') && !exclude.includes(b.id))
    .map((b) => b.text.trim());
}

/** Teks tiap blok per tipe, dengan blok gabungan Modul 3 sudah dipisah ke pertanyaan/tujuan/hipotesis. */
export function collectParts(artifacts: Artifact[]): Record<BlockType, string[]> {
  const parts = {} as Record<BlockType, string[]>;
  const types: BlockType[] = ['masalah', 'pertanyaan', 'tujuan', 'hipotesis', 'variabel', 'desain', 'instrumen', 'analysis_plan', 'draft', 'refleksi', 'catatan', 'laporan'];
  for (const t of types) parts[t] = blocksText(artifacts.find((a) => a.type === t));
  parts.draft = blocksText(artifacts.find((a) => a.type === 'draft'), ['a-m14-deliverable']);

  const own = { pertanyaan: [] as string[], tujuan: [] as string[], hipotesis: [] as string[] };
  for (const block of parts.pertanyaan) {
    const b = splitPertanyaanBundle(block);
    if (b.pertanyaan) own.pertanyaan.push(b.pertanyaan);
    if (b.tujuan) own.tujuan.push(b.tujuan);
    if (b.hipotesis) own.hipotesis.push(b.hipotesis);
  }
  parts.pertanyaan = own.pertanyaan;
  parts.tujuan = [...parts.tujuan, ...own.tujuan];
  parts.hipotesis = [...parts.hipotesis, ...own.hipotesis];
  return parts;
}

/** Refleksi tahap (stageId → teks) dari artefak `refleksi`; blok lama bertipe `catatan` ikut dibaca bila belum dimigrasi. */
export function reflectionsFromArtifacts(artifacts: Artifact[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const a of artifacts) {
    if (a.type !== 'refleksi' && a.type !== 'catatan') continue;
    for (const b of a.blocks) {
      if (b.id.startsWith('refleksi:') && b.text.trim()) out[b.id.slice('refleksi:'.length)] = b.text.trim();
    }
  }
  return out;
}

interface StructuredProposalParts {
  bySection: Record<string, { stageId: string; text: string; unresolved: boolean }[]>;
  stageIds: Set<string>;
}

/** Mengambil pilihan refleksi terstruktur sebagai poin proposal tanpa membuang format legacy. */
function structuredProposalParts(artifacts: Artifact[]): StructuredProposalParts {
  const bySection: StructuredProposalParts['bySection'] = {};
  const stageIds = new Set<string>();
  for (const artifact of artifacts) {
    if (artifact.type !== 'refleksi') continue;
    for (const block of artifact.blocks) {
      if (!block.id.startsWith('refleksi:')) continue;
      const stageId = block.id.slice('refleksi:'.length);
      const structured = readStructuredReflection(block.meta);
      if (!structured) continue;
      const fragments = reflectionProposalFragments(stageId, structured);
      if (fragments.length > 0) stageIds.add(stageId);
      for (const fragment of fragments) {
        bySection[fragment.sectionId] ??= [];
        bySection[fragment.sectionId].push({ stageId, text: fragment.text, unresolved: fragment.unresolved });
      }
    }
  }
  return { bySection, stageIds };
}

function statusOf(words: number, minWords: number): SectionStatus {
  if (words === 0) return 'kosong';
  return words >= minWords ? 'lengkap' : 'sebagian';
}

/**
 * Menyusun proposal dari artefak. `artifacts` sudah disaring untuk satu proyek;
 * `reflections` memetakan stageId → teks refleksi (lihat `reflectionsFromArtifacts`).
 */
export function buildProposal(artifacts: Artifact[], reflections: Record<string, string> = reflectionsFromArtifacts(artifacts)): Proposal {
  const parts = collectParts(artifacts);
  const structured = structuredProposalParts(artifacts);
  const usedReflections = new Set<string>(structured.stageIds);
  const draftBlocks = artifacts.filter((artifact) => artifact.type === 'draft').flatMap((artifact) => artifact.blocks);
  const hypothesisNotRequired = artifacts
    .filter((artifact) => artifact.type === 'refleksi')
    .flatMap((artifact) => artifact.blocks)
    .filter((block) => block.id === 'refleksi:s3')
    .some((block) => readStructuredReflection(block.meta)?.answers.s3_hypothesis?.selected.includes('none'));

  const sections: ProposalSection[] = PROPOSAL_SECTIONS.map((def, i) => {
    const fromArtifact = def.artifact ? parts[def.artifact] : [];
    const fromField = def.fieldId
      ? draftBlocks.filter((block) => block.id === `proposal-field:${def.fieldId}` && block.text.trim()).map((block) => block.text.trim())
      : [];
    const fromStructured = (structured.bySection[def.id] ?? []).map((x) => x.text);
    const structuredUnresolved = (structured.bySection[def.id] ?? []).some((x) => x.unresolved);
    const mode = def.reflectionMode ?? (def.reflectionIsPrimary ? 'primary' : 'fallback');
    const hasStructuredForStage = !!def.reflectionStage && structured.stageIds.has(def.reflectionStage);
    const refl = def.reflectionStage && !hasStructuredForStage ? (reflections[def.reflectionStage] ?? '').trim() : '';
    const useLegacyReflection = !!refl && (
      mode === 'primary' ||
      mode === 'append' ||
      (mode === 'fallback' && fromArtifact.length === 0 && fromField.length === 0 && fromStructured.length === 0)
    );

    const chunks = [...fromArtifact, ...fromField, ...fromStructured];
    if (useLegacyReflection) {
      chunks.push(refl);
      usedReflections.add(def.reflectionStage!);
    }
    const text = chunks.join('\n\n');
    const words = countWords(text);

    const hasArtifact = fromArtifact.length > 0 || fromField.length > 0;
    const hasReflection = fromStructured.length > 0 || useLegacyReflection;
    const origin: ProposalSection['origin'] =
      hasArtifact && hasReflection ? 'campuran' : hasArtifact ? 'artefak' : hasReflection ? 'refleksi' : null;

    const bundled =
      (def.id === 'tujuan' || def.id === 'hipotesis') &&
      fromArtifact.length > 0 &&
      !artifacts.some((artifact) => artifact.type === def.artifact && blocksText(artifact).length > 0);

    let status: SectionStatus = statusOf(words, def.minWords);
    if (!def.reflectionIsPrimary && !hasArtifact && hasReflection) status = words > 0 ? 'sebagian' : 'kosong';
    if (structuredUnresolved && status === 'lengkap') status = 'sebagian';
    if (def.id === 'hipotesis' && hypothesisNotRequired) status = 'tidak_diperlukan';

    const notes = [
      bundled ? 'Dipisahkan otomatis dari blok gabungan Modul 3 (pertanyaan, tujuan, hipotesis ditulis bersama).' : '',
      structuredUnresolved ? 'Ada keputusan yang belum ditetapkan. Tinjau kembali pilihan tersebut sebelum proposal digunakan.' : '',
      def.id === 'hipotesis' && hypothesisNotRequired ? 'Hipotesis statistik tidak diwajibkan karena pada refleksi Tahap 3 Anda memilih fokus deskriptif/eksploratif.' : '',
    ].filter(Boolean);

    return {
      id: def.id,
      number: i + 1,
      title: def.title,
      guide: def.guide,
      text,
      words,
      status,
      origin,
      note: notes.length ? notes.join(' ') : undefined,
      moduleId: def.moduleId,
      moduleLabel: def.moduleLabel,
      reflectionUsed: hasReflection ? def.reflectionStage : undefined,
    };
  });

  const completeCount = sections.filter((section) => section.status === 'lengkap').length;
  const notRequiredCount = sections.filter((section) => section.status === 'tidak_diperlukan').length;
  const requiredCount = sections.length - notRequiredCount;
  const score = sections.reduce((acc, section) => acc + (section.status === 'lengkap' ? 1 : section.status === 'sebagian' ? 0.5 : 0), 0);

  const appendix: AppendixEntry[] = Object.keys(STAGE_TITLES)
    .filter((sid) => reflections[sid]?.trim() && !usedReflections.has(sid))
    .map((sid) => ({ stageId: sid, title: STAGE_TITLES[sid], text: reflections[sid].trim() }));

  return {
    sections,
    completeCount,
    requiredCount,
    notRequiredCount,
    percent: requiredCount > 0 ? Math.round((score / requiredCount) * 100) : 100,
    firstIncomplete: sections.find((section) => section.status !== 'lengkap' && section.status !== 'tidak_diperlukan') ?? null,
    appendix,
  };
}

export interface MarkdownMeta {
  title: string;
  author: string;
  dateLabel: string;
  /** Lampiran tambahan (mis. draf metode dari Simulasi Penelitian). */
  extraAppendix?: { title: string; text: string }[];
}

/** Ekspor Markdown: bagian proposal berurutan, bagian kosong diberi petunjuk, lalu lampiran Catatan Proses. */
export function proposalToMarkdown(p: Proposal, meta: MarkdownMeta): string {
  const lines: string[] = [
    `# ${meta.title}`,
    '',
    `Disusun oleh **${meta.author || '—'}** · Ruang Riset BPS Kota Jakarta Timur · ${meta.dateLabel}`,
    `Draf ini dirangkai otomatis dari artefak dan isian Anda (${p.completeCount} bagian memenuhi ambang awal; ${p.notRequiredCount} bagian dinyatakan tidak diperlukan).`,
    '',
  ];
  for (const s of p.sections) {
    lines.push(`## ${s.number}. ${s.title}`, '');
    if (s.status === 'tidak_diperlukan') {
      lines.push('> Status: tidak diwajibkan berdasarkan rancangan penelitian yang dipilih.', '');
    }
    lines.push(s.text ? s.text : s.status === 'tidak_diperlukan' ? '> Tidak diperlukan berdasarkan rancangan penelitian yang dipilih.' : `> Belum diisi — lengkapi melalui ${s.moduleLabel}.`, '');
  }
  const extra = meta.extraAppendix ?? [];
  if (p.appendix.length > 0 || extra.length > 0) {
    lines.push('## Lampiran — Catatan Proses', '');
    for (const a of p.appendix) lines.push(`### ${a.title}`, '', a.text, '');
    for (const e of extra) lines.push(`### ${e.title}`, '', e.text, '');
  }
  return lines.join('\n');
}
