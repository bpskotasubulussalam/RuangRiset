import { describe, expect, it } from 'vitest';
import {
  SIMS,
  ciSim,
  cltSim,
  correlationSim,
  corrFromPoints,
  generateCorrelated,
  histogram,
  mean,
  mulberry32,
  normalCdf,
  normalInv,
  normalPdf,
  normalSim,
  ols,
  pearson,
  pvalueSim,
  regressionSim,
  sd,
  simById,
} from './index';

describe('math', () => {
  it('normalCdf sesuai nilai tabel', () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 4);
    expect(normalCdf(1)).toBeCloseTo(0.8413, 3);
    expect(normalCdf(-1)).toBeCloseTo(0.1587, 3);
    expect(normalCdf(1.96)).toBeCloseTo(0.975, 3);
    expect(normalCdf(70, 50, 10)).toBeCloseTo(0.9772, 3);
  });

  it('normalInv adalah invers normalCdf', () => {
    expect(normalInv(0.975)).toBeCloseTo(1.96, 2);
    expect(normalInv(0.5)).toBeCloseTo(0, 6);
    for (const p of [0.01, 0.1, 0.5, 0.9, 0.99]) {
      expect(normalCdf(normalInv(p))).toBeCloseTo(p, 3);
    }
  });

  it('normalPdf puncak di mean', () => {
    expect(normalPdf(0)).toBeCloseTo(0.3989, 3);
    expect(normalPdf(5, 5, 2)).toBeCloseTo(0.1995, 3);
  });

  it('mulberry32 deterministik dan dalam [0,1)', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 100; i++) {
      const v = a();
      expect(v).toBe(b());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('pearson dan ols pada nilai yang diketahui', () => {
    const xs = [1, 2, 3, 4, 5];
    const ys = [2, 4, 5, 4, 5];
    expect(pearson(xs, ys)).toBeCloseTo(0.7746, 3);
    const fit = ols(xs, ys);
    expect(fit.b).toBeCloseTo(0.6, 6);
    expect(fit.a).toBeCloseTo(2.2, 6);
    expect(fit.r2).toBeCloseTo(0.6, 3);
  });

  it('pearson sempurna dan nol', () => {
    expect(pearson([1, 2, 3], [2, 4, 6])).toBeCloseTo(1, 6);
    expect(pearson([1, 2, 3], [6, 4, 2])).toBeCloseTo(-1, 6);
    expect(pearson([1, 1, 1], [1, 2, 3])).toBe(0);
  });

  it('mean dan sd sampel', () => {
    expect(mean([2, 4, 6])).toBe(4);
    expect(sd([2, 4, 6])).toBeCloseTo(2, 6);
    expect(sd([2, 4, 6], false)).toBeCloseTo(1.633, 2);
  });

  it('histogram menghitung semua nilai dalam domain', () => {
    const xs = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    const bins = histogram(xs, 5, [0, 10]);
    expect(bins).toHaveLength(5);
    expect(bins.reduce((a, b) => a + b.count, 0)).toBe(10);
  });
});

