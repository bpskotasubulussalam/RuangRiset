// Pustaka statistik lokal (tanpa dependensi) untuk StatLab Ruang Riset.
// Semua fungsi murni: menerima angka, mengembalikan struktur hasil uji.

export interface TestResult {
  name: string;
  statistic: number;
  df: string;
  dfLabel?: string;
  statisticLabel?: string;
  p: number;
  effect: { label: string; value: number; guide?: string } | null;
  note: string;
  confidenceInterval?: { label: string; lower: number; upper: number; level: number };
}

// ---------- utilitas dasar ----------

function requireFiniteSample(xs: number[], label: string, min = 2): void {
  if (xs.length < min) throw new Error(`${label} membutuhkan minimal ${min} observasi valid.`);
  if (xs.some((value) => !Number.isFinite(value))) throw new Error(`${label} harus berisi angka yang valid dan berhingga.`);
}

function requireMatchedSamples(x: number[], y: number[], label = 'Pasangan data', min = 2): void {
  if (x.length !== y.length) throw new Error(`${label} harus memiliki jumlah observasi yang sama.`);
  requireFiniteSample(x, `${label} (X)`, min);
  requireFiniteSample(y, `${label} (Y)`, min);
}

export function mean(xs: number[]): number {
  requireFiniteSample(xs, 'Rata-rata', 1);
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

export function variance(xs: number[], sample = true): number {
  requireFiniteSample(xs, 'Varians', sample ? 2 : 1);
  const m = mean(xs);
  const ss = xs.reduce((a, b) => a + (b - m) ** 2, 0);
  return ss / (xs.length - (sample ? 1 : 0));
}

export function sd(xs: number[], sample = true): number {
  return Math.sqrt(variance(xs, sample));
}

export function quantile(sorted: number[], q: number): number {
  requireFiniteSample(sorted, 'Kuantil', 1);
  if (!(q >= 0 && q <= 1)) throw new Error('Probabilitas kuantil harus berada di antara 0 dan 1.');
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return lo === hi ? sorted[lo] : sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export function skewness(xs: number[]): number {
  const n = xs.length;
  if (n < 3) return 0;
  const m = mean(xs);
  const s = sd(xs);
  if (s === 0) return 0;
  return (xs.reduce((a, b) => a + ((b - m) / s) ** 3, 0) * n) / ((n - 1) * (n - 2));
}

export function excessKurtosis(xs: number[]): number {
  const n = xs.length;
  const m = mean(xs);
  if (n < 4) return 0;
  const m2 = xs.reduce((a, b) => a + (b - m) ** 2, 0) / n;
  const m4 = xs.reduce((a, b) => a + (b - m) ** 4, 0) / n;
  if (m2 === 0) return 0;
  const g2 = m4 / (m2 * m2) - 3;
  return ((n - 1) / ((n - 2) * (n - 3))) * ((n + 1) * g2 + 6);
}

// ---------- distribusi ----------

function gammaln(x: number): number {
  const g = 7;
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526237201, 9.9843695780195716e-6, 1.5056327351493116e-7];
  x -= 1;
  let a = c[0];
  const t = x + g + 0.5;
  for (let i = 1; i < g + 2; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}

function gammaincUpperRegularized(a: number, x: number): number {
  if (!Number.isFinite(a) || a <= 0 || Number.isNaN(x) || x < 0) return NaN;
  if (x === Infinity) return 0;
  if (x === 0) return 1;
  if (x < a + 1) {
    let ap = a;
    let sum = 1 / a;
    let del = sum;
    for (let n = 0; n < 500; n++) {
      ap += 1;
      del *= x / ap;
      sum += del;
      if (Math.abs(del) < Math.abs(sum) * 1e-12) break;
    }
    return 1 - sum * Math.exp(-x + a * Math.log(x) - gammaln(a));
  }
  const tiny = 1e-300;
  let b = x + 1 - a;
  let c = 1 / tiny;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i <= 500; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < tiny) d = tiny;
    c = b + an / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-12) break;
  }
  return Math.exp(-x + a * Math.log(x) - gammaln(a)) * h;
}

export function chiSquareP(stat: number, df: number): number {
  if (!Number.isFinite(df) || df <= 0 || Number.isNaN(stat) || stat < 0) return NaN;
  if (stat === Infinity) return 0;
  return gammaincUpperRegularized(df / 2, stat / 2);
}

function normUpperTail(z: number): number {
  // Hitung P(Z > z) secara langsung agar nilai-p ekstrem tidak hilang akibat 1 - Φ(z).
  const upperTail = 0.5 * gammaincUpperRegularized(0.5, (z * z) / 2);
  return z >= 0 ? upperTail : 1 - upperTail;
}

export function normCdf(z: number): number {
  // Simetri normal menghindari cancellation pada peluang sangat kecil di ekor kiri.
  return z < 0 ? normUpperTail(-z) : 1 - normUpperTail(z);
}

function betacf(a: number, b: number, x: number): number {
  const tiny = 1e-300;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < tiny) d = tiny;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 300; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < tiny) d = tiny;
    c = 1 + aa / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < tiny) d = tiny;
    c = 1 + aa / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-12) break;
  }
  return h;
}

export function betainc(a: number, b: number, x: number): number {
  if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0 || Number.isNaN(x)) return NaN;
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(gammaln(a + b) - gammaln(a) - gammaln(b) + a * Math.log(x) + b * Math.log(1 - x));
  if (x < (a + 1) / (a + b + 2)) return (bt * betacf(a, b, x)) / a;
  return 1 - (bt * betacf(b, a, 1 - x)) / b;
}

export function tUpperProb(t: number, df: number): number {
  if (!Number.isFinite(df) || df <= 0 || Number.isNaN(t)) return NaN;
  if (t === Infinity || t === -Infinity) return 0;
  return 0.5 * betainc(df / 2, 0.5, df / (df + t * t));
}

export function tTwoSidedP(t: number, df: number): number {
  return 2 * tUpperProb(Math.abs(t), df);
}

function fUpperProb(f: number, df1: number, df2: number): number {
  if (!Number.isFinite(df1) || !Number.isFinite(df2) || df1 <= 0 || df2 <= 0 || Number.isNaN(f) || f < 0) return NaN;
  if (f === Infinity) return 0;
  // Ekor atas dihitung langsung melalui identitas beta komplemen agar tidak
  // kehilangan presisi karena operasi 1 - I_x ketika F sangat besar.
  const x = df2 / (df1 * f + df2);
  return betainc(df2 / 2, df1 / 2, x);
}

// ---------- korelasi ----------

function correlationConfidenceInterval(r: number, n: number): { lower: number; upper: number; level: number } | undefined {
  if (n <= 3 || !Number.isFinite(r) || Math.abs(r) >= 1) return undefined;
  const z = 0.5 * Math.log((1 + r) / (1 - r));
  const margin = normalQuantile(0.975) / Math.sqrt(n - 3);
  const lowerZ = z - margin;
  const upperZ = z + margin;
  return {
    lower: (Math.exp(2 * lowerZ) - 1) / (Math.exp(2 * lowerZ) + 1),
    upper: (Math.exp(2 * upperZ) - 1) / (Math.exp(2 * upperZ) + 1),
    level: 0.95,
  };
}

