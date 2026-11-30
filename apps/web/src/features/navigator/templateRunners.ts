// Mesin "Contoh praktik" untuk menu Pilih Metode Analisis.
// Tiap runner menerima CSV (teks) + parameter, lalu mengembalikan hasil yang siap ditampilkan:
// angka utama, tabel, pemeriksaan asumsi, cara membaca hasil, dan contoh kalimat laporan.
// Perhitungan inti memakai ulang `lib/stats` (sumber yang sama dengan StatLab) bila tersedia.

import {
  anova, breuschPagan, chiSquareGoodnessOfFit, chiSquareIndependence, fisherExact, kruskalWallis, levene, linearRegression,
  mannWhitneyU, mean, median, multipleRegression, pearson, quantile, sd, shapiroWilkTest, skewness, spearman, tPaired, tWelch,
  wilcoxonSignedRank,
} from '../../lib/stats';
import {
  anovaRepeatedMeasures, binomialTest, cochranQ, friedmanTest, kendallTauB, logisticRegression, mcnemar, oneSampleT,
  poissonRegression, stuartMaxwell, welchAnova,
} from './templateStats';

// ------------------------------------------------------------------ tipe keluaran
export type Tone = 'ok' | 'warn' | 'info';
export interface Check { tone: Tone; title: string; detail: string }
export type Viz =
  | { kind: 'scatter'; x: number[]; y: number[]; xLabel: string; yLabel: string; line?: { intercept: number; slope: number } }
  | { kind: 'groups'; groups: { label: string; values: number[] }[]; yLabel: string }
  | { kind: 'paired'; before: number[]; after: number[]; labels: [string, string] };
export interface TemplateOutput {
  headline: string;
  stats: { label: string; value: string }[];
  tables: { caption: string; headers: string[]; rows: string[][] }[];
  checks: Check[];
  reading: string[];
  report: string;
  viz?: Viz;
}
export type Params = Record<string, string>;
export type Runner = (csv: string, params: Params) => TemplateOutput;

// ------------------------------------------------------------------ format
export const f = (x: number, d = 2): string => {
  if (!Number.isFinite(x)) return x === Infinity ? '∞' : '–';
  return x.toFixed(d).replace('.', ',').replace(/^-0(,0+)?$/, (m) => m.slice(1));
};
export const fp = (p: number): string => (!Number.isFinite(p) ? '–' : p < 0.001 ? '< 0,001' : f(p, 3));
const fpEq = (p: number): string => (p < 0.001 ? 'p < 0,001' : `p = ${f(p, 3)}`);
const ci = (c: { lower: number; upper: number }, d = 2) => `[${f(c.lower, d)}; ${f(c.upper, d)}]`;

// ------------------------------------------------------------------ parsing
interface Table { headers: string[]; rows: string[][] }

export function parseCsv(text: string): Table {
  const lines = text.replace(/\r/g, '').split('\n').filter((l) => l.trim() !== '');
  if (lines.length < 2) throw new Error('Data minimal terdiri atas satu baris judul kolom dan satu baris data.');
  const delim = (lines[0].match(/;/g)?.length ?? 0) > (lines[0].match(/,/g)?.length ?? 0) ? ';' : lines[0].includes('\t') ? '\t' : ',';
  const split = (line: string): string[] => {
    const out: string[] = []; let cur = ''; let q = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; } else if (c === delim && !q) { out.push(cur.trim()); cur = ''; } else cur += c;
    }
    out.push(cur.trim());
    return out;
  };
  const headers = split(lines[0]);
  const rows = lines.slice(1).map(split);
  rows.forEach((r, i) => { if (r.length !== headers.length) throw new Error(`Baris data ke-${i + 1} memiliki ${r.length} kolom, sedangkan judul memiliki ${headers.length} kolom. Periksa tanda pemisah (koma).`); });
  return { headers, rows };
}

function need(t: Table, count: number, what: string): void {
  if (t.headers.length < count) throw new Error(`Template ini memerlukan ${count} kolom (${what}); data Anda hanya memiliki ${t.headers.length}.`);
}

function numAt(t: Table, c: number): (number | null)[] {
  return t.rows.map((r, i) => {
    const raw = r[c];
    if (raw === '' || raw === undefined) return null;
    const v = Number(raw.replace(',', '.'));
    if (!Number.isFinite(v)) throw new Error(`Kolom "${t.headers[c]}" baris ke-${i + 1} berisi "${raw}" yang bukan angka.`);
    return v;
  });
}
const strAt = (t: Table, c: number): (string | null)[] => t.rows.map((r) => (r[c] === '' || r[c] === undefined ? null : r[c]));

function complete(cols: (number | string | null)[][]): { keep: number[]; dropped: number } {
  const n = cols[0].length;
  const keep: number[] = [];
  for (let i = 0; i < n; i++) if (cols.every((c) => c[i] !== null)) keep.push(i);
  return { keep, dropped: n - keep.length };
}
const pick = <T,>(xs: (T | null)[], keep: number[]): T[] => keep.map((i) => xs[i] as T);
function droppedCheck(dropped: number, total: number): Check[] {
  return dropped > 0
    ? [{ tone: 'info', title: 'Baris kosong dikeluarkan', detail: `${dropped} dari ${total} baris dibuang karena ada sel kosong pada kolom yang dipakai (complete-case). Laporkan jumlah ini dan pertimbangkan apakah data hilang bersifat acak.` }]
    : [];
}
function groupsOf(labels: string[], values: number[]): { label: string; values: number[] }[] {
  const order: string[] = [];
  const m = new Map<string, number[]>();
  labels.forEach((l, i) => { if (!m.has(l)) { m.set(l, []); order.push(l); } m.get(l)!.push(values[i]); });
  return order.map((label) => ({ label, values: m.get(label)! }));
}
function binaryOf(raw: string, col: string, row: number): 0 | 1 {
  const s = raw.trim().toLowerCase();
  if (['1', 'ya', 'y', 'yes', 'true', 'benar', 'berhasil', 'ada'].includes(s)) return 1;
  if (['0', 'tidak', 'tdk', 't', 'no', 'n', 'false', 'salah', 'gagal'].includes(s)) return 0;
  throw new Error(`Kolom "${col}" baris ke-${row} berisi "${raw}". Gunakan nilai biner: Ya/Tidak atau 1/0.`);
}

// ------------------------------------------------------------------ statistik bantu
const holm = (ps: number[]): number[] => {
  const idx = ps.map((p, i) => [p, i] as [number, number]).sort((a, b) => a[0] - b[0]);
  const out = new Array<number>(ps.length);
  let run = 0;
  idx.forEach(([p, i], r) => { run = Math.max(run, Math.min(1, p * (ps.length - r))); out[i] = run; });
  return out;
};
function outlierCount(xs: number[]): number {
  if (xs.length < 4) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const q1 = quantile(s, 0.25); const q3 = quantile(s, 0.75); const iqr = q3 - q1;
  return xs.filter((v) => v < q1 - 1.5 * iqr || v > q3 + 1.5 * iqr).length;
}
function shapiro(xs: number[]): number | null {
  try { const r = shapiroWilkTest(xs); return Number.isFinite(r.p) ? r.p : null; } catch { return null; }
}
const iqrText = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return `${f(quantile(s, 0.25), 1)}–${f(quantile(s, 0.75), 1)}`; };

const normalityCheck = (xs: number[], what: string): Check => {
  const p = shapiro(xs);
  const o = outlierCount(xs);
  const base = `Pencilan menurut aturan 1,5×IQR: ${o}. Shapiro–Wilk hanya salah satu petunjuk; pada n kecil dayanya rendah dan pada n besar terlalu sensitif, jadi nilai ini harus dibaca bersama grafik, bukan sebagai sakelar otomatis.`;
  if (p === null) return { tone: 'info', title: `Sebaran ${what}`, detail: base };
  return { tone: p < 0.05 || o > 0 ? 'warn' : 'ok', title: `Sebaran ${what}: Shapiro–Wilk ${fpEq(p)}`, detail: base };
};
const verdict = (p: number, yes: string, no: string): string =>
  p < 0.05 ? `${yes} (${fpEq(p)}, α = 0,05). Signifikan secara statistik belum tentu penting secara praktis: nilai ukuran efek dan selang kepercayaan menunjukkan seberapa besar bedanya.`
    : `${no} (${fpEq(p)}). Ini berarti bukti pada data ini belum cukup, bukan bukti bahwa tidak ada perbedaan; perhatikan lebar selang kepercayaan dan ukuran sampel.`;

// Tabel perbandingan pasangan dengan koreksi Holm
function pairwiseTable(groups: { label: string; values: number[] }[], test: (a: number[], b: number[]) => number, caption: string): { caption: string; headers: string[]; rows: string[][] } {
  const pairs: [number, number][] = [];
  for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) pairs.push([i, j]);
  const raw = pairs.map(([i, j]) => test(groups[i].values, groups[j].values));
  const adj = holm(raw);
  return { caption, headers: ['Pasangan', 'p mentah', 'p Holm'], rows: pairs.map(([i, j], k) => [`${groups[i].label} vs ${groups[j].label}`, fp(raw[k]), fp(adj[k])]) };
}

const descRow = (g: { label: string; values: number[] }): string[] => [g.label, String(g.values.length), f(mean(g.values)), f(sd(g.values)), f(median(g.values))];
const descHeaders = ['Kelompok', 'n', 'Rerata', 'SD', 'Median'];

// ------------------------------------------------------------------ runner per metode
const R: Record<string, Runner> = {};

function twoGroup(csv: string, name: string): { t: Table; ga: { label: string; values: number[] }; gb: { label: string; values: number[] }; checks: Check[] } {
  const t = parseCsv(csv); need(t, 2, 'kelompok, nilai');
  const lab = strAt(t, 0); const val = numAt(t, 1);
  const { keep, dropped } = complete([lab, val]);
  const gs = groupsOf(pick(lab, keep) as string[], pick(val, keep) as number[]);
  if (gs.length !== 2) throw new Error(`${name} memerlukan tepat 2 kelompok pada kolom pertama; ditemukan ${gs.length}.`);
  if (gs.some((g) => g.values.length < 2)) throw new Error('Setiap kelompok memerlukan minimal 2 observasi.');
  return { t, ga: gs[0], gb: gs[1], checks: droppedCheck(dropped, t.rows.length) };
}

