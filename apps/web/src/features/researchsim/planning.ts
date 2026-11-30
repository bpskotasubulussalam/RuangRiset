/**
 * Perencanaan ukuran sampel berbasis power untuk menu Rancang Penelitian.
 *
 * Semua fungsi murni (tanpa UI) agar dapat diuji. Perhitungan memakai
 * distribusi non-sentral yang dihitung dari fungsi beta/gamma tak-lengkap di
 * `lib/stats`, sehingga hasilnya sejalan dengan perangkat power standar
 * (mis. G*Power) untuk uji dua arah.
 *
 * Catatan metodologis yang perlu diingat pengguna:
 * - Ukuran sampel dihitung untuk ukuran efek yang DIANGGAP bermakna secara
 *   substantif, bukan efek yang "diharapkan signifikan".
 * - Hasilnya adalah sampel analitik (responden yang datanya lengkap).
 *   Koreksi nonrespons dan efek desain dilakukan terpisah oleh `inflateSample`.
 */
import { betainc, chiSquareP, normCdf, normalQuantile } from '../../lib/stats';

export type PlanKind =
  | 'proportion'
  | 'correlation'
  | 'spearman'
  | 'two-means'
  | 'paired'
  | 'anova'
  | 'regression'
  | 'chi-square';

export interface PlanInput {
  kind: PlanKind;
  /** Ukuran efek sesuai jenis: r, d, dz, f, f², w. Untuk 'proportion': margin galat (proporsi, mis. 0,05). */
  effect: number;
  alpha: number;
  power: number;
  /** Banyak kelompok (anova) atau banyak prediktor (regression). */
  k?: number;
  /** Derajat bebas uji chi-square: (baris − 1) × (kolom − 1). */
  df?: number;
  /** Populasi terbatas (hanya 'proportion'). */
  population?: number | null;
  /** Proporsi dugaan (hanya 'proportion'); 0,5 = paling konservatif. */
  proportion?: number;
}

export interface PlanResult {
  /** Ukuran sampel analitik (total kecuali dinyatakan lain pada `unit`). */
  n: number;
  /** Ukuran sampel per kelompok bila relevan. */
  perGroup: number | null;
  unit: string;
  label: string;
  /** Penjelasan singkat cara hitung untuk dicantumkan di rancangan. */
  basis: string;
}

export interface EffectBenchmark {
  symbol: string;
  small: number;
  medium: number;
  large: number;
}

/** Pedoman kasar Cohen (1988); gunakan nilai berbasis literatur/konteks bila ada. */
export const EFFECT_BENCHMARKS: Record<Exclude<PlanKind, 'proportion'>, EffectBenchmark> = {
  correlation: { symbol: 'r', small: 0.1, medium: 0.3, large: 0.5 },
  spearman: { symbol: 'ρ', small: 0.1, medium: 0.3, large: 0.5 },
  'two-means': { symbol: 'd', small: 0.2, medium: 0.5, large: 0.8 },
  paired: { symbol: 'dz', small: 0.2, medium: 0.5, large: 0.8 },
  anova: { symbol: 'f', small: 0.1, medium: 0.25, large: 0.4 },
  regression: { symbol: 'f²', small: 0.02, medium: 0.15, large: 0.35 },
  'chi-square': { symbol: 'w', small: 0.1, medium: 0.3, large: 0.5 },
};

const MAX_N = 100000;

function poissonWeights(halfLambda: number, tail = 1e-12): number[] {
  const weights: number[] = [];
  let w = Math.exp(-halfLambda);
  let cumulative = 0;
  for (let j = 0; j < 5000; j++) {
    weights.push(w);
    cumulative += w;
    if (cumulative > 1 - tail && j > halfLambda) break;
    w *= halfLambda / (j + 1);
  }
  return weights;
}

/** P(F ≤ f) untuk F sentral. */
function fCdf(f: number, df1: number, df2: number): number {
  const x = (df1 * f) / (df1 * f + df2);
  return betainc(df1 / 2, df2 / 2, x);
}

