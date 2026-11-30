import { describe, expect, it } from 'vitest';
import { SAMPLE_DATASETS } from '../datalab/sampleDatasets';
import { parseCsv } from '../../lib/csv';

describe('katalog dataset pada Pusat Praktik', () => {
  it('jumlah baris dan kolom pada metadata sama dengan berkas CSV latihan', () => {
    for (const dataset of SAMPLE_DATASETS) {
      const parsed = parseCsv(dataset.csv);
      expect(parsed.errors, `${dataset.name}: CSV harus dapat dibaca`).toEqual([]);
      expect(parsed.rows, `${dataset.name}: jumlah baris`).toHaveLength(dataset.rowCount);
      expect(parsed.columns, `${dataset.name}: jumlah kolom`).toHaveLength(dataset.columnCount);
    }
  });

  it('setiap dataset memiliki identitas unik dan catatan metodologis', () => {
    const ids = SAMPLE_DATASETS.map((dataset) => dataset.name);
    expect(new Set(ids).size).toBe(ids.length);
    for (const dataset of SAMPLE_DATASETS) {
      expect(dataset.label.trim().length, `${dataset.name}: label`).toBeGreaterThan(4);
      expect(dataset.question.trim().length, `${dataset.name}: pertanyaan`).toBeGreaterThan(10);
      expect(dataset.caution.trim().length, `${dataset.name}: catatan metodologis`).toBeGreaterThan(20);
    }
  });
});