R.welch_t = (csv) => {
  const { t, ga, gb, checks } = twoGroup(csv, 'Uji t Welch');
  const r = tWelch(ga.values, gb.values);
  const sp = Math.sqrt(((ga.values.length - 1) * sd(ga.values) ** 2 + (gb.values.length - 1) * sd(gb.values) ** 2) / (ga.values.length + gb.values.length - 2));
  const d = (mean(ga.values) - mean(gb.values)) / sp;
  const diff = mean(ga.values) - mean(gb.values);
  const lv = levene([ga.values, gb.values]);
  const ratio = Math.max(sd(ga.values), sd(gb.values)) / Math.min(sd(ga.values), sd(gb.values));
  const c = r.confidenceInterval!;
  return {
    headline: `Selisih rerata ${ga.label} − ${gb.label} = ${f(diff)} (95% CI ${ci(c)}), ${fpEq(r.p)}`,
    stats: [{ label: 't', value: f(r.statistic) }, { label: 'df (Welch)', value: r.df.replace('.', ',') }, { label: 'p', value: fp(r.p) }, { label: "Cohen's d", value: f(d) }],
    tables: [{ caption: 'Ringkasan per kelompok', headers: descHeaders, rows: [descRow(ga), descRow(gb)] }],
    checks: [...checks,
      { tone: ratio > 2 ? 'warn' : 'ok', title: `Rasio SD terbesar : terkecil = ${f(ratio, 2)}; Levene ${fpEq(lv.p)}`, detail: 'Welch tidak mengasumsikan varians sama, sehingga aman walau rasio SD besar atau ukuran kelompok berbeda. Itu sebabnya Welch dipakai sebagai default, bukan t-test klasik.' },
      { tone: 'info', title: `Ukuran kelompok ${ga.label}: ${ga.values.length}, ${gb.label}: ${gb.values.length}`, detail: 'Independensi harus datang dari rancangan: tiap unit hanya muncul sekali dan tidak dipasangkan.' },
      normalityCheck(ga.values, ga.label), normalityCheck(gb.values, gb.label)],
    reading: [
      `Rerata ${ga.label} ${f(mean(ga.values))} dan ${gb.label} ${f(mean(gb.values))}; selisihnya ${f(diff)} satuan.`,
      verdict(r.p, `Data mendukung adanya perbedaan rerata antara ${ga.label} dan ${gb.label}`, `Tidak ada cukup bukti perbedaan rerata antara ${ga.label} dan ${gb.label}`),
      `Cohen's d = ${f(d)} (${Math.abs(d) < 0.2 ? 'sangat kecil' : Math.abs(d) < 0.5 ? 'kecil' : Math.abs(d) < 0.8 ? 'sedang' : 'besar'} menurut patokan umum; patokan ini hanya pedoman kasar).`,
    ],
    report: `Rerata ${ga.label} (M = ${f(mean(ga.values))}, SD = ${f(sd(ga.values))}, n = ${ga.values.length}) berbeda dari ${gb.label} (M = ${f(mean(gb.values))}, SD = ${f(sd(gb.values))}, n = ${gb.values.length}); uji t Welch t(${r.df.replace('.', ',')}) = ${f(r.statistic)}, ${fpEq(r.p)}, selisih rerata = ${f(diff)}, 95% CI ${ci(c)}, d = ${f(d)}.`,
    viz: { kind: 'groups', groups: [ga, gb], yLabel: t.headers[1] },
  };
};

R.mann_whitney = (csv) => {
  const { t, ga, gb, checks } = twoGroup(csv, 'Uji Mann–Whitney');
  const r = mannWhitneyU(ga.values, gb.values);
  const all = [...ga.values, ...gb.values];
  const ties = all.length - new Set(all).size;
  return {
    headline: `U = ${f(r.statistic, 1)}, ${fpEq(r.p)}${r.effect ? `, ${r.effect.label} = ${f(r.effect.value)}` : ''}`,
    stats: [{ label: 'U', value: f(r.statistic, 1) }, { label: 'p', value: fp(r.p) }, ...(r.effect ? [{ label: r.effect.label, value: f(r.effect.value) }] : [])],
    tables: [{ caption: 'Ringkasan per kelompok (median dan IQR lebih sesuai untuk data ordinal)', headers: ['Kelompok', 'n', 'Median', 'Q1–Q3'], rows: [ga, gb].map((g) => [g.label, String(g.values.length), f(median(g.values), 1), iqrText(g.values)]) }],
    checks: [...checks,
      { tone: ties > 0 ? 'info' : 'ok', title: `Nilai kembar (ties): ${ties}`, detail: 'Skala pendek seperti 1–5 selalu menghasilkan banyak ties. Penanganan ties (koreksi) berpengaruh pada nilai-p dan sebaiknya disebutkan di laporan.' },
      { tone: 'info', title: 'Apa yang diuji?', detail: 'Mann–Whitney membandingkan distribusi peringkat (apakah satu kelompok cenderung bernilai lebih tinggi). Ia baru dapat dibaca sebagai selisih median bila bentuk sebaran kedua kelompok serupa.' }],
    reading: [`Median ${ga.label} ${f(median(ga.values), 1)} vs ${gb.label} ${f(median(gb.values), 1)}.`, verdict(r.p, `Salah satu kelompok cenderung memiliki skor lebih tinggi`, 'Tidak ada cukup bukti perbedaan antar kelompok'), 'Laporkan juga ukuran efek (mis. rank-biserial) agar pembaca tahu besarnya perbedaan, bukan hanya signifikansinya.'],
    report: `Skor ${ga.label} (Mdn = ${f(median(ga.values), 1)}, n = ${ga.values.length}) dibandingkan dengan ${gb.label} (Mdn = ${f(median(gb.values), 1)}, n = ${gb.values.length}) menggunakan uji Mann–Whitney: U = ${f(r.statistic, 1)}, ${fpEq(r.p)}.`,
    viz: { kind: 'groups', groups: [ga, gb], yLabel: t.headers[1] },
  };
};

function pairedData(csv: string): { t: Table; id: string[]; a: number[]; b: number[]; checks: Check[] } {
  const t = parseCsv(csv); need(t, 3, 'ID subjek, pengukuran pertama, pengukuran kedua');
  const id = strAt(t, 0); const a = numAt(t, 1); const b = numAt(t, 2);
  const { keep, dropped } = complete([id, a, b]);
  const ids = pick(id, keep) as string[];
  if (new Set(ids).size !== ids.length) throw new Error('ID subjek harus unik: setiap subjek hanya boleh satu baris. Pemasangan berdasarkan ID, bukan urutan baris.');
  if (keep.length < 3) throw new Error('Minimal 3 subjek lengkap diperlukan.');
  return { t, id: ids, a: pick(a, keep) as number[], b: pick(b, keep) as number[], checks: droppedCheck(dropped, t.rows.length) };
}

R.paired_t = (csv) => {
  const { t, a, b, checks } = pairedData(csv);
  const r = tPaired(b, a); // sesudah − sebelum
  const diffs = b.map((v, i) => v - a[i]);
  const c = r.confidenceInterval!;
  return {
    headline: `Rerata selisih (${t.headers[2]} − ${t.headers[1]}) = ${f(mean(diffs))} (95% CI ${ci(c)}), ${fpEq(r.p)}`,
    stats: [{ label: 't', value: f(r.statistic) }, { label: 'df', value: r.df }, { label: 'p', value: fp(r.p) }, { label: 'dz', value: f(r.effect!.value) }],
    tables: [{ caption: 'Ringkasan', headers: ['Pengukuran', 'n', 'Rerata', 'SD'], rows: [[t.headers[1], String(a.length), f(mean(a)), f(sd(a))], [t.headers[2], String(b.length), f(mean(b)), f(sd(b))], ['Selisih', String(diffs.length), f(mean(diffs)), f(sd(diffs))]] }],
    checks: [...checks, normalityCheck(diffs, 'selisih (bukan tiap kolom)'), { tone: 'info', title: 'Asumsi ada pada selisih', detail: 'Yang perlu mendekati normal adalah distribusi selisih per subjek. Subjek harus saling independen; hanya pengukuran dalam satu subjek yang boleh berkaitan.' }],
    reading: [`Rata-rata ${diffs.length} subjek berubah ${f(mean(diffs))} satuan dari ${t.headers[1]} ke ${t.headers[2]}.`, verdict(r.p, 'Ada perubahan rerata yang konsisten antara kedua pengukuran', 'Tidak ada cukup bukti perubahan rerata'), 'Rancangan sebelum–sesudah tanpa kelompok kontrol tidak dapat memisahkan efek perlakuan dari efek waktu/pengulangan tes.'],
    report: `Rerata ${t.headers[2]} (M = ${f(mean(b))}) berbeda dari ${t.headers[1]} (M = ${f(mean(a))}); uji t berpasangan t(${r.df}) = ${f(r.statistic)}, ${fpEq(r.p)}, rerata selisih = ${f(mean(diffs))}, 95% CI ${ci(c)}, dz = ${f(r.effect!.value)}.`,
    viz: { kind: 'paired', before: a, after: b, labels: [t.headers[1], t.headers[2]] },
  };
};

R.wilcoxon = (csv) => {
  const { t, id, a, b, checks } = pairedData(csv);
  const r = wilcoxonSignedRank(b, a);
  const diffs = b.map((v, i) => v - a[i]);
  const zero = diffs.filter((d) => d === 0).length;
  const sk = skewness(diffs.filter((d) => d !== 0));
  return {
    headline: `W = ${f(r.statistic, 1)}, ${fpEq(r.p)}, median selisih = ${f(median(diffs), 1)}`,
    stats: [{ label: 'Statistik', value: f(r.statistic, 1) }, { label: 'p', value: fp(r.p) }, ...(r.effect ? [{ label: r.effect.label, value: f(r.effect.value) }] : []), { label: 'Selisih nol', value: String(zero) }],
    tables: [{ caption: 'Selisih per subjek (sesudah − sebelum)', headers: ['ID', t.headers[1], t.headers[2], 'Selisih'], rows: a.map((v, i) => [id[i], f(v, 0), f(b[i], 0), f(b[i] - v, 0)]).slice(0, 15) }],
    checks: [...checks, { tone: zero > 0 ? 'info' : 'ok', title: `Selisih nol: ${zero}`, detail: 'Pasangan tanpa perubahan tidak memberi informasi arah dan biasanya dikeluarkan dari perhitungan peringkat.' },
      { tone: Math.abs(sk) > 1 ? 'warn' : 'ok', title: `Kemiringan selisih = ${f(sk)}`, detail: 'Wilcoxon menafsirkan pergeseran lokasi hanya bila distribusi selisih kira-kira simetris. Jika sangat miring, simetri tidak terpenuhi: pertimbangkan uji tanda atau transformasi.' },
      { tone: 'info', title: `Pencilan selisih: ${outlierCount(diffs)}`, detail: 'Berbasis peringkat, uji ini jauh lebih tahan terhadap satu nilai ekstrem dibanding uji t berpasangan.' }],
    reading: [`Median perubahan ${f(median(diffs), 1)} dari ${diffs.length} pasangan.`, verdict(r.p, 'Ada pergeseran yang konsisten antara dua pengukuran', 'Tidak ada cukup bukti pergeseran'), 'Sebutkan penanganan selisih nol dan ties pada laporan.'],
    report: `Uji peringkat bertanda Wilcoxon menunjukkan ${r.p < 0.05 ? 'perbedaan' : 'tidak ada perbedaan yang jelas'} antara ${t.headers[1]} dan ${t.headers[2]} (median selisih = ${f(median(diffs), 1)}, n = ${diffs.length}, ${fpEq(r.p)}).`,
    viz: { kind: 'paired', before: a, after: b, labels: [t.headers[1], t.headers[2]] },
  };
};