export function pearson(x: number[], y: number[]): { r: number; p: number; n: number; confidenceInterval?: { lower: number; upper: number; level: number } } {
  requireMatchedSamples(x, y, 'Korelasi Pearson', 3);
  const n = x.length;
  const mx = mean(x);
  const my = mean(y);
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - mx;
    const dy = y[i] - my;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  if (sxx <= 0 || syy <= 0) throw new Error('Korelasi tidak dapat dihitung karena salah satu variabel tidak memiliki variasi.');
  const r = Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy)));
  const t = Math.abs(r) === 1 ? Math.sign(r) * Infinity : r * Math.sqrt((n - 2) / (1 - r * r));
  const confidence = correlationConfidenceInterval(r, n);
  return { r, p: tTwoSidedP(t, n - 2), n, ...(confidence ? { confidenceInterval: confidence } : {}) };
}

export function ranks(xs: number[]): number[] {
  const idx = xs.map((v, i) => [v, i] as [number, number]).sort((a, b) => a[0] - b[0]);
  const out = new Array<number>(xs.length);
  let i = 0;
  while (i < idx.length) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
    const avg = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) out[idx[k][1]] = avg;
    i = j + 1;
  }
  return out;
}

export function spearman(x: number[], y: number[]): { rho: number; p: number; n: number; confidenceInterval?: { lower: number; upper: number; level: number } } {
  requireMatchedSamples(x, y, 'Korelasi Spearman', 3);
  const { r, p, n } = pearson(ranks(x), ranks(y));
  return { rho: r, p, n, ...(correlationConfidenceInterval(r, n) ? { confidenceInterval: correlationConfidenceInterval(r, n) } : {}) };
}

// ---------- uji beda ----------

export function median(xs: number[]): number {
  const sorted = [...xs].sort((a, b) => a - b);
  return quantile(sorted, 0.5);
}

/**
 * Uji homogenitas varians Levene.
 * center = 'median' → Brown–Forsythe (bawaan scipy.stats.levene, lebih tahan data miring).
 * center = 'mean'   → Levene klasik.
 * Statistik W = ANOVA satu arah pada z_ij = |x_ij − pusat_i|.
 */
export function levene(groups: number[][], center: 'median' | 'mean' = 'median'): TestResult {
  const name = center === 'median' ? 'Levene / Brown–Forsythe (homogenitas varians)' : 'Levene (homogenitas varians)';
  const k = groups.length;
  const N = groups.reduce((a, g) => a + g.length, 0);
  if (k < 2 || groups.some((g) => g.length < 2) || N - k < 1) {
    return { name, statistic: NaN, statisticLabel: 'F', df: '-', p: NaN, effect: null, note: 'Butuh minimal 2 kelompok dengan masing-masing ≥ 2 nilai.' };
  }
  groups.forEach((group, index) => requireFiniteSample(group, `Kelompok ${index + 1}`));
  const z = groups.map((g) => {
    const c = center === 'median' ? median(g) : mean(g);
    return g.map((v) => Math.abs(v - c));
  });
  const zbar = mean(z.flat());
  let ssb = 0;
  let ssw = 0;
  for (const gz of z) {
    const gMean = mean(gz);
    ssb += gz.length * (gMean - zbar) ** 2;
    for (const v of gz) ssw += (v - gMean) ** 2;
  }
  const df = `${k - 1}, ${N - k}`;
  const note = (p: number) =>
    p < 0.05 ? 'Varians antarkelompok berbeda — gunakan Welch (atau uji nonparametrik).' : 'Varians antarkelompok dapat dianggap homogen.';
  // Kasus degenerat: simpangan identik di dalam semua kelompok.
  if (ssw === 0) {
    const same = ssb === 0;
    const p = same ? 1 : 0;
    return { name, statistic: same ? 0 : Infinity, statisticLabel: 'F', df, p, effect: null, note: note(p) };
  }
  const F = ssb / (k - 1) / (ssw / (N - k));
  const p = fUpperProb(F, k - 1, N - k);
  return { name, statistic: F, statisticLabel: 'F', df, p, effect: null, note: note(p) };
}

export function tIndependent(a: number[], b: number[]): TestResult {
  requireFiniteSample(a, 'Kelompok pertama');
  requireFiniteSample(b, 'Kelompok kedua');
  const n1 = a.length;
  const n2 = b.length;
  const m1 = mean(a);
  const m2 = mean(b);
  const v1 = variance(a);
  const v2 = variance(b);
  const sp = Math.sqrt(((n1 - 1) * v1 + (n2 - 1) * v2) / (n1 + n2 - 2));
  if (sp === 0) throw new Error('Uji t tidak dapat dihitung karena kedua kelompok tidak memiliki variasi dalam kelompok.');
  const t = (m1 - m2) / (sp * Math.sqrt(1 / n1 + 1 / n2));
  const df = n1 + n2 - 2;
  const d = (m1 - m2) / sp;
  const guide = dLabel(Math.abs(d));
  const difference = m1 - m2;
  const standardError = sp * Math.sqrt(1 / n1 + 1 / n2);
  return {
    name: 'Uji t independen',
    statistic: t,
    statisticLabel: 't',
    df: String(df),
    p: tTwoSidedP(t, df),
    effect: { label: "Cohen's d", value: d, guide },
    note: `Selisih rerata ${difference.toFixed(3)}; efek ${guide} (acuan Cohen: 0,2 kecil / 0,5 sedang / 0,8 besar).`,
    confidenceInterval: { label: 'Selisih rerata (95% CI)', ...confidenceInterval(difference, standardError, df) },
  };
}

export function tWelch(a: number[], b: number[]): TestResult {
  requireFiniteSample(a, 'Kelompok pertama');
  requireFiniteSample(b, 'Kelompok kedua');
  const n1 = a.length;
  const n2 = b.length;
  const v1 = variance(a);
  const v2 = variance(b);
  const standardErrorSquared = v1 / n1 + v2 / n2;
  if (standardErrorSquared === 0) throw new Error('Uji t Welch tidak dapat dihitung karena tidak ada variasi dalam kedua kelompok.');
  const t = (mean(a) - mean(b)) / Math.sqrt(standardErrorSquared);
  const df = (v1 / n1 + v2 / n2) ** 2 / ((v1 / n1) ** 2 / (n1 - 1) + (v2 / n2) ** 2 / (n2 - 1));
  const difference = mean(a) - mean(b);
  const standardError = Math.sqrt(v1 / n1 + v2 / n2);
  return {
    name: 'Uji t Welch',
    statistic: t,
    statisticLabel: 't',
    df: df.toFixed(1),
    p: tTwoSidedP(t, df),
    effect: null,
    note: 'Digunakan saat varians antarkelompok tidak sama. Derajat bebas menggunakan pendekatan Welch–Satterthwaite.',
    confidenceInterval: { label: 'Selisih rerata (95% CI)', ...confidenceInterval(difference, standardError, df) },
  };
}

