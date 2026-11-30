// Perhitungan tambahan untuk "Contoh praktik" pada menu Pilih Metode Analisis.
//
// Berkas ini SENGAJA terpisah dari `@/lib/stats` (yang dipakai StatLab) supaya menu lain tidak berubah.
// Fungsi yang sudah ada di `@/lib/stats` (Welch, Mann–Whitney, ANOVA, chi-kuadrat, Fisher, korelasi,
// regresi, dst.) dipakai ulang apa adanya; di sini hanya metode yang belum tersedia di StatLab.
// Semua fungsi murni dan divalidasi terhadap scipy/statsmodels pada `templateStats.test.ts`.

import { betainc, chiSquareP, mean, normCdf, normalQuantile, tCritical, tTwoSidedP, variance, sd } from '../../lib/stats';

export interface Interval { lower: number; upper: number; level: number }

function finite(xs: number[], label: string, min = 2): void {
  if (xs.length < min) throw new Error(`${label} membutuhkan minimal ${min} observasi valid.`);
  if (xs.some((value) => !Number.isFinite(value))) throw new Error(`${label} harus berisi angka yang valid.`);
}

/** Ekor atas distribusi F melalui identitas beta komplemen (stabil untuk F besar). */
export function fUpper(f: number, df1: number, df2: number): number {
  if (!(df1 > 0) || !(df2 > 0) || Number.isNaN(f) || f < 0) return NaN;
  if (f === Infinity) return 0;
  return betainc(df2 / 2, df1 / 2, df2 / (df1 * f + df2));
}

function lgamma(x: number): number {
  // Lanczos (g=7, n=9)
  const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x);
  const y = x - 1;
  let a = c[0];
  const t = y + 7.5;
  for (let i = 1; i < 9; i++) a += c[i] / (y + i);
  return 0.5 * Math.log(2 * Math.PI) + (y + 0.5) * Math.log(t) - t + Math.log(a);
}

function logChoose(n: number, k: number): number {
  return lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1);
}

function binomPmf(k: number, n: number, p: number): number {
  if (p <= 0) return k === 0 ? 1 : 0;
  if (p >= 1) return k === n ? 1 : 0;
  return Math.exp(logChoose(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

// ---------------------------------------------------------------------------------------------
// Uji t satu sampel
// ---------------------------------------------------------------------------------------------
export interface OneSampleT { n: number; mean: number; sd: number; mu: number; t: number; df: number; p: number; ci: Interval; dz: number }

export function oneSampleT(x: number[], mu: number): OneSampleT {
  finite(x, 'Uji t satu sampel');
  if (!Number.isFinite(mu)) throw new Error('Nilai acuan harus berupa angka.');
  const n = x.length;
  const m = mean(x);
  const s = sd(x);
  if (s === 0) throw new Error('Uji t tidak dapat dihitung karena seluruh nilai sama (tidak ada variasi).');
  const se = s / Math.sqrt(n);
  const t = (m - mu) / se;
  const df = n - 1;
  const crit = tCritical(0.05, df);
  return { n, mean: m, sd: s, mu, t, df, p: tTwoSidedP(t, df), ci: { lower: m - crit * se, upper: m + crit * se, level: 0.95 }, dz: (m - mu) / s };
}

// ---------------------------------------------------------------------------------------------
// Welch ANOVA (Welch, 1951)
// ---------------------------------------------------------------------------------------------
export interface WelchAnova { k: number; F: number; df1: number; df2: number; p: number; omegaSq: number; groups: { n: number; mean: number; sd: number }[] }

export function welchAnova(groups: number[][]): WelchAnova {
  if (groups.length < 2) throw new Error('Welch ANOVA membutuhkan minimal dua kelompok.');
  groups.forEach((g, i) => finite(g, `Kelompok ${i + 1}`));
  const k = groups.length;
  const n = groups.map((g) => g.length);
  const m = groups.map((g) => mean(g));
  const v = groups.map((g) => variance(g));
  if (v.some((value) => value === 0)) throw new Error('Welch ANOVA tidak dapat dihitung karena ada kelompok tanpa variasi (varians = 0).');
  const w = v.map((value, i) => n[i] / value);
  const W = w.reduce((a, b) => a + b, 0);
  const mw = w.reduce((a, wi, i) => a + wi * m[i], 0) / W;
  const A = w.reduce((a, wi, i) => a + wi * (m[i] - mw) ** 2, 0) / (k - 1);
  const lambda = w.reduce((a, wi, i) => a + (1 - wi / W) ** 2 / (n[i] - 1), 0);
  const B = 1 + (2 * (k - 2) / (k * k - 1)) * lambda;
  const F = A / B;
  const df1 = k - 1;
  const df2 = (k * k - 1) / (3 * lambda);
  // ω² (perkiraan ukuran efek) dari F Welch: (df1(F−1)) / (df1(F−1) + N)
  const N = n.reduce((a, b) => a + b, 0);
  const omegaSq = Math.max(0, (df1 * (F - 1)) / (df1 * (F - 1) + N));
  return { k, F, df1, df2, p: fUpper(F, df1, df2), omegaSq, groups: groups.map((g, i) => ({ n: n[i], mean: m[i], sd: Math.sqrt(v[i]) })) };
}

// ---------------------------------------------------------------------------------------------
// Uji Friedman (tie-corrected) dan Kendall's W
// ---------------------------------------------------------------------------------------------
export interface Friedman { n: number; k: number; chi2: number; df: number; p: number; kendallW: number; meanRanks: number[] }

function rankRow(row: number[]): number[] {
  const idx = row.map((v, i) => [v, i] as [number, number]).sort((a, b) => a[0] - b[0]);
  const out = new Array<number>(row.length);
  let i = 0;
  while (i < idx.length) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
    const avg = (i + j) / 2 + 1;
    for (let q = i; q <= j; q++) out[idx[q][1]] = avg;
    i = j + 1;
  }
  return out;
}

/** `matrix`: baris = subjek, kolom = kondisi. */
export function friedmanTest(matrix: number[][]): Friedman {
  const n = matrix.length;
  const k = matrix[0]?.length ?? 0;
  if (n < 2 || k < 3) throw new Error('Uji Friedman membutuhkan minimal 2 subjek dan 3 kondisi.');
  if (matrix.some((row) => row.length !== k || row.some((v) => !Number.isFinite(v)))) throw new Error('Setiap subjek harus memiliki nilai valid pada semua kondisi.');
  const ranked = matrix.map(rankRow);
  const R = Array.from({ length: k }, (_, j) => ranked.reduce((a, row) => a + row[j], 0));
  let tieSum = 0;
  for (const row of matrix) {
    const counts = new Map<number, number>();
    for (const v of row) counts.set(v, (counts.get(v) ?? 0) + 1);
    for (const c of counts.values()) tieSum += c ** 3 - c;
  }
  const denom = 1 - tieSum / (n * k * (k * k - 1));
  if (denom <= 0) throw new Error('Semua nilai dalam setiap subjek identik; uji Friedman tidak informatif.');
  const stat = ((12 / (n * k * (k + 1))) * R.reduce((a, r) => a + r * r, 0) - 3 * n * (k + 1)) / denom;
  const df = k - 1;
  return { n, k, chi2: stat, df, p: chiSquareP(stat, df), kendallW: stat / (n * (k - 1)), meanRanks: R.map((r) => r / n) };
}

// ---------------------------------------------------------------------------------------------
// Cochran Q
// ---------------------------------------------------------------------------------------------
export interface CochranQ { n: number; k: number; q: number; df: number; p: number; proportions: number[] }

export function cochranQ(matrix: number[][]): CochranQ {
  const n = matrix.length;
  const k = matrix[0]?.length ?? 0;
  if (n < 2 || k < 3) throw new Error('Cochran Q membutuhkan minimal 2 subjek dan 3 kondisi.');
  if (matrix.some((row) => row.length !== k || row.some((v) => v !== 0 && v !== 1))) throw new Error('Cochran Q hanya menerima data biner (0/1) pada semua kondisi.');
  const colSums = Array.from({ length: k }, (_, j) => matrix.reduce((a, row) => a + row[j], 0));
  const rowSums = matrix.map((row) => row.reduce((a, b) => a + b, 0));
  const T = colSums.reduce((a, b) => a + b, 0);
  const denom = k * T - rowSums.reduce((a, r) => a + r * r, 0);
  if (denom === 0) throw new Error('Cochran Q tidak informatif: setiap subjek memberikan jawaban sama di semua kondisi.');
  const q = ((k - 1) * (k * colSums.reduce((a, c) => a + c * c, 0) - T * T)) / denom;
  return { n, k, q, df: k - 1, p: chiSquareP(q, k - 1), proportions: colSums.map((c) => c / n) };
}

// ---------------------------------------------------------------------------------------------
// McNemar
// ---------------------------------------------------------------------------------------------
export interface McNemar { b: number; c: number; discordant: number; exactP: number; chi2: number | null; chi2P: number | null; oddsRatio: number }

/** b = (ya → tidak), c = (tidak → ya) atau sebaliknya; uji bersifat simetris. */
export function mcnemar(b: number, c: number): McNemar {
  if (![b, c].every((v) => Number.isInteger(v) && v >= 0)) throw new Error('Frekuensi sel discordant harus bilangan bulat tidak negatif.');
  const n = b + c;
  if (n === 0) throw new Error('Tidak ada pasangan yang berubah (discordant); McNemar tidak dapat dihitung.');
  const kmin = Math.min(b, c);
  let tail = 0;
  for (let i = 0; i <= kmin; i++) tail += binomPmf(i, n, 0.5);
  const exactP = Math.min(1, 2 * tail);
  const chi2 = (Math.abs(b - c) - 1) ** 2 / n;
  return { b, c, discordant: n, exactP, chi2, chi2P: chiSquareP(chi2, 1), oddsRatio: c === 0 ? Infinity : b / c };
}

// ---------------------------------------------------------------------------------------------
// Uji binomial eksak + CI Clopper–Pearson
// ---------------------------------------------------------------------------------------------
export interface BinomialTest { k: number; n: number; p0: number; phat: number; p: number; ci: Interval }

function betaQuantile(a: number, b: number, q: number): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (betainc(a, b, mid) < q) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

export function binomialTest(k: number, n: number, p0: number): BinomialTest {
  if (!Number.isInteger(k) || !Number.isInteger(n) || k < 0 || n < 1 || k > n) throw new Error('Jumlah kejadian dan jumlah percobaan tidak valid.');
  if (!(p0 > 0 && p0 < 1)) throw new Error('Proporsi acuan harus berada di antara 0 dan 1.');
  const observed = binomPmf(k, n, p0);
  let p = 0;
  for (let i = 0; i <= n; i++) {
    const pmf = binomPmf(i, n, p0);
    if (pmf <= observed * (1 + 1e-7)) p += pmf; // aturan yang sama dengan binom.test di R
  }
  const alpha = 0.05;
  const lower = k === 0 ? 0 : betaQuantile(k, n - k + 1, alpha / 2);
  const upper = k === n ? 1 : betaQuantile(k + 1, n - k, 1 - alpha / 2);
  return { k, n, p0, phat: k / n, p: Math.min(1, p), ci: { lower, upper, level: 0.95 } };
}

// ---------------------------------------------------------------------------------------------
// Kendall τ-b
// ---------------------------------------------------------------------------------------------
export interface KendallResult { n: number; tau: number; z: number; p: number; method: 'eksak' | 'asimtotik' }

function tieTerms(values: number[]): { t1: number; t2: number; t3: number } {
  const counts = new Map<number, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  let t1 = 0; let t2 = 0; let t3 = 0;
  for (const t of counts.values()) { t1 += t * (t - 1) / 2; t2 += t * (t - 1) * (2 * t + 5); t3 += t * (t - 1) * (t - 2); }
  return { t1, t2, t3 };
}

export function kendallTauB(x: number[], y: number[]): KendallResult {
  if (x.length !== y.length) throw new Error('Kedua variabel harus memiliki jumlah observasi yang sama.');
  finite(x, 'Kendall τ (X)', 3);
  finite(y, 'Kendall τ (Y)', 3);
  const n = x.length;
  let concordant = 0;
  let discordant = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const s = Math.sign(x[i] - x[j]) * Math.sign(y[i] - y[j]);
      if (s > 0) concordant++; else if (s < 0) discordant++;
    }
  }
  const n0 = n * (n - 1) / 2;
  const tx = tieTerms(x);
  const ty = tieTerms(y);
  const denom = Math.sqrt((n0 - tx.t1) * (n0 - ty.t1));
  if (denom === 0) throw new Error('Kendall τ tidak dapat dihitung karena salah satu variabel tidak memiliki variasi.');
  const S = concordant - discordant;
  const tau = S / denom;
  const hasTies = tx.t1 > 0 || ty.t1 > 0;
  if (!hasTies && n <= 33) {
    // Distribusi eksak jumlah inversi (bilangan Mahonian) → p dua arah.
    let dist = [1];
    for (let m = 2; m <= n; m++) {
      const next = new Array<number>(dist.length + m - 1).fill(0);
      for (let a = 0; a < dist.length; a++) for (let add = 0; add < m; add++) next[a + add] += dist[a];
      dist = next;
    }
    const total = dist.reduce((a, b) => a + b, 0);
    const inversions = discordant;
    const lowTail = dist.slice(0, inversions + 1).reduce((a, b) => a + b, 0) / total;
    const highTail = dist.slice(inversions).reduce((a, b) => a + b, 0) / total;
    return { n, tau, z: NaN, p: Math.min(1, 2 * Math.min(lowTail, highTail)), method: 'eksak' };
  }
  const v0 = n * (n - 1) * (2 * n + 5);
  const variance = (v0 - tx.t2 - ty.t2) / 18
    + (2 * tx.t1 * 2 * ty.t1) / (2 * n * (n - 1))
    + (tx.t3 * ty.t3) / (9 * n * (n - 1) * (n - 2));
  const z = S / Math.sqrt(variance);
  return { n, tau, z, p: Math.min(1, 2 * (1 - normCdf(Math.abs(z)))), method: 'asimtotik' };
}

