import { describe, expect, it } from 'vitest';
import {
  anovaRepeatedMeasures, binomialTest, cochranQ, friedmanTest, kendallTauB, logisticRegression, mcnemar,
  oneSampleT, poissonRegression, stuartMaxwell, welchAnova,
} from './templateStats';

// Nilai acuan dihitung dengan scipy 1.18 / statsmodels 0.15 (lihat catatan audit). Toleransi 1e-6 relatif kecuali dinyatakan lain.
const close = (actual: number, expected: number, tol = 1e-6) => expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(expected)));

describe('templateStats — validasi terhadap scipy/statsmodels', () => {
  it('uji t satu sampel', () => {
    const r = oneSampleT([28.1, 31.4, 29.8, 33.2, 35.0, 27.5, 30.2, 34.1, 32.6, 29.0, 36.2, 31.1], 30);
    close(r.t, 1.904002064803792);
    close(r.p, 0.0833835896685403);
    close(r.ci.lower, 29.763432839957037);
    close(r.ci.upper, 33.2699004933763);
  });

  it('Welch ANOVA (F, df2, p)', () => {
    const r = welchAnova([[12.1, 13.4, 11.8, 14.0, 12.9, 13.1], [15.2, 18.9, 14.1, 20.3, 17.7, 16.0, 19.5, 21.0], [10.5, 10.9, 11.2, 10.1, 10.7]]);
    close(r.F, 40.83850358625354);
    close(r.df2, 9.879200894861482);
    close(r.p, 1.6733023082638293e-05, 1e-5);
  });

  it('Friedman dengan koreksi ties + Kendall W', () => {
    const r = friedmanTest([[3, 4, 5], [2, 4, 4], [1, 3, 5], [2, 2, 3], [3, 5, 4], [1, 2, 4], [2, 3, 5], [3, 3, 4], [1, 4, 5], [2, 4, 3]]);
    close(r.chi2, 15.081081081081098);
    close(r.p, 0.000531110457459495, 1e-5);
    close(r.kendallW, 0.7540540540540549);
  });

  it('Cochran Q', () => {
    const r = cochranQ([[1, 1, 0], [1, 0, 0], [0, 1, 1], [1, 1, 1], [0, 0, 1], [1, 1, 0], [0, 1, 1], [1, 0, 1], [0, 0, 0], [1, 1, 1], [1, 1, 0], [0, 1, 0]]);
    close(r.q, 0.6666666666666666);
    close(r.p, 0.7165313105737892, 1e-5);
  });

  it('McNemar eksak dan chi-kuadrat dengan koreksi kontinuitas (b = 12, c = 4)', () => {
    const r = mcnemar(12, 4);
    close(r.exactP, 0.076812744140625, 1e-9);
    close(r.chi2 as number, 3.0625);
    close(r.chi2P as number, 0.08011831372763421, 1e-5);
  });

  it('uji binomial eksak dan CI Clopper–Pearson', () => {
    const a = binomialTest(15, 22, 0.5);
    close(a.p, 0.13380050659179688, 1e-9);
    close(a.ci.lower, 0.4512755724262295, 1e-7);
    close(a.ci.upper, 0.8613534784462021, 1e-7);
    const b = binomialTest(2, 20, 0.3);
    close(b.p, 0.05262794872972706, 1e-9);
    close(b.ci.lower, 0.012348527170294804, 1e-7);
    close(b.ci.upper, 0.3169827140190823, 1e-7);
  });

  it('Kendall τ-b eksak (tanpa ties) dan asimtotik (dengan ties)', () => {
    const exact = kendallTauB([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], [2, 1, 4, 3, 6, 5, 8, 10, 7, 9, 12, 11]);
    expect(exact.method).toBe('eksak');
    close(exact.tau, 0.7878787878787877);
    close(exact.p, 0.00010742344075677409, 1e-9);
    const tied = kendallTauB([1, 2, 2, 3, 3, 3, 4, 4, 5, 5, 5, 2], [1, 1, 2, 2, 3, 4, 3, 4, 4, 5, 5, 3]);
    expect(tied.method).toBe('asimtotik');
    close(tied.tau, 0.7787915579452677);
    close(tied.p, 0.0014840495256670167, 1e-6);
  });

  it('ANOVA pengukuran berulang: F, p, epsilon Greenhouse–Geisser, p terkoreksi', () => {
    const r = anovaRepeatedMeasures([[12.0, 15.0, 18.0], [10.0, 13.0, 14.0], [14.0, 16.0, 21.0], [11.0, 12.0, 15.0], [13.0, 17.0, 19.0], [9.0, 12.0, 13.0], [15.0, 16.0, 20.0], [12.0, 14.0, 18.0], [10.0, 14.0, 15.0], [13.0, 15.0, 19.0]]);
    close(r.F, 94.43283582089559);
    close(r.p, 2.859280074179667e-10, 1e-5);
    close(r.epsilonGG, 0.8234682646447354);
    close(r.pGG, 8.568747130921906e-09, 1e-5);
  });

  it('regresi logistik (koefisien, SE, p, log-likelihood, McFadden R², uji rasio kemungkinan)', () => {
    const hours = [1.8, 3.1, 8.2, 6.2, 1.8, 4.9, 5.3, 2.4, 7.6, 2.0, 4.5, 5.7, 4.9, 6.3, 7.6, 9.6, 3.6, 6.8, 7.3, 3.6, 1.0, 9.8, 3.7, 3.8, 9.0, 6.3, 5.2, 8.0, 1.3, 7.4, 4.4, 1.8, 6.9, 9.4, 2.9, 6.7, 3.7, 7.7, 7.5, 3.0];
    const att = [91.0, 83.0, 84.0, 91.0, 71.0, 88.0, 94.0, 55.0, 92.0, 70.0, 74.0, 57.0, 85.0, 65.0, 94.0, 64.0, 78.0, 70.0, 81.0, 60.0, 59.0, 87.0, 88.0, 78.0, 96.0, 60.0, 93.0, 58.0, 98.0, 81.0, 80.0, 99.0, 89.0, 89.0, 53.0, 68.0, 54.0, 60.0, 61.0, 93.0];
    const y = [0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 1, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 0, 0, 0, 0];
    const fit = logisticRegression(hours.map((h, i) => [h, att[i]]), y, ['jam', 'hadir']);
    const ref = { coef: [-13.408197830355697, 0.9182239197404926, 0.09684247650254421], se: [4.568990190594997, 0.3010565354659785, 0.042459853078981015], p: [0.003339686798126767, 0.0022883760383309005, 0.022560223601384592] };
    fit.coefficients.forEach((c, i) => { close(c.coef, ref.coef[i], 1e-5); close(c.se, ref.se[i], 1e-5); close(c.p, ref.p[i], 1e-4); });
    close(fit.logLik, -14.312944361690564, 1e-6);
    close(fit.pseudoR2, 0.4591241042539631, 1e-6);
    close(fit.lrP, 5.290566836187596e-06, 1e-3);
    expect(fit.converged).toBe(true);
  });

  it('regresi Poisson (koefisien, SE, deviance, dispersi Pearson)', () => {
    const dist = [9.5, 8.4, 7.4, 8.1, 8.2, 2.5, 4.8, 3.4, 2.6, 5.7, 3.2, 6.2, 5.8, 1.0, 4.4, 3.9, 7.1, 0.9, 1.7, 5.1, 4.0, 6.7, 3.3, 2.0, 9.3, 2.4, 1.5, 2.8, 3.4, 2.3];
    const age = [47.0, 67.0, 26.0, 41.0, 53.0, 64.0, 70.0, 27.0, 47.0, 64.0, 23.0, 49.0, 29.0, 58.0, 67.0, 47.0, 20.0, 23.0, 41.0, 62.0, 32.0, 53.0, 40.0, 33.0, 55.0, 35.0, 39.0, 58.0, 45.0, 59.0];
    const y = [6, 7, 7, 7, 4, 2, 2, 3, 3, 2, 5, 5, 7, 1, 2, 0, 6, 3, 5, 4, 2, 4, 3, 3, 7, 3, 2, 2, 1, 3];
    const fit = poissonRegression(dist.map((v, i) => [v, age[i]]), y, ['jarak', 'usia']);
    const ref = { coef: [1.1443490049969027, 0.15344755736806656, -0.013678873987154559], se: [0.33922127236231253, 0.036863793150410336, 0.006532583261210752] };
    fit.coefficients.forEach((c, i) => { close(c.coef, ref.coef[i], 1e-5); close(c.se, ref.se[i], 1e-5); });
    close(fit.deviance, 16.28712246830397, 1e-6);
    close(fit.nullDeviance, 35.87009095264503, 1e-6);
    close(fit.logLik, -53.05886527391288, 1e-6);
    close(fit.dispersion, 0.5083967345773076, 1e-6);
  });

  it('Stuart–Maxwell', () => {
    const r = stuartMaxwell([[14, 5, 1], [4, 10, 6], [1, 3, 6]]);
    close(r.chi2, 0.837606837606836);
    close(r.p, 0.6578335002545677, 1e-6);
    expect(r.df).toBe(2);
  });

  it('menolak data degenerat dengan pesan yang jelas', () => {
    expect(() => oneSampleT([5, 5, 5, 5], 4)).toThrow(/variasi/);
    expect(() => mcnemar(0, 0)).toThrow(/discordant/);
    expect(() => cochranQ([[1, 1, 1], [0, 0, 0], [1, 1, 1]])).toThrow(/tidak informatif/);
    expect(() => logisticRegression([[1], [2], [3], [4], [5]], [1, 1, 1, 1, 1], ['x'])).toThrow(/tidak bervariasi/);
    expect(() => binomialTest(3, 2, 0.5)).toThrow();
  });

  it('mendeteksi pemisahan sempurna pada regresi logistik', () => {
    const x = [[1], [2], [3], [4], [5], [6], [7], [8]];
    const y = [0, 0, 0, 0, 1, 1, 1, 1];
    const fit = logisticRegression(x, y, ['x']);
    expect(fit.warnings.join(' ')).toMatch(/pemisahan sempurna|tidak konvergen/);
  });
});
