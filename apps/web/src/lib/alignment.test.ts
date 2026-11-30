import { describe, expect, it } from 'vitest';
import { alignmentAllGreen, checkAlignment } from './alignment';
import type { Alignment, AlignEdge, AlignNode } from './types';

function node(id: string, type: AlignNode['type'], extra: Partial<AlignNode> = {}): AlignNode {
  return { id, type, text: id, ...extra };
}
function edge(from: string, to: string, kind: AlignEdge['kind'] = 'mendukung'): AlignEdge {
  return { from, to, kind };
}
const level = (a: Alignment, id: string) => checkAlignment(a).find((c) => c.id === id)?.level;

function greenAlignment(): Alignment {
  return {
    nodes: [
      node('m', 'masalah'),
      node('p', 'pertanyaan'),
      node('t', 'tujuan'),
      node('h', 'hipotesis'),
      node('v', 'variabel', { scale: 'numeric', groups: 1 }),
      node('me', 'metode', { text: 'Korelasi Pearson', methodFamily: 'asosiasi' }),
    ],
    edges: [
      edge('p', 'm', 'menjawab'),
      edge('t', 'p'),
      edge('v', 'p', 'mengukur'),
      edge('h', 'p'),
      edge('h', 'me', 'menguji'),
    ],
  };
}

describe('checkAlignment', () => {
  it('alignment kosong: masalah bad dan tidak all-green', () => {
    const a: Alignment = { nodes: [], edges: [] };
    expect(level(a, 'ada-masalah')).toBe('bad');
    expect(alignmentAllGreen(a)).toBe(false);
  });

  it('pertanyaan yatim ditandai warn', () => {
    const a: Alignment = { nodes: [node('m', 'masalah'), node('p', 'pertanyaan')], edges: [] };
    expect(level(a, 'pertanyaan-menjawab-masalah')).toBe('warn');
    expect(level(a, 'tanpa-node-yatim')).toBe('warn');
  });

  it('graf lengkap selaras semua hijau', () => {
    const a = greenAlignment();
    const checks = checkAlignment(a);
    expect(checks.every((c) => c.level === 'ok')).toBe(true);
    expect(alignmentAllGreen(a)).toBe(true);
  });

  it('all-green butuh minimal 4 node', () => {
    const a: Alignment = {
      nodes: [node('m', 'masalah'), node('p', 'pertanyaan')],
      edges: [edge('p', 'm', 'menjawab')],
    };
    expect(alignmentAllGreen(a)).toBe(false);
  });

  it('komparasi tanpa variabel kelompok diperingatkan', () => {
    const a = greenAlignment();
    a.nodes = a.nodes.map((n) => (n.id === 'me' ? { ...n, methodFamily: 'komparasi' } : n));
    expect(level(a, 'komparasi-butuh-grup')).toBe('warn');
    a.nodes = a.nodes.map((n) => (n.id === 'v' ? { ...n, groups: 2 } : n));
    expect(level(a, 'komparasi-butuh-grup')).toBe('ok');
  });

  it('Pearson dengan variabel kategorik diperingatkan', () => {
    const a = greenAlignment();
    a.nodes = a.nodes.map((n) => (n.id === 'v' ? { ...n, scale: 'categorical' } : n));
    expect(level(a, 'asosiasi-skala-cocok')).toBe('warn');
  });

  it('chi-kuadrat dengan variabel kategorik tidak salah ditandai', () => {
    const a = greenAlignment();
    a.nodes = a.nodes.map((n) => n.id === 'me' ? { ...n, text: 'Uji chi-square', methodFamily: 'asosiasi' } : n);
    a.nodes = a.nodes.map((n) => n.id === 'v' ? { ...n, scale: 'categorical' } : n);
    expect(level(a, 'asosiasi-skala-cocok')).toBe('ok');
  });

  it('Spearman dapat digunakan untuk skala ordinal', () => {
    const a = greenAlignment();
    a.nodes = a.nodes.map((n) => n.id === 'me' ? { ...n, text: 'Korelasi Spearman', methodFamily: 'asosiasi' } : n);
    a.nodes = a.nodes.map((n) => n.id === 'v' ? { ...n, scale: 'ordinal' } : n);
    expect(level(a, 'asosiasi-skala-cocok')).toBe('ok');
  });

  it('metode asosiasi yang tidak spesifik meminta telaah manual', () => {
    const a = greenAlignment();
    a.nodes = a.nodes.map((n) => n.id === 'me' ? { ...n, text: 'Analisis hubungan', methodFamily: 'asosiasi' } : n);
    expect(level(a, 'asosiasi-skala-cocok')).toBe('warn');
  });

  it('hipotesis tanpa penguji diperingatkan', () => {
    const a = greenAlignment();
    a.edges = a.edges.filter((e) => !(e.from === 'h' && e.to === 'me'));
    expect(level(a, 'hipotesis-teruji')).toBe('warn');
    expect(level(a, 'pertanyaan-punya-metode')).toBe('warn');
  });

  it('nodeIds menunjuk elemen bermasalah', () => {
    const a: Alignment = { nodes: [node('m', 'masalah'), node('p', 'pertanyaan')], edges: [] };
    const check = checkAlignment(a).find((c) => c.id === 'pertanyaan-menjawab-masalah');
    expect(check?.nodeIds).toEqual(['p']);
  });
});
/* ---------------- Batch 3.3: pengisian otomatis dari artefak ---------------- */
import {
  deriveAlignment, editNode, inferMethodFamily, isAutoId, listItems, parseVariable,
  releaseNode, removeEdge, removeNode, syncAlignment, addEdge,
} from './alignment';
import type { Artifact, BlockType } from './types';