// ---------------------------------------------------------------------------------------------
// ANOVA pengukuran berulang satu faktor (dengan koreksi Greenhouse–Geisser)
// ---------------------------------------------------------------------------------------------
export interface RmAnova {
  n: number; k: number; F: number; df1: number; df2: number; p: number;
  epsilonGG: number; pGG: number; partialEta2: number; generalizedEta2: number; means: number[];
}

export function anovaRepeatedMeasures(matrix: number[][]): RmAnova {
  const n = matrix.length;
  const k = matrix[0]?.length ?? 0;
  if (n < 3 || k < 3) throw new Error('ANOVA pengukuran berulang membutuhkan minimal 3 subjek dan 3 kondisi.');
  if (matrix.some((row) => row.length !== k || row.some((v) => !Number.isFinite(v)))) throw new Error('Setiap subjek harus memiliki nilai valid pada semua kondisi.');
  const grand = matrix.flat().reduce((a, b) => a + b, 0) / (n * k);
  const subjMeans = matrix.map((row) => mean(row));
  const condMeans = Array.from({ length: k }, (_, j) => mean(matrix.map((row) => row[j])));
  const sst = matrix.flat().reduce((a, v) => a + (v - grand) ** 2, 0);
  const sss = k * subjMeans.reduce((a, m) => a + (m - grand) ** 2, 0);
  const ssc = n * condMeans.reduce((a, m) => a + (m - grand) ** 2, 0);
  const sse = sst - sss - ssc;
  if (sse <= 1e-12 * Math.max(1, sst)) throw new Error('Galat residual bernilai nol; ANOVA pengukuran berulang tidak dapat dihitung.');
  const df1 = k - 1;
  const df2 = (n - 1) * (k - 1);
  const F = (ssc / df1) / (sse / df2);
  // Greenhouse–Geisser epsilon dari matriks kovarians antar-kondisi yang dipusatkan ganda.
  const cov: number[][] = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += (matrix[i][a] - condMeans[a]) * (matrix[i][b] - condMeans[b]);
    cov[a][b] = s / (n - 1);
  }
  const rowM = cov.map((row) => mean(row));
  const colM = Array.from({ length: k }, (_, b) => mean(cov.map((row) => row[b])));
  const allM = mean(cov.flat());
  const centered = cov.map((row, a) => row.map((v, b) => v - rowM[a] - colM[b] + allM));
  const trace = centered.reduce((acc, row, i) => acc + row[i], 0);
  const trace2 = centered.flat().reduce((a, v) => a + v * v, 0);
  const epsilonGG = Math.min(1, Math.max(1 / (k - 1), (trace * trace) / ((k - 1) * trace2)));
  return {
    n, k, F, df1, df2, p: fUpper(F, df1, df2), epsilonGG,
    pGG: fUpper(F, epsilonGG * df1, epsilonGG * df2),
    partialEta2: ssc / (ssc + sse), generalizedEta2: ssc / (ssc + sss + sse), means: condMeans,
  };
}

