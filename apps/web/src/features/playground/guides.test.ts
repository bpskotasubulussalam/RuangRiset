import { describe, expect, it } from 'vitest';
import { SIMS } from '@risetku/sim';
import { SIM_GUIDES } from './guides';

describe('panduan simulasi', () => {
  it('setiap eksperimen panduan memakai parameter yang valid dan dapat dijalankan', () => {
    for (const sim of SIMS) {
      const guide = SIM_GUIDES[sim.id];
      expect(guide.experiments.length).toBeGreaterThanOrEqual(3);
      for (const exp of guide.experiments) {
        for (const [key, value] of Object.entries(exp.params)) {
          const spec = sim.params.find((p) => p.key === key)!;
          expect(spec, `${sim.id}.${key}`).toBeTruthy();
          if (spec.type === 'select') expect(spec.options!.map((o) => o.value)).toContain(String(value));
          else {
            const steps = (Number(value) - spec.min!) / spec.step!;
            expect(Math.abs(steps - Math.round(steps)), `${sim.id}.${key}=${value}`).toBeLessThan(1e-6);
            expect(Number(value)).toBeGreaterThanOrEqual(spec.min!);
            expect(Number(value)).toBeLessThanOrEqual(spec.max!);
          }
        }
        expect(() => sim.simulate({ ...sim.defaults, ...exp.params }, 77)).not.toThrow();
      }
    }
  });
});
