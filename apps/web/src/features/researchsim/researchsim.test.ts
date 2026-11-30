import { describe, expect, it } from 'vitest';
import { SCENARIOS, TEST_DECISIONS } from './data';
import { SCENARIO_EXAMPLES } from './templates';
import {
  freshSession, getDataStructureError, getGate, getSoftWarnings, migrateSession, qualityChecks,
  sessionFromScenario, buildStagePatch, type RsSession,
} from './model';
import { SAMPLE_DATASETS } from '../datalab/sampleDatasets';
import { inflateSample, planKindForTest, powerAt, requiredSampleSize } from './planning';

describe('template contoh lengkap', () => {
  it('setiap skenario memiliki contoh', () => {
    expect(Object.keys(SCENARIO_EXAMPLES).sort()).toEqual(SCENARIOS.map((s) => s.id).sort());
  });

  for (const scenario of SCENARIOS) {
    describe(scenario.id + ' ' + scenario.title, () => {
      const session = sessionFromScenario(scenario, 'lengkap');
      it('lolos semua gerbang tahap 1–7', () => {
        for (let i = 0; i <= 6; i++) expect(getGate(session, i), `tahap ${i + 1}`).toBeNull();
      });
      it('lolos seluruh pemeriksaan kesiapan', () => {
        const failed = qualityChecks(session).filter((c) => !c.ok).map((c) => c.label);
        expect(failed).toEqual([]);
      });
      it('hipotesis dua arah dan tanpa peringatan arah', () => {
        const notes = getSoftWarnings(session).filter((n) => /H1|H0/.test(n));
        expect(notes).toEqual([]);
      });
      it('memuat catatan kritis', () => {
        expect(SCENARIO_EXAMPLES[scenario.id].critique.length).toBeGreaterThanOrEqual(3);
      });
      it('tautan latihan menunjuk dataset dan kolom yang ada', () => {
        const practice = SCENARIO_EXAMPLES[scenario.id].practice;
        if (!practice) return;
        const dataset = SAMPLE_DATASETS.find((d) => d.name === practice.dataset);
        expect(dataset, 'dataset').toBeTruthy();
        const rec = TEST_DECISIONS.find((t) => t.statLab === practice.method);
        expect(rec, 'metode StatLab').toBeTruthy();
        expect(rec!.id).toBe(scenario.recommendedTestId);
        const header = dataset!.csv.split('\n')[0].trim().split(',');
        const named = practice.note.match(/[a-z0-9_]+_[a-z0-9_]+/g) ?? [];
        for (const col of named) expect(header, col).toContain(col);
      });
    });
  }

  it('ukuran sampel contoh memenuhi kebutuhan power', () => {
    const need = (id: string, kind: Parameters<typeof requiredSampleSize>[0]) => ({ id, req: requiredSampleSize(kind)!.n });
    const cases = [
      need('SC-01', { kind: 'correlation', effect: 0.25, alpha: 0.05, power: 0.8 }),
      need('SC-02', { kind: 'regression', effect: 0.08, k: 5, alpha: 0.05, power: 0.8 }),
      need('SC-04', { kind: 'regression', effect: 0.1, k: 1, alpha: 0.05, power: 0.8 }),
      need('SC-05', { kind: 'chi-square', effect: 0.2, df: 4, alpha: 0.05, power: 0.8 }),
      need('SC-08', { kind: 'spearman', effect: 0.3, alpha: 0.05, power: 0.8 }),
      need('SC-09', { kind: 'correlation', effect: 0.2, alpha: 0.05, power: 0.8 }),
      need('SC-11', { kind: 'anova', effect: 0.25, k: 3, alpha: 0.05, power: 0.8 }),
      need('SC-12', { kind: 'paired', effect: 0.2, alpha: 0.05, power: 0.8 }),
    ];
    const nonresponse: Record<string, number> = { 'SC-01': 0.1, 'SC-02': 0.1, 'SC-04': 0.1, 'SC-05': 0.1, 'SC-08': 0.1, 'SC-09': 0.2, 'SC-11': 0.1, 'SC-12': 0.25 };
    for (const c of cases) {
      const n = Number(SCENARIO_EXAMPLES[c.id].sampleN);
      const analytic = Math.floor(n * (1 - nonresponse[c.id]));
      expect(analytic, `${c.id}: n=${n} -> analitik ${analytic} < kebutuhan ${c.req}`).toBeGreaterThanOrEqual(c.req);
    }
    expect(inflateSample(124, { nonresponse: 0.1 })).toBeLessThanOrEqual(140);
  });

  it('SC-06: power efektif akibat klaster rendah, sesuai klaim di teks contoh', () => {
    const perGroupEff = 23;
    expect(powerAt({ kind: 'two-means', effect: 0.8, alpha: 0.05, power: 0.8 }, perGroupEff)).toBeCloseTo(0.76, 1);
    expect(powerAt({ kind: 'two-means', effect: 0.5, alpha: 0.05, power: 0.8 }, perGroupEff)).toBeCloseTo(0.38, 1);
    expect(planKindForTest('ttest')).toBe('two-means');
  });
});