// ---------------------------------------------------------------------------------------------
// GLM (IRLS): regresi logistik biner dan Poisson
// ---------------------------------------------------------------------------------------------
type Mat = number[][];

function solveSym(A: Mat, b: number[]): { x: number[]; inv: Mat } {
  const n = A.length;
  const M = A.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    if (Math.abs(M[pivot][col]) < 1e-12) throw new Error('Matriks prediktor singular: ada prediktor yang saling bergantung penuh (multikolinearitas sempurna) atau tidak bervariasi.');
    [M[col], M[pivot]] = [M[pivot], M[col]];
    const d = M[col][col];
    for (let c = 0; c < 2 * n; c++) M[col][c] /= d;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = M[r][col];
      if (f !== 0) for (let c = 0; c < 2 * n; c++) M[r][c] -= f * M[col][c];
    }
  }
  const inv = M.map((row) => row.slice(n));
  const x = inv.map((row) => row.reduce((a, v, j) => a + v * b[j], 0));
  return { x, inv };
}

export interface GlmCoef { name: string; coef: number; se: number; z: number; p: number; exp: number; expCi: Interval }
export interface GlmFit {
  family: 'binomial' | 'poisson'; n: number; coefficients: GlmCoef[]; logLik: number; nullLogLik: number; deviance: number; nullDeviance: number;
  lrChi2: number; lrDf: number; lrP: number; pseudoR2: number; iterations: number; converged: boolean; dispersion: number; warnings: string[];
  accuracy?: number; events?: number;
}