export function tPaired(before: number[], after: number[]): TestResult {
  requireMatchedSamples(before, after, 'Uji t berpasangan', 2);
  const diffs = before.map((v, i) => v - after[i]);
  const md = mean(diffs);
  const sdD = sd(diffs);
  if (sdD === 0) throw new Error('Uji t berpasangan tidak dapat dihitung karena seluruh selisih memiliki nilai yang sama.');
  const t = md / (sdD / Math.sqrt(diffs.length));
  const df = diffs.length - 1;
  const dz = md / sdD;
  return {
    name: 'Uji t berpasangan',
    statistic: t,
    statisticLabel: 't',
    df: String(df),
    p: tTwoSidedP(t, df),
    effect: { label: "Cohen's dz", value: dz, guide: dLabel(Math.abs(dz)) },
    note: `Beda rerata sebelum − sesudah ${md.toFixed(3)} pada ${diffs.length} subjek yang sama.`,
    confidenceInterval: { label: 'Selisih rerata berpasangan (95% CI)', ...confidenceInterval(md, sdD / Math.sqrt(diffs.length), df) },
  };
}

export function anova(groups: number[][]): TestResult {
  if (groups.length < 2) throw new Error('ANOVA membutuhkan minimal dua kelompok independen.');
  groups.forEach((group, index) => requireFiniteSample(group, `Kelompok ${index + 1}`));
  const k = groups.length;
  const N = groups.reduce((a, g) => a + g.length, 0);
  const grand = mean(groups.flat());
  let ssb = 0;
  let ssw = 0;
  for (const g of groups) {
    const gm = mean(g);
    ssb += g.length * (gm - grand) ** 2;
    for (const v of g) ssw += (v - gm) ** 2;
  }
  if (ssw === 0) {
    throw new Error(ssb === 0
      ? 'ANOVA tidak informatif karena seluruh observasi memiliki nilai yang sama.'
      : 'ANOVA tidak dapat mengestimasi galat: variasi di dalam setiap kelompok bernilai nol. Statistik F dan nilai-p tidak terdefinisi untuk data degenerat ini.');
  }
  const F = (ssb / (k - 1)) / (ssw / (N - k));
  const eta2 = ssb / (ssb + ssw);
  const p = fUpperProb(F, k - 1, N - k);
  return {
    name: 'ANOVA satu arah',
    statistic: F,
    statisticLabel: 'F',
    df: `${k - 1}, ${N - k}`,
    p,
    effect: { label: 'η² (eta squared)', value: eta2, guide: etaLabel(eta2) },
    note: p < 0.05 ? 'Minimal satu kelompok berbeda — perlu uji lanjut (Tukey/Bonferroni).' : 'Belum ada bukti perbedaan rerata antarkelompok.',
  };
}

function dLabel(d: number): string {
  return d < 0.2 ? 'sangat kecil' : d < 0.5 ? 'kecil' : d < 0.8 ? 'sedang' : 'besar';
}
function etaLabel(e: number): string {
  return e < 0.01 ? 'sangat kecil' : e < 0.06 ? 'kecil' : e < 0.14 ? 'sedang' : 'besar';
}

// ---------- uji nonparametrik & kategorik (Batch 4) ----------

function effectGuide(value: number): string {
  const v = Math.abs(value);
  return v < 0.1 ? 'sangat kecil' : v < 0.3 ? 'kecil' : v < 0.5 ? 'sedang' : 'besar';
}

function epsilonSquaredGuide(value: number): string {
  return value < 0.01 ? 'dapat diabaikan' : value < 0.06 ? 'kecil' : value < 0.14 ? 'sedang' : 'besar';
}

function tieCorrection(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  let sum = 0;
  for (let i = 0; i < sorted.length;) {
    let j = i + 1;
    while (j < sorted.length && sorted[j] === sorted[i]) j++;
    const t = j - i;
    if (t > 1) sum += t ** 3 - t;
    i = j;
  }
  return sum;
}

function combinationCount(n: number, k: number): number {
  const r = Math.min(k, n - k);
  let out = 1;
  for (let i = 1; i <= r; i++) out = (out * (n - r + i)) / i;
  return out;
}

function enumerateCombinations(n: number, k: number, visit: (indices: number[]) => void): void {
  const chosen: number[] = [];
  const walk = (start: number) => {
    if (chosen.length === k) {
      visit(chosen);
      return;
    }
    const needed = k - chosen.length;
    for (let i = start; i <= n - needed; i++) {
      chosen.push(i);
      walk(i + 1);
      chosen.pop();
    }
  };
  walk(0);
}

/** Mann–Whitney U. Exact permutation is used for small untied samples when enumeration is tractable. */
export function mannWhitneyU(a: number[], b: number[]): TestResult {
  requireFiniteSample(a, 'Kelompok pertama');
  requireFiniteSample(b, 'Kelompok kedua');
  const n1 = a.length;
  const n2 = b.length;
  const pooled = [...a, ...b];
  const pooledRanks = ranks(pooled);
  const rankSumA = pooledRanks.slice(0, n1).reduce((sum, rank) => sum + rank, 0);
  const u1 = rankSumA - (n1 * (n1 + 1)) / 2;
  const u2 = n1 * n2 - u1;
  const uMin = Math.min(u1, u2);
  const N = n1 + n2;
  const hasTies = tieCorrection(pooled) > 0;
  const exact = !hasTies && combinationCount(N, n1) <= 200_000;
  let p: number;
  let note: string;
  if (exact) {
    const total = combinationCount(N, n1);
    let lower = 0;
    let upper = 0;
    enumerateCombinations(N, n1, (indices) => {
      const rankSum = indices.reduce((sum, index) => sum + pooledRanks[index], 0);
      const u = rankSum - (n1 * (n1 + 1)) / 2;
      if (u <= u1 + 1e-10) lower++;
      if (u >= u1 - 1e-10) upper++;
    });
    p = Math.min(1, (2 * Math.min(lower, upper)) / total);
    note = 'Nilai-p dihitung dengan permutasi eksak dua arah; tidak memerlukan koreksi kontinuitas. Uji membandingkan distribusi peringkat, bukan otomatis perbedaan median.';
  } else {
    const tieSum = tieCorrection(pooled);
    const varianceU = (n1 * n2 / 12) * (N + 1 - tieSum / (N * (N - 1)));
    if (varianceU <= 0) {
      p = 1;
    } else {
      const z = Math.max(0, Math.abs(u1 - (n1 * n2) / 2) - 0.5) / Math.sqrt(varianceU);
      p = Math.min(1, 2 * normUpperTail(z));
    }
    note = `Aproksimasi normal dengan koreksi ties${hasTies ? ' (ikatan peringkat terdeteksi)' : ''} dan koreksi kontinuitas 0,5. ${hasTies ? 'Karena terdapat nilai kembar, metode eksak standar tidak digunakan.' : 'Ukuran sampel tidak memenuhi batas enumerasi eksak.'}`;
  }
  const rb = (2 * u1) / (n1 * n2) - 1;
  return {
    name: 'Mann–Whitney U (dua kelompok independen)',
    statistic: u1,
    statisticLabel: 'U',
    df: `${n1}, ${n2}`,
    dfLabel: 'n₁, n₂',
    p,
    effect: { label: 'Rank-biserial r', value: rb, guide: effectGuide(rb) },
    note: `${note} Arah efek positif berarti peringkat kelompok pertama cenderung lebih tinggi.`,
  };
}