/** Nilai kritis F sentral pada peluang ekor atas alpha (bisection pada fungsi beta). */
function fCritical(alpha: number, df1: number, df2: number): number {
  let lo = 0;
  let hi = 1;
  while (fCdf(hi, df1, df2) < 1 - alpha && hi < 1e9) hi *= 2;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (fCdf(mid, df1, df2) < 1 - alpha) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Power uji F dengan parameter non-sentralitas lambda. */
export function noncentralFPower(alpha: number, df1: number, df2: number, lambda: number): number {
  if (df2 < 1) return 0;
  const crit = fCritical(alpha, df1, df2);
  const x = (df1 * crit) / (df1 * crit + df2);
  const weights = poissonWeights(lambda / 2);
  let cdf = 0;
  weights.forEach((w, j) => { cdf += w * betainc(df1 / 2 + j, df2 / 2, x); });
  return Math.min(1, Math.max(0, 1 - cdf));
}

function chiCritical(alpha: number, df: number): number {
  let lo = 0;
  let hi = Math.max(10, df * 4);
  while (chiSquareP(hi, df) > alpha && hi < 1e7) hi *= 2;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (chiSquareP(mid, df) > alpha) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Power uji chi-kuadrat dengan non-sentralitas lambda = w² × N. */
export function noncentralChiSquarePower(alpha: number, df: number, lambda: number): number {
  const crit = chiCritical(alpha, df);
  const weights = poissonWeights(lambda / 2);
  let cdf = 0;
  weights.forEach((w, j) => { cdf += w * (1 - chiSquareP(crit, df + 2 * j)); });
  return Math.min(1, Math.max(0, 1 - cdf));
}

function smallestN(powerAt: (n: number) => number, target: number, start: number): number | null {
  let lo = start;
  if (powerAt(lo) >= target) return lo;
  let hi = Math.max(lo * 2, lo + 1);
  while (powerAt(hi) < target) {
    hi *= 2;
    if (hi > MAX_N) return null;
  }
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (powerAt(mid) >= target) hi = mid; else lo = mid;
  }
  return hi;
}

export function validatePlanInput(input: PlanInput): string | null {
  const { kind, effect, alpha, power } = input;
  if (!Number.isFinite(alpha) || alpha <= 0 || alpha >= 0.5) return 'Taraf signifikansi harus di antara 0 dan 0,5.';
  if (kind === 'proportion') {
    if (!Number.isFinite(effect) || effect <= 0 || effect >= 0.5) return 'Margin galat harus di antara 0 dan 0,5 (mis. 0,05 untuk ±5 poin persen).';
    const p = input.proportion ?? 0.5;
    if (!Number.isFinite(p) || p <= 0 || p >= 1) return 'Proporsi dugaan harus di antara 0 dan 1.';
    return null;
  }
  if (!Number.isFinite(power) || power <= 0.5 || power >= 0.999) return 'Power sebaiknya di antara 0,5 dan 0,99 (umumnya 0,80).';
  if (!Number.isFinite(effect) || effect <= 0) return 'Ukuran efek harus lebih dari 0.';
  if ((kind === 'correlation' || kind === 'spearman') && effect >= 0.95) return 'Korelasi yang diharapkan harus berada di antara 0 dan 0,95.';
  if (kind === 'anova' && (!input.k || input.k < 3)) return 'ANOVA memerlukan sedikitnya 3 kelompok.';
  if (kind === 'regression' && (!input.k || input.k < 1)) return 'Regresi memerlukan sedikitnya 1 prediktor.';
  if (kind === 'chi-square' && (!input.df || input.df < 1)) return 'Derajat bebas chi-square minimal 1.';
  return null;
}

/** Power pada ukuran sampel analitik `n` (total, kecuali 'two-means' dan 'anova' = per kelompok). */
export function powerAt(input: PlanInput, n: number): number {
  const { kind, effect, alpha } = input;
  switch (kind) {
    case 'two-means': {
      const total = 2 * n;
      return noncentralFPower(alpha, 1, total - 2, (effect * effect * total) / 4);
    }
    case 'paired':
      return noncentralFPower(alpha, 1, n - 1, effect * effect * n);
    case 'anova': {
      const k = input.k ?? 3;
      const total = k * n;
      return noncentralFPower(alpha, k - 1, total - k, effect * effect * total);
    }
    case 'regression': {
      const k = input.k ?? 1;
      return noncentralFPower(alpha, k, n - k - 1, effect * n);
    }
    case 'chi-square':
      return noncentralChiSquarePower(alpha, input.df ?? 1, effect * effect * n);
    case 'correlation':
    case 'spearman': {
      if (n <= 3) return 0;
      const c = 0.5 * Math.log((1 + effect) / (1 - effect));
      const variance = (kind === 'spearman' ? 1 + (effect * effect) / 2 : 1) / (n - 3);
      const zCrit = normalQuantile(1 - alpha / 2);
      const shift = c / Math.sqrt(variance);
      const upper = 1 - normCdf(zCrit - shift);
      const lower = normCdf(-zCrit - shift);
      return upper + lower;
    }
    default:
      return NaN;
  }
}

/** Hitung ukuran sampel analitik minimum. Mengembalikan null bila input tidak valid. */
export function requiredSampleSize(input: PlanInput): PlanResult | null {
  if (validatePlanInput(input)) return null;
  const { kind, effect, alpha, power } = input;

  if (kind === 'proportion') {
    const z = normalQuantile(1 - alpha / 2);
    const p = input.proportion ?? 0.5;
    const n0 = (z * z * p * (1 - p)) / (effect * effect);
    const population = input.population ?? null;
    const adjusted = population ? n0 / (1 + (n0 - 1) / population) : n0;
    const n = Math.ceil(adjusted);
    return {
      n, perGroup: null, unit: 'responden',
      label: 'Estimasi proporsi (rumus Cochran)',
      basis: `Cochran: n₀ = z²·p(1−p)/e² dengan z = ${z.toFixed(2)}, p = ${p}, e = ${effect}${population ? `, lalu koreksi populasi terbatas untuk N = ${population}` : ''}.`,
    };
  }

  const params = `α = ${alpha}, power = ${power}`;
  if (kind === 'two-means') {
    const perGroup = smallestN((n) => powerAt(input, n), power, 2);
    return perGroup === null ? null : { n: perGroup * 2, perGroup, unit: 'total (2 kelompok sama besar)', label: 'Uji t dua kelompok independen', basis: `Power uji t dua arah dengan d = ${effect}, ${params}; kelompok sama besar.` };
  }
  if (kind === 'paired') {
    const n = smallestN((value) => powerAt(input, value), power, 3);
    return n === null ? null : { n, perGroup: null, unit: 'pasangan pengukuran', label: 'Uji t berpasangan', basis: `Power uji t berpasangan dua arah dengan dz = ${effect}, ${params}.` };
  }
  if (kind === 'anova') {
    const k = input.k ?? 3;
    const perGroup = smallestN((n) => powerAt(input, n), power, 2);
    return perGroup === null ? null : { n: perGroup * k, perGroup, unit: `total (${k} kelompok sama besar)`, label: 'ANOVA satu arah', basis: `Power uji F ANOVA ${k} kelompok dengan f = ${effect}, ${params}; kelompok sama besar.` };
  }
  if (kind === 'regression') {
    const k = input.k ?? 1;
    const n = smallestN((value) => powerAt(input, value), power, k + 3);
    return n === null ? null : { n, perGroup: null, unit: 'responden', label: `Regresi linear (${k} prediktor)`, basis: `Power uji F model keseluruhan dengan f² = ${effect}, ${k} prediktor, ${params}.` };
  }
  if (kind === 'chi-square') {
    const n = smallestN((value) => powerAt(input, value), power, 5);
    return n === null ? null : { n, perGroup: null, unit: 'responden', label: `Chi-square (db = ${input.df})`, basis: `Power uji chi-kuadrat dengan w = ${effect}, db = ${input.df}, ${params}.` };
  }
  // correlation / spearman
  const n = smallestN((value) => powerAt(input, value), power, 5);
  return n === null ? null : { n, perGroup: null, unit: 'responden', label: kind === 'spearman' ? 'Korelasi Spearman (aproksimasi Fisher-z, Bonett–Wright)' : 'Korelasi Pearson (transformasi Fisher-z)', basis: `Fisher-z dua arah dengan ${kind === 'spearman' ? 'ρ' : 'r'} = ${effect}, ${params}.` };
}

/**
 * Menyesuaikan sampel analitik menjadi sampel yang harus direkrut:
 *   n_rekrut = n_analitik × deff / (1 − nonrespons/atrisi)
 * deff = efek desain (1 untuk acak sederhana; > 1 untuk klaster).
 */
export function inflateSample(analytic: number, options: { nonresponse?: number; deff?: number } = {}): number {
  const nonresponse = Math.min(0.9, Math.max(0, options.nonresponse ?? 0));
  const deff = Math.max(1, options.deff ?? 1);
  return Math.ceil((analytic * deff) / (1 - nonresponse));
}

/** Efek desain klaster: deff = 1 + (m − 1) × ICC. */
export function clusterDesignEffect(clusterSize: number, icc: number): number {
  if (!Number.isFinite(clusterSize) || clusterSize < 1 || !Number.isFinite(icc) || icc < 0 || icc > 1) return NaN;
  return 1 + (clusterSize - 1) * icc;
}

/** Peta pilihan metode di Rancang Penelitian → jenis perhitungan power. */
export function planKindForTest(testId: string): Exclude<PlanKind, 'proportion'> | null {
  switch (testId) {
    case 'pearson': return 'correlation';
    case 'spearman': return 'spearman';
    case 'ttest':
    case 'mann_whitney': return 'two-means';
    case 'paired':
    case 'wilcoxon': return 'paired';
    case 'anova':
    case 'kruskal_wallis': return 'anova';
    case 'reg1':
    case 'regk': return 'regression';
    case 'chi2_independence':
    case 'fisher': return 'chi-square';
    default: return null;
  }
}