function manyGroups(csv: string, min = 3): { t: Table; gs: { label: string; values: number[] }[]; checks: Check[] } {
  const t = parseCsv(csv); need(t, 2, 'kelompok, nilai');
  const lab = strAt(t, 0); const val = numAt(t, 1);
  const { keep, dropped } = complete([lab, val]);
  const gs = groupsOf(pick(lab, keep) as string[], pick(val, keep) as number[]);
  if (gs.length < min) throw new Error(`Template ini memerlukan minimal ${min} kelompok pada kolom pertama; ditemukan ${gs.length}.`);
  if (gs.some((g) => g.values.length < 2)) throw new Error('Setiap kelompok memerlukan minimal 2 observasi.');
  return { t, gs, checks: droppedCheck(dropped, t.rows.length) };
}
const sdRatio = (gs: { values: number[] }[]) => Math.max(...gs.map((g) => sd(g.values))) / Math.min(...gs.map((g) => sd(g.values)));
const welchPair = (a: number[], b: number[]) => tWelch(a, b).p;

R.anova_one = (csv) => {
  const { t, gs, checks } = manyGroups(csv);
  const r = anova(gs.map((g) => g.values));
  const lv = levene(gs.map((g) => g.values));
  const ratio = sdRatio(gs);
  let welchTxt = '';
  let wa: ReturnType<typeof welchAnova> | null = null;
  try { wa = welchAnova(gs.map((g) => g.values)); welchTxt = `Sebagai pembanding, Welch ANOVA: F(${wa.df1}; ${f(wa.df2, 1)}) = ${f(wa.F)}, ${fpEq(wa.p)}.`; } catch { /* abaikan */ }
  const resid = gs.flatMap((g) => g.values.map((v) => v - mean(g.values)));
  return {
    headline: `F(${r.df.replace(', ', '; ')}) = ${f(r.statistic)}, ${fpEq(r.p)}${r.effect ? `, ${r.effect.label} = ${f(r.effect.value)}` : ''}`,
    stats: [{ label: 'F', value: f(r.statistic) }, { label: 'df', value: r.df }, { label: 'p', value: fp(r.p) }, ...(r.effect ? [{ label: r.effect.label, value: f(r.effect.value) }] : [])],
    tables: [{ caption: 'Ringkasan per kelompok', headers: descHeaders, rows: gs.map(descRow) }, pairwiseTable(gs, welchPair, 'Perbandingan pasangan (uji t Welch, koreksi Holm). Lakukan hanya bila uji omnibus bermakna; Tukey/Games–Howell adalah alternatif baku.')],
    checks: [...checks,
      { tone: ratio > 2 ? 'warn' : 'ok', title: `Rasio SD terbesar : terkecil = ${f(ratio)}; Levene ${fpEq(lv.p)}`, detail: ratio > 2 ? 'Varians tampak tidak seimbang: ANOVA klasik dapat menyimpang. Lihat Welch ANOVA (templatenya tersedia di menu ini).' : 'Varians antar kelompok cukup sebanding untuk ANOVA klasik.' },
      normalityCheck(resid, 'residual (selisih terhadap rerata kelompok)')],
    reading: [verdict(r.p, 'Setidaknya satu kelompok memiliki rerata yang berbeda', 'Tidak ada cukup bukti perbedaan rerata antar kelompok'), 'Uji omnibus tidak menyebut kelompok mana yang berbeda; baca tabel pasangan yang sudah dikoreksi multiplisitas (Holm).', welchTxt].filter(Boolean),
    report: `ANOVA satu arah menunjukkan ${r.p < 0.05 ? 'perbedaan rerata' : 'tidak ada perbedaan rerata yang jelas'} antar ${gs.length} kelompok, F(${r.df.replace(', ', '; ')}) = ${f(r.statistic)}, ${fpEq(r.p)}${r.effect ? `, ${r.effect.label} = ${f(r.effect.value)}` : ''}.`,
    viz: { kind: 'groups', groups: gs, yLabel: t.headers[1] },
  };
};

R.welch_anova = (csv) => {
  const { t, gs, checks } = manyGroups(csv);
  const w = welchAnova(gs.map((g) => g.values));
  const cl = anova(gs.map((g) => g.values));
  const lv = levene(gs.map((g) => g.values));
  return {
    headline: `Welch F(${w.df1}; ${f(w.df2, 1)}) = ${f(w.F)}, ${fpEq(w.p)}, ω² ≈ ${f(w.omegaSq)}`,
    stats: [{ label: 'Welch F', value: f(w.F) }, { label: 'df1; df2', value: `${w.df1}; ${f(w.df2, 1)}` }, { label: 'p', value: fp(w.p) }, { label: 'F klasik (pembanding)', value: f(cl.statistic) }, { label: 'p klasik', value: fp(cl.p) }],
    tables: [{ caption: 'Ringkasan per kelompok', headers: descHeaders, rows: gs.map(descRow) }, pairwiseTable(gs, welchPair, 'Perbandingan pasangan (uji t Welch, koreksi Holm), semangat serupa Games–Howell')],
    checks: [...checks, { tone: sdRatio(gs) > 2 ? 'warn' : 'ok', title: `Rasio SD terbesar : terkecil = ${f(sdRatio(gs))}; Levene ${fpEq(lv.p)}`, detail: 'Inilah kondisi tempat Welch ANOVA unggul: varians dan ukuran kelompok tidak seimbang. Bandingkan F/p Welch dengan F/p klasik pada ringkasan di atas.' }, ...gs.map((g) => normalityCheck(g.values, g.label))],
    reading: [verdict(w.p, 'Setidaknya satu kelompok memiliki rerata yang berbeda', 'Tidak ada cukup bukti perbedaan rerata antar kelompok'), `Perhatikan bahwa F klasik (${f(cl.statistic)}) dan Welch (${f(w.F)}) dapat berbeda cukup jauh bila varians tidak sama; itu sebabnya Welch lebih aman.`],
    report: `Welch ANOVA: F(${w.df1}; ${f(w.df2, 1)}) = ${f(w.F)}, ${fpEq(w.p)}, ω² ≈ ${f(w.omegaSq)}; rerata antar ${gs.length} kelompok ${w.p < 0.05 ? 'berbeda' : 'tidak berbeda jelas'}.`,
    viz: { kind: 'groups', groups: gs, yLabel: t.headers[1] },
  };
};

R.kruskal_wallis = (csv) => {
  const { t, gs, checks } = manyGroups(csv);
  const r = kruskalWallis(gs.map((g) => g.values));
  const mwP = (a: number[], b: number[]) => mannWhitneyU(a, b).p;
  return {
    headline: `H(${r.df}) = ${f(r.statistic)}, ${fpEq(r.p)}${r.effect ? `, ${r.effect.label} = ${f(r.effect.value)}` : ''}`,
    stats: [{ label: 'H', value: f(r.statistic) }, { label: 'df', value: r.df }, { label: 'p', value: fp(r.p) }, ...(r.effect ? [{ label: r.effect.label, value: f(r.effect.value) }] : [])],
    tables: [{ caption: 'Ringkasan per kelompok', headers: ['Kelompok', 'n', 'Median', 'Q1–Q3'], rows: gs.map((g) => [g.label, String(g.values.length), f(median(g.values), 1), iqrText(g.values)]) }, pairwiseTable(gs, mwP, 'Perbandingan pasangan (Mann–Whitney, koreksi Holm). Post-hoc Dunn adalah alternatif baku.')],
    checks: [...checks, { tone: 'info', title: 'Apa yang diuji?', detail: 'Kruskal–Wallis membandingkan distribusi peringkat antar kelompok. Menafsirkannya sebagai perbedaan median memerlukan bentuk sebaran yang serupa.' }],
    reading: [verdict(r.p, 'Setidaknya satu kelompok cenderung berskor berbeda', 'Tidak ada cukup bukti perbedaan antar kelompok'), 'Gunakan tabel pasangan (dikoreksi) untuk melihat kelompok mana yang berbeda.'],
    report: `Uji Kruskal–Wallis: H(${r.df}) = ${f(r.statistic)}, ${fpEq(r.p)}; ${gs.map((g) => `${g.label} (Mdn = ${f(median(g.values), 1)})`).join(', ')}.`,
    viz: { kind: 'groups', groups: gs, yLabel: t.headers[1] },
  };
};

// ---- kategorik
function crosstab(csv: string, rowsMin = 2): { t: Table; rl: string[]; cl: string[]; table: number[][]; checks: Check[] } {
  const t = parseCsv(csv); need(t, 2, 'variabel baris, variabel kolom');
  const a = strAt(t, 0); const b = strAt(t, 1);
  const { keep, dropped } = complete([a, b]);
  const A = pick(a, keep) as string[]; const B = pick(b, keep) as string[];
  const rl = [...new Set(A)].sort(); const cl = [...new Set(B)].sort();
  if (rl.length < rowsMin || cl.length < 2) throw new Error('Setiap variabel memerlukan minimal 2 kategori.');
  const table = rl.map(() => cl.map(() => 0));
  A.forEach((v, i) => { table[rl.indexOf(v)][cl.indexOf(B[i])]++; });
  return { t, rl, cl, table, checks: droppedCheck(dropped, t.rows.length) };
}
const tableRows = (rl: string[], cl: string[], table: number[][]): string[][] => rl.map((r, i) => {
  const tot = table[i].reduce((a, b) => a + b, 0);
  return [r, ...table[i].map((v) => `${v} (${f((100 * v) / tot, 0)}%)`), String(tot)];
});