/** Wilcoxon signed-rank for paired measurements; zero differences are omitted (Wilcox convention). */
export function wilcoxonSignedRank(before: number[], after: number[]): TestResult {
  if (before.length !== after.length) throw new Error('Data berpasangan harus memiliki jumlah observasi yang sama.');
  requireFiniteSample(before, 'Kolom sebelum');
  requireFiniteSample(after, 'Kolom sesudah');
  const diffs = before.map((value, index) => value - after[index]).filter((value) => value !== 0);
  if (diffs.length === 0) {
    return { name: 'Wilcoxon signed-rank (berpasangan)', statistic: 0, statisticLabel: 'T', df: '0', dfLabel: 'n nonzero', p: 1, effect: null, note: 'Semua selisih bernilai nol; tidak ada perubahan teramati sehingga peringkat bertanda tidak dapat dihitung.' };
  }
  const absolute = diffs.map(Math.abs);
  const rankValues = ranks(absolute);
  const wPlus = diffs.reduce((sum, diff, index) => sum + (diff > 0 ? rankValues[index] : 0), 0);
  const totalRank = rankValues.reduce((sum, rank) => sum + rank, 0);
  const statistic = Math.min(wPlus, totalRank - wPlus);
  const hasTies = tieCorrection(absolute) > 0;
  const exact = !hasTies && diffs.length <= 20;
  let p: number;
  let note: string;
  if (exact) {
    let sums = [0];
    for (const rank of rankValues) sums = [...sums, ...sums.map((sum) => sum + rank)];
    const extreme = sums.filter((sum) => Math.min(sum, totalRank - sum) <= statistic + 1e-10).length;
    p = extreme / sums.length;
    note = 'Nilai-p dihitung melalui enumerasi eksak seluruh kemungkinan tanda selisih; pasangan dengan selisih nol dikeluarkan.';
  } else {
    const varianceW = rankValues.reduce((sum, rank) => sum + rank ** 2, 0) / 4;
    const z = varianceW > 0 ? Math.max(0, Math.abs(wPlus - totalRank / 2) - 0.5) / Math.sqrt(varianceW) : 0;
    p = Math.min(1, 2 * normUpperTail(z));
    note = `Aproksimasi normal dengan koreksi kontinuitas 0,5${hasTies ? ' dan varians berdasarkan peringkat rata-rata untuk ties' : ''}; ${diffs.length} selisih nol dikeluarkan.`;
  }
  const rankBiserial = totalRank > 0 ? (wPlus - (totalRank - wPlus)) / totalRank : 0;
  return {
    name: 'Wilcoxon signed-rank (berpasangan)',
    statistic,
    statisticLabel: 'T',
    df: String(diffs.length),
    dfLabel: 'n nonzero',
    p,
    effect: { label: 'Rank-biserial r', value: rankBiserial, guide: effectGuide(rankBiserial) },
    note: `${note} Selisih didefinisikan sebagai sebelum − sesudah; efek positif berarti nilai sebelum cenderung lebih tinggi.`,
  };
}

/** Kruskal–Wallis H with tie correction and epsilon-squared effect size. */
export function kruskalWallis(groups: number[][]): TestResult {
  if (groups.length < 2) throw new Error('Kruskal–Wallis membutuhkan minimal dua kelompok.');
  groups.forEach((group, index) => requireFiniteSample(group, `Kelompok ${index + 1}`));
  const pooled = groups.flat();
  const N = pooled.length;
  const pooledRanks = ranks(pooled);
  let offset = 0;
  let sum = 0;
  for (const group of groups) {
    const rankSum = pooledRanks.slice(offset, offset + group.length).reduce((a, b) => a + b, 0);
    sum += (rankSum ** 2) / group.length;
    offset += group.length;
  }
  const rawH = (12 / (N * (N + 1))) * sum - 3 * (N + 1);
  const tieFactor = 1 - tieCorrection(pooled) / (N ** 3 - N);
  const H = tieFactor > 0 ? Math.max(0, rawH / tieFactor) : 0;
  const df = groups.length - 1;
  const p = chiSquareP(H, df);
  const epsilon2 = Math.max(0, (H - groups.length + 1) / (N - groups.length));
  return {
    name: 'Kruskal–Wallis H (≥2 kelompok independen)',
    statistic: H,
    statisticLabel: 'H',
    df: String(df),
    p,
    effect: { label: 'ε² (epsilon squared)', value: epsilon2, guide: epsilonSquaredGuide(epsilon2) },
    note: `Peringkat dikoreksi terhadap ties${tieFactor <= 0 ? '; semua nilai identik sehingga H = 0' : ''}. Uji omnibus hanya menunjukkan adanya perbedaan distribusi/peringkat; lakukan uji lanjut (mis. Dunn dengan koreksi multipel) untuk mengidentifikasi pasangan kelompok.`,
  };
}

function validateContingencyTable(table: number[][]): { rowTotals: number[]; colTotals: number[]; total: number } {
  if (table.length < 2 || table.some((row) => row.length !== table[0].length) || table[0].length < 2) {
    throw new Error('Tabel kontingensi harus berbentuk persegi panjang minimal 2 × 2.');
  }
  if (table.some((row) => row.some((value) => !Number.isInteger(value) || value < 0))) {
    throw new Error('Frekuensi tabel harus berupa bilangan cacahan bulat tidak negatif.');
  }
  const rowTotals = table.map((row) => row.reduce((a, b) => a + b, 0));
  const colTotals = table[0].map((_, col) => table.reduce((sum, row) => sum + row[col], 0));
  const total = rowTotals.reduce((a, b) => a + b, 0);
  if (total <= 0 || rowTotals.some((value) => value === 0) || colTotals.some((value) => value === 0)) {
    throw new Error('Setiap baris dan kolom tabel harus memiliki frekuensi total lebih dari nol.');
  }
  return { rowTotals, colTotals, total };
}

/** Pearson chi-square test of independence. Yates correction defaults on for 2×2 tables. */
export function chiSquareIndependence(table: number[][], yatesCorrection = true): TestResult {
  const { rowTotals, colTotals, total } = validateContingencyTable(table);
  const rows = table.length;
  const cols = table[0].length;
  let statistic = 0;
  let pearsonStatistic = 0;
  let minExpected = Infinity;
  let belowFive = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const expected = (rowTotals[r] * colTotals[c]) / total;
      minExpected = Math.min(minExpected, expected);
      if (expected < 5) belowFive++;
      const difference = Math.abs(table[r][c] - expected);
      pearsonStatistic += (difference ** 2) / expected;
      const delta = Math.max(0, difference - (rows === 2 && cols === 2 && yatesCorrection ? 0.5 : 0));
      statistic += (delta ** 2) / expected;
    }
  }
  const df = (rows - 1) * (cols - 1);
  const p = chiSquareP(statistic, df);
  const cramersV = Math.sqrt(pearsonStatistic / (total * Math.min(rows - 1, cols - 1)));
  const effectNote = rows === 2 && cols === 2 && yatesCorrection ? ' Ukuran efek V dihitung dari χ² Pearson sebelum koreksi Yates.' : '';
  const expectedNote = belowFive === 0
    ? 'Seluruh frekuensi harapan ≥ 5.'
    : `${belowFive} dari ${rows * cols} sel memiliki frekuensi harapan < 5 (minimum ${minExpected.toFixed(2)}); tafsirkan aproksimasi chi-kuadrat dengan hati-hati.`;
  return {
    name: 'Chi-kuadrat independensi Pearson',
    statistic,
    statisticLabel: 'χ²',
    df: String(df),
    p,
    effect: { label: "Cramér's V", value: cramersV },
    note: `${expectedNote}${rows === 2 && cols === 2 && yatesCorrection ? ' Koreksi kontinuitas Yates diterapkan untuk nilai-p.' : ''}${effectNote} Interpretasikan Cramér's V dengan mempertimbangkan ukuran tabel dan konteks; tidak ada satu ambang universal. Gunakan data frekuensi/cacahan, bukan persentase yang telah dinormalisasi.`,
  };
}

