import { describe, expect, it } from 'vitest';
import { PROPOSAL_SECTIONS, buildProposal, countWords, proposalToMarkdown, reflectionsFromArtifacts, splitPertanyaanBundle } from './proposal';
import type { Artifact, BlockType } from './types';

function art(type: BlockType, blocks: [string, string][]): Artifact {
  return { id: `a-${type}`, projectId: 'p', type, stageId: 's1', title: type, updatedAt: 0, blocks: blocks.map(([id, text]) => ({ id, type, text })) };
}
const sec = (a: Artifact[], id: string) => buildProposal(a).sections.find((s) => s.id === id)!;
const LONG = 'Kemampuan statistik mahasiswa masih rendah meskipun intensitas belajar sudah ditingkatkan selama dua semester terakhir di kampus ini.';

describe('struktur proposal', () => {
  it('punya 17 bagian berurutan tetap', () => {
    expect(PROPOSAL_SECTIONS.map((s) => s.id)).toEqual(['latar', 'rumusan', 'pertanyaan', 'tujuan', 'manfaat', 'tinjauan', 'kerangka', 'hipotesis', 'variabel', 'desain', 'sampel', 'prosedur', 'etika', 'analisis', 'interpretasi', 'jadwal', 'referensi']);
  });

  it('tanpa artefak: semua kosong, 0%, bagian pertama yang belum lengkap adalah Latar Belakang', () => {
    const p = buildProposal([]);
    expect(p.sections).toHaveLength(17);
    expect(p.sections.every((s) => s.status === 'kosong')).toBe(true);
    expect(p.completeCount).toBe(0);
    expect(p.percent).toBe(0);
    expect(p.firstIncomplete?.id).toBe('latar');
  });

  it('kriteria selesai: rumusan masalah dan variabel muncul tanpa menyalin ulang', () => {
    const p = buildProposal([art('masalah', [['b1', LONG]]), art('variabel', [['v1', 'Metode belajar (kategorik, 2 kelompok); nilai ujian (numerik)']])]);
    expect(p.sections.find((s) => s.id === 'rumusan')!.text).toBe(LONG);
    expect(p.sections.find((s) => s.id === 'variabel')!.text).toContain('nilai ujian');
    expect(p.completeCount).toBe(2);
  });
});

describe('status bagian', () => {
  it('sebagian bila teks ada tetapi di bawah ambang kata, lengkap bila cukup', () => {
    expect(sec([art('masalah', [['b', 'Nilai rendah.']])], 'rumusan').status).toBe('sebagian');
    expect(sec([art('masalah', [['b', LONG]])], 'rumusan').status).toBe('lengkap');
  });

  it('blok kosong atau spasi saja tidak dihitung', () => {
    expect(sec([art('masalah', [['b', '   \n  ']])], 'rumusan').status).toBe('kosong');
  });

  it('persentase: lengkap = 1, sebagian = 0,5', () => {
    const p = buildProposal([art('masalah', [['b', LONG]]), art('desain', [['d', 'Kuasi']])]);
    // 1 lengkap + 1 sebagian = 1,5 dari 17 → 9% (dibulatkan).
    expect(p.completeCount).toBe(1);
    expect(p.percent).toBe(9);
  });

  it('countWords mengabaikan simbol markdown', () => {
    expect(countWords('**H0**: tidak ada beda\n- poin dua')).toBe(6);
    expect(countWords('')).toBe(0);
  });
});

describe('hipotesis yang tidak diwajibkan', () => {
  it('menandai hipotesis sebagai tidak diperlukan ketika refleksi memilih penelitian deskriptif/eksploratif', () => {
    const structured: Artifact = {
      id: 'structured-s3', projectId: 'p', type: 'refleksi', stageId: 's3', title: 'Refleksi', updatedAt: 1,
      blocks: [{
        id: 'refleksi:s3', type: 'refleksi', text: 'Jenis penelitian deskriptif.',
        meta: { reflectionV1: { version: 1, answers: {
          s3_hypothesis: { selected: ['none'], rationale: 'Tujuan hanya mengestimasi gambaran kondisi.' },
        } } },
      }],
    };
    const p = buildProposal([structured]);
    expect(p.sections.find((section) => section.id === 'hipotesis')!.status).toBe('tidak_diperlukan');
    expect(p.notRequiredCount).toBe(1);
    expect(p.requiredCount).toBe(16);
    expect(p.firstIncomplete?.id).toBe('latar');
  });
});

