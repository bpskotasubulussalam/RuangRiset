import { describe, expect, it } from 'vitest';
import {
  clusterDesignEffect, inflateSample, planKindForTest, powerAt, requiredSampleSize, validatePlanInput,
} from './planning';

const base = { alpha: 0.05, power: 0.8 };

describe('perencanaan ukuran sampel (acuan G*Power, uji dua arah)', () => {
  it('uji t dua kelompok independen: d = 0,5 → 64 per kelompok', () => {
    const r = requiredSampleSize({ kind: 'two-means', effect: 0.5, ...base })!;
    expect(r.perGroup).toBe(64);
    expect(r.n).toBe(128);
  });
  it('uji t dua kelompok: d = 0,8 → 26 per kelompok', () => {
    expect(requiredSampleSize({ kind: 'two-means', effect: 0.8, ...base })!.perGroup).toBe(26);
  });
  it('uji t berpasangan: dz = 0,5 → 34 pasangan', () => {
    expect(requiredSampleSize({ kind: 'paired', effect: 0.5, ...base })!.n).toBe(34);
  });
  it('ANOVA 3 kelompok: f = 0,25 → 53 per kelompok (total 159)', () => {
    const r = requiredSampleSize({ kind: 'anova', effect: 0.25, k: 3, ...base })!;
    expect(r.perGroup).toBe(53);
    expect(r.n).toBe(159);
  });
  it('regresi berganda: f² = 0,15, 5 prediktor → total 92', () => {
    expect(requiredSampleSize({ kind: 'regression', effect: 0.15, k: 5, ...base })!.n).toBe(92);
  });
  it('regresi sederhana: f² = 0,15, 1 prediktor → 55', () => {
    expect(requiredSampleSize({ kind: 'regression', effect: 0.15, k: 1, ...base })!.n).toBe(55);
  });
  it('chi-square: w = 0,3, db = 2 → 108; db = 1 → 88', () => {
    expect(requiredSampleSize({ kind: 'chi-square', effect: 0.3, df: 2, ...base })!.n).toBe(108);
    expect(requiredSampleSize({ kind: 'chi-square', effect: 0.3, df: 1, ...base })!.n).toBe(88);
  });
  it('korelasi Pearson: r = 0,3 → 85', () => {
    expect(requiredSampleSize({ kind: 'correlation', effect: 0.3, ...base })!.n).toBe(85);
  });
  it('korelasi Spearman memerlukan sampel sedikit lebih besar daripada Pearson', () => {
    const pearson = requiredSampleSize({ kind: 'correlation', effect: 0.3, ...base })!.n;
    const spearman = requiredSampleSize({ kind: 'spearman', effect: 0.3, ...base })!.n;
    expect(spearman).toBeGreaterThan(pearson);
    expect(spearman - pearson).toBeLessThan(10);
  });
  it('proporsi (Cochran): e = 5%, p = 0,5 → 385; dengan N = 5000 → 357', () => {
    expect(requiredSampleSize({ kind: 'proportion', effect: 0.05, alpha: 0.05, power: 0.8 })!.n).toBe(385);
    expect(requiredSampleSize({ kind: 'proportion', effect: 0.05, alpha: 0.05, power: 0.8, population: 5000 })!.n).toBe(357);
  });
  it('power naik monoton terhadap n dan mencapai target pada n yang dikembalikan', () => {
    const input = { kind: 'regression' as const, effect: 0.08, k: 5, ...base };
    const n = requiredSampleSize(input)!.n;
    expect(powerAt(input, n)).toBeGreaterThanOrEqual(0.8);
    expect(powerAt(input, n - 1)).toBeLessThan(0.8);
  });
  it('menolak input tidak valid', () => {
    expect(validatePlanInput({ kind: 'anova', effect: 0.25, k: 2, ...base })).toMatch(/3 kelompok/);
    expect(requiredSampleSize({ kind: 'correlation', effect: 1.2, ...base })).toBeNull();
    expect(requiredSampleSize({ kind: 'two-means', effect: 0, ...base })).toBeNull();
    expect(requiredSampleSize({ kind: 'chi-square', effect: 0.3, ...base })).toBeNull();
  });
});

describe('penyesuaian desain', () => {
  it('nonrespons dan efek desain menaikkan sampel rekrutmen', () => {
    expect(inflateSample(124, { nonresponse: 0.1 })).toBe(138);
    expect(inflateSample(100, { deff: 2 })).toBe(200);
    expect(inflateSample(100)).toBe(100);
  });
  it('efek desain klaster = 1 + (m − 1) × ICC', () => {
    expect(clusterDesignEffect(35, 0.1)).toBeCloseTo(4.4, 10);
    expect(clusterDesignEffect(0, 0.1)).toBeNaN();
  });
  it('memetakan metode ke jenis power', () => {
    expect(planKindForTest('regk')).toBe('regression');
    expect(planKindForTest('mann_whitney')).toBe('two-means');
    expect(planKindForTest('thematic')).toBeNull();
  });
});