/** Chi-square goodness-of-fit for observed counts and expected counts (equal proportions by default). */
export function chiSquareGoodnessOfFit(observed: number[], expected?: number[]): TestResult {
  requireFiniteSample(observed, 'Frekuensi observasi');
  if (observed.length < 2 || observed.some((value) => !Number.isInteger(value) || value < 0)) throw new Error('Diperlukan minimal dua kategori dengan frekuensi cacahan bulat tidak negatif.');
  const exp = expected ? [...expected] : observed.map(() => observed.reduce((a, b) => a + b, 0) / observed.length);
  if (exp.length !== observed.length || exp.some((value) => !Number.isFinite(value) || value <= 0)) {
    throw new Error('Frekuensi harapan harus positif dan berjumlah sama dengan kategori observasi.');
  }
  const observedTotal = observed.reduce((a, b) => a + b, 0);
  const expectedTotal = exp.reduce((a, b) => a + b, 0);
  if (Math.abs(observedTotal - expectedTotal) > 1e-8 * Math.max(1, observedTotal)) {
    throw new Error('Jumlah frekuensi harapan harus sama dengan jumlah frekuensi observasi.');
  }
  const statistic = observed.reduce((sum, value, index) => sum + ((value - exp[index]) ** 2) / exp[index], 0);
  const df = observed.length - 1;
  const p = chiSquareP(statistic, df);
  const w = Math.sqrt(statistic / observedTotal);
  const minExpected = Math.min(...exp);
  return {
    name: 'Chi-kuadrat goodness-of-fit',
    statistic,
    statisticLabel: 'χ²',
    df: String(df),
    p,
    effect: { label: "Cohen's w", value: w, guide: effectGuide(w) },
    note: `Membandingkan frekuensi observasi dengan distribusi harapan yang ditetapkan. Frekuensi harapan minimum = ${minExpected.toFixed(2)}${minExpected < 5 ? '; aproksimasi chi-kuadrat perlu ditafsirkan hati-hati karena ada frekuensi harapan < 5' : ''}. Pastikan kategori saling lepas dan jumlah frekuensi harapan sama dengan observasi.`,
  };
}

function logCombination(n: number, k: number): number {
  if (k < 0 || k > n) return -Infinity;
  return gammaln(n + 1) - gammaln(k + 1) - gammaln(n - k + 1);
}

/** Two-sided Fisher exact test using fixed row and column margins. */
export function fisherExact(table: number[][]): TestResult {
  if (table.length !== 2 || table.some((row) => row.length !== 2)) throw new Error('Uji eksak Fisher hanya menerima tabel 2 × 2.');
  if (table.some((row) => row.some((value) => !Number.isInteger(value) || value < 0))) {
    throw new Error('Uji Fisher membutuhkan frekuensi cacahan berupa bilangan bulat tidak negatif.');
  }
  const [[a, b], [c, d]] = table;
  const { rowTotals, colTotals, total } = validateContingencyTable(table);
  const row1 = rowTotals[0];
  const col1 = colTotals[0];
  const minA = Math.max(0, col1 - rowTotals[1]);
  const maxA = Math.min(row1, col1);
  const logDenom = logCombination(total, col1);
  const probability = (x: number) => Math.exp(logCombination(row1, x) + logCombination(rowTotals[1], col1 - x) - logDenom);
  const observedP = probability(a);
  let p = 0;
  for (let x = minA; x <= maxA; x++) {
    const px = probability(x);
    if (px <= observedP + 1e-12) p += px;
  }
  const oddsRatio = b * c === 0 ? (a * d === 0 ? NaN : Infinity) : (a * d) / (b * c);
  return {
    name: 'Uji eksak Fisher (2 × 2)',
    statistic: oddsRatio,
    statisticLabel: 'Odds ratio',
    df: '—',
    p: Math.min(1, p),
    effect: null,
    note: 'Nilai-p dua arah dihitung dengan menjumlahkan probabilitas semua tabel yang memiliki probabilitas tidak melebihi tabel observasi, dengan margin baris dan kolom tetap. Statistik yang ditampilkan adalah odds ratio; sel nol dapat menghasilkan OR 0 atau tak terhingga.',
  };
}

// ---------- interval kepercayaan & kuantil normal ----------