describe('blok gabungan Modul 3', () => {
  const bundle = [
    'Pertanyaan 1: Apakah metode kelompok meningkatkan nilai statistik mahasiswa?',
    'Tujuan 1: Menguji pengaruh metode kelompok terhadap nilai statistik.',
    'H0: tidak ada perbedaan nilai antar metode.',
    'H1: ada perbedaan nilai antar metode.',
  ].join('\n');

  it('memisahkan pertanyaan, tujuan, dan hipotesis menurut penanda', () => {
    const b = splitPertanyaanBundle(bundle);
    expect(b.pertanyaan).toContain('Apakah metode kelompok');
    expect(b.pertanyaan).not.toContain('Tujuan');
    expect(b.tujuan).toContain('Menguji pengaruh');
    expect(b.hipotesis).toContain('H0');
    expect(b.hipotesis).toContain('H1');
  });

  it('mengisi tiga bagian dari satu blok dan menandai asal turunan', () => {
    const a = [art('pertanyaan', [['a-m3-deliverable', bundle]])];
    expect(sec(a, 'pertanyaan').text).toContain('Apakah metode');
    expect(sec(a, 'pertanyaan').text).not.toContain('H0');
    expect(sec(a, 'tujuan').text).toContain('Menguji pengaruh');
    expect(sec(a, 'tujuan').note).toMatch(/Modul 3/);
    expect(sec(a, 'hipotesis').text).toContain('H1');
  });

  it('tanpa penanda tidak ada isi yang hilang: semuanya tetap pertanyaan', () => {
    const t = 'Apakah ada hubungan antara jam belajar dan nilai ujian mahasiswa?';
    const b = splitPertanyaanBundle(t);
    expect(b).toEqual({ pertanyaan: t, tujuan: '', hipotesis: '' });
  });

  it('artefak tujuan sendiri didahulukan dan turunan blok ditambahkan', () => {
    const a = [art('pertanyaan', [['a-m3-deliverable', bundle]]), art('tujuan', [['t1', 'Mengetahui efek metode belajar secara umum.']])];
    const t = sec(a, 'tujuan');
    expect(t.text.indexOf('Mengetahui efek')).toBeLessThan(t.text.indexOf('Menguji pengaruh'));
    expect(t.note).toBeUndefined();
  });
});


  it('menggabungkan field penguatan proposal tanpa mencampurnya ke bagian interpretasi', () => {
    const fieldText = 'Secara akademik penelitian ini menambah bukti pada konteks mahasiswa program studi tertentu dan secara praktis memberi bahan evaluasi pembelajaran.';
    const draft: Artifact = {
      id: 'draft-fields', projectId: 'p', type: 'draft', stageId: 's8', title: 'Draft', updatedAt: 1,
      blocks: [
        { id: 'proposal-field:benefits', type: 'draft', text: fieldText },
        { id: 'a-m13-deliverable', type: 'draft', text: LONG },
      ],
    };
    const p = buildProposal([draft]);
    expect(p.sections.find((section) => section.id === 'manfaat')!.text).toBe(fieldText);
    expect(p.sections.find((section) => section.id === 'interpretasi')!.text).toBe(LONG);
  });