R.chi_square = (csv) => {
  const { t, rl, cl, table, checks } = crosstab(csv);
  const r = chiSquareIndependence(table);
  const N = table.flat().reduce((a, b) => a + b, 0);
  const rowT = table.map((r2) => r2.reduce((a, b) => a + b, 0)); const colT = cl.map((_, j) => table.reduce((a, row) => a + row[j], 0));
  const exp = table.map((row, i) => row.map((_, j) => (rowT[i] * colT[j]) / N));
  const small = exp.flat().filter((e) => e < 5).length; const frac = small / exp.flat().length; const min = Math.min(...exp.flat());
  return {
    headline: `χ²(${r.df}) = ${f(r.statistic)}, ${fpEq(r.p)}${r.effect ? `, ${r.effect.label} = ${f(r.effect.value)}` : ''}`,
    stats: [{ label: 'χ²', value: f(r.statistic) }, { label: 'df', value: r.df }, { label: 'p', value: fp(r.p) }, ...(r.effect ? [{ label: r.effect.label, value: f(r.effect.value) }] : []), { label: 'N', value: String(N) }],
    tables: [{ caption: 'Tabel silang: frekuensi (persen baris)', headers: [t.headers[0], ...cl, 'Total'], rows: tableRows(rl, cl, table) }, { caption: 'Frekuensi harapan', headers: [t.headers[0], ...cl], rows: rl.map((x, i) => [x, ...exp[i].map((e) => f(e, 1))]) }],
    checks: [...checks, { tone: frac > 0.2 || min < 1 ? 'warn' : 'ok', title: `Sel dengan frekuensi harapan < 5: ${small} dari ${exp.flat().length}; terkecil ${f(min, 1)}`, detail: 'Kaidah umum: ≥ 80% sel berfrekuensi harapan ≥ 5 dan tidak ada yang < 1. Bila dilanggar, gabungkan kategori secara substantif atau gunakan uji eksak (Fisher untuk 2×2).' }, { tone: 'info', title: 'Satu unit, satu sel', detail: 'Tiap baris data adalah satu orang/unit yang berbeda. Data berpasangan atau berulang tidak boleh diuji dengan chi-kuadrat independensi (gunakan McNemar).' }],
    reading: [verdict(r.p, `Ada asosiasi antara ${t.headers[0]} dan ${t.headers[1]}`, `Tidak ada cukup bukti asosiasi antara ${t.headers[0]} dan ${t.headers[1]}`), 'Nilai-p hanya menjawab "ada atau tidak". Untuk tahu bentuknya, bandingkan persentase baris pada tabel pertama; kekuatan asosiasi dibaca dari Cramér\'s V.', 'Asosiasi bukan sebab-akibat.'],
    report: `Terdapat ${r.p < 0.05 ? '' : 'tidak ada '}asosiasi signifikan antara ${t.headers[0]} dan ${t.headers[1]}, χ²(${r.df}, N = ${N}) = ${f(r.statistic)}, ${fpEq(r.p)}${r.effect ? `, ${r.effect.label} = ${f(r.effect.value)}` : ''}.`,
  };
};

R.fisher = (csv) => {
  const { t, rl, cl, table, checks } = crosstab(csv);
  if (rl.length !== 2 || cl.length !== 2) throw new Error(`Fisher di sini hanya untuk tabel 2×2; data Anda ${rl.length}×${cl.length}.`);
  const r = fisherExact(table);
  const [[a, b], [c, d]] = table;
  const or = ((a + 0.5) * (d + 0.5)) / ((b + 0.5) * (c + 0.5));
  return {
    headline: `Uji eksak Fisher: ${fpEq(r.p)}, odds ratio (koreksi 0,5) ≈ ${f(or)}`,
    stats: [{ label: 'p (dua arah)', value: fp(r.p) }, { label: 'OR sampel', value: f(or) }, { label: 'N', value: String(a + b + c + d) }],
    tables: [{ caption: 'Tabel 2×2: frekuensi (persen baris)', headers: [t.headers[0], ...cl, 'Total'], rows: tableRows(rl, cl, table) }],
    checks: [...checks, { tone: 'info', title: 'Mengapa Fisher?', detail: 'Pada sampel kecil, frekuensi harapan sering < 5 sehingga aproksimasi chi-kuadrat tidak andal. Fisher menghitung peluang eksak dari seluruh tabel dengan margin yang sama.' }, { tone: 'info', title: 'Odds ratio', detail: `OR ≈ ${f(or)} adalah estimasi sampel (dengan koreksi 0,5 pada semua sel agar tidak tak-terhingga). Odds ratio bukan risiko relatif; keduanya mirip hanya bila kejadian jarang.` }],
    reading: [verdict(r.p, `Ada asosiasi antara ${t.headers[0]} dan ${t.headers[1]}`, 'Tidak ada cukup bukti asosiasi'), 'Pada n kecil, ketidaksignifikanan sering berarti dayanya rendah, bukan bukti ketiadaan efek.'],
    report: `Uji eksak Fisher pada tabel 2×2 (N = ${a + b + c + d}) menghasilkan ${fpEq(r.p)}; persentase baris dapat dibaca pada tabel silang.`,
  };
};

R.chi2_gof = (csv) => {
  const t = parseCsv(csv); need(t, 3, 'kategori, observasi, proporsi harapan');
  const lab = strAt(t, 0); const o = numAt(t, 1); const p = numAt(t, 2);
  const { keep } = complete([lab, o, p]);
  const obs = pick(o, keep) as number[]; const prop = pick(p, keep) as number[]; const labels = pick(lab, keep) as string[];
  if (obs.length < 2) throw new Error('Minimal 2 kategori.');
  if (obs.some((v) => !Number.isInteger(v) || v < 0)) throw new Error('Kolom observasi harus berisi frekuensi (bilangan bulat ≥ 0), bukan persen.');
  const sum = prop.reduce((a, b) => a + b, 0);
  if (Math.abs(sum - 1) > 0.001) throw new Error(`Proporsi harapan harus berjumlah 1 (sekarang ${f(sum, 3)}). Ubah proporsi atau tulis dalam bentuk desimal.`);
  const N = obs.reduce((a, b) => a + b, 0);
  const exp = prop.map((x) => x * N);
  const r = chiSquareGoodnessOfFit(obs, exp);
  const small = exp.filter((e) => e < 5).length;
  return {
    headline: `χ²(${r.df}) = ${f(r.statistic)}, ${fpEq(r.p)}`,
    stats: [{ label: 'χ²', value: f(r.statistic) }, { label: 'df', value: r.df }, { label: 'p', value: fp(r.p) }, { label: 'N', value: String(N) }],
    tables: [{ caption: 'Observasi vs harapan', headers: ['Kategori', 'Observasi', 'Harapan', 'Residual terstandar'], rows: labels.map((l, i) => [l, String(obs[i]), f(exp[i], 1), f((obs[i] - exp[i]) / Math.sqrt(exp[i]))]) }],
    checks: [{ tone: small > 0 ? 'warn' : 'ok', title: `Kategori dengan frekuensi harapan < 5: ${small}`, detail: 'Frekuensi harapan harus memadai (≥ 5 pada sebagian besar kategori). Bila tidak, gabungkan kategori atau gunakan uji eksak.' }, { tone: 'info', title: 'Proporsi harapan ditentukan sebelum melihat data', detail: 'Proporsi harapan harus berasal dari teori/standar (mis. proporsi populasi sensus). Bila diestimasi dari data yang sama, df harus dikurangi.' }],
    reading: [verdict(r.p, 'Sebaran sampel berbeda dari proporsi harapan', 'Tidak ada cukup bukti sebaran sampel menyimpang dari proporsi harapan'), 'Residual terstandar bernilai mutlak > 2 menunjukkan kategori yang paling menyimpang.'],
    report: `Uji kecocokan chi-kuadrat: χ²(${r.df}, N = ${N}) = ${f(r.statistic)}, ${fpEq(r.p)}.`,
  };
};

R.binomial_test = (csv, params) => {
  const t = parseCsv(csv); need(t, 2, 'ID, hasil biner');
  const v = strAt(t, 1); const { keep, dropped } = complete([v]);
  const bin = pick(v, keep).map((x, i) => binaryOf(x as string, t.headers[1], keep[i] + 1));
  const p0 = Number((params.p0 ?? '0.5').replace(',', '.'));
  const k = bin.reduce<number>((a, b) => a + b, 0);
  const r = binomialTest(k, bin.length, p0);
  return {
    headline: `${k} dari ${bin.length} (${f(100 * r.phat, 1)}%) vs acuan ${f(100 * p0, 0)}%: ${fpEq(r.p)}`,
    stats: [{ label: 'Proporsi sampel', value: f(r.phat, 3) }, { label: 'Acuan', value: f(p0, 3) }, { label: 'p eksak', value: fp(r.p) }, { label: 'CI 95% Clopper–Pearson', value: ci(r.ci, 3) }],
    tables: [],
    checks: [...droppedCheck(dropped, t.rows.length), { tone: 'info', title: 'Acuan ditetapkan sebelum melihat data', detail: 'Nilai acuan (mis. target kepuasan 50% atau standar) harus berasal dari teori atau kebijakan, bukan dari data ini.' }, { tone: 'info', title: 'Mengapa eksak?', detail: 'Uji binomial tidak memerlukan aproksimasi normal sehingga andal pada n kecil atau proporsi mendekati 0/1.' }],
    reading: [verdict(r.p, `Proporsi berbeda dari ${f(p0, 2)}`, `Tidak ada cukup bukti proporsi berbeda dari ${f(p0, 2)}`), `Selang kepercayaan ${ci(r.ci, 3)} menunjukkan rentang proporsi populasi yang masih masuk akal; laporkan selang ini, bukan hanya nilai-p.`],
    report: `Proporsi ${t.headers[1]} = ${f(r.phat, 3)} (${k}/${bin.length}), 95% CI Clopper–Pearson ${ci(r.ci, 3)}; uji binomial eksak terhadap ${f(p0, 2)}: ${fpEq(r.p)}.`,
  };
};