describe('registry', () => {
  it('berisi 9 simulasi dengan id unik', () => {
    expect(SIMS).toHaveLength(9);
    expect(new Set(SIMS.map((s) => s.id)).size).toBe(9);
    for (const s of SIMS) {
      expect(simById(s.id)).toBe(s);
      expect(s.checkpoints.length).toBeGreaterThanOrEqual(2);
      expect(s.params.length).toBeGreaterThanOrEqual(2);
      expect(s.misconceptions.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('semua simulasi deterministik untuk seed yang sama', () => {
    for (const s of SIMS) {
      const a = s.simulate(s.defaults, 123);
      const b = s.simulate(s.defaults, 123);
      expect(a).toEqual(b);
    }
  });

  it('setiap checkpoint punya tepat satu jawaban benar dan penjelasan', () => {
    for (const s of SIMS) {
      for (const c of s.checkpoints) {
        expect(c.options.filter((o) => o.correct)).toHaveLength(1);
        for (const o of c.options) expect(o.explain.length).toBeGreaterThan(10);
      }
    }
  });
});

describe('normalSim', () => {
  it('area ±1σ ≈ 68%', () => {
    const st = normalSim.simulate({ mu: 0, sigma: 1, a: -1, b: 1 }, 1);
    expect(st.area).toBeCloseTo(0.6827, 3);
  });

  it('area total ≈ 1 dan batas dibalik tetap benar', () => {
    const st = normalSim.simulate({ mu: 0, sigma: 1, a: -6, b: 6 }, 1);
    expect(st.area).toBeCloseTo(1, 3);
    const flipped = normalSim.simulate({ mu: 0, sigma: 1, a: 1, b: -1 }, 1);
    const ordered = normalSim.simulate({ mu: 0, sigma: 1, a: -1, b: 1 }, 1);
    expect(flipped.area).toBeCloseTo(ordered.area, 6);
  });
});

describe('cltSim', () => {
  it('sd rata-rata sampel ≈ σ/√n', () => {
    const st = cltSim.simulate({ shape: 'uniform', n: 30, draws: 1500 }, 7);
    const rel = Math.abs(st.sdOfMeans - st.theoreticalSd) / st.theoreticalSd;
    expect(rel).toBeLessThan(0.08);
    expect(st.meanOfMeans).toBeCloseTo(st.popMean, 0);
  });

  it('n besar membuat sebaran lebih rapat', () => {
    const small = cltSim.simulate({ shape: 'exponential', n: 4, draws: 800 }, 9);
    const big = cltSim.simulate({ shape: 'exponential', n: 40, draws: 800 }, 9);
    expect(big.sdOfMeans).toBeLessThan(small.sdOfMeans);
  });
});

describe('correlationSim', () => {
  it('korelasi mendekati target', () => {
    for (const target of [-0.8, 0, 0.8]) {
      const pts = generateCorrelated(target, 300, 5);
      expect(Math.abs(corrFromPoints(pts) - target)).toBeLessThan(0.12);
    }
  });

  it('simulate menghasilkan r sesuai titik', () => {
    const st = correlationSim.simulate({ targetR: 0.7, n: 120 }, 3);
    expect(st.r).toBeCloseTo(corrFromPoints(st.points), 6);
    expect(st.points).toHaveLength(120);
  });
});

describe('regressionSim', () => {
  it('OLS memulihkan slope dengan noise kecil', () => {
    const st = regressionSim.simulate({ slope: 1.2, noise: 0.2, n: 200 }, 11);
    expect(Math.abs(st.b - 1.2)).toBeLessThan(0.15);
    expect(st.r2).toBeGreaterThan(0.85);
  });
});

describe('pvalueSim', () => {
  it('z=1.96 dua ekor → p ≈ 0.05', () => {
    const st = pvalueSim.simulate({ z: 1.96, alpha: 0.05, tails: 2 }, 1);
    expect(st.p).toBeCloseTo(0.05, 3);
  });

  it('z=0 → p=1, tidak menolak', () => {
    const st = pvalueSim.simulate({ z: 0, alpha: 0.05, tails: 2 }, 1);
    expect(st.p).toBeCloseTo(1, 6);
    expect(st.reject).toBe(false);
  });

  it('satu ekor kanan z=1.645 → p ≈ 0.05', () => {
    const st = pvalueSim.simulate({ z: 1.645, alpha: 0.05, tails: 1 }, 1);
    expect(st.p).toBeCloseTo(0.05, 3);
  });

  it('keputusan reject konsisten dengan p < alpha', () => {
    const st = pvalueSim.simulate({ z: 2.5, alpha: 0.05, tails: 2 }, 1);
    expect(st.p).toBeLessThan(0.05);
    expect(st.reject).toBe(true);
    expect(st.shades).toHaveLength(2);
  });
});

describe('ciSim', () => {
  it('tingkat tangkap ≈ tingkat kepercayaan', () => {
    const st = ciSim.simulate({ sigma: 10, n: 25, level: 0.95, draws: 600 }, 21);
    expect(Math.abs(st.captureRate - 0.95)).toBeLessThan(0.04);
  });

  it('n lebih besar → interval lebih sempit', () => {
    const small = ciSim.simulate({ sigma: 10, n: 10, level: 0.95, draws: 30 }, 2);
    const big = ciSim.simulate({ sigma: 10, n: 90, level: 0.95, draws: 30 }, 2);
    expect(big.halfWidth).toBeLessThan(small.halfWidth);
    expect(small.halfWidth / big.halfWidth).toBeCloseTo(3, 1);
  });

  it('level 99% lebih lebar dari 90%', () => {
    const low = ciSim.simulate({ sigma: 10, n: 25, level: 0.9, draws: 30 }, 2);
    const high = ciSim.simulate({ sigma: 10, n: 25, level: 0.99, draws: 30 }, 2);
    expect(high.halfWidth).toBeGreaterThan(low.halfWidth);
  });
});