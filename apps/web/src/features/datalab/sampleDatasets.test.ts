import { describe, expect, it } from 'vitest';
import { parseCsv } from '../../lib/csv';
import { SAMPLE_DATASETS, SAMPLE_FIELDS } from './sampleDatasets';

describe('katalog dataset latihan', () => {
  it('memiliki ID unik dan data yang cocok dengan metadata', () => {
    const ids = SAMPLE_DATASETS.map((dataset) => dataset.name);
    expect(new Set(ids).size).toBe(ids.length);
    expect(SAMPLE_DATASETS).toHaveLength(12);

    for (const dataset of SAMPLE_DATASETS) {
      const parsed = parseCsv(dataset.csv);
      expect(parsed.errors, `${dataset.name} memiliki kesalahan CSV`).toEqual([]);
      expect(parsed.rows.length, `${dataset.name} jumlah baris`).toBe(dataset.rowCount);
      expect(parsed.columns.length, `${dataset.name} jumlah kolom`).toBe(dataset.columnCount);
      expect(dataset.analyses.length).toBeGreaterThan(0);
      expect(dataset.question.length).toBeGreaterThan(15);
      expect(dataset.caution.length).toBeGreaterThan(15);
    }
  });

  it('menyediakan pilihan filter bidang yang mencakup seluruh katalog', () => {
    const fields = new Set(SAMPLE_DATASETS.map((dataset) => dataset.field));
    expect(SAMPLE_FIELDS[0]).toBe('Semua bidang');
    expect(new Set(SAMPLE_FIELDS.slice(1))).toEqual(fields);
  });
});