R.one_sample_t = (csv, params) => {
  const t = parseCsv(csv); const x = numAt(t, 0).filter((v): v is number => v !== null);
  const mu = Number((params.mu ?? '0').replace(',', '.'));
  const r = oneSampleT(x, mu);
  return {
    headline: `Rerata ${f(r.mean)} vs acuan ${f(mu)}: t(${r.df}) = ${f(r.t)}, ${fpEq(r.p)}`,
    stats: [{ label: 'Rerata', value: f(r.mean) }, { label: 'SD', value: f(r.sd) }, { label: 't', value: f(r.t) }, { label: 'p', value: fp(r.p) }, { label: 'CI 95% rerata', value: ci(r.ci) }, { label: 'dz', value: f(r.dz) }],
    tables: [], checks: [normalityCheck(x, 'data'), { tone: 'info', title: 'Acuan ditetapkan sebelum melihat data', detail: 'Nilai acuan harus berasal dari standar/literatur/regulasi, bukan dipilih setelah melihat data.' }],
    reading: [verdict(r.p, `Rerata berbeda dari ${f(mu)}`, `Tidak ada cukup bukti rerata berbeda dari ${f(mu)}`), `Selang kepercayaan rerata ${ci(r.ci)} ${r.ci.lower <= mu && mu <= r.ci.upper ? 'memuat' : 'tidak memuat'} nilai acuan; ini konsisten dengan hasil uji pada α = 0,05.`],
    report: `Rerata (M = ${f(r.mean)}, SD = ${f(r.sd)}, n = ${r.n}) dibandingkan dengan acuan ${f(mu)}: t(${r.df}) = ${f(r.t)}, ${fpEq(r.p)}, 95% CI ${ci(r.ci)}, dz = ${f(r.dz)}.`,
    viz: { kind: 'groups', groups: [{ label: t.headers[0], values: x }], yLabel: t.headers[0] },
  };
};

R.wilcoxon_one_sample = (csv, params) => {
  const t = parseCsv(csv); const x = numAt(t, 0).filter((v): v is number => v !== null);
  const ref = Number((params.ref ?? '0').replace(',', '.'));
  const r = wilcoxonSignedRank(x, x.map(() => ref));
  const zero = x.filter((v) => v === ref).length;
  return {
    headline: `Median ${f(median(x), 1)} vs acuan ${f(ref, 1)}: W = ${f(r.statistic, 1)}, ${fpEq(r.p)}`,
    stats: [{ label: 'Median', value: f(median(x), 1) }, { label: 'Statistik', value: f(r.statistic, 1) }, { label: 'p', value: fp(r.p) }, { label: 'Sama dengan acuan', value: String(zero) }],
    tables: [], checks: [{ tone: zero > 0 ? 'info' : 'ok', title: `Nilai tepat sama dengan acuan: ${zero}`, detail: 'Nilai yang sama dengan acuan tidak memberi arah dan dikeluarkan dari peringkat; pada skala pendek (1–5) jumlahnya bisa besar dan menurunkan daya.' }, { tone: 'info', title: 'Simetri', detail: 'Tafsir sebagai pergeseran lokasi memerlukan sebaran selisih yang kira-kira simetris terhadap acuan.' }],
    reading: [verdict(r.p, `Nilai cenderung berbeda dari acuan ${f(ref, 1)}`, `Tidak ada cukup bukti nilai berbeda dari ${f(ref, 1)}`)],
    report: `Uji peringkat bertanda Wilcoxon satu sampel terhadap ${f(ref, 1)}: median = ${f(median(x), 1)}, n = ${x.length}, ${fpEq(r.p)}.`,
    viz: { kind: 'groups', groups: [{ label: t.headers[0], values: x }], yLabel: t.headers[0] },
  };
};

// ---- korelasi
function xy(csv: string): { t: Table; x: number[]; y: number[]; checks: Check[] } {
  const t = parseCsv(csv); need(t, 2, 'variabel X, variabel Y');
  const a = numAt(t, 0); const b = numAt(t, 1); const { keep, dropped } = complete([a, b]);
  return { t, x: pick(a, keep) as number[], y: pick(b, keep) as number[], checks: droppedCheck(dropped, t.rows.length) };
}
const strength = (r: number) => { const a = Math.abs(r); return a < 0.1 ? 'sangat lemah' : a < 0.3 ? 'lemah' : a < 0.5 ? 'sedang' : a < 0.7 ? 'kuat' : 'sangat kuat'; };

R.pearson = (csv) => {
  const { t, x, y, checks } = xy(csv);
  const r = pearson(x, y);
  const out = outlierCount(x) + outlierCount(y);
  return {
    headline: `r = ${f(r.r)}${r.confidenceInterval ? ` (95% CI ${ci(r.confidenceInterval)})` : ''}, ${fpEq(r.p)}, r² = ${f(r.r * r.r)}`,
    stats: [{ label: 'r', value: f(r.r) }, { label: 'p', value: fp(r.p) }, { label: 'r²', value: f(r.r * r.r) }, { label: 'n', value: String(r.n) }],
    tables: [], checks: [...checks, { tone: out > 0 ? 'warn' : 'ok', title: `Pencilan pada X atau Y: ${out}`, detail: 'Satu titik ekstrem dapat menaikkan atau menghapus r. Selalu lihat scatterplot di atas sebelum memercayai angkanya.' }, { tone: 'info', title: 'Hanya hubungan linear', detail: 'Pearson mengukur kelurusan. Pola melengkung (mis. U-terbalik) dapat menghasilkan r mendekati 0 padahal hubungannya kuat.' }],
    reading: [`Hubungan ${r.r >= 0 ? 'positif' : 'negatif'} ${strength(r.r)} (r = ${f(r.r)}); ${f(100 * r.r * r.r, 0)}% variasi salah satu variabel berbagi variasi linear dengan lainnya.`, verdict(r.p, 'Korelasi linear berbeda dari nol', 'Tidak ada cukup bukti korelasi linear'), 'Korelasi tidak membuktikan sebab-akibat.'],
    report: `Terdapat korelasi ${r.r >= 0 ? 'positif' : 'negatif'} ${strength(r.r)} antara ${t.headers[0]} dan ${t.headers[1]}, r(${r.n - 2}) = ${f(r.r)}, ${fpEq(r.p)}${r.confidenceInterval ? `, 95% CI ${ci(r.confidenceInterval)}` : ''}.`,
    viz: { kind: 'scatter', x, y, xLabel: t.headers[0], yLabel: t.headers[1] },
  };
};

R.spearman = (csv) => {
  const { t, x, y, checks } = xy(csv);
  const r = spearman(x, y);
  const ties = x.length - new Set(x).size + (y.length - new Set(y).size);
  return {
    headline: `ρ = ${f(r.rho)}, ${fpEq(r.p)}`,
    stats: [{ label: 'ρ (Spearman)', value: f(r.rho) }, { label: 'p', value: fp(r.p) }, { label: 'n', value: String(r.n) }],
    tables: [], checks: [...checks, { tone: ties > 0 ? 'info' : 'ok', title: `Nilai kembar (ties): ${ties}`, detail: 'Skala pendek memicu banyak ties sehingga nilai-p hanya aproksimasi; Kendall τ-b kadang lebih tepat.' }, { tone: 'info', title: 'Hubungan monoton', detail: 'Spearman menilai apakah nilai tinggi cenderung bersama nilai tinggi (searah), tidak harus lurus. Lihat scatterplot untuk memastikan polanya tidak berbalik arah.' }],
    reading: [`Hubungan monoton ${r.rho >= 0 ? 'positif' : 'negatif'} ${strength(r.rho)} (ρ = ${f(r.rho)}).`, verdict(r.p, 'Ada asosiasi monoton', 'Tidak ada cukup bukti asosiasi monoton'), 'Asosiasi bukan sebab-akibat.'],
    report: `Korelasi peringkat Spearman antara ${t.headers[0]} dan ${t.headers[1]}: ρ = ${f(r.rho)}, n = ${r.n}, ${fpEq(r.p)}.`,
    viz: { kind: 'scatter', x, y, xLabel: t.headers[0], yLabel: t.headers[1] },
  };
};

R.kendall_tau = (csv) => {
  const { t, x, y, checks } = xy(csv);
  const r = kendallTauB(x, y);
  return {
    headline: `τ-b = ${f(r.tau)}, ${fpEq(r.p)} (${r.method})`,
    stats: [{ label: 'τ-b (Kendall)', value: f(r.tau) }, { label: 'p', value: fp(r.p) }, { label: 'Metode p', value: r.method }, { label: 'n', value: String(r.n) }],
    tables: [], checks: [...checks, { tone: 'info', title: 'Perbandingan dengan Spearman', detail: 'τ-b berbasis pasangan searah vs berlawanan sehingga lebih andal pada n kecil dengan banyak ties. Nilainya biasanya lebih kecil daripada ρ Spearman; jangan dibandingkan langsung.' }],
    reading: [`Hubungan monoton ${r.tau >= 0 ? 'positif' : 'negatif'} (τ-b = ${f(r.tau)}).`, verdict(r.p, 'Ada asosiasi monoton', 'Tidak ada cukup bukti asosiasi monoton')],
    report: `Korelasi Kendall τ-b antara ${t.headers[0]} dan ${t.headers[1]}: τ-b = ${f(r.tau)}, n = ${r.n}, ${fpEq(r.p)}.`,
    viz: { kind: 'scatter', x, y, xLabel: t.headers[0], yLabel: t.headers[1] },
  };
};

// ---- regresi
R.reg_simple = (csv) => {
  const { t, x, y, checks } = xy(csv);
  const r = linearRegression(x, y);
  const sp = shapiro(r.residuals);
  return {
    headline: `${t.headers[1]} = ${f(r.intercept)} + ${f(r.slope)} × ${t.headers[0]}; R² = ${f(r.r2)}, ${fpEq(r.p)}`,
    stats: [{ label: 'Intersep', value: f(r.intercept) }, { label: 'Slope', value: f(r.slope, 3) }, { label: 'CI 95% slope', value: ci(r.confidenceInterval, 3) }, { label: 'R²', value: f(r.r2) }, { label: 'p (slope)', value: fp(r.p) }],
    tables: [], checks: [...checks, { tone: sp !== null && sp < 0.05 ? 'warn' : 'ok', title: `Residual: Shapiro–Wilk ${sp === null ? '–' : fpEq(sp)}`, detail: 'Asumsi berlaku pada residual (bukan pada X dan Y mentah): kelurusan, ragam residual konstan, dan kira-kira normal. Periksa juga grafik residual vs nilai prediksi pada tugas nyata.' }, { tone: outlierCount(r.residuals) > 0 ? 'warn' : 'ok', title: `Residual pencilan: ${outlierCount(r.residuals)}`, detail: 'Observasi berpengaruh dapat mengubah slope secara nyata.' }],
    reading: [`Setiap kenaikan 1 satuan ${t.headers[0]} berkaitan dengan perubahan rata-rata ${t.headers[1]} sebesar ${f(r.slope, 3)} (95% CI ${ci(r.confidenceInterval, 3)}).`, `Model menjelaskan ${f(100 * r.r2, 0)}% variasi ${t.headers[1]} pada sampel ini.`, verdict(r.p, 'Slope berbeda dari nol', 'Tidak ada cukup bukti slope berbeda dari nol'), 'Gunakan prediksi hanya di dalam rentang X data; ekstrapolasi tidak dijamin.'],
    report: `Regresi linear sederhana: ${t.headers[1]} = ${f(r.intercept)} + ${f(r.slope, 3)}·${t.headers[0]}, R² = ${f(r.r2)}, b = ${f(r.slope, 3)} (95% CI ${ci(r.confidenceInterval, 3)}), ${fpEq(r.p)}.`,
    viz: { kind: 'scatter', x, y, xLabel: t.headers[0], yLabel: t.headers[1], line: { intercept: r.intercept, slope: r.slope } },
  };
};