/** Inverse standard-normal CDF (Peter J. Acklam rational approximation). */
export function normalQuantile(p: number): number {
  if (!(p > 0 && p < 1)) throw new Error('Probabilitas kuantil normal harus berada di antara 0 dan 1.');
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const low = 0.02425;
  const high = 1 - low;
  if (p < low) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > high) {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  const q = p - 0.5;
  const r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
    (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

export function tCritical(alpha: number, df: number): number {
  if (!(alpha > 0 && alpha < 1) || !Number.isFinite(df) || !(df > 0)) throw new Error('Alpha harus di antara 0 dan 1 dan df harus positif serta berhingga.');
  let low = 0;
  let high = 1;
  while (tTwoSidedP(high, df) > alpha && high < 1e6) high *= 2;
  for (let i = 0; i < 80; i++) {
    const mid = (low + high) / 2;
    if (tTwoSidedP(mid, df) > alpha) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

export function confidenceInterval(value: number, standardError: number, df: number, level = 0.95): { lower: number; upper: number; level: number } {
  if (!Number.isFinite(value) || !Number.isFinite(standardError) || standardError < 0) throw new Error('Estimasi dan standard error untuk interval kepercayaan harus berhingga; standard error tidak boleh negatif.');
  if (!(level > 0 && level < 1)) throw new Error('Tingkat kepercayaan harus berada di antara 0 dan 1.');
  const alpha = 1 - level;
  const margin = tCritical(alpha, df) * standardError;
  return { lower: value - margin, upper: value + margin, level };
}

/** Normal Q–Q points, with the observed sample standardized for a common reference scale. */
export function normalQQPoints(xs: number[], maxPoints = 250): { theoretical: number; observed: number }[] {
  requireFiniteSample(xs, 'Data Q–Q', 3);
  const ordered = [...xs].sort((a, b) => a - b);
  const m = mean(ordered);
  const s = sd(ordered);
  if (s === 0) return ordered.map((value, index) => ({ theoretical: normalQuantile((index + 1 - 0.375) / (ordered.length + 0.25)), observed: 0 }));
  const step = Math.max(1, Math.ceil(ordered.length / Math.max(3, maxPoints)));
  const out: { theoretical: number; observed: number }[] = [];
  for (let i = 0; i < ordered.length; i += step) {
    out.push({ theoretical: normalQuantile((i + 1 - 0.375) / (ordered.length + 0.25)), observed: (ordered[i] - m) / s });
  }
  if ((ordered.length - 1) % step !== 0) {
    const i = ordered.length - 1;
    out.push({ theoretical: normalQuantile((i + 1 - 0.375) / (ordered.length + 0.25)), observed: (ordered[i] - m) / s });
  }
  return out;
}

// ---------- regresi ----------

export interface RegressionRow {
  coef: number;
  se: number;
  t: number;
  p: number;
  confidenceInterval: { lower: number; upper: number; level: number };
}

export function linearRegression(xs: number[], ys: number[]) {
  requireMatchedSamples(xs, ys, 'Regresi linear sederhana', 3);
  const n = xs.length;
  const mx = mean(xs);
  const my = mean(ys);
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (xs[i] - mx) ** 2;
    sxy += (xs[i] - mx) * (ys[i] - my);
    syy += (ys[i] - my) ** 2;
  }
  if (sxx <= 0) throw new Error('Regresi linear tidak dapat dihitung karena prediktor X tidak bervariasi.');
  if (syy <= 0) throw new Error('Regresi linear tidak informatif karena outcome Y tidak bervariasi.');
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  let sse = 0;
  for (let i = 0; i < n; i++) sse += (ys[i] - (intercept + slope * xs[i])) ** 2;
  const fitted = xs.map((x) => intercept + slope * x);
  const residuals = ys.map((y, i) => y - fitted[i]);
  const r2 = Math.max(0, Math.min(1, 1 - sse / syy));
  const inferenceAvailable = sse > Number.EPSILON * Math.max(syy, Number.MIN_VALUE) * n;
  const seSlope = inferenceAvailable ? Math.sqrt(sse / (n - 2) / sxx) : NaN;
  const t = inferenceAvailable ? slope / seSlope : NaN;
  return {
    intercept,
    slope,
    r2,
    seSlope,
    t,
    p: inferenceAvailable ? tTwoSidedP(t, n - 2) : NaN,
    confidenceInterval: inferenceAvailable ? confidenceInterval(slope, seSlope, n - 2) : { lower: NaN, upper: NaN, level: 0.95 },
    fitted,
    residuals,
  };
}

export interface MultipleRegression {
  coefficients: RegressionRow[];
  r2: number;
  adjR2: number;
  f: number;
  p: number;
  df: [number, number];
  vif: number[];
  residuals: number[];
  fitted: number[];
  predict: (row: number[]) => number;
}

function olsDesign(X: number[][], y: number[]) {
  const A = X.map((r) => [1, ...r]);
  const inv = invert(matMul(transpose(A), A));
  const beta = matVec(inv, matVecT(A, y));
  const fitted = A.map((r) => dot(r, beta));
  const resid = y.map((v, i) => v - fitted[i]);
  const sse = dot(resid, resid);
  const my = mean(y);
  const sst = y.reduce((a, v) => a + (v - my) ** 2, 0);
  return { A, beta, fitted, resid, sse, sst, inv };
}

export function multipleRegression(X: number[][], y: number[]): MultipleRegression {
  if (X.length !== y.length) throw new Error('Jumlah baris prediktor dan outcome harus sama.');
  if (X.length === 0 || X[0].length === 0) throw new Error('Pilih minimal satu prediktor.');
  const k = X[0].length;
  if (X.some((row) => row.length !== k)) throw new Error('Matriks prediktor harus memiliki jumlah kolom yang konsisten.');
  requireFiniteSample(y, 'Outcome regresi', k + 2);
  X.forEach((row, index) => requireFiniteSample(row, `Baris prediktor ${index + 1}`, k));
  if (X.some((row) => row.some((value) => !Number.isFinite(value)))) throw new Error('Prediktor harus berisi angka berhingga.');
  const n = y.length;
  const { beta, fitted, resid, sse, sst, inv } = olsDesign(X, y);
  if (sst <= 0) throw new Error('Regresi tidak informatif karena outcome Y tidak bervariasi.');
  const r2 = Math.max(0, Math.min(1, 1 - sse / sst));
  const adjR2 = 1 - ((1 - r2) * (n - 1)) / (n - k - 1);
  const inferenceAvailable = sse > Number.EPSILON * Math.max(sst, Number.MIN_VALUE) * n;
  const mse = inferenceAvailable ? sse / (n - k - 1) : NaN;
  const se = inferenceAvailable ? diag(inv).map((d) => Math.sqrt(mse * d)) : beta.map(() => NaN);
  const coefficients: RegressionRow[] = beta.map((b, i) => {
    const t = inferenceAvailable ? b / se[i] : NaN;
    return {
      coef: b,
      se: se[i],
      t,
      p: inferenceAvailable ? tTwoSidedP(t, n - k - 1) : NaN,
      confidenceInterval: inferenceAvailable ? confidenceInterval(b, se[i], n - k - 1) : { lower: NaN, upper: NaN, level: 0.95 },
    };
  });
  const explainedSS = Math.max(0, sst - sse);
  const f = inferenceAvailable ? explainedSS / k / mse : NaN;
  const vif = X[0].map((_, j) => {
    const others = X.map((r) => r.filter((_, c) => c !== j));
    const target = X.map((r) => r[j]);
    const m = olsDesign(others, target);
    const rv = 1 - m.sse / m.sst;
    return rv >= 0.9999 ? Infinity : 1 / (1 - rv);
  });
  return {
    coefficients,
    r2,
    adjR2,
    f,
    p: inferenceAvailable ? fUpperProb(f, k, n - k - 1) : NaN,
    df: [k, n - k - 1],
    vif,
    residuals: resid,
    fitted,
    predict: (row) => beta[0] + dot(beta.slice(1), row),
  };
}

// ---------- aljabar matriks kecil ----------

type Mat = number[][];

function transpose(a: Mat): Mat {
  return a[0].map((_, c) => a.map((r) => r[c]));
}
function matMul(a: Mat, b: Mat): Mat {
  return a.map((r) => b[0].map((_, c) => r.reduce((s, v, i) => s + v * b[i][c], 0)));
}
function matVec(a: Mat, v: number[]): number[] {
  return a.map((r) => dot(r, v));
}
function matVecT(a: Mat, v: number[]): number[] {
  return a[0].map((_, c) => dot(transpose(a)[c], v));
}
function dot(a: number[], b: number[]): number {
  return a.reduce((s, v, i) => s + v * b[i], 0);
}
function diag(m: Mat): number[] {
  return m.map((r, i) => r[i]);
}
function invert(a: Mat): Mat {
  const n = a.length;
  const m = a.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(m[r][col]) > Math.abs(m[piv][col])) piv = r;
    [m[col], m[piv]] = [m[piv], m[col]];
    const pv = m[col][col];
    if (Math.abs(pv) < 1e-12) throw new Error('Matriks singular: prediktor memiliki kolinearitas sempurna.');
    for (let j = 0; j < 2 * n; j++) m[col][j] /= pv;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = m[r][col];
      for (let j = 0; j < 2 * n; j++) m[r][j] -= f * m[col][j];
    }
  }
  return m.map((r) => r.slice(n));
}

// ---------- asumsi klasik ----------

/**
 * Uji normalitas Jarque-Bera: JB = n/6 · (S² + K²/4) ~ χ²(2),
 * dengan S kemiringan dan K kerentaban berlebih. Kuat pada n ≥ 30;
 * untuk sampel kecil interpretasi mendampingi Q-Q plot / skewness ±2 (Field, 2018).
 */
/** Jarque–Bera retained as a descriptive alternative; Shapiro–Wilk is the primary normality test. */
export function jarqueBeraTest(xs: number[]): TestResult {
  const n = xs.length;
  if (n < 8) return { name: 'Normalitas (Jarque–Bera)', statistic: NaN, df: String(n), p: NaN, effect: null, note: 'Jarque–Bera memerlukan minimal 8 observasi.' };
  const s = skewness(xs);
  const k = excessKurtosis(xs);
  const jb = (n / 6) * (s * s + (k * k) / 4);
  const p = chiSquareP(jb, 2);
  return {
    name: 'Normalitas (Jarque–Bera)', statistic: jb, statisticLabel: 'JB', df: '2', p,
    effect: { label: 'Skewness', value: s, guide: `skew ${s.toFixed(2)} · kurtosis berlebih ${k.toFixed(2)}` },
    note: p < 0.05 ? 'Jarque–Bera menunjukkan penyimpangan dari normalitas; tinjau juga Q–Q plot dan karakteristik data.' : 'Jarque–Bera tidak menunjukkan bukti penyimpangan dari normalitas; ini bukan bukti bahwa distribusi pasti normal.',
  };
}

function polynomial(coefficients: number[], x: number): number {
  let value = coefficients[coefficients.length - 1];
  for (let i = coefficients.length - 2; i >= 0; i--) value = value * x + coefficients[i];
  return value;
}

/**
 * Shapiro–Wilk test using Royston's AS R94 coefficient and p-value approximations.
 * The W statistic is computed from Blom normal scores and normalized Royston weights.
 */
export function shapiroWilkTest(xs: number[]): TestResult {
  const n = xs.length;
  const name = 'Shapiro–Wilk (normalitas)';
  if (n < 8 || n > 5000 || xs.some((value) => !Number.isFinite(value))) {
    return { name, statistic: NaN, statisticLabel: 'W', df: String(n), dfLabel: 'n', p: NaN, effect: null, note: 'Shapiro–Wilk pada StatLab memerlukan 8–5.000 observasi numerik valid dan berhingga.' };
  }
  const sorted = [...xs].sort((a, b) => a - b);
  if (sorted[0] === sorted[n - 1]) return { name, statistic: 1, statisticLabel: 'W', df: String(n), dfLabel: 'n', p: 1, effect: null, note: 'Semua nilai identik (varians nol); W ditampilkan sebagai 1, tetapi uji normalitas tidak informatif untuk data konstan.' };

  const c1 = [0, 0.221157, -0.147981, -2.07119, 4.434685, -2.706056];
  const c2 = [0, 0.042981, -0.293762, -1.752461, 5.682633, -3.582633];
  const c3 = [0.544, -0.39978, 0.025054, -6.714e-4];
  const c4 = [1.3822, -0.77857, 0.062767, -0.0020322];
  const c5 = [-1.5861, -0.31082, -0.083751, 0.0038915];
  const c6 = [-0.4803, -0.082676, 0.0030302];
  const g = [-2.273, 0.459];
  const half = Math.floor(n / 2);
  const weights = Array.from({ length: half }, (_, index) => normalQuantile((index + 1 - 0.375) / (n + 0.25)));
  const sumSquares = 2 * weights.reduce((sum, weight) => sum + weight * weight, 0);
  const rootSum = Math.sqrt(sumSquares);
  const rsn = 1 / Math.sqrt(n);
  const first = polynomial(c1, rsn) - weights[0] / rootSum;
  let factor: number;
  let start: number;
  weights[0] = first;
  if (n > 5) {
    const second = -weights[1] / rootSum + polynomial(c2, rsn);
    factor = Math.sqrt((sumSquares - 2 * (normalQuantile(0.625 / (n + 0.25)) ** 2) - 2 * (normalQuantile(1.625 / (n + 0.25)) ** 2)) / (1 - 2 * first ** 2 - 2 * second ** 2));
    weights[1] = second;
    start = 2;
  } else {
    const firstRaw = normalQuantile(0.625 / (n + 0.25));
    factor = Math.sqrt((sumSquares - 2 * firstRaw ** 2) / (1 - 2 * first ** 2));
    start = 1;
  }
  for (let i = start; i < half; i++) weights[i] /= -factor;

  // Scale the sample before centering to reduce overflow for very large/small magnitudes.
  const magnitude = Math.max(...sorted.map((value) => Math.abs(value)));
  const scaled = sorted.map((value) => value / magnitude);
  const sampleMean = mean(scaled);
  const denominator = scaled.reduce((sum, value) => sum + (value - sampleMean) ** 2, 0);
  const numerator = weights.reduce((sum, weight, index) => sum + weight * (scaled[n - 1 - index] - scaled[index]), 0);
  const W = Math.max(0, Math.min(1, (numerator * numerator) / denominator));
  const w1 = Math.max(1 - W, 1e-300);
  let transformed = Math.log(w1);
  let mu: number;
  let sigma: number;
  if (n <= 11) {
    const gamma = polynomial(g, n);
    if (transformed >= gamma) {
      return { name, statistic: W, statisticLabel: 'W', df: String(n), dfLabel: 'n', p: 1e-99, effect: null, note: 'Penyimpangan dari normalitas sangat kuat; nilai-p dibatasi pada 1×10⁻⁹⁹ untuk mencegah underflow.' };
    }
    transformed = -Math.log(gamma - transformed);
    mu = polynomial(c3, n);
    sigma = Math.exp(polynomial(c4, n));
  } else {
    const logN = Math.log(n);
    mu = polynomial(c5, logN);
    sigma = Math.exp(polynomial(c6, logN));
  }
  const z = (transformed - mu) / sigma;
  const p = Math.max(0, Math.min(1, normUpperTail(z))); 
  return {
    name,
    statistic: W,
    statisticLabel: 'W',
    df: String(n),
    dfLabel: 'n',
    p,
    effect: null,
    note: p < 0.05
      ? 'Uji Shapiro–Wilk menunjukkan bukti penyimpangan dari normalitas. Periksa Q–Q plot, pencilan, dan konteks analisis.'
      : 'Uji Shapiro–Wilk tidak menemukan bukti yang cukup untuk menolak normalitas. Ini bukan bukti bahwa data pasti normal; pertimbangkan Q–Q plot dan desain penelitian.',
  };
}

/** Backward-compatible entry point: normalityTest now uses Shapiro–Wilk. */
export function normalityTest(xs: number[]): TestResult {
  return shapiroWilkTest(xs);
}