function art(type: BlockType, blocks: [string, string][]): Artifact {
  return { id: `a-${type}`, projectId: 'p', type, stageId: 's1', title: type, updatedAt: 0, blocks: blocks.map(([id, text]) => ({ id, type, text })) };
}

function fullArtifacts(): Artifact[] {
  return [
    art('masalah', [['m', 'Nilai statistik mahasiswa masih rendah padahal jam belajar sudah ditambah.']]),
    art('pertanyaan', [['q', 'Pertanyaan 1: Apakah metode belajar kelompok meningkatkan nilai ujian mahasiswa?\nTujuan 1: Menguji pengaruh metode belajar terhadap nilai ujian.\nH0: tidak ada perbedaan nilai ujian antar metode belajar.\nH1: ada perbedaan nilai ujian antar metode belajar.']]),
    art('variabel', [['v', '- Metode belajar (kategorik, 2 kelompok)\n- Nilai ujian (numerik)']]),
    art('analysis_plan', [['navigator-plan', '**Metode terpilih: Uji t Welch**\n\nAlasan: dua kelompok independen dengan skor numerik.']]),
  ];
}

describe('listItems / parseVariable / inferMethodFamily', () => {
  it('daftar bernomor dan berbutir dipecah; paragraf tetap satu butir', () => {
    expect(listItems('1. Satu\n2. Dua')).toEqual(['Satu', 'Dua']);
    expect(listItems('- A\n  lanjutan\n- B')).toEqual(['A lanjutan', 'B']);
    expect(listItems('Kalimat pertama\nmasih kalimat yang sama.')).toEqual(['Kalimat pertama masih kalimat yang sama.']);
    expect(listItems('Tujuan:\n1. Mengukur')).toEqual(['Mengukur']);
    expect(listItems('   \n ')).toEqual([]);
  });

  it('membaca skala dan jumlah kelompok dari teks variabel', () => {
    expect(parseVariable('Jenis kelamin (kategorik, 2 kelompok)')).toEqual({ scale: 'categorical', groups: 2 });
    expect(parseVariable('Kepuasan (ordinal, skala Likert)')).toEqual({ scale: 'ordinal' });
    expect(parseVariable('Tinggi badan (rasio)')).toEqual({ scale: 'numeric' });
    expect(parseVariable('Perlakuan: tiga kelompok')).toEqual({ groups: 3 });
    expect(parseVariable('Variabel apa saja')).toEqual({});
  });

  it('menebak keluarga metode dari namanya', () => {
    expect(inferMethodFamily('Uji t Welch')).toBe('komparasi');
    expect(inferMethodFamily('ANOVA satu arah')).toBe('komparasi');
    expect(inferMethodFamily('Korelasi Spearman')).toBe('asosiasi');
    expect(inferMethodFamily('Analisis hubungan')).toBe('asosiasi');
    expect(inferMethodFamily('Regresi linear sederhana')).toBe('prediksi');
    expect(inferMethodFamily('Statistik deskriptif')).toBe('deskriptif');
    expect(inferMethodFamily('Entah apa')).toBe('lain');
  });
});