describe('validasi struktur data', () => {
  const base = (patch: Partial<RsSession>): RsSession => ({ ...freshSession(), paradigm: 'kuantitatif', varIndep: 'Kelompok', ...patch });
  it('uji dua kelompok menolak 3 kelompok', () => {
    expect(getDataStructureError(base({ goal: 'perbedaan2', levelsX: '3' }))).toMatch(/hanya untuk 2 kelompok/);
    expect(getDataStructureError(base({ goal: 'perbedaan2', levelsX: '2' }))).toBeNull();
    expect(getDataStructureError(base({ goal: 'perbedaan2' }))).toMatch(/Isi banyak kelompok/);
  });
  it('ANOVA menolak 2 kelompok', () => {
    expect(getDataStructureError(base({ goal: 'perbedaan3', levelsX: '2' }))).toMatch(/3 kelompok atau lebih/);
  });
  it('Fisher hanya 2×2', () => {
    expect(getDataStructureError(base({ goal: 'kategori', testId: 'fisher', levelsX: '3', levelsY: '2' }))).toMatch(/2×2/);
    expect(getDataStructureError(base({ goal: 'kategori', testId: 'chi2_independence', levelsX: '3', levelsY: '3' }))).toBeNull();
  });
  it('korelasi/chi-square menolak lebih dari satu X', () => {
    expect(getDataStructureError(base({ goal: 'hubungan', varIndep: 'A; B' }))).toMatch(/satu variabel X/);
    expect(getDataStructureError(base({ goal: 'prediksi', varIndep: 'A; B', testId: 'regk' }))).toBeNull();
  });
  it('peringatan arah hipotesis dan sampel nonprobabilitas', () => {
    const s = base({ goal: 'hubungan', h0: 'Tidak terdapat hubungan', h1: 'Terdapat hubungan positif', samplingId: 'purposive' });
    const notes = getSoftWarnings(s).join(' ');
    expect(notes).toMatch(/searah|arah tertentu/);
    expect(notes).toMatch(/nonprobabilitas/);
  });
  it('peringatan sel chi-square jarang', () => {
    const s = base({ goal: 'kategori', levelsX: '3', levelsY: '3', sampleN: '30' });
    expect(getSoftWarnings(s).join(' ')).toMatch(/kurang dari 5/);
  });
});

describe('migrasi sesi lama', () => {
  it('mengisi jumlah kelompok yang pasti dari tujuan analisis', () => {
    const s = migrateSession({ flowVersion: 2, stepDone: 6, goal: 'perbedaan3' } as Partial<RsSession>);
    expect(s.levelsX).toBe('3');
    expect(s.templateMode).toBe('');
  });
});

describe('pulihkan contoh per tahap', () => {
  it('hanya menyentuh isian tahap yang dipilih', () => {
    const sc = SCENARIOS.find((s) => s.id === 'SC-11')!;
    const patch = buildStagePatch(sc, 3);
    expect(Object.keys(patch).sort()).toEqual(['populationDesc', 'populationN', 'qualSamplingId', 'sampleAdequacy', 'sampleN', 'sampleRationale', 'samplingId'].sort());
    expect(patch.sampleN).toBe('180');
  });
});

describe('pemisahan nama prediktor', () => {
  it('mengabaikan titik koma di dalam kurung', async () => {
    const { getPredictorNames } = await import('./model');
    expect(getPredictorNames('Skor motivasi (rerata Likert 1–5; teori Herzberg)')).toHaveLength(1);
    expect(getPredictorNames('A; B;\nC')).toEqual(['A', 'B', 'C']);
  });
});