export function durbinWatson(residuals: number[]): TestResult {
  requireFiniteSample(residuals, 'Residual Durbin–Watson', 2);
  let num = 0;
  let den = 0;
  for (let i = 0; i < residuals.length; i++) {
    den += residuals[i] ** 2;
    if (i > 0) num += (residuals[i] - residuals[i - 1]) ** 2;
  }
  if (den === 0) {
    return {
      name: 'Durbin-Watson (autokorelasi)', statistic: NaN, statisticLabel: 'DW',
      df: String(residuals.length), p: NaN, effect: null,
      note: 'Statistik tidak terdefinisi karena seluruh residual bernilai nol. Model cocok sempurna sehingga diagnostik autokorelasi tidak informatif.',
    };
  }
  const dw = num / den;
  const verdict = dw < 1.5 ? 'indikasi autokorelasi positif (heuristik)' : dw > 2.5 ? 'indikasi autokorelasi negatif (heuristik)' : 'tidak ada indikasi kuat menurut batas heuristik';
  return {
    name: 'Durbin-Watson (autokorelasi)',
    statistic: dw,
    statisticLabel: 'DW',
    df: String(residuals.length),
    p: NaN,
    effect: null,
    note: `Nilai mendekati 2 berarti bebas autokorelasi; hasil Anda menunjukkan ${verdict}.`,
  };
}

/** Breusch-Pagan: n·R² dari regresi e² terhadap prediktor, ~ chi²(k). */
export function breuschPagan(X: number[][], y: number[]): TestResult {
  if (X.length !== y.length || X.length === 0 || X[0].length === 0) throw new Error('Matriks prediktor dan outcome harus memiliki baris yang sama serta minimal satu prediktor.');
  if (X.some((row) => row.length !== X[0].length)) throw new Error('Jumlah kolom prediktor harus konsisten.');
  requireFiniteSample(y, 'Outcome Breusch–Pagan', X[0].length + 2);
  X.forEach((row, index) => requireFiniteSample(row, `Prediktor baris ${index + 1}`, X[0].length));
  const base = olsDesign(X, y);
  const n = y.length;
  const k = X[0].length;
  const name = 'Breusch-Pagan (heteroskedastisitas)';
  if (base.sse <= Number.EPSILON * Math.max(base.sst, Number.MIN_VALUE) * n) {
    return { name, statistic: NaN, statisticLabel: 'LM', df: String(k), p: NaN, effect: null, note: 'Uji tidak informatif karena model awal memiliki residual nol atau nyaris nol (kecocokan sempurna). Estimasi varians residual tidak tersedia.' };
  }
  const e2 = base.resid.map((r) => r * r);
  const aux = olsDesign(X, e2);
  if (aux.sst <= Number.EPSILON * Math.max(mean(e2) ** 2 * n, Number.MIN_VALUE)) {
    return { name, statistic: NaN, statisticLabel: 'LM', df: String(k), p: NaN, effect: null, note: 'Uji tidak informatif karena kuadrat residual hampir konstan; tidak ada variasi yang cukup untuk regresi bantu.' };
  }
  const rSquared = Math.max(0, Math.min(1, 1 - aux.sse / aux.sst));
  const stat = n * rSquared;
  const p = chiSquareP(stat, k);
  return {
    name,
    statistic: stat,
    statisticLabel: 'LM',
    df: String(k),
    p,
    effect: null,
    note: p < 0.05 ? 'Terdapat bukti heteroskedastisitas menurut uji Breusch–Pagan; pertimbangkan standard error robust dan tinjau spesifikasi model.' : 'Uji tidak menemukan bukti heteroskedastisitas yang cukup. Ini bukan bukti bahwa varians residual pasti konstan.',
  };
}

// ---------- reliabilitas & validitas ----------

export function cronbachAlpha(items: number[][]): { alpha: number; perItem: { index: number; corrected: number; alphaIfDeleted: number }[]; n: number; k: number } {
  if (items.length < 2) throw new Error('Cronbach alpha membutuhkan minimal dua butir.');
  const k = items.length;
  const n = items[0].length;
  if (items.some((item) => item.length !== n)) throw new Error('Seluruh butir harus berasal dari responden yang sama dan memiliki jumlah observasi yang sama.');
  if (n < 2) throw new Error('Cronbach alpha membutuhkan minimal dua responden lengkap.');
  items.forEach((item, index) => requireFiniteSample(item, `Butir ${index + 1}`, 2));
  const itemVar = items.map((col) => variance(col));
  const total = Array.from({ length: n }, (_, i) => items.reduce((s, col) => s + col[i], 0));
  const totalVar = variance(total);
  if (totalVar === 0) throw new Error('Cronbach alpha tidak dapat dihitung karena skor total tidak memiliki variasi.');
  const alpha = (k / (k - 1)) * (1 - itemVar.reduce((a, b) => a + b, 0) / totalVar);
  const perItem = items.map((col, index) => {
    const rest = total.map((t, i) => t - col[i]);
    const corrected = pearsonSafe(col, rest);
    const restVar = variance(rest);
    const alphaIfDeleted = k <= 2 || restVar === 0
      ? NaN
      : ((k - 1) / (k - 2)) * (1 - (itemVar.reduce((a, b) => a + b, 0) - itemVar[index]) / restVar);
    return { index, corrected, alphaIfDeleted };
  });
  return { alpha, perItem, n, k };
}

function pearsonSafe(x: number[], y: number[]): number {
  const sx = sd(x);
  const sy = sd(y);
  if (sx === 0 || sy === 0) return NaN;
  const mx = mean(x);
  const my = mean(y);
  return x.reduce((a, v, i) => a + (v - mx) * (y[i] - my), 0) / ((x.length - 1) * sx * sy);
}

export interface ValidityItem {
  index: number;
  r: number;
  p: number;
  valid: boolean;
}

export function itemValidity(items: number[][]): ValidityItem[] {
  if (items.length < 2) throw new Error('Korelasi butir-total membutuhkan minimal dua butir.');
  const n = items[0].length;
  if (items.some((item) => item.length !== n)) throw new Error('Seluruh butir harus memiliki responden yang sama.');
  if (n < 3) throw new Error('Korelasi butir-total membutuhkan minimal tiga responden lengkap.');
  const rc = criticalR(n);
  return items.map((col, index) => {
    // Corrected item-total: item yang diuji dikeluarkan dari skor total pembanding.
    const rest = Array.from({ length: n }, (_, row) => items.reduce((sum, item, itemIndex) => sum + (itemIndex === index ? 0 : item[row]), 0));
    try {
      const { r, p } = pearson(col, rest);
      // Korelasi positif diperlukan setelah penskoran butir diseragamkan; korelasi
      // negatif biasanya menandakan butir terbalik belum di-reverse-code atau tidak searah konstruk.
      return { index, r, p, valid: Number.isFinite(r) && r >= rc && p < 0.05 };
    } catch {
      return { index, r: NaN, p: NaN, valid: false };
    }
  });
}

/** r kritis Pearson dua arah pada α tertentu. */
export function criticalR(n: number, alpha = 0.05): number {
  if (!Number.isInteger(n) || n < 3) throw new Error('r kritis membutuhkan minimal 3 observasi.');
  if (!(alpha > 0 && alpha < 1)) throw new Error('Alpha harus berada di antara 0 dan 1.');
  let lo = 0;
  let hi = 10;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (2 * tUpperProb(mid, n - 2) > alpha) lo = mid;
    else hi = mid;
  }
  const t = (lo + hi) / 2;
  return t / Math.sqrt(t * t + n - 2);
}
