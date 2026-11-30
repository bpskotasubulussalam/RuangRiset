import { describe, expect, it } from 'vitest';
import { calculateCochranSampleSize, calculateSlovinSampleSize } from './sample-size';

describe('StatLab sample-size planning', () => {
  it('rounds the Taro Yamane / Slovin estimate upward', () => {
    expect(calculateSlovinSampleSize(400, 5)).toBe(200);
    expect(calculateSlovinSampleSize(1000, 5)).toBe(286);
    expect(calculateSlovinSampleSize(0, 5)).toBeNull();
    expect(calculateSlovinSampleSize(100, 0)).toBeNull();
  });

  it('calculates Cochran for a large/unknown population', () => {
    const result = calculateCochranSampleSize(95, 50, 5);
    expect(result?.infinite).toBe(385);
    expect(result?.adjusted).toBe(385);
    expect(result?.population).toBeNull();
  });

  it('applies finite-population correction before rounding upward', () => {
    const result = calculateCochranSampleSize(95, 50, 5, 400);
    expect(result?.infinite).toBe(385);
    expect(result?.adjusted).toBe(197);
    expect(result?.population).toBe(400);
  });

  it('validates confidence, proportion, precision, and population', () => {
    expect(calculateCochranSampleSize(80, 50, 5)).toBeNull();
    expect(calculateCochranSampleSize(95, 0, 5)).toBeNull();
    expect(calculateCochranSampleSize(95, 50, 100)).toBeNull();
    expect(calculateCochranSampleSize(95, 50, 5, 12.5)).toBeNull();
  });
});