function designTable(csv: string, minPred: number): { t: Table; y: number[]; X: number[][]; names: string[]; checks: Check[] } {
  const t = parseCsv(csv); need(t, minPred + 1, 'outcome, lalu prediktor');
  const cols = t.headers.map((_, c) => numAt(t, c));
  const { keep, dropped } = complete(cols);
  const all = cols.map((c) => pick(c, keep) as number[]);
  return { t, y: all[0], X: keep.map((_, i) => all.slice(1).map((c) => c[i])), names: t.headers.slice(1), checks: droppedCheck(dropped, t.rows.length) };
}

R.reg_multiple = (csv) => {
  const { t, y, X, names, checks } = designTable(csv, 2);
  const m = multipleRegression(X, y);
  const sp = shapiro(m.residuals);
  let bp: number | null = null; try { bp = breuschPagan(X, y).p; } catch { /* abaikan */ }
  const maxVif = Math.max(...m.vif);
  return {
    headline: `R² = ${f(m.r2)} (disesuaikan ${f(m.adjR2)}), F(${m.df[0]}; ${m.df[1]}) = ${f(m.f)}, ${fpEq(m.p)}`,
    stats: [{ label: 'R²', value: f(m.r2) }, { label: 'R² disesuaikan', value: f(m.adjR2) }, { label: 'F', value: f(m.f) }, { label: 'p model', value: fp(m.p) }, { label: 'n', value: String(y.length) }],
    tables: [{ caption: 'Koefisien (efek tiap prediktor dengan prediktor lain ditahan tetap)', headers: ['Prediktor', 'b', 'SE', 't', 'p', 'CI 95%', 'VIF'], rows: m.coefficients.map((c, i) => [i === 0 ? '(Intersep)' : names[i - 1], f(c.coef, 3), f(c.se, 3), f(c.t), fp(c.p), ci(c.confidenceInterval, 3), i === 0 ? '–' : f(m.vif[i - 1])]) }],
    checks: [...checks, { tone: maxVif > 5 ? 'warn' : 'ok', title: `VIF terbesar = ${f(maxVif)}`, detail: 'VIF > 5 (atau > 10) menandakan prediktor saling tumpang-tindih; koefisien menjadi tidak stabil dan sulit ditafsirkan. Pertimbangkan menggabungkan atau membuang salah satu.' }, { tone: sp !== null && sp < 0.05 ? 'warn' : 'ok', title: `Residual: Shapiro–Wilk ${sp === null ? '–' : fpEq(sp)}`, detail: 'Periksa kenormalan residual dan pencilan berpengaruh.' }, { tone: bp !== null && bp < 0.05 ? 'warn' : 'ok', title: `Breusch–Pagan (ragam residual konstan): ${bp === null ? '–' : fpEq(bp)}`, detail: 'Bila ragam tidak konstan, gunakan galat baku robust (HC3) dan jangan hanya memercayai nilai-p di atas.' }, { tone: y.length < 10 * names.length ? 'warn' : 'ok', title: `n = ${y.length} untuk ${names.length} prediktor`, detail: 'Kaidah kasar: sedikitnya 10–20 observasi per prediktor agar model tidak overfit.' }],
    reading: [`Model bersama menjelaskan ${f(100 * m.r2, 0)}% variasi (disesuaikan ${f(100 * m.adjR2, 0)}%).`, ...m.coefficients.slice(1).map((c, i) => `${names[i]}: tiap +1 satuan berkaitan dengan perubahan ${f(c.coef, 3)} pada ${t.headers[0]}, dengan prediktor lain tetap (${fpEq(c.p)}).`), 'Tafsir bersifat asosiatif; bukan bukti kausal.'],
    report: `Regresi linear berganda menjelaskan ${f(100 * m.r2, 0)}% variasi ${t.headers[0]}, F(${m.df[0]}; ${m.df[1]}) = ${f(m.f)}, ${fpEq(m.p)}; ${m.coefficients.slice(1).map((c, i) => `${names[i]}: b = ${f(c.coef, 3)}, ${fpEq(c.p)}`).join('; ')}.`,
  };
};

R.reg_categorical = (csv, params) => {
  const t = parseCsv(csv); need(t, 3, 'outcome, prediktor numerik, prediktor kategorik');
  const y0 = numAt(t, 0); const x0 = numAt(t, 1); const c0 = strAt(t, 2);
  const { keep, dropped } = complete([y0, x0, c0]);
  const y = pick(y0, keep) as number[]; const x = pick(x0, keep) as number[]; const cat = pick(c0, keep) as string[];
  const levels = [...new Set(cat)].sort();
  if (levels.length < 2) throw new Error('Prediktor kategorik memerlukan minimal 2 kategori.');
  const ref = levels.includes(params.acuan) ? params.acuan : levels[0];
  const others = levels.filter((l) => l !== ref);
  const X = x.map((v, i) => [v, ...others.map((l) => (cat[i] === l ? 1 : 0))]);
  const names = [t.headers[1], ...others.map((l) => `${t.headers[2]}: ${l} (vs ${ref})`)];
  const m = multipleRegression(X, y);
  const counts = levels.map((l) => cat.filter((c) => c === l).length);
  return {
    headline: `R² = ${f(m.r2)}, F(${m.df[0]}; ${m.df[1]}) = ${f(m.f)}, ${fpEq(m.p)}; acuan = ${ref}`,
    stats: [{ label: 'R²', value: f(m.r2) }, { label: 'R² disesuaikan', value: f(m.adjR2) }, { label: 'p model', value: fp(m.p) }, { label: 'Kategori acuan', value: ref }],
    tables: [{ caption: `Koefisien dengan dummy coding (acuan: ${ref})`, headers: ['Prediktor', 'b', 'SE', 'p', 'CI 95%'], rows: m.coefficients.map((c, i) => [i === 0 ? '(Intersep)' : names[i - 1], f(c.coef, 3), f(c.se, 3), fp(c.p), ci(c.confidenceInterval, 3)]) }, { caption: 'Jumlah per kategori', headers: ['Kategori', 'n'], rows: levels.map((l, i) => [l, String(counts[i])]) }],
    checks: [...droppedCheck(dropped, t.rows.length), { tone: Math.min(...counts) < 5 ? 'warn' : 'ok', title: `n terkecil per kategori: ${Math.min(...counts)}`, detail: 'Kategori yang sangat sedikit menghasilkan koefisien yang tidak stabil; gabungkan secara substantif bila perlu.' }, { tone: 'info', title: 'Cara membaca dummy', detail: `Setiap koefisien kategori adalah selisih rata-rata outcome terhadap "${ref}" pada nilai prediktor numerik yang sama. Mengganti kategori acuan mengubah koefisien, bukan model.` }],
    reading: [...m.coefficients.slice(1).map((c, i) => `${names[i]}: ${f(c.coef, 2)} satuan (${fpEq(c.p)}).`), 'Jangan memasukkan label kategori sebagai angka kontinu (1, 2, 3) kecuali memang berjenjang dan berjarak sama.'],
    report: `Regresi dengan prediktor kategorik (acuan ${ref}) menjelaskan ${f(100 * m.r2, 0)}% variasi ${t.headers[0]}; ${m.coefficients.slice(1).map((c, i) => `${names[i]}: b = ${f(c.coef, 2)}, ${fpEq(c.p)}`).join('; ')}.`,
  };
};

// ---- GLM
function glmTable(fit: ReturnType<typeof logisticRegression>, expLabel: string): { caption: string; headers: string[]; rows: string[][] } {
  return { caption: 'Koefisien', headers: ['Prediktor', 'b', 'SE', 'z', 'p', expLabel, 'CI 95%'], rows: fit.coefficients.map((c) => [c.name, f(c.coef, 3), f(c.se, 3), f(c.z), fp(c.p), c.name === '(Intersep)' ? '–' : f(c.exp, 3), c.name === '(Intersep)' ? '–' : ci(c.expCi, 3)]) };
}

R.logistic = (csv) => {
  const t = parseCsv(csv); need(t, 2, 'outcome 0/1, lalu prediktor');
  const yc = t.rows.map((r, i) => binaryOf(r[0], t.headers[0], i + 1));
  const pc = t.headers.slice(1).map((_, c) => numAt(t, c + 1));
  const { keep, dropped } = complete(pc);
  const X = keep.map((i) => pc.map((c) => c[i] as number)); const y = keep.map((i) => yc[i]);
  const names = t.headers.slice(1);
  const fit = logisticRegression(X, y, names);
  return {
    headline: `Uji rasio kemungkinan χ²(${fit.lrDf}) = ${f(fit.lrChi2)}, ${fpEq(fit.lrP)}; McFadden R² = ${f(fit.pseudoR2)}`,
    stats: [{ label: 'χ² model', value: f(fit.lrChi2) }, { label: 'p model', value: fp(fit.lrP) }, { label: 'McFadden R²', value: f(fit.pseudoR2) }, { label: 'Akurasi (cut-off 0,5)', value: `${f(100 * (fit.accuracy ?? 0), 0)}%` }, { label: 'Kejadian (y = 1)', value: `${fit.events} dari ${fit.n}` }],
    tables: [glmTable(fit, 'Odds ratio')],
    checks: [...droppedCheck(dropped, t.rows.length), ...fit.warnings.map((w) => ({ tone: 'warn' as Tone, title: 'Peringatan model', detail: w })), { tone: 'info', title: 'Akurasi bukan satu-satunya ukuran', detail: 'Akurasi bergantung pada cut-off dan proporsi kejadian. Untuk model nyata laporkan juga AUC dan kalibrasi pada data uji.' }],
    reading: [...fit.coefficients.slice(1).map((c) => `${c.name}: odds ratio ${f(c.exp, 2)} (95% CI ${ci(c.expCi)}): tiap +1 satuan ${c.exp >= 1 ? 'menaikkan' : 'menurunkan'} odds kejadian sebesar ${f(Math.abs(c.exp - 1) * 100, 0)}% (${fpEq(c.p)}).`), 'Odds ratio bukan perubahan peluang; ia sama dengan risiko relatif hanya bila kejadian jarang.'],
    report: `Regresi logistik (n = ${fit.n}) signifikan secara keseluruhan, χ²(${fit.lrDf}) = ${f(fit.lrChi2)}, ${fpEq(fit.lrP)}; ${fit.coefficients.slice(1).map((c) => `${c.name}: OR = ${f(c.exp, 2)}, 95% CI ${ci(c.expCi)}`).join('; ')}.`,
  };
};