describe('refleksi dan lampiran', () => {
  const refl = (s: string, text: string): Artifact => art('refleksi', [[`refleksi:${s}`, text]]);
  const R = 'Saya memilih fenomena rendahnya literasi statistik karena banyak teman kesulitan mengolah data skripsi mereka sendiri, sehingga penelitian ini penting untuk membantu mahasiswa memahami analisis data dengan benar.';

  it('Latar Belakang diisi dari refleksi Tahap 2 sebagai sumber utama', () => {
    const s = sec([refl('s2', R)], 'latar');
    expect(s.origin).toBe('refleksi');
    expect(s.status).toBe('lengkap');
  });

  it('refleksi Tahap 5 selalu melengkapi bagian Sampel dan Instrumen, meski artefak instrumen sudah ada', () => {
    const only = buildProposal([refl('s5', R)]);
    expect(only.sections.find((s) => s.id === 'sampel')!.status).toBe('sebagian');
    expect(only.sections.find((s) => s.id === 'sampel')!.text).toContain(R);
    expect(only.appendix.find((a) => a.stageId === 's5')).toBeUndefined();

    const both = buildProposal([refl('s5', R), art('instrumen', [['i', LONG]])]);
    expect(both.sections.find((s) => s.id === 'sampel')!.text).toContain(LONG);
    expect(both.sections.find((s) => s.id === 'sampel')!.text).toContain(R);
    expect(both.appendix.map((a) => a.stageId)).not.toContain('s5');
  });

  it('pilihan refleksi terstruktur dirangkai menjadi poin proposal dan keputusan terbuka menahan status lengkap', () => {
    const structured: Artifact = {
      id: 'structured-s5', projectId: 'p', type: 'refleksi', stageId: 's5', title: 'Refleksi', updatedAt: 1,
      blocks: [{
        id: 'refleksi:s5', type: 'refleksi', text: 'Ringkasan refleksi terstruktur',
        meta: { reflectionV1: { version: 1, answers: {
          s5_population: { selected: ['defined'], rationale: 'Daftar mahasiswa aktif tersedia.' },
          s5_frame: { selected: ['complete'] },
          s5_sampling: { selected: ['stratified'] },
          s5_size: { selected: ['__undecided__'] },
          s5_instrument: { selected: ['questionnaire'] },
          s5_ethics: { selected: ['consent', 'privacy'] },
        } } },
      }],
    };
    const p = buildProposal([structured, art('instrumen', [['i', LONG]])]);
    const sample = p.sections.find((s) => s.id === 'sampel')!;
    expect(sample.text).toContain('Teknik pemilihan sampel');
    expect(sample.text).toContain('Acak berstrata');
    expect(sample.text).toContain('Daftar mahasiswa aktif tersedia');
    expect(sample.status).toBe('sebagian');
    expect(sample.note).toMatch(/belum ditetapkan/i);
    expect(p.appendix.map((a) => a.stageId)).not.toContain('s5');
  });

  it('refleksi tahap lain menjadi Catatan Proses, urut menurut tahap', () => {
    const p = buildProposal([refl('s9', R), refl('s1', R)]);
    expect(p.appendix.map((a) => a.stageId)).toEqual(['s1', 's9']);
  });

  it('reflectionsFromArtifacts juga membaca blok refleksi lama bertipe catatan', () => {
    const legacy = art('catatan', [['refleksi:s3', R], ['notes:m1', 'catatan biasa']]);
    expect(reflectionsFromArtifacts([legacy])).toEqual({ s3: R });
  });
});

describe('blok yang dikecualikan', () => {
  it('salinan proposal hasil rakitan tidak dibaca balik sebagai isi', () => {
    const a = [art('draft', [['proposal:pratinjau', '# Proposal lama dengan banyak kata kata kata kata kata kata kata'], ['a-m13-deliverable', LONG]])];
    const s = sec(a, 'interpretasi');
    expect(s.text).toBe(LONG);
  });

  it('naskah utuh Modul 14 bukan bagian proposal', () => {
    expect(sec([art('draft', [['a-m14-deliverable', LONG]])], 'interpretasi').status).toBe('kosong');
  });
});

describe('proposalToMarkdown', () => {
  it('memuat 17 bagian berurutan, petunjuk untuk yang kosong, lalu lampiran', () => {
    const p = buildProposal([art('masalah', [['b', LONG]]), art('refleksi', [['refleksi:s9', 'Catatan akhir saya tentang proses penelitian ini.']])]);
    const md = proposalToMarkdown(p, { title: 'Judul', author: 'Habi', dateLabel: '1 Januari 2026' });
    const heads = md.split('\n').filter((l) => /^## \d+\./.test(l));
    expect(heads).toHaveLength(17);
    expect(heads[0]).toBe('## 1. Latar Belakang');
    expect(heads[14]).toBe('## 15. Rencana Interpretasi');
    expect(heads[16]).toBe('## 17. Daftar Pustaka Awal');
    expect(md).toContain(LONG);
    expect(md).toContain('> Belum diisi — lengkapi melalui Modul 3.');
    expect(md.indexOf('## Lampiran — Catatan Proses')).toBeGreaterThan(md.indexOf('## 17.')); 
    expect(md).toContain('Catatan akhir saya');
  });

  it('menandai hipotesis yang tidak diwajibkan pada ekspor Markdown', () => {
    const structured: Artifact = {
      id: 'structured-s3', projectId: 'p', type: 'refleksi', stageId: 's3', title: 'Refleksi', updatedAt: 1,
      blocks: [{
        id: 'refleksi:s3', type: 'refleksi', text: 'Deskriptif.',
        meta: { reflectionV1: { version: 1, answers: {
          s3_hypothesis: { selected: ['none'], rationale: 'Fokus pada estimasi deskriptif.' },
        } } },
      }],
    };
    const md = proposalToMarkdown(buildProposal([structured]), { title: 'Judul', author: 'Peserta', dateLabel: 'Tanggal' });
    expect(md).toContain('Status: tidak diwajibkan berdasarkan rancangan penelitian yang dipilih.');
  });

  it('tanpa lampiran, tidak ada judul lampiran', () => {
    const md = proposalToMarkdown(buildProposal([]), { title: 'J', author: '', dateLabel: 'x' });
    expect(md).not.toContain('Lampiran');
  });
});