describe('deriveAlignment', () => {
  it('artefak kosong menghasilkan peta kosong', () => {
    expect(deriveAlignment([])).toEqual({ nodes: [], edges: [] });
  });

  it('membangun elemen dan relasi, dan hasilnya lolos seluruh pemeriksaan keselarasan', () => {
    const a = deriveAlignment(fullArtifacts());
    const count = (t: string) => a.nodes.filter((n) => n.type === t).length;
    expect([count('masalah'), count('pertanyaan'), count('tujuan'), count('hipotesis'), count('variabel'), count('metode')]).toEqual([1, 1, 1, 2, 2, 1]);
    expect(a.nodes.every((n) => isAutoId(n.id))).toBe(true);
    expect(a.edges.every((e) => e.auto)).toBe(true);
    const metode = a.nodes.find((n) => n.type === 'metode')!;
    expect(metode.text).toBe('Uji t Welch');
    expect(metode.methodFamily).toBe('komparasi');
    expect(checkAlignment(a).filter((c) => c.level !== 'ok').map((c) => c.id)).toEqual([]);
    expect(alignmentAllGreen(a)).toBe(true);
  });

  it('variabel kategorik 2 kelompok dengan metode komparasi memenuhi cek komparasi; tanpa kelompok memperingatkan', () => {
    const arts = fullArtifacts();
    arts[2] = art('variabel', [['v', '- Metode belajar\n- Nilai ujian (numerik)']]);
    expect(level(deriveAlignment(arts), 'komparasi-butuh-grup')).toBe('warn');
  });

  it('mencocokkan variabel ke pertanyaan yang menyebut namanya', () => {
    const a = deriveAlignment([
      art('pertanyaan', [['q', '1. Apakah jam tidur memengaruhi konsentrasi?\n2. Apakah usia berhubungan dengan tekanan darah?']]),
      art('variabel', [['v', '- Jam tidur (numerik)\n- Usia (numerik)']]),
    ]);
    const toQ = (v: string) => a.edges.filter((e) => e.from === v).map((e) => e.to);
    expect(toQ('auto:variabel:0')).toEqual(['auto:pertanyaan:0']);
    expect(toQ('auto:variabel:1')).toEqual(['auto:pertanyaan:1']);
  });

  it('rencana analisis bebas (bukan Navigator) memakai baris pertama sebagai nama metode', () => {
    const a = deriveAlignment([art('analysis_plan', [['x', 'Korelasi Pearson antara jam belajar dan nilai\nkarena keduanya numerik']])]);
    expect(a.nodes[0].methodFamily).toBe('asosiasi');
  });

  it('tidak menebak relasi tujuan, hipotesis, atau metode saat jumlah pertanyaan tidak berpasangan', () => {
    const a = deriveAlignment([
      art('pertanyaan', [['q', '1. Apakah jam tidur memengaruhi konsentrasi?\n2. Apakah usia berhubungan dengan tekanan darah?']]),
      art('tujuan', [['t', '1. Mengukur konsentrasi.']]),
      art('hipotesis', [['h', 'H0: tidak ada hubungan.']]),
      art('analysis_plan', [['p', 'Korelasi Spearman']]),
    ]);
    const typeOf = (id: string) => a.nodes.find((n) => n.id === id)?.type;
    const ambiguousEdges = a.edges.filter((e) =>
      ['tujuan', 'hipotesis', 'metode'].includes(typeOf(e.from) ?? '') && typeOf(e.to) === 'pertanyaan',
    );
    expect(ambiguousEdges).toHaveLength(0);
    expect(level(a, 'pertanyaan-punya-metode')).toBe('warn');
  });

  it('tidak membuat relasi variabel atau metode secara paksa ketika nama variabel tidak cocok dengan pertanyaan', () => {
    const a = deriveAlignment([
      art('pertanyaan', [['q', 'Apakah faktor lain berkaitan dengan hasil belajar?']]),
      art('variabel', [['v', '- Durasi membaca (numerik)\n- Dukungan keluarga (kategorik)']]),
      art('analysis_plan', [['x', 'Korelasi Spearman']]),
    ]);
    const variableQuestionEdges = a.edges.filter((e) =>
      a.nodes.find((n) => n.id === e.from)?.type === 'variabel' && a.nodes.find((n) => n.id === e.to)?.type === 'pertanyaan',
    );
    const methodVariableEdges = a.edges.filter((e) => {
      const from = a.nodes.find((n) => n.id === e.from)?.type;
      const to = a.nodes.find((n) => n.id === e.to)?.type;
      return (from === 'metode' && to === 'variabel') || (from === 'variabel' && to === 'metode');
    });
    expect(variableQuestionEdges).toHaveLength(0);
    expect(methodVariableEdges).toHaveLength(0);
    expect(level(a, 'pertanyaan-punya-variabel')).toBe('warn');
  });

  it('membatasi jumlah elemen per tipe', () => {
    const many = Array.from({ length: 20 }, (_, i) => `${i + 1}. Pertanyaan nomor ${i + 1}?`).join('\n');
    expect(deriveAlignment([art('pertanyaan', [['q', many]])]).nodes).toHaveLength(8);
  });
});

describe('syncAlignment', () => {
  const empty: Alignment = { nodes: [], edges: [] };

  it('mengisi peta kosong dari artefak', () => {
    const next = syncAlignment(empty, fullArtifacts());
    expect(next.nodes.length).toBe(8);
    expect(alignmentAllGreen(next)).toBe(true);
  });

  it('idempoten: sinkron kedua mengembalikan objek yang sama', () => {
    const once = syncAlignment(empty, fullArtifacts());
    expect(syncAlignment(once, fullArtifacts())).toBe(once);
  });

  it('elemen otomatis mengikuti perubahan artefak', () => {
    const once = syncAlignment(empty, fullArtifacts());
    const changed = fullArtifacts();
    changed[0] = art('masalah', [['m', 'Rumusan masalah yang sudah direvisi total oleh pengguna.']]);
    const next = syncAlignment(once, changed);
    expect(next.nodes.find((n) => n.id === 'auto:masalah:0')!.text).toContain('direvisi total');
  });

  it('manual menang: elemen yang disunting tidak ditimpa, dan kembali mengikuti artefak setelah dilepas', () => {
    let a = syncAlignment(empty, fullArtifacts());
    a = editNode(a, 'auto:masalah:0', { text: 'Teks buatan saya sendiri' });
    expect(a.nodes.find((n) => n.id === 'auto:masalah:0')!.manual).toBe(true);

    const changed = fullArtifacts();
    changed[0] = art('masalah', [['m', 'Versi baru dari artefak yang seharusnya tidak menimpa.']]);
    a = syncAlignment(a, changed);
    expect(a.nodes.find((n) => n.id === 'auto:masalah:0')!.text).toBe('Teks buatan saya sendiri');

    a = syncAlignment(releaseNode(a, 'auto:masalah:0'), changed);
    expect(a.nodes.find((n) => n.id === 'auto:masalah:0')!.text).toContain('Versi baru');
    expect(a.nodes.find((n) => n.id === 'auto:masalah:0')!.manual).toBeFalsy();
  });

  it('menyunting skala variabel otomatis juga menandainya manual', () => {
    let a = syncAlignment(empty, fullArtifacts());
    a = editNode(a, 'auto:variabel:1', { scale: 'ordinal' });
    expect(a.nodes.find((n) => n.id === 'auto:variabel:1')!.manual).toBe(true);
    const arts = fullArtifacts();
    arts[2] = art('variabel', [['v', '- Metode belajar (kategorik, 2 kelompok)\n- Nilai ujian (numerik)']]);
    expect(syncAlignment(a, arts).nodes.find((n) => n.id === 'auto:variabel:1')!.scale).toBe('ordinal');
  });

  it('elemen buatan pengguna tidak pernah disentuh', () => {
    const mine = { id: 'u1', type: 'tujuan' as const, text: 'Tujuan saya' };
    const a: Alignment = { nodes: [mine], edges: [] };
    const next = syncAlignment(a, fullArtifacts());
    expect(next.nodes.find((n) => n.id === 'u1')).toBe(mine);
    expect(next.nodes.length).toBe(9);
  });

  it('elemen otomatis yang dihapus pengguna tidak muncul lagi', () => {
    let a = syncAlignment(empty, fullArtifacts());
    a = removeNode(a, 'auto:hipotesis:1');
    expect(a.dismissed).toContain('auto:hipotesis:1');
    a = syncAlignment(a, fullArtifacts());
    expect(a.nodes.some((n) => n.id === 'auto:hipotesis:1')).toBe(false);
    expect(a.edges.some((e) => e.from === 'auto:hipotesis:1' || e.to === 'auto:hipotesis:1')).toBe(false);
  });

  it('relasi otomatis yang dihapus pengguna tidak muncul lagi, dan menambahkannya kembali secara manual membersihkan catatan', () => {
    let a = syncAlignment(empty, fullArtifacts());
    const edge = a.edges.find((e) => e.from === 'auto:tujuan:0')!;
    a = removeEdge(a, edge.from, edge.to);
    a = syncAlignment(a, fullArtifacts());
    expect(a.edges.some((e) => e.from === edge.from && e.to === edge.to)).toBe(false);

    a = addEdge(a, { from: edge.from, to: edge.to, kind: 'mendukung' });
    const manual = a.edges.find((e) => e.from === edge.from && e.to === edge.to)!;
    expect(manual.auto).toBeUndefined();
    expect(a.dismissed ?? []).not.toContain(`${edge.from}>${edge.to}`);
    // relasi buatan pengguna bertahan walau turunan artefak tidak lagi menghasilkannya
    expect(syncAlignment(a, fullArtifacts()).edges.filter((e) => e.from === edge.from && e.to === edge.to)).toHaveLength(1);
  });

  it('isi artefak dihapus: elemen otomatis non-manual hilang, yang manual dipertahankan', () => {
    let a = syncAlignment(empty, fullArtifacts());
    a = editNode(a, 'auto:masalah:0', { text: 'Dipertahankan' });
    const next = syncAlignment(a, []);
    expect(next.nodes.map((n) => n.id)).toEqual(['auto:masalah:0']);
    expect(next.edges).toEqual([]);
  });

  it('relasi buatan pengguna ke elemen otomatis yang hilang ikut dibuang (tidak ada relasi menggantung)', () => {
    let a = syncAlignment(empty, [art('masalah', [['m', 'Masalah awal yang cukup panjang.']])]);
    a = addEdge({ ...a, nodes: [...a.nodes, { id: 'u', type: 'pertanyaan', text: 'Pertanyaan saya' }] }, { from: 'u', to: 'auto:masalah:0', kind: 'menjawab' });
    const next = syncAlignment(a, []);
    expect(next.edges).toEqual([]);
    expect(next.nodes.map((n) => n.id)).toEqual(['u']);
  });
});