R.poisson_regression = (csv) => {
  const { t, y, X, names, checks } = designTable(csv, 1);
  const fit = poissonRegression(X, y, names);
  const over = fit.dispersion > 1.5;
  return {
    headline: `Uji rasio kemungkinan χ²(${fit.lrDf}) = ${f(fit.lrChi2)}, ${fpEq(fit.lrP)}; dispersi Pearson = ${f(fit.dispersion)}`,
    stats: [{ label: 'χ² model', value: f(fit.lrChi2) }, { label: 'p model', value: fp(fit.lrP) }, { label: 'Deviance', value: f(fit.deviance) }, { label: 'Dispersi Pearson', value: f(fit.dispersion) }],
    tables: [glmTable(fit, 'Rate ratio')],
    checks: [...checks, ...fit.warnings.map((w) => ({ tone: 'warn' as Tone, title: 'Peringatan model', detail: w })), { tone: over ? 'warn' : 'ok', title: `Dispersi Pearson = ${f(fit.dispersion)}`, detail: over ? 'Varians melebihi rerata (overdispersion): galat baku Poisson terlalu kecil dan nilai-p terlalu optimis. Gunakan binomial negatif atau galat baku robust.' : 'Dispersi mendekati 1: asumsi rerata = varians pada Poisson masuk akal.' }, { tone: 'info', title: 'Banyak nol?', detail: `Pada data ini ${y.filter((v) => v === 0).length} dari ${y.length} nilai nol. Bila kelebihan nol, pertimbangkan model zero-inflated/hurdle.` }],
    reading: [...fit.coefficients.slice(1).map((c) => `${c.name}: rate ratio ${f(c.exp, 3)} (95% CI ${ci(c.expCi, 3)}): tiap +1 satuan mengalikan rerata ${t.headers[0]} dengan ${f(c.exp, 3)} (${fpEq(c.p)}).`)],
    report: `Regresi Poisson (n = ${fit.n}): ${fit.coefficients.slice(1).map((c) => `${c.name}: RR = ${f(c.exp, 3)}, 95% CI ${ci(c.expCi, 3)}, ${fpEq(c.p)}`).join('; ')}; dispersi Pearson = ${f(fit.dispersion)}.`,
  };
};

// ---- berpasangan kategorik / berulang
R.mcnemar = (csv) => {
  const t = parseCsv(csv); need(t, 3, 'ID, kategori pertama, kategori kedua');
  const id = strAt(t, 0); const a = strAt(t, 1); const b = strAt(t, 2);
  const { keep, dropped } = complete([id, a, b]);
  const ids = pick(id, keep) as string[];
  if (new Set(ids).size !== ids.length) throw new Error('ID subjek harus unik.');
  const A = pick(a, keep) as string[]; const B = pick(b, keep) as string[];
  const lv = [...new Set([...A, ...B])].sort();
  if (lv.length !== 2) throw new Error(`McNemar hanya untuk 2 kategori; ditemukan ${lv.length} (${lv.join(', ')}).`);
  const tab = [[0, 0], [0, 0]]; A.forEach((v, i) => { tab[lv.indexOf(v)][lv.indexOf(B[i])]++; });
  const r = mcnemar(tab[0][1], tab[1][0]);
  return {
    headline: `Pasangan berubah: ${tab[0][1]} (${lv[0]}→${lv[1]}) vs ${tab[1][0]} (${lv[1]}→${lv[0]}); McNemar eksak ${fpEq(r.exactP)}`,
    stats: [{ label: 'Discordant', value: String(r.discordant) }, { label: 'p eksak', value: fp(r.exactP) }, { label: 'χ² (koreksi kontinuitas)', value: f(r.chi2 ?? NaN) }, { label: 'p χ²', value: fp(r.chi2P ?? NaN) }, { label: 'Rasio b/c', value: f(r.oddsRatio) }],
    tables: [{ caption: `Tabel berpasangan: baris = ${t.headers[1]}, kolom = ${t.headers[2]}`, headers: ['', ...lv], rows: lv.map((l, i) => [l, String(tab[i][0]), String(tab[i][1])]) }],
    checks: [...droppedCheck(dropped, t.rows.length), { tone: r.discordant < 25 ? 'info' : 'ok', title: `Pasangan discordant: ${r.discordant}`, detail: 'Hanya pasangan yang berubah yang memberi informasi. Bila < 25 gunakan versi eksak (binomial), seperti nilai p eksak di atas.' }, { tone: 'info', title: 'Jangan memakai chi-kuadrat biasa', detail: 'Data berasal dari subjek yang sama, jadi baris dan kolom tidak independen. Chi-kuadrat independensi akan keliru.' }],
    reading: [verdict(r.exactP, 'Arah perubahan tidak seimbang: proporsi kategori berubah antara dua pengukuran', 'Tidak ada cukup bukti proporsi berubah antara dua pengukuran'), `Dari ${r.discordant} pasangan yang berubah, ${tab[0][1]} bergeser ${lv[0]}→${lv[1]} dan ${tab[1][0]} bergeser ${lv[1]}→${lv[0]}.`],
    report: `Uji McNemar eksak pada ${keep.length} subjek: ${r.discordant} pasangan berubah (${tab[0][1]} vs ${tab[1][0]}), ${fpEq(r.exactP)}.`,
  };
};

function wide(csv: string, min: number): { t: Table; ids: string[]; cols: string[]; keep: number[]; dropped: number; raw: string[][] } {
  const t = parseCsv(csv); need(t, 4, 'ID, lalu minimal 3 kondisi');
  const ids = strAt(t, 0);
  const conds = t.headers.slice(1).map((_, c) => strAt(t, c + 1));
  const { keep, dropped } = complete([ids, ...conds]);
  const idl = pick(ids, keep) as string[];
  if (new Set(idl).size !== idl.length) throw new Error('ID subjek harus unik: satu baris per subjek.');
  if (keep.length < min) throw new Error(`Minimal ${min} subjek lengkap diperlukan.`);
  return { t, ids: idl, cols: t.headers.slice(1), keep, dropped, raw: keep.map((i) => t.rows[i].slice(1)) };
}
const toNums = (raw: string[][], cols: string[]): number[][] => raw.map((r, i) => r.map((v, j) => { const x = Number(v.replace(',', '.')); if (!Number.isFinite(x)) throw new Error(`Kolom "${cols[j]}" subjek ke-${i + 1} berisi "${v}" yang bukan angka.`); return x; }));

R.friedman = (csv) => {
  const w = wide(csv, 5); const M = toNums(w.raw, w.cols);
  const r = friedmanTest(M);
  const pairs: [number, number][] = []; for (let i = 0; i < w.cols.length; i++) for (let j = i + 1; j < w.cols.length; j++) pairs.push([i, j]);
  const raw = pairs.map(([i, j]) => { try { return wilcoxonSignedRank(M.map((x) => x[i]), M.map((x) => x[j])).p; } catch { return 1; } });
  const adj = holm(raw);
  return {
    headline: `χ²(${r.df}) = ${f(r.chi2)}, ${fpEq(r.p)}, Kendall W = ${f(r.kendallW)}`,
    stats: [{ label: 'χ² Friedman', value: f(r.chi2) }, { label: 'df', value: String(r.df) }, { label: 'p', value: fp(r.p) }, { label: 'Kendall W', value: f(r.kendallW) }, { label: 'n subjek', value: String(r.n) }],
    tables: [{ caption: 'Rerata peringkat per kondisi', headers: ['Kondisi', 'Rerata peringkat', 'Median'], rows: w.cols.map((c, j) => [c, f(r.meanRanks[j]), f(median(M.map((x) => x[j])), 1)]) }, { caption: 'Perbandingan pasangan (Wilcoxon, koreksi Holm)', headers: ['Pasangan', 'p mentah', 'p Holm'], rows: pairs.map(([i, j], k) => [`${w.cols[i]} vs ${w.cols[j]}`, fp(raw[k]), fp(adj[k])]) }],
    checks: [...droppedCheck(w.dropped, w.t.rows.length), { tone: 'info', title: 'Hanya subjek lengkap', detail: 'Setiap subjek harus memiliki nilai di semua kondisi. Subjek dengan data hilang dikeluarkan.' }, { tone: r.n < 10 ? 'warn' : 'ok', title: `n subjek = ${r.n}`, detail: 'Aproksimasi chi-kuadrat kurang andal untuk subjek sedikit.' }],
    reading: [verdict(r.p, 'Peringkat antar kondisi berbeda secara konsisten', 'Tidak ada cukup bukti perbedaan antar kondisi'), `Kendall W = ${f(r.kendallW)} menunjukkan seberapa seragam subjek meranking kondisi (0 = acak, 1 = sepakat penuh).`, 'Lanjutkan ke perbandingan pasangan yang telah dikoreksi bila uji omnibus bermakna.'],
    report: `Uji Friedman: χ²(${r.df}, n = ${r.n}) = ${f(r.chi2)}, ${fpEq(r.p)}, Kendall W = ${f(r.kendallW)}.`,
  };
};

