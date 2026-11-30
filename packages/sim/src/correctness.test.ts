import { describe, expect, it } from 'vitest';
import {
  ciSim, cltSim, correlationInference, correlationSim, descriptiveSim, normalSim, powerSim,
  pvalueSim, ranks, regressionSim, samplingMethodsSim, spearman, tCdf, tInv, zPower,
} from './index';

// Nilai acuan dihitung dengan SciPy.
describe('distribusi t', () => {
  it('kuantil dan peluang sesuai acuan', () => {
    expect(tInv(0.975, 4)).toBeCloseTo(2.7764451, 5);
    expect(tInv(0.975, 24)).toBeCloseTo(2.0638986, 5);
    expect(tInv(0.995, 99)).toBeCloseTo(2.6264055, 5);
    expect(tInv(0.025, 10)).toBeCloseTo(-2.2281389, 5);
    expect(tCdf(2, 10)).toBeCloseTo(0.9633060, 5);
  });
});

describe('perbaikan kebenaran simulasi', () => {
  it('sampling sistematis berjalan untuk semua n yang dapat dipilih', () => {
    for (const n of [20, 40, 60, 80, 100, 120]) {
      for (let seed = 1; seed <= 20; seed++) {
        const st = samplingMethodsSim.simulate({ method: 'systematic', n, repetitions: 50 }, seed);
        expect(new Set(st.sampleIndexes).size).toBe(n);
        expect(st.sample.every(Boolean)).toBe(true);
      }
    }
  });

  it('kemiringan curam tidak bias karena pemotongan data', () => {
    for (const slope of [-2, 2]) {
      let total = 0;
      for (let seed = 1; seed <= 1500; seed++) total += regressionSim.simulate({ slope, noise: 1, n: 14 }, seed).b;
      expect(Math.abs(total / 1500 - slope)).toBeLessThan(0.03);
    }
    const st = regressionSim.simulate({ slope: 2, noise: 3, n: 40 }, 5);
    expect(st.points.every((p) => p.y >= st.yd[0] && p.y <= st.yd[1])).toBe(true);
  });

  it('sumbu tetap sehingga perubahan parameter terlihat', () => {
    const a = normalSim.simulate({ mu: 0, sigma: 0.5, a: -1, b: 1 }, 1);
    const b = normalSim.simulate({ mu: 2, sigma: 2, a: -1, b: 1 }, 1);
    expect(a.xd).toEqual(b.xd);
    expect(a.yd).toEqual(b.yd);
    expect(cltSim.simulate({ shape: 'uniform', n: 2, draws: 100 }, 1).xd).toEqual(cltSim.simulate({ shape: 'uniform', n: 60, draws: 100 }, 1).xd);
    expect(ciSim.simulate({ sigma: 5, n: 5, level: 0.9, draws: 20 }, 1).xd).toEqual(ciSim.simulate({ sigma: 20, n: 90, level: 0.99, draws: 20 }, 1).xd);
  });

  it('area normal satu sisi dan arsiran tepat pada batas', () => {
    expect(normalSim.simulate({ region: 'below', mu: 0, sigma: 1, a: 0, b: 1.96 }, 1).area).toBeCloseTo(0.975, 4);
    const above = normalSim.simulate({ region: 'above', mu: 1, sigma: 2, a: 4.3, b: 0 }, 1);
    expect(above.area).toBeCloseTo(0.04947, 4);
    expect(above.curve.some((p) => p.x === 4.3)).toBe(true);
  });

  it('seluruh rata-rata sampel masuk histogram dan kurva tidak melewati sumbu', () => {
    const st = cltSim.simulate({ shape: 'exponential', n: 2, draws: 2000 }, 3);
    expect(st.bins.reduce((s, b) => s + b.count, 0)).toBe(2000);
    expect(Math.max(...st.overlay.map((p) => p.y))).toBeLessThanOrEqual(st.yd[1]);
    expect(st.theoreticalSkew).toBeCloseTo(st.popSkew / Math.SQRT2, 10);
  });

  it('cakupan selang: t benar, z dengan s terlalu rendah pada n kecil', () => {
    const base = { sigma: 10, n: 5, level: 0.95, draws: 20 };
    expect(Math.abs(ciSim.simulate({ ...base, method: 'z' }, 4).longRunRate - 0.95)).toBeLessThan(0.012);
    expect(Math.abs(ciSim.simulate({ ...base, method: 't' }, 4).longRunRate - 0.95)).toBeLessThan(0.012);
    expect(ciSim.simulate({ ...base, method: 'zs' }, 4).longRunRate).toBeLessThan(0.9);
  });

  it('uji satu ekor kiri', () => {
    const st = pvalueSim.simulate({ z: -1.645, alpha: 0.05, tails: -1 }, 1);
    expect(st.p).toBeCloseTo(0.05, 3);
    expect(st.critical[0]).toBeCloseTo(-1.645, 3);
  });

  it('korelasi: peringkat, Spearman, inferensi, pola, dan pencilan', () => {
    expect(ranks([10, 20, 10, 30])).toEqual([1.5, 3, 1.5, 4]);
    expect(spearman([1, 2, 3, 4], [1, 4, 9, 100])).toBeCloseTo(1, 10);
    const inf = correlationInference(0.5, 30);
    expect(inf.lo).toBeCloseTo(0.1704, 3);
    expect(inf.hi).toBeCloseTo(0.7289, 3);
    expect(inf.p).toBeCloseTo(0.0048999, 5);
    for (let seed = 1; seed <= 30; seed++) {
      expect(Math.abs(correlationSim.simulate({ pattern: 'curve', targetR: 0.6, n: 35 }, seed).r)).toBeLessThan(0.2);
    }
  });

  it('statistik deskriptif: pencilan menggeser rata-rata jauh lebih besar daripada median', () => {
    const base = descriptiveSim.defaults;
    const clean = descriptiveSim.simulate({ ...base, n: 30 }, 8);
    const dirty = descriptiveSim.simulate({ ...base, n: 30, outliers: 3, outlierValue: 210 }, 8);
    expect(dirty.mean - clean.mean).toBeGreaterThan(8);
    expect(Math.abs(dirty.median - clean.median)).toBeLessThan(3);
    expect(dirty.flagged.filter((v) => v === 210)).toHaveLength(3);
  });

  it('kuasa uji sesuai rumus, simulasi, dan ukuran sampel minimum', () => {
    expect(zPower(0, 25, 0.05, 2)).toBeCloseTo(0.05, 4);
    expect(zPower(0.4, 25, 0.05, 2)).toBeCloseTo(0.51600, 4);
    expect(zPower(0.5, 32, 0.05, 2)).toBeCloseTo(0.80743, 4);
    const st = powerSim.simulate({ effect: 0.5, n: 20, alpha: 0.05, tails: 2 }, 2);
    expect(Math.abs(st.simulatedRate - st.power)).toBeLessThan(0.035);
    expect(st.nFor80).toBe(32);
    expect(powerSim.simulate({ effect: 0, n: 20, alpha: 0.05, tails: 1 }, 2).nFor80).toBeNull();
  });

});
