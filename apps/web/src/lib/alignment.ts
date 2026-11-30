import { collectParts } from './proposal';
import type { Alignment, AlignEdge, AlignNode, Artifact } from './types';

export interface CheckResult {
  id: string;
  level: 'ok' | 'warn' | 'bad';
  label: string;
  detail: string;
  nodeIds: string[];
}

function nodesOf(a: Alignment, type: AlignNode['type']): AlignNode[] {
  return a.nodes.filter((n) => n.type === type);
}

function hasEdge(a: Alignment, from: string, toType: AlignNode['type']): boolean {
  return a.edges.some((e) => {
    if (e.from !== from) return false;
    const target = a.nodes.find((n) => n.id === e.to);
    return target?.type === toType;
  });
}

function incoming(a: Alignment, to: string): boolean {
  return a.edges.some((e) => e.to === to);
}

function connectedVars(a: Alignment, node: AlignNode): AlignNode[] {
  // Variabel dapat terhubung langsung ke metode (relasi manual), atau tidak
  // langsung melalui pertanyaan penelitian yang dianalisis oleh metode itu.
  const incident = a.edges.filter((e) => e.from === node.id || e.to === node.id);
  const directIds = new Set(incident.flatMap((e) => [e.from, e.to]));
  const questionIds = new Set(
    a.nodes.filter((n) => n.type === 'pertanyaan' && directIds.has(n.id)).map((n) => n.id),
  );

  // Dukung struktur metode → hipotesis → pertanyaan juga.
  const hypothesisIds = new Set(
    a.nodes.filter((n) => n.type === 'hipotesis' && directIds.has(n.id)).map((n) => n.id),
  );
  for (const e of a.edges) {
    if (hypothesisIds.has(e.from) || hypothesisIds.has(e.to)) {
      const otherId = hypothesisIds.has(e.from) ? e.to : e.from;
      if (a.nodes.some((n) => n.id === otherId && n.type === 'pertanyaan')) questionIds.add(otherId);
    }
  }

  const linkedVariableIds = new Set<string>(
    a.nodes.filter((n) => n.type === 'variabel' && directIds.has(n.id)).map((n) => n.id),
  );
  for (const e of a.edges) {
    if (questionIds.has(e.from)) {
      if (a.nodes.some((n) => n.id === e.to && n.type === 'variabel')) linkedVariableIds.add(e.to);
    }
    if (questionIds.has(e.to)) {
      if (a.nodes.some((n) => n.id === e.from && n.type === 'variabel')) linkedVariableIds.add(e.from);
    }
  }
  return a.nodes.filter((n) => n.type === 'variabel' && linkedVariableIds.has(n.id));
}

/** Peringatan awal kesesuaian skala untuk metode asosiasi yang disebutkan secara spesifik. */
function associationScaleIssue(a: Alignment, method: AlignNode): string | null {
  const vars = connectedVars(a, method);
  if (vars.length === 0) return 'Hubungkan metode dengan variabel yang dianalisis.';
  if (vars.some((v) => !v.scale)) return 'Lengkapi skala pengukuran setiap variabel yang dianalisis.';

  const name = method.text.toLowerCase();
  const isChiSquare = /chi[\s-]*(?:square|kuadrat)|kai[\s-]*kuadrat|uji independensi/.test(name);
  const isSpearman = /spearman/.test(name);
  const isPearson = /pearson/.test(name);

  if (isChiSquare) {
    return vars.some((v) => v.scale !== 'categorical')
      ? 'Uji chi-kuadrat umumnya memerlukan data kategorik. Periksa pengelompokan variabel dan frekuensi harapan tiap sel.'
      : null;
  }
  if (isSpearman) {
    return vars.some((v) => v.scale === 'categorical')
      ? 'Korelasi Spearman sesuai untuk variabel ordinal atau numerik yang dapat diperingkat; variabel nominal kategorik perlu ditinjau dengan metode lain.'
      : null;
  }
  if (isPearson) {
    return vars.some((v) => v.scale !== 'numeric')
      ? 'Korelasi Pearson umumnya memerlukan variabel kuantitatif. Untuk variabel dikotomis yang dikodekan 0/1, telaah apakah korelasi point-biserial lebih tepat; periksa juga linearitas dan pencilan.'
      : null;
  }

  return 'Nama metode asosiasi belum cukup spesifik untuk diperiksa otomatis. Tetapkan apakah analisis menggunakan Pearson, Spearman, chi-kuadrat, atau metode lain, lalu telaah asumsi yang relevan.';
}

export function checkAlignment(a: Alignment): CheckResult[] {
  const results: CheckResult[] = [];
  const masalah = nodesOf(a, 'masalah');
  const pertanyaan = nodesOf(a, 'pertanyaan');
  const tujuan = nodesOf(a, 'tujuan');
  const hipotesis = nodesOf(a, 'hipotesis');
  const variabel = nodesOf(a, 'variabel');
  const metode = nodesOf(a, 'metode');

  results.push(
    masalah.length > 0
      ? { id: 'ada-masalah', level: 'ok', label: 'Masalah penelitian ada', detail: 'Titik tolak penelitian Anda telah tertulis.', nodeIds: masalah.map((n) => n.id) }
      : { id: 'ada-masalah', level: 'bad', label: 'Belum ada masalah penelitian', detail: 'Mulailah dari satu masalah: fenomena apa yang menjadi perhatian Anda?', nodeIds: [] },
  );

  const yatimPertanyaan = pertanyaan.filter((n) => !hasEdge(a, n.id, 'masalah'));
  results.push({
    id: 'pertanyaan-menjawab-masalah',
    level: yatimPertanyaan.length === 0 && pertanyaan.length > 0 ? 'ok' : pertanyaan.length === 0 ? 'bad' : 'warn',
    label: 'Pertanyaan menjawab masalah',
    detail:
      pertanyaan.length === 0
        ? 'Turunkan minimal satu pertanyaan penelitian dari masalah tersebut.'
        : yatimPertanyaan.length === 0
          ? 'Semua pertanyaan terhubung ke masalah.'
          : `${yatimPertanyaan.length} pertanyaan belum terhubung ke masalah.`,
    nodeIds: yatimPertanyaan.map((n) => n.id),
  });

  const yatimTujuan = tujuan.filter((n) => !hasEdge(a, n.id, 'pertanyaan'));
  results.push({
    id: 'tujuan-punya-pertanyaan',
    level: tujuan.length === 0 ? 'warn' : yatimTujuan.length === 0 ? 'ok' : 'warn',
    label: 'Setiap tujuan punya pertanyaan',
    detail:
      tujuan.length === 0
        ? 'Tuliskan tujuan untuk tiap pertanyaan.'
        : yatimTujuan.length === 0
          ? 'Semua tujuan terhubung ke pertanyaan.'
          : `${yatimTujuan.length} tujuan belum punya pertanyaan.`,
    nodeIds: yatimTujuan.map((n) => n.id),
  });

  const tanpaVariabel = pertanyaan.filter((n) => !hasEdge(a, n.id, 'variabel') && !a.edges.some((e) => e.to === n.id && a.nodes.find((x) => x.id === e.from)?.type === 'variabel'));
  results.push({
    id: 'pertanyaan-punya-variabel',
    level: pertanyaan.length === 0 ? 'warn' : tanpaVariabel.length === 0 ? 'ok' : 'warn',
    label: 'Pertanyaan punya variabel',
    detail:
      tanpaVariabel.length === 0
        ? 'Semua pertanyaan punya variabel yang diukur.'
        : `${tanpaVariabel.length} pertanyaan belum punya variabel.`,
    nodeIds: tanpaVariabel.map((n) => n.id),
  });

  const tanpaMetode = pertanyaan.filter((n) => {
    const direct = a.edges.some((e) => {
      const other = e.from === n.id ? e.to : e.to === n.id ? e.from : null;
      return other !== null && a.nodes.find((x) => x.id === other)?.type === 'metode';
    });
    const viaHipo = hipotesis.some(
      (h) =>
        a.edges.some((e) => (e.from === h.id && e.to === n.id) || (e.from === n.id && e.to === h.id)) &&
        a.edges.some((e) => {
          const other = e.from === h.id ? e.to : e.to === h.id ? e.from : null;
          return other !== null && a.nodes.find((x) => x.id === other)?.type === 'metode';
        }),
    );
    return !direct && !viaHipo;
  });
  results.push({
    id: 'pertanyaan-punya-metode',
    level: pertanyaan.length === 0 ? 'warn' : tanpaMetode.length === 0 ? 'ok' : 'warn',
    label: 'Pertanyaan punya metode analisis',
    detail:
      tanpaMetode.length === 0
        ? 'Semua pertanyaan punya rencana analisis.'
        : `${tanpaMetode.length} pertanyaan belum punya metode analisis.`,
    nodeIds: tanpaMetode.map((n) => n.id),
  });

  const yatim = a.nodes.filter((n) => n.type !== 'masalah' && !incoming(a, n.id) && !a.edges.some((e) => e.from === n.id));
  results.push({
    id: 'tanpa-node-yatim',
    level: yatim.length === 0 ? 'ok' : 'warn',
    label: 'Tidak ada elemen terlepas',
    detail: yatim.length === 0 ? 'Semua elemen saling terhubung.' : `${yatim.length} elemen belum terhubung apa pun.`,
    nodeIds: yatim.map((n) => n.id),
  });

  const komparasiTanpaGrup = metode.filter(
    (m) => m.methodFamily === 'komparasi' && !connectedVars(a, m).some((v) => (v.groups ?? 1) >= 2),
  );
  results.push({
    id: 'komparasi-butuh-grup',
    level: komparasiTanpaGrup.length === 0 ? 'ok' : 'warn',
    label: 'Uji komparasi punya variabel kelompok',
    detail:
      komparasiTanpaGrup.length === 0
        ? 'Metode komparasi didukung variabel kelompok (≥ 2 grup).'
        : 'Ada metode komparasi tanpa variabel kelompok ≥ 2 grup. Periksa kembali desain Anda.',
    nodeIds: komparasiTanpaGrup.map((n) => n.id),
  });

  // Pemeriksaan skala harus spesifik pada metode. Aturan generik yang menolak
  // seluruh variabel kategorik akan salah menandai chi-kuadrat; Spearman juga
  // dapat digunakan untuk data ordinal. Pemeriksaan ini tetap heuristik karena
  // peran outcome/prediktor dan pengkodean variabel belum direpresentasikan.
  const asosiasiPerluDitelaah = metode
    .filter((m) => m.methodFamily === 'asosiasi')
    .map((method) => ({ method, issue: associationScaleIssue(a, method) }))
    .filter((item): item is { method: AlignNode; issue: string } => item.issue !== null);
  results.push({
    id: 'asosiasi-skala-cocok',
    level: asosiasiPerluDitelaah.length === 0 ? 'ok' : 'warn',
    label: 'Kesesuaian skala dengan metode asosiasi',
    detail:
      asosiasiPerluDitelaah.length === 0
        ? 'Kecocokan awal skala dan nama metode teridentifikasi. Tetap periksa asumsi, bentuk hubungan, dan desain pengamatan.'
        : [...new Set(asosiasiPerluDitelaah.map((item) => item.issue))].join(' '),
    nodeIds: asosiasiPerluDitelaah.map((item) => item.method.id),
  });

  const hipoTanpaUji = hipotesis.filter((h) => !hasEdge(a, h.id, 'metode') && !a.edges.some((e) => e.to === h.id && a.nodes.find((x) => x.id === e.from)?.type === 'metode'));
  if (hipotesis.length > 0) {
    results.push({
      id: 'hipotesis-teruji',
      level: hipoTanpaUji.length === 0 ? 'ok' : 'warn',
      label: 'Hipotesis punya penguji',
      detail: hipoTanpaUji.length === 0 ? 'Semua hipotesis akan diuji.' : `${hipoTanpaUji.length} hipotesis belum punya metode penguji.`,
      nodeIds: hipoTanpaUji.map((n) => n.id),
    });
  }

  return results;
}

export function alignmentAllGreen(a: Alignment): boolean {
  const checks = checkAlignment(a);
  return a.nodes.length >= 4 && checks.every((c) => c.level === 'ok');
}
/* ================================================================
 * Pengisian otomatis dari artefak (Batch 3.3)
 * Elemen otomatis berid `auto:<tipe>:<n>`. Pengguna yang menyunting elemen otomatis
 * menandainya `manual`, sehingga sinkronisasi berikutnya tidak menimpanya.
 * ================================================================ */

export const AUTO_PREFIX = 'auto:';
export const isAutoId = (id: string) => id.startsWith(AUTO_PREFIX);
const MAX_PER_TYPE = 8;
const MAX_MASALAH = 3;
const CONTENT_KEYS = ['text', 'scale', 'groups', 'methodFamily'] as const;

const ITEM_START = /^\s*(?:[-*•]\s+|\d+[.)]\s+)|^\s*(?:\*\*)?\s*(?:H[01]|Tujuan|Pertanyaan|Hipotesis)\b/i;
const BULLET = /^\s*(?:[-*•]\s+|\d+[.)]\s+)/;

function clean(s: string): string {
  return s.replace(BULLET, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
}

/** Memecah satu blok menjadi butir: per baris bila ada daftar/penanda, selain itu satu butir utuh. */
export function listItems(text: string): string[] {
  const lines = text.split(/\r?\n/).map((l) => l.trimEnd()).filter((l) => l.trim());
  if (lines.length === 0) return [];
  if (!lines.some((l) => ITEM_START.test(l))) return [clean(lines.join(' '))].filter(Boolean);
  const items: string[] = [];
  for (const l of lines) {
    if (ITEM_START.test(l) || items.length === 0) items.push(l);
    else items[items.length - 1] += ' ' + l.trim();
  }
  return items
    .map(clean)
    // Baris judul saja ("Tujuan:") bukan butir.
    .filter((t) => t.length > 0 && !(/[:：]$/.test(t) && t.split(' ').length <= 3));
}

const NUM_WORDS: Record<string, number> = { dua: 2, tiga: 3, empat: 4, lima: 5 };

export function parseVariable(text: string): Pick<AlignNode, 'scale' | 'groups'> {
  const out: Pick<AlignNode, 'scale' | 'groups'> = {};
  if (/\b(kategorik|kategorial|nominal|dikotomi|biner)\b/i.test(text)) out.scale = 'categorical';
  else if (/\b(ordinal|likert|peringkat|ranking)\b/i.test(text)) out.scale = 'ordinal';
  else if (/\b(numerik|interval|rasio|kontinu|kuantitatif)\b/i.test(text)) out.scale = 'numeric';
  const g = /(\d+|dua|tiga|empat|lima)\s*(?:kelompok|grup|kategori|level|tingkat)\b/i.exec(text);
  if (g) {
    const n = /^\d+$/.test(g[1]) ? Number(g[1]) : NUM_WORDS[g[1].toLowerCase()];
    if (n >= 1 && n <= 10) out.groups = n;
  }
  return out;
}

export function inferMethodFamily(name: string): NonNullable<AlignNode['methodFamily']> {
  const n = name.toLowerCase();
  if (/regresi/.test(n)) return 'prediksi';
  if (/korelasi|pearson|spearman|chi|kai-kuadrat|asosiasi|hubungan|keterkaitan|uji independensi|point[\s-]*biserial/.test(n)) return 'asosiasi';
  if (/\buji t\b|welch|anova|mann|wilcoxon|kruskal|komparasi|perbandingan|beda|perbedaan/.test(n)) return 'komparasi';
  if (/deskriptif/.test(n)) return 'deskriptif';
  return 'lain';
}

function methodName(block: string): string {
  const m = /Metode terpilih:\s*([^*\n]+)/i.exec(block);
  if (m) return m[1].trim();
  const first = block.split(/\r?\n/).find((l) => l.trim()) ?? '';
  const t = clean(first);
  return t.length > 90 ? t.slice(0, 89) + '…' : t;
}

const nameOf = (text: string) => text.split(/[:(–—-]/)[0].trim().toLowerCase();

/** Alignment yang diturunkan murni dari artefak (id berawalan `auto:`; relasi bertanda `auto`). */
export function deriveAlignment(artifacts: Artifact[]): Alignment {
  const parts = collectParts(artifacts);
  const nodes: AlignNode[] = [];
  const idsByType: Record<string, string[]> = { masalah: [], pertanyaan: [], tujuan: [], hipotesis: [], variabel: [], metode: [] };

  const push = (type: AlignNode['type'], text: string, extra: Partial<AlignNode> = {}) => {
    if (!text || idsByType[type].length >= (type === 'masalah' ? MAX_MASALAH : MAX_PER_TYPE)) return;
    const id = `${AUTO_PREFIX}${type}:${idsByType[type].length}`;
    idsByType[type].push(id);
    nodes.push({ id, type, text, ...extra });
  };

  for (const b of parts.masalah) for (const t of listItems(b)) push('masalah', t);
  for (const b of parts.pertanyaan) for (const t of listItems(b)) push('pertanyaan', t);
  for (const b of parts.tujuan) for (const t of listItems(b)) push('tujuan', t);
  for (const b of parts.hipotesis) for (const t of listItems(b)) push('hipotesis', t);
  for (const b of parts.variabel) for (const t of listItems(b)) push('variabel', t, parseVariable(t));
  for (const b of parts.analysis_plan) {
    const name = methodName(b);
    push('metode', name, { methodFamily: inferMethodFamily(name) });
  }
  const finalNodes = nodes;

  const edges: AlignEdge[] = [];
  const add = (from: string | undefined, to: string | undefined, kind: AlignEdge['kind']) => {
    if (!from || !to || from === to) return;
    if (edges.some((e) => e.from === from && e.to === to)) return;
    edges.push({ from, to, kind, auto: true });
  };
  const P = idsByType.pertanyaan;
  const H = idsByType.hipotesis;
  const M = idsByType.metode;
  const V = idsByType.variabel;
  const Q = idsByType.masalah;
  const O = idsByType.tujuan;
  const byId = new Map(finalNodes.map((n) => [n.id, n]));

  // Hubungan berbasis posisi hanya dibuat bila memang tidak ambigu:
  // satu induk dapat menaungi banyak anak, atau jumlah pasangan sama.
  // Jika jumlah elemen berbeda dan tidak ada dasar semantik yang jelas,
  // biarkan pengguna mengonfirmasi relasinya secara manual.
  if (Q.length === 1) P.forEach((p) => add(p, Q[0], 'menjawab'));
  else if (Q.length === P.length) P.forEach((p, i) => add(p, Q[i], 'menjawab'));

  if (P.length === 1) {
    O.forEach((t) => add(t, P[0], 'mendukung'));
    H.forEach((h) => add(h, P[0], 'mendukung'));
  } else if (O.length === P.length) {
    O.forEach((t, i) => add(t, P[i], 'mendukung'));
  }
  if (P.length > 1 && H.length === P.length) H.forEach((h, i) => add(h, P[i], 'mendukung'));

  // Variabel hanya dihubungkan bila namanya muncul pada pertanyaan terkait.
  // Tidak ada fallback ke variabel/pertanyaan pertama karena relasi semu dapat
  // membuat peta tampak lengkap padahal belum didukung isi rancangan.
  for (const v of V) {
    const nm = nameOf(byId.get(v)!.text);
    const hits = nm.length >= 3 ? P.filter((p) => byId.get(p)!.text.toLowerCase().includes(nm)) : [];
    for (const p of hits) add(v, p, 'mengukur');
  }

  if (P.length === 1) {
    M.forEach((m) => add(m, P[0], 'menganalisis'));
    M.forEach((m) => H.forEach((h) => add(m, h, 'menguji')));
  } else if (M.length === P.length) {
    M.forEach((m, i) => add(m, P[i], 'menganalisis'));
    if (H.length === M.length) M.forEach((m, i) => add(m, H[i], 'menguji'));
  }
  // Keterkaitan metode dengan variabel ditelusuri lewat pertanyaan yang
  // dianalisis, bukan dengan menghubungkan setiap metode ke semua variabel.

  return { nodes: finalNodes, edges };
}

const edgeKey = (from: string, to: string) => `${from}>${to}`;

/**
 * Menggabungkan turunan artefak ke alignment yang ada:
 * - elemen buatan pengguna tidak disentuh;
 * - elemen otomatis diperbarui dari artefak, kecuali sudah `manual`;
 * - elemen/relasi otomatis yang pernah dihapus pengguna tidak dimunculkan lagi.
 * Mengembalikan objek yang sama bila tidak ada perubahan.
 */
export function syncAlignment(current: Alignment, artifacts: Artifact[]): Alignment {
  const derived = deriveAlignment(artifacts);
  const derivedById = new Map(derived.nodes.map((n) => [n.id, n]));
  const dismissed = new Set((current.dismissed ?? []).filter((k) => (k.includes('>') ? true : derivedById.has(k))));
  const derivedEdgeKeys = new Set(derived.edges.map((e) => edgeKey(e.from, e.to)));
  for (const k of [...dismissed]) if (k.includes('>') && !derivedEdgeKeys.has(k)) dismissed.delete(k);

  const nodes: AlignNode[] = [];
  const seen = new Set<string>();
  for (const n of current.nodes) {
    if (!isAutoId(n.id)) {
      nodes.push(n);
      continue;
    }
    const d = derivedById.get(n.id);
    if (n.manual) nodes.push(n);
    else if (d) nodes.push(d);
    seen.add(n.id);
  }
  for (const d of derived.nodes) if (!seen.has(d.id) && !dismissed.has(d.id)) nodes.push(d);

  const alive = new Set(nodes.map((n) => n.id));
  const edges: AlignEdge[] = current.edges.filter((e) => alive.has(e.from) && alive.has(e.to) && (!e.auto || derivedEdgeKeys.has(edgeKey(e.from, e.to))));
  const have = new Set(edges.map((e) => edgeKey(e.from, e.to)));
  for (const e of derived.edges) {
    const k = edgeKey(e.from, e.to);
    if (alive.has(e.from) && alive.has(e.to) && !have.has(k) && !dismissed.has(k)) edges.push(e);
  }

  const result: Alignment = { nodes, edges, ...(dismissed.size > 0 ? { dismissed: [...dismissed] } : {}) };
  const same =
    JSON.stringify(current.nodes) === JSON.stringify(result.nodes) &&
    JSON.stringify(current.edges) === JSON.stringify(result.edges) &&
    JSON.stringify(current.dismissed ?? []) === JSON.stringify(result.dismissed ?? []);
  return same ? current : result;
}

/** Hapus elemen; elemen otomatis dicatat agar tidak muncul lagi pada sinkronisasi berikutnya. */
export function removeNode(a: Alignment, id: string): Alignment {
  return {
    ...a,
    nodes: a.nodes.filter((n) => n.id !== id),
    edges: a.edges.filter((e) => e.from !== id && e.to !== id),
    ...(isAutoId(id) ? { dismissed: [...(a.dismissed ?? []), id] } : {}),
  };
}

export function removeEdge(a: Alignment, from: string, to: string): Alignment {
  const gone = a.edges.find((e) => e.from === from && e.to === to);
  return {
    ...a,
    edges: a.edges.filter((e) => !(e.from === from && e.to === to)),
    ...(gone?.auto ? { dismissed: [...(a.dismissed ?? []), edgeKey(from, to)] } : {}),
  };
}

/** Menyunting elemen. Menyunting isi elemen otomatis menandainya `manual` (manual menang). */
export function editNode(a: Alignment, id: string, patch: Partial<AlignNode>): Alignment {
  const touches = CONTENT_KEYS.some((k) => k in patch);
  return {
    ...a,
    nodes: a.nodes.map((n) => (n.id === id ? { ...n, ...patch, ...(isAutoId(id) && touches ? { manual: true } : {}) } : n)),
  };
}

/** Membuang tanda manual: isi elemen kembali mengikuti artefak pada sinkronisasi berikutnya. */
export function releaseNode(a: Alignment, id: string): Alignment {
  return { ...a, nodes: a.nodes.map((n) => (n.id === id ? { ...n, manual: false } : n)) };
}

/** Menambah relasi buatan pengguna; bila sebelumnya dihapus sebagai relasi otomatis, catatan penghapusan dibersihkan. */
export function addEdge(a: Alignment, edge: AlignEdge): Alignment {
  if (a.edges.some((e) => e.from === edge.from && e.to === edge.to)) return a;
  const key = edgeKey(edge.from, edge.to);
  const dismissed = (a.dismissed ?? []).filter((k) => k !== key);
  const next: Alignment = { ...a, edges: [...a.edges, { from: edge.from, to: edge.to, kind: edge.kind }] };
  if (dismissed.length > 0) next.dismissed = dismissed;
  else delete next.dismissed;
  return next;
}
