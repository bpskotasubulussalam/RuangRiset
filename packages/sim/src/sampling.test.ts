import { describe, expect, it } from 'vitest';
import {
  SAMPLING_CLUSTER_SIZE,
  SAMPLING_POPULATION_SIZE,
  samplingMethodsSim,
  type SamplingParams,
} from './sampling';

const base: SamplingParams = { method: 'stratified', n: 60, repetitions: 100 };

describe('samplingMethodsSim', () => {
  it('menghasilkan hasil yang reprodusibel untuk seed dan parameter yang sama', () => {
    const first = samplingMethodsSim.simulate(base, 123456);
    const second = samplingMethodsSim.simulate(base, 123456);
    expect(first).toEqual(second);
  });

  it('tidak mengubah distribusi perbandingan ketika metode fokus diganti', () => {
    const first = samplingMethodsSim.simulate({ ...base, method: 'srs' }, 9090);
    const second = samplingMethodsSim.simulate({ ...base, method: 'cluster' }, 9090);
    expect(first.summaries).toEqual(second.summaries);
    expect(first.population).toEqual(second.population);
  });

  it('membandingkan empat metode pada populasi dan ukuran sampel yang sama', () => {
    const state = samplingMethodsSim.simulate(base, 20261124);
    expect(state.population).toHaveLength(SAMPLING_POPULATION_SIZE);
    expect(state.n).toBe(60);
    expect(state.summaries.map((item) => item.method)).toEqual(['srs', 'systematic', 'stratified', 'cluster']);
    expect(state.summaries.every((item) => item.estimates.length === base.repetitions)).toBe(true);
  });

  it('mengambil unit tanpa duplikasi pada sampel acak sederhana', () => {
    const state = samplingMethodsSim.simulate({ ...base, method: 'srs', n: 40 }, 111);
    expect(state.sample).toHaveLength(40);
    expect(new Set(state.sample.map((unit) => unit.id)).size).toBe(40);
  });

  it('menggunakan interval tetap setelah titik awal acak pada systematic sampling', () => {
    const state = samplingMethodsSim.simulate({ ...base, method: 'systematic', n: 60 }, 222);
    const differences = state.sampleIndexes.slice(1).map((value, index) => value - state.sampleIndexes[index]);
    expect(new Set(differences)).toEqual(new Set([SAMPLING_POPULATION_SIZE / 60]));
    expect(state.sample).toHaveLength(60);
  });

  it('mengalokasikan sampel berstrata secara proporsional pada enam wilayah yang sama besar', () => {
    const state = samplingMethodsSim.simulate({ ...base, method: 'stratified', n: 60 }, 333);
    expect(state.sampleStratumCounts).toEqual([10, 10, 10, 10, 10, 10]);
    expect(state.sample).toHaveLength(60);
  });

  it('mengambil seluruh unit dari klaster terpilih pada one-stage cluster sampling', () => {
    const state = samplingMethodsSim.simulate({ ...base, method: 'cluster', n: 40 }, 444);
    expect(state.sample).toHaveLength(40);
    expect(state.selectedClusters).toHaveLength(2);
    for (const cluster of state.selectedClusters) {
      expect(state.sample.filter((unit) => unit.cluster === cluster)).toHaveLength(SAMPLING_CLUSTER_SIZE);
    }
  });

  it('menghasilkan ringkasan bias, galat baku, dan RMSE yang berhingga', () => {
    const state = samplingMethodsSim.simulate(base, 555);
    for (const summary of state.summaries) {
      expect(Number.isFinite(summary.bias)).toBe(true);
      expect(Number.isFinite(summary.empiricalSe)).toBe(true);
      expect(Number.isFinite(summary.rmse)).toBe(true);
      expect(summary.empiricalSe).toBeGreaterThanOrEqual(0);
      expect(summary.rmse).toBeGreaterThanOrEqual(0);
    }
  });
});
