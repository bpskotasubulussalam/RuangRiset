import { tCdf, tInv } from './dist';
import { mean, normalInv, ols, pearson } from './math';

/** Peringkat dengan rata-rata untuk nilai yang sama. */
export function ranks(xs: number[]): number[] {
  const order = xs.map((value, index) => ({ value, index })).sort((a, b) => a.value - b.value);
  const out = new Array<number>(xs.length);
  for (let i = 0; i < order.length; ) {
    let j = i;
    while (j + 1 < order.length && order[j + 1].value === order[i].value) j++;
    for (let k = i; k <= j; k++) out[order[k].index] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return out;
}

export function spearman(xs: number[], ys: number[]): number {
  return pearson(ranks(xs), ranks(ys));
}

/** Selang kepercayaan r (transformasi Fisher) dan nilai-p uji H0: ρ = 0. */
export function correlationInference(r: number, n: number, level = 0.95): { lo: number; hi: number; p: number } {
  const bounded = Math.max(-0.999999999, Math.min(0.999999999, r));
  const z = Math.atanh(bounded);
  const half = normalInv(1 - (1 - level) / 2) / Math.sqrt(n - 3);
  const t = bounded * Math.sqrt((n - 2) / (1 - bounded * bounded));
  return { lo: Math.tanh(z - half), hi: Math.tanh(z + half), p: 2 * (1 - tCdf(Math.abs(t), n - 2)) };
}

export function sumSquaredError(xs: number[], ys: number[], a: number, b: number): number {
  return xs.reduce((sum, x, i) => sum + (ys[i] - a - b * x) ** 2, 0);
}

/** Ukuran pelengkap regresi sederhana: JKG, galat baku residual, serta galat baku dan SK 95% kemiringan. */
export function regressionDetail(xs: number[], ys: number[]) {
  const n = xs.length;
  const { a, b, r2 } = ols(xs, ys);
  const sse = sumSquaredError(xs, ys, a, b);
  const mx = mean(xs);
  const sxx = xs.reduce((sum, x) => sum + (x - mx) ** 2, 0);
  const residualSe = Math.sqrt(sse / (n - 2));
  const slopeSe = sxx > 0 ? residualSe / Math.sqrt(sxx) : 0;
  const half = tInv(0.975, n - 2) * slopeSe;
  return { a, b, r2, sse, residualSe, slopeSe, slopeLo: b - half, slopeHi: b + half };
}
