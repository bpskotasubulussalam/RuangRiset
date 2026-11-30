import { describe, expect, it } from 'vitest';
import { ENRICHMENT_DEFS, ENRICHMENT_MAX_POINTS, enrichmentSummary } from './enrichment';

describe('nilai pengayaan sertifikat', () => {
  it('membatasi nilai maksimum menjadi 10 poin dari lima misi', () => {
    expect(ENRICHMENT_DEFS).toHaveLength(5);
    expect(ENRICHMENT_MAX_POINTS).toBe(10);
    expect(ENRICHMENT_DEFS.every((mission) => mission.points === 2)).toBe(true);
  });

  it('hanya menghitung misi yang dikenal dan tercatat selesai', () => {
    const summary = enrichmentSummary({
      'sampling-lab': { completedAt: 1 },
      'statlab-analysis': { completedAt: 2 },
      'misi-tidak-dikenal': { completedAt: 3 },
    });
    expect(summary.points).toBe(4);
    expect(summary.maxPoints).toBe(10);
    expect(summary.completed.map((mission) => mission.id)).toEqual(['sampling-lab', 'statlab-analysis']);
  });

  it('mengalokasikan bonus hanya ke sertifikat fase yang relevan', () => {
    const awards = {
      'sampling-lab': { completedAt: 1 },
      'research-sim': { completedAt: 2 },
      'alignment-builder': { completedAt: 3 },
      'statlab-analysis': { completedAt: 4 },
      'proposal-complete': { completedAt: 5 },
    };
    expect(enrichmentSummary(awards, 'A').maxPoints).toBe(0);
    expect(enrichmentSummary(awards, 'B').points).toBe(4);
    expect(enrichmentSummary(awards, 'B').maxPoints).toBe(4);
    expect(enrichmentSummary(awards, 'C').points).toBe(6);
    expect(enrichmentSummary(awards, 'C').maxPoints).toBe(6);
  });

  it('tidak memberi poin untuk objek kosong atau misi yang belum selesai', () => {
    expect(enrichmentSummary({}).points).toBe(0);
  });
});