function glm(family: 'binomial' | 'poisson', X: Mat, y: number[], names: string[]): GlmFit {
  const n = y.length;
  const k = X[0].length;
  if (X.length !== n) throw new Error('Jumlah baris prediktor dan outcome harus sama.');
  if (n < k + 3) throw new Error(`Data terlalu sedikit untuk ${k} prediktor (minimal ${k + 3} baris lengkap).`);
  const A: Mat = X.map((row) => [1, ...row]);
  const p = k + 1;
  const link = (eta: number) => (family === 'binomial' ? 1 / (1 + Math.exp(-eta)) : Math.exp(eta));
  const variance = (mu: number) => (family === 'binomial' ? mu * (1 - mu) : mu);
  const warnings: string[] = [];
  const ll = (mu: number[]) => (family === 'binomial'
    ? y.reduce((a, yi, i) => a + (yi === 1 ? Math.log(Math.max(mu[i], 1e-300)) : Math.log(Math.max(1 - mu[i], 1e-300))), 0)
    : y.reduce((a, yi, i) => a + yi * Math.log(Math.max(mu[i], 1e-300)) - mu[i] - lgamma(yi + 1), 0));
  const my = mean(y);
  let beta = new Array<number>(p).fill(0);
  beta[0] = family === 'binomial' ? Math.log(my / (1 - my)) : Math.log(my);
  let converged = false;
  let iterations = 0;
  let inv: Mat = [];
  let mu = y.map(() => my);
  for (let it = 1; it <= 100; it++) {
    iterations = it;
    const eta = A.map((row) => row.reduce((a, v, j) => a + v * beta[j], 0));
    mu = eta.map((e) => link(Math.max(-30, Math.min(30, e))));
    const w = mu.map((m) => Math.max(variance(m), 1e-10));
    const z = eta.map((e, i) => e + (y[i] - mu[i]) / w[i]);
    const XtWX: Mat = Array.from({ length: p }, () => new Array<number>(p).fill(0));
    const XtWz = new Array<number>(p).fill(0);
    for (let i = 0; i < n; i++) for (let a = 0; a < p; a++) {
      XtWz[a] += A[i][a] * w[i] * z[i];
      for (let b = 0; b < p; b++) XtWX[a][b] += A[i][a] * w[i] * A[i][b];
    }
    const solved = solveSym(XtWX, XtWz);
    const delta = Math.max(...solved.x.map((v, j) => Math.abs(v - beta[j])));
    beta = solved.x;
    inv = solved.inv;
    if (delta < 1e-9) { converged = true; break; }
    if (beta.some((b) => Math.abs(b) > 25)) { warnings.push('Koefisien membesar tak terbatas: kemungkinan terjadi pemisahan sempurna (complete separation). Hasil tidak dapat dipercaya.'); break; }
  }
  if (!converged && warnings.length === 0) warnings.push('Algoritma tidak konvergen dalam 100 iterasi; hasil tidak dapat dipercaya.');
  const etaF = A.map((row) => row.reduce((a, v, j) => a + v * beta[j], 0));
  mu = etaF.map((e) => link(Math.max(-30, Math.min(30, e))));
  const logLik = ll(mu);
  const nullMu = y.map(() => my);
  const nullLogLik = ll(nullMu);
  // Deviance
  let deviance: number;
  if (family === 'binomial') deviance = -2 * logLik;
  else deviance = 2 * y.reduce((a, yi, i) => a + (yi > 0 ? yi * Math.log(yi / mu[i]) : 0) - (yi - mu[i]), 0);
  let nullDeviance: number;
  if (family === 'binomial') nullDeviance = -2 * nullLogLik;
  else nullDeviance = 2 * y.reduce((a, yi) => a + (yi > 0 ? yi * Math.log(yi / my) : 0) - (yi - my), 0);
  const crit = normalQuantile(0.975);
  const coefficients: GlmCoef[] = beta.map((b, j) => {
    const se = Math.sqrt(inv[j][j]);
    const z = b / se;
    return { name: j === 0 ? '(Intersep)' : names[j - 1], coef: b, se, z, p: Math.min(1, 2 * (1 - normCdf(Math.abs(z)))), exp: Math.exp(b), expCi: { lower: Math.exp(b - crit * se), upper: Math.exp(b + crit * se), level: 0.95 } };
  });
  const lrChi2 = Math.max(0, 2 * (logLik - nullLogLik));
  const pearson = y.reduce((a, yi, i) => a + (yi - mu[i]) ** 2 / Math.max(variance(mu[i]), 1e-10), 0);
  const fit: GlmFit = {
    family, n, coefficients, logLik, nullLogLik, deviance, nullDeviance, lrChi2, lrDf: k, lrP: chiSquareP(lrChi2, k),
    pseudoR2: nullLogLik === 0 ? 0 : 1 - logLik / nullLogLik, iterations, converged, dispersion: pearson / (n - p), warnings,
  };
  if (family === 'binomial') {
    fit.events = y.reduce((a, v) => a + v, 0);
    fit.accuracy = y.reduce((a, yi, i) => a + ((mu[i] >= 0.5 ? 1 : 0) === yi ? 1 : 0), 0) / n;
    const minority = Math.min(fit.events, n - fit.events);
    if (minority < 10 * k) fit.warnings.push(`Hanya ${minority} kejadian pada kategori outcome yang lebih jarang untuk ${k} prediktor (kaidah umum ≥ 10 per prediktor). Estimasi dapat tidak stabil.`);
  }
  return fit;
}

export function logisticRegression(X: Mat, y: number[], names: string[]): GlmFit {
  if (y.some((v) => v !== 0 && v !== 1)) throw new Error('Outcome regresi logistik harus berkode 0/1.');
  const events = y.reduce((a, b) => a + b, 0);
  if (events === 0 || events === y.length) throw new Error('Outcome tidak bervariasi (semua 0 atau semua 1).');
  return glm('binomial', X, y, names);
}

export function poissonRegression(X: Mat, y: number[], names: string[]): GlmFit {
  if (y.some((v) => !Number.isInteger(v) || v < 0)) throw new Error('Outcome Poisson harus bilangan bulat tidak negatif.');
  if (y.every((v) => v === 0)) throw new Error('Outcome tidak bervariasi (semua nol).');
  return glm('poisson', X, y, names);
}

// ---------------------------------------------------------------------------------------------
// Stuart–Maxwell (homogenitas marginal tabel r×r berpasangan)
// ---------------------------------------------------------------------------------------------
export interface StuartMaxwell { chi2: number; df: number; p: number }

export function stuartMaxwell(table: number[][]): StuartMaxwell {
  const r = table.length;
  if (r < 3 || table.some((row) => row.length !== r)) throw new Error('Stuart–Maxwell memerlukan tabel persegi dengan minimal 3 kategori.');
  const rowT = table.map((row) => row.reduce((a, b) => a + b, 0));
  const colT = table[0].map((_, j) => table.reduce((a, row) => a + row[j], 0));
  const k = r - 1;
  const d = Array.from({ length: k }, (_, i) => rowT[i] - colT[i]);
  const V: number[][] = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => (i === j ? rowT[i] + colT[i] - 2 * table[i][i] : -(table[i][j] + table[j][i]))));
  const { x } = solveSym(V, d);
  const chi2 = d.reduce((a, di, i) => a + di * x[i], 0);
  return { chi2, df: k, p: chiSquareP(chi2, k) };
}