R.cochran_q = (csv) => {
  const w = wide(csv, 5);
  const M = w.raw.map((row, i) => row.map((v, j) => binaryOf(v, w.cols[j], i + 1)));
  const r = cochranQ(M);
  const pairs: [number, number][] = []; for (let i = 0; i < w.cols.length; i++) for (let j = i + 1; j < w.cols.length; j++) pairs.push([i, j]);
  const raw = pairs.map(([i, j]) => { let b = 0; let c = 0; M.forEach((row) => { if (row[i] === 1 && row[j] === 0) b++; if (row[i] === 0 && row[j] === 1) c++; }); return b + c === 0 ? 1 : mcnemar(b, c).exactP; });
  const adj = holm(raw);
  return {
    headline: `Q(${r.df}) = ${f(r.q)}, ${fpEq(r.p)}`,
    stats: [{ label: 'Q', value: f(r.q) }, { label: 'df', value: String(r.df) }, { label: 'p', value: fp(r.p) }, { label: 'n subjek', value: String(r.n) }],
    tables: [{ caption: 'Proporsi "Ya" per kondisi', headers: ['Kondisi', 'Proporsi Ya'], rows: w.cols.map((c, j) => [c, `${f(100 * r.proportions[j], 0)}%`]) }, { caption: 'Perbandingan pasangan (McNemar eksak, koreksi Holm)', headers: ['Pasangan', 'p mentah', 'p Holm'], rows: pairs.map(([i, j], k) => [`${w.cols[i]} vs ${w.cols[j]}`, fp(raw[k]), fp(adj[k])]) }],
    checks: [...droppedCheck(w.dropped, w.t.rows.length), { tone: 'info', title: 'Hanya data biner', detail: 'Cochran Q memerlukan hasil dua kategori (Ya/Tidak) pada tiap kondisi dari subjek yang sama.' }, { tone: r.n < 16 ? 'warn' : 'ok', title: `n subjek = ${r.n}`, detail: 'Aproksimasi chi-kuadrat memerlukan subjek yang cukup (kaidah kasar n × k ≥ 24 dan subjek yang tidak seragam jawabannya ≥ 4).' }],
    reading: [verdict(r.p, 'Proporsi "Ya" berbeda antar kondisi', 'Tidak ada cukup bukti proporsi berbeda antar kondisi'), 'Bila bermakna, gunakan perbandingan pasangan (McNemar eksak dengan koreksi Holm) untuk melihat kondisi yang berbeda.'],
    report: `Uji Cochran Q: Q(${r.df}, n = ${r.n}) = ${f(r.q)}, ${fpEq(r.p)}.`,
  };
};

R.anova_rm = (csv) => {
  const w = wide(csv, 5); const M = toNums(w.raw, w.cols);
  const r = anovaRepeatedMeasures(M);
  const pairs: [number, number][] = []; for (let i = 0; i < w.cols.length; i++) for (let j = i + 1; j < w.cols.length; j++) pairs.push([i, j]);
  const raw = pairs.map(([i, j]) => { try { return tPaired(M.map((x) => x[i]), M.map((x) => x[j])).p; } catch { return 1; } });
  const adj = holm(raw);
  return {
    headline: `F(${r.df1}; ${r.df2}) = ${f(r.F)}, ${fpEq(r.p)}; Greenhouse–Geisser p = ${fp(r.pGG)} (ε = ${f(r.epsilonGG, 3)})`,
    stats: [{ label: 'F', value: f(r.F) }, { label: 'df', value: `${r.df1}; ${r.df2}` }, { label: 'p (tanpa koreksi)', value: fp(r.p) }, { label: 'ε Greenhouse–Geisser', value: f(r.epsilonGG, 3) }, { label: 'p GG', value: fp(r.pGG) }, { label: 'η² parsial', value: f(r.partialEta2) }],
    tables: [{ caption: 'Rerata per kondisi', headers: ['Kondisi', 'Rerata', 'SD'], rows: w.cols.map((c, j) => [c, f(r.means[j]), f(sd(M.map((x) => x[j])))]) }, { caption: 'Perbandingan pasangan (t berpasangan, koreksi Holm)', headers: ['Pasangan', 'p mentah', 'p Holm'], rows: pairs.map(([i, j], k) => [`${w.cols[i]} vs ${w.cols[j]}`, fp(raw[k]), fp(adj[k])]) }],
    checks: [...droppedCheck(w.dropped, w.t.rows.length), { tone: r.epsilonGG < 0.75 ? 'warn' : 'ok', title: `Sphericity: ε Greenhouse–Geisser = ${f(r.epsilonGG, 3)}`, detail: 'ε = 1 berarti sphericity terpenuhi sempurna; makin kecil, makin besar pelanggarannya. Bila ε < 0,75 laporkan p yang sudah dikoreksi (GG).' }, { tone: 'info', title: 'Jangan pakai ANOVA independen', detail: 'Pengukuran berulang pada subjek yang sama berkorelasi. Menganggapnya independen membuang informasi subjek dan memberi hasil yang salah.' }],
    reading: [verdict(r.pGG, 'Rerata berbeda antar kondisi/waktu', 'Tidak ada cukup bukti perbedaan antar kondisi/waktu'), `η² parsial = ${f(r.partialEta2)} (porsi variasi yang tidak berasal dari perbedaan antar-subjek yang dijelaskan kondisi).`, 'Pakai tabel pasangan yang telah dikoreksi untuk melihat waktu mana yang berbeda.'],
    report: `ANOVA pengukuran berulang dengan koreksi Greenhouse–Geisser (ε = ${f(r.epsilonGG, 3)}): F(${f(r.epsilonGG * r.df1, 2)}; ${f(r.epsilonGG * r.df2, 2)}) = ${f(r.F)}, ${fpEq(r.pGG)}, η² parsial = ${f(r.partialEta2)}.`,
  };
};

R.stuart_maxwell = (csv) => {
  const t = parseCsv(csv); need(t, 3, 'ID, kategori pertama, kategori kedua');
  const id = strAt(t, 0); const a = strAt(t, 1); const b = strAt(t, 2);
  const { keep, dropped } = complete([id, a, b]);
  const A = pick(a, keep) as string[]; const B = pick(b, keep) as string[];
  const lv = [...new Set([...A, ...B])].sort();
  if (lv.length < 3) throw new Error('Stuart–Maxwell untuk ≥ 3 kategori; untuk 2 kategori gunakan McNemar.');
  const tab = lv.map(() => lv.map(() => 0)); A.forEach((v, i) => { tab[lv.indexOf(v)][lv.indexOf(B[i])]++; });
  const r = stuartMaxwell(tab);
  return {
    headline: `χ²(${r.df}) = ${f(r.chi2)}, ${fpEq(r.p)}`,
    stats: [{ label: 'χ² Stuart–Maxwell', value: f(r.chi2) }, { label: 'df', value: String(r.df) }, { label: 'p', value: fp(r.p) }, { label: 'n', value: String(keep.length) }],
    tables: [{ caption: `Tabel berpasangan: baris = ${t.headers[1]}, kolom = ${t.headers[2]}`, headers: ['', ...lv], rows: lv.map((l, i) => [l, ...tab[i].map(String)]) }],
    checks: [...droppedCheck(dropped, t.rows.length), { tone: 'info', title: 'Homogenitas marginal', detail: 'Uji ini menguji apakah sebaran kategori pada pengukuran pertama dan kedua sama (marginal baris = marginal kolom), bukan apakah tiap subjek berpindah.' }],
    reading: [verdict(r.p, 'Sebaran kategori berubah antara dua pengukuran', 'Tidak ada cukup bukti sebaran kategori berubah'), 'Lihat sel di luar diagonal untuk tahu arah perpindahan yang dominan.'],
    report: `Uji Stuart–Maxwell pada ${keep.length} subjek: χ²(${r.df}) = ${f(r.chi2)}, ${fpEq(r.p)}.`,
  };
};

// ---- deskriptif
R.descriptives = (csv) => {
  const t = parseCsv(csv);
  const numericRows: string[][] = []; const catTables: { caption: string; headers: string[]; rows: string[][] }[] = []; const checks: Check[] = [];
  let first: { label: string; values: number[] } | null = null;
  t.headers.forEach((h, c) => {
    const raw = strAt(t, c); const miss = raw.filter((v) => v === null).length;
    const present = raw.filter((v): v is string => v !== null);
    const nums = present.map((v) => Number(v.replace(',', '.')));
    if (present.length > 0 && nums.every(Number.isFinite)) {
      const s = [...nums].sort((a, b) => a - b); const sk = skewness(nums);
      numericRows.push([h, String(nums.length), String(miss), f(mean(nums)), f(sd(nums)), f(median(nums)), `${f(quantile(s, 0.25), 1)}–${f(quantile(s, 0.75), 1)}`, `${f(s[0], 1)}–${f(s[s.length - 1], 1)}`, f(sk)]);
      if (!first) first = { label: h, values: nums };
      if (Math.abs(sk) > 1) checks.push({ tone: 'warn', title: `${h}: kemiringan ${f(sk)}`, detail: 'Sebaran miring: median dan IQR lebih mewakili daripada rerata dan SD.' });
      if (miss > 0) checks.push({ tone: 'info', title: `${h}: ${miss} nilai kosong`, detail: 'Laporkan jumlah data hilang per variabel.' });
    } else {
      const m = new Map<string, number>(); present.forEach((v) => m.set(v, (m.get(v) ?? 0) + 1));
      catTables.push({ caption: `Frekuensi ${h}${miss ? ` (${miss} kosong)` : ''}`, headers: ['Kategori', 'n', '%'], rows: [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => [k, String(n), `${f((100 * n) / present.length, 1)}%`]) });
      if (miss > 0) checks.push({ tone: 'info', title: `${h}: ${miss} nilai kosong`, detail: 'Laporkan jumlah data hilang per variabel.' });
    }
  });
  return {
    headline: `${t.rows.length} baris, ${t.headers.length} variabel (${numericRows.length} numerik, ${catTables.length} kategorik)`,
    stats: [{ label: 'Baris', value: String(t.rows.length) }, { label: 'Variabel numerik', value: String(numericRows.length) }, { label: 'Variabel kategorik', value: String(catTables.length) }],
    tables: [...(numericRows.length ? [{ caption: 'Variabel numerik', headers: ['Variabel', 'n', 'Kosong', 'Rerata', 'SD', 'Median', 'Q1–Q3', 'Min–Maks', 'Kemiringan'], rows: numericRows }] : []), ...catTables],
    checks: [...checks, { tone: 'info', title: 'Statistik deskriptif bukan uji', detail: 'Tidak ada nilai-p di sini. Tujuannya mengenali bentuk data, data hilang, dan pencilan sebelum metode inferensial dipilih.' }],
    reading: ['Mulai dari jumlah data dan data hilang, lalu bentuk sebaran (rerata ≈ median berarti simetris).', 'Variabel miring (mis. penghasilan) lebih jujur dilaporkan dengan median dan IQR.', 'Variabel kategorik dilaporkan dengan frekuensi dan persen.'],
    report: `Sampel terdiri atas ${t.rows.length} responden. ${numericRows.map((r) => `${r[0]}: M = ${r[3]}, SD = ${r[4]}, Mdn = ${r[5]}`).join('; ')}.`,
    viz: first ? { kind: 'groups', groups: [first], yLabel: (first as { label: string }).label } : undefined,
  };
};

export function hasRunner(methodId: string): boolean {
  return methodId in R;
}

export function runTemplate(methodId: string, csv: string, params: Params): TemplateOutput {
  const runner = R[methodId];
  if (!runner) throw new Error('Metode ini belum memiliki perhitungan di dalam aplikasi.');
  return runner(csv, params);
}
