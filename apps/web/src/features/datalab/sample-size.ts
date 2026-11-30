/** Pure sample-size helpers used by the StatLab planning panel. */

export interface CochranSampleSizeResult {
  /** Unrounded-population estimate rounded upward. */
  infinite: number;
  /** Estimate after finite-population correction, rounded upward. */
  adjusted: number;
  population: number | null;
}

const Z_BY_CONFIDENCE: Record<number, number> = {
  90: 1.644854,
  95: 1.959964,
  99: 2.575829,
};

/** Taro Yamane / commonly named Slovin approximation; ePercent is in percent units. */
export function calculateSlovinSampleSize(population: number, ePercent: number): number | null {
  if (!Number.isInteger(population) || population <= 0) return null;
  if (!Number.isFinite(ePercent) || ePercent <= 0 || ePercent >= 100) return null;
  const e = ePercent / 100;
  return Math.min(population, Math.ceil(population / (1 + population * e * e)));
}

/** Cochran estimate for a single population proportion, optionally with finite-population correction. */
export function calculateCochranSampleSize(
  confidencePercent: number,
  proportionPercent: number,
  marginPercent: number,
  population: number | null = null,
): CochranSampleSizeResult | null {
  const z = Z_BY_CONFIDENCE[confidencePercent];
  if (!z) return null;
  if (!Number.isFinite(proportionPercent) || proportionPercent <= 0 || proportionPercent >= 100) return null;
  if (!Number.isFinite(marginPercent) || marginPercent <= 0 || marginPercent >= 100) return null;
  if (population !== null && (!Number.isInteger(population) || population <= 0)) return null;

  const p = proportionPercent / 100;
  const d = marginPercent / 100;
  const n0 = (z * z * p * (1 - p)) / (d * d);
  const adjusted = population === null ? n0 : n0 / (1 + (n0 - 1) / population);
  return {
    infinite: Math.ceil(n0),
    adjusted: Math.ceil(adjusted),
    population,
  };
}
