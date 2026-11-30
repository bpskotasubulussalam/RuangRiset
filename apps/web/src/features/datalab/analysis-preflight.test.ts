import { describe, expect, it } from 'vitest';
import { hasNonNumericValues, parseNumericCell, prepareAnalysisData, preparePairs, samplingDesignBlockReason } from './analysis-preflight';

describe('StatLab data preflight', () => {
  it('parses decimal comma but rejects empty and non-numeric cells', () => {
    expect(parseNumericCell('12,5')).toBe(12.5);
    expect(parseNumericCell('12.5')).toBe(12.5);
    expect(parseNumericCell('')).toBeNull();
    expect(parseNumericCell('tidak tahu')).toBeNull();
  });

  it('does not infer an ordinal ordering from text labels', () => {
    expect(hasNonNumericValues([{ level: 'Rendah' }, { level: 'Tinggi' }], 'level')).toBe(true);
    expect(hasNonNumericValues([{ level: '1' }, { level: '2' }, { level: '' }], 'level')).toBe(false);
  });

  it('uses complete rows and reports missing/invalid values without shifting observations', () => {
    const rows = [
      { id: 'a', x: '1', y: '2' },
      { id: 'b', x: '', y: '3' },
      { id: 'c', x: '4', y: 'buruk' },
      { id: 'd', x: '5', y: '6' },
    ];
    const prepared = prepareAnalysisData(rows, ['x', 'y'], ['x', 'y']);
    expect(prepared.rows.map((row) => row.id)).toEqual(['a', 'd']);
    expect(prepared.audit).toMatchObject({ totalRows: 4, includedRows: 2, missingRows: 1, invalidNumericRows: 1, excludedRows: 2 });
    expect(prepared.audit.missingByColumn.x).toBe(1);
    expect(prepared.audit.invalidByColumn.y).toBe(1);
  });

  it('pairs repeated observations by ID, independent of row order', () => {
    const rows = [
      { id: 'A', before: '10', after: '12' },
      { id: 'B', before: '8', after: '9' },
      { id: 'C', before: '7', after: '11' },
    ];
    const original = preparePairs(rows, 'id', 'before', 'after');
    const shuffled = preparePairs([rows[2], rows[0], rows[1]], 'id', 'before', 'after');
    expect(original.ok).toBe(true);
    expect(shuffled.ok).toBe(true);
    if (original.ok && shuffled.ok) {
      expect(original.value).toEqual(shuffled.value);
    }
  });

  it('rejects duplicate pair IDs instead of silently choosing one row', () => {
    const result = preparePairs([
      { id: 'A', before: 1, after: 2 },
      { id: 'A', before: 3, after: 4 },
    ], 'id', 'before', 'after');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('ID subjek tidak unik');
  });

  it('rejects ambiguous/missing pair identifiers and reports incomplete pairs', () => {
    const result = preparePairs([
      { id: 'A', before: 1, after: 2 },
      { id: 'B', before: 3, after: '' },
      { id: '', before: 4, after: 5 },
    ], 'id', 'before', 'after');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.audit?.missingIdRows).toBe(1);
      expect(result.audit?.incompletePairs).toBe(1);
    }
  });

  it('blocks complex, census, and unknown sampling designs from standard inferential runners', () => {
    expect(samplingDesignBlockReason('complex_design')).toContain('desain survei kompleks');
    expect(samplingDesignBlockReason('census')).toContain('sensus');
    expect(samplingDesignBlockReason('unknown')).toContain('belum diketahui');
    expect(samplingDesignBlockReason('independent_units')).toBeNull();
  });
});
