import { describe, expect, it } from 'vitest';
import {
  anova,
  betainc,
  breuschPagan,
  chiSquareP,
  cronbachAlpha,
  criticalR,
  durbinWatson,
  itemValidity,
  levene,
  linearRegression,
  mannWhitneyU,
  wilcoxonSignedRank,
  kruskalWallis,
  chiSquareIndependence,
  chiSquareGoodnessOfFit,
  fisherExact,
  shapiroWilkTest,
  normalQQPoints,
  tCritical,
  mean,
  multipleRegression,
  normalityTest,
  normCdf,
  pearson,
  quantile,
  ranks,
  sd,
  skewness,
  spearman,
  tIndependent,
  tPaired,
  tTwoSidedP,
  tWelch,
  variance,
} from './stats';

describe('distribusi', () => {
  it('normCdf mendekati nilai tabel', () => {
    expect(normCdf(0)).toBeCloseTo(0.5, 6);
    expect(normCdf(1.96)).toBeCloseTo(0.975, 3);
    expect(normCdf(-1.645)).toBeCloseTo(0.05, 3);
  });
  it('aproksimasi normal menjaga nilai-p sangat kecil tanpa cancellation', () => {
    // scipy.stats.mannwhitneyu(range(1,41), range(101,141), method='asymptotic')
    const large = mannWhitneyU(Array.from({ length: 40 }, (_, i) => i + 1), Array.from({ length: 40 }, (_, i) => i + 101));
    expect(large.p).toBeGreaterThan(0);
    expect(large.p).toBeCloseTo(1.435085306393668e-14, 25);
  });
  it('chiSquareP(3.841,1) ≈ 0.05', () => {
    expect(chiSquareP(3.841459, 1)).toBeCloseTo(0.05, 3);
  });
  it('betainc(1,1,x) = x', () => {
    expect(betainc(1, 1, 0.3)).toBeCloseTo(0.3, 6);
    expect(betainc(1, 1, 0.75)).toBeCloseTo(0.75, 6);
  });
  it('tTwoSidedP konsisten dengan tabel t', () => {
    // t=2.228, df=10 → p dua arah ≈ 0.05
    expect(tTwoSidedP(2.228, 10)).toBeCloseTo(0.05, 2);
    expect(tTwoSidedP(0, 5)).toBeCloseTo(1, 6);
  });
});

describe('moment dasar', () => {
  it('mean/variance/sd/quantile', () => {
    const xs = [1, 2, 3, 4, 5];
    expect(mean(xs)).toBe(3);
    expect(variance(xs)).toBe(2.5);
    expect(sd(xs)).toBeCloseTo(Math.sqrt(2.5), 9);
    const sorted = [1, 2, 3, 4, 5];
    expect(quantile(sorted, 0.5)).toBe(3);
    expect(quantile(sorted, 0.25)).toBeCloseTo(2, 9);
  });
  it('skewness simetris ≈ 0, miring kanan > 0', () => {
    expect(Math.abs(skewness([1, 2, 3, 4, 5]))).toBeLessThan(1e-9);
    expect(skewness([1, 1, 1, 1, 10])).toBeGreaterThan(1);
  });
});

describe('korelasi', () => {
  const x = [1, 2, 3, 4, 5];
  const y = [2, 4, 5, 4, 5];
  it('pearson tepat pada contoh manual', () => {
    const { r, p } = pearson(x, y);
    expect(r).toBeCloseTo(6 / Math.sqrt(60), 9);
    // df=3, t≈2,12 → p dua arah ≈ 0,12
    expect(p).toBeGreaterThan(0.1);
    expect(p).toBeLessThan(0.15);
  });
  it('spearman pada data tanpa ties = pearson pada ranks', () => {
    const { rho } = spearman([1, 2, 3, 4], [10, 20, 30, 40]);
    expect(rho).toBeCloseTo(1, 9);
    const imperfect = spearman([1, 2, 3, 4, 5, 6], [1, 3, 2, 5, 4, 6]);
    expect(imperfect.confidenceInterval?.lower).toBeLessThan(imperfect.rho);
    expect(imperfect.confidenceInterval?.upper).toBeGreaterThan(imperfect.rho);
  });
  it('ranks dengan ties merata', () => {
    expect(ranks([5, 5, 1])).toEqual([2.5, 2.5, 1]);
  });
});

describe('uji beda', () => {
  const a = [1, 2, 3];
  const b = [3, 4, 5];
  it('t independen: t=-2.449, df=4', () => {
    const res = tIndependent(a, b);
    expect(res.statistic).toBeCloseTo(-2.449, 3);
    expect(res.df).toBe('4');
    expect(res.p).toBeGreaterThan(0.03);
    expect(res.p).toBeLessThan(0.08);
  });
  it('welch df lebih kecil dari pooled saat varians sama tetap simetris', () => {
    const res = tWelch([1, 2, 3, 4], [3, 4, 5, 6]);
    expect(res.statistic).toBeCloseTo(tIndependent([1, 2, 3, 4], [3, 4, 5, 6]).statistic, 9);
  });
  it('t berpasangan pada selisih [1,2,3,4]', () => {
    const res = tPaired([2, 4, 6, 8], [1, 2, 3, 4]);
    expect(res.statistic).toBeCloseTo(2.5 / (Math.sqrt(5 / 3) / 2), 9);
    expect(res.df).toBe('3');
  });
  it('anova tiga kelompok terurut', () => {
    const res = anova([[1, 2, 3], [4, 5, 6], [7, 8, 9]]);
    // SS_antar = 54, SS_dalam = 6 → F = 27 dengan df 2,6
    expect(res.statistic).toBeCloseTo(27, 6);
    expect(res.df).toBe('2, 6');
    expect(res.p).toBeLessThan(0.002);
    expect(res.effect?.value).toBeCloseTo(54 / 60, 6);
  });
  it('menolak ANOVA saat varians residual nol agar tidak menghasilkan p = 0 palsu', () => {
    expect(() => anova([[1, 1, 1], [2, 2, 2]])).toThrow('variasi di dalam setiap kelompok bernilai nol');
    expect(() => anova([[1, 1, 1], [1, 1, 1]])).toThrow('seluruh observasi memiliki nilai yang sama');
  });
  it('levene pada varians sama → p besar', () => {
    const res = levene([[1, 2, 3], [3, 4, 5], [5, 6, 7]]);
    expect(res.statistic).toBeCloseTo(0, 9);
    expect(res.p).toBeGreaterThan(0.5);
  });
  // Nilai acuan: scipy.stats.levene (center='median' dan 'mean')
  it('levene tiga kelompok varians berbeda (acuan scipy)', () => {
    const g = [[2, 3, 4, 3, 2, 4], [1, 9, 2, 12, 0, 15], [5, 6, 5, 7, 6, 5]];
    const med = levene(g);
    expect(med.statistic).toBeCloseTo(24.881656804733737, 8);
    expect(med.p).toBeCloseTo(1.7207448690517114e-5, 9);
    expect(med.df).toBe('2, 15');
    const avg = levene(g, 'mean');
    expect(avg.statistic).toBeCloseTo(31.856060606060613, 8);
    expect(avg.p).toBeCloseTo(3.984486138241142e-6, 9);
  });
  it('levene dua kelompok varians berbeda (acuan scipy)', () => {
    const g = [[10, 11, 10, 12, 11, 10, 11], [2, 20, 5, 25, 1, 18, 9]];
    const med = levene(g);
    expect(med.statistic).toBeCloseTo(14.239051094890513, 8);
    expect(med.p).toBeCloseTo(0.002654976069142, 9);
    expect(med.p).toBeLessThan(0.05);
    expect(levene(g, 'mean').statistic).toBeCloseTo(32.11759244932693, 7);
  });
  it('levene data miring: pusat median vs rata-rata (acuan scipy)', () => {
    const g = [[1, 2, 2, 3, 3, 3, 4, 30], [2, 3, 3, 4, 4, 5, 5, 6]];
    expect(levene(g).statistic).toBeCloseTo(0.8235294117647058, 8);
    expect(levene(g).p).toBeCloseTo(0.3795058553840494, 8);
    expect(levene(g, 'mean').statistic).toBeCloseTo(3.6842105263157894, 8);
  });
  it('levene kasus tepi tidak menghasilkan NaN yang bocor', () => {
    const identik = levene([[5, 5, 5], [5, 5, 5]]);
    expect(identik.p).toBe(1);
    expect(Number.isNaN(identik.statistic)).toBe(false);
    const nolDalam = levene([[1, 1, 1], [9, 9, 9]]);
    expect(Number.isNaN(nolDalam.p)).toBe(false);
    const kecil = levene([[1], [2, 3]]);
    expect(Number.isNaN(kecil.p)).toBe(true); // tidak cukup data, ditandai jelas
    expect(kecil.note).toMatch(/minimal/);
  });
});

describe('regresi', () => {
  it('regresi sederhana memulihkan garis y = 2x + 1', () => {
    const xs = [1, 2, 3, 4, 5];
    const ys = xs.map((x) => 2 * x + 1);
    const reg = linearRegression(xs, ys);
    expect(reg.slope).toBeCloseTo(2, 9);
    expect(reg.intercept).toBeCloseTo(1, 9);
    expect(reg.r2).toBeCloseTo(1, 9);
  });
  it('regresi berganda eksak dengan dua prediktor', () => {
    const X = [[1, 2], [2, 1], [3, 5], [4, 4], [5, 7], [6, 6]];
    const y = X.map((r) => 1 + 2 * r[0] - r[1]);
    const reg = multipleRegression(X, y);
    expect(reg.coefficients[0].coef).toBeCloseTo(1, 6);
    expect(reg.coefficients[1].coef).toBeCloseTo(2, 6);
    expect(reg.coefficients[2].coef).toBeCloseTo(-1, 6);
    expect(reg.r2).toBeCloseTo(1, 6);
    expect(reg.predict([2, 3])).toBeCloseTo(1 + 4 - 3, 6);
  });
  it('VIF naik saat prediktor berkorelasi tinggi', () => {
    const base = [1, 2, 3, 4, 5, 6, 7, 8];
    const X = base.map((v, i) => [v, i % 2 === 0 ? v + 0.01 : v - 0.01]);
    const y = base.map((v) => 2 * v);
    const reg = multipleRegression(X, y);
    expect(reg.vif[0]).toBeGreaterThan(10);
  });
});

describe('asumsi & instrumen', () => {
  it('normalitas tidak menolak pada sampel simetris', () => {
    const res = normalityTest([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(res.p).toBeGreaterThan(0.05);
  });
  it('normalitas menolak pada pencilan ekstrem', () => {
    const res = normalityTest([1, 1, 1, 1, 1, 1, 1, 1, 1, 100]);
    expect(res.p).toBeLessThan(0.05);
  });
  it('durbin-watson residu bolak-balik tinggi, tren rendah', () => {
    const rnd = durbinWatson([1, -1, 1, -1, 1, -1]);
    expect(rnd.statistic).toBeGreaterThan(2);
    const trend = durbinWatson([1, 2, 3, 4, 5]);
    // Σ(Δe)² = 4; Σe² = 55 → DW = 0,0727
    expect(trend.statistic).toBeCloseTo(4 / 55, 6);
  });
  it('breusch-pagan menolak pada varians membesar', () => {
    const X = [[1], [2], [3], [4], [5], [6], [7], [8], [9], [10]];
    const y = X.map((r, i) => r[0] * (i % 2 === 0 ? 1 : i));
    const res = breuschPagan(X, y);
    expect(res.statistic).toBeGreaterThan(0);
  });
  it('cronbach alpha dalam (0,1) dan item korelasi positif', () => {
    const items = [
      [5, 4, 3, 5, 4],
      [4, 3, 3, 4, 4],
      [5, 4, 2, 5, 3],
    ];
    const { alpha, perItem } = cronbachAlpha(items);
    expect(alpha).toBeGreaterThan(0);
    expect(alpha).toBeLessThan(1);
    expect(perItem).toHaveLength(3);
  });
  it('validitas memakai corrected item-total dan menandai butir acak', () => {
    const items = [
      [1, 2, 3, 4, 5, 6, 7, 8],
      [2, 3, 4, 5, 6, 7, 8, 9],
      [1, 5, 2, 4, 3, 1, 5, 2],
    ];
    const res = itemValidity(items);
    expect(res[0].r).toBeCloseTo(0.839845, 5);
    expect(res[0].valid).toBe(true);
    expect(res[2].valid).toBe(false);
    const reversed = itemValidity([
      [1, 2, 3, 4, 5, 6, 7, 8],
      [8, 7, 6, 5, 4, 3, 2, 1],
      [1, 2, 3, 4, 5, 6, 7, 8],
    ]);
    expect(reversed[1].r).toBeLessThan(0);
    expect(reversed[1].valid).toBe(false);
  });
  it('criticalR menurun saat n membesar', () => {
    expect(criticalR(10)).toBeGreaterThan(criticalR(50));
    expect(criticalR(30)).toBeCloseTo(0.361, 2);
  });
});


describe('uji nonparametrik dan kategorik — acuan scipy', () => {
  it('Mann–Whitney U eksak untuk sampel kecil tanpa ties', () => {
    // scipy.stats.mannwhitneyu([1,3,5,7], [2,4,6,8], method='exact')
    const res = mannWhitneyU([1, 3, 5, 7], [2, 4, 6, 8]);
    expect(res.statistic).toBeCloseTo(6, 10);
    expect(res.p).toBeCloseTo(0.6857142857142857, 10);
    expect(res.effect?.value).toBeCloseTo(-0.25, 10);
    expect(res.note).toMatch(/permutasi eksak/);
    expect(res.dfLabel).toBe('n₁, n₂');
  });

  it('Mann–Whitney U memakai koreksi ties dan kontinuitas', () => {
    // scipy.stats.mannwhitneyu([1,2,2,4,5], [2,3,4,4,6], method='asymptotic')
    const res = mannWhitneyU([1, 2, 2, 4, 5], [2, 3, 4, 4, 6]);
    expect(res.statistic).toBeCloseTo(8, 10);
    expect(res.p).toBeCloseTo(0.3916677922677395, 8);
    expect(res.note).toMatch(/koreksi ties/);
  });

  it('Wilcoxon signed-rank eksak mengeluarkan selisih nol', () => {
    // scipy.stats.wilcoxon([6,9,13,18,24], [5,7,10,14,19], method='exact')
    const res = wilcoxonSignedRank([6, 9, 13, 18, 24], [5, 7, 10, 14, 19]);
    expect(res.statistic).toBe(0);
    expect(res.p).toBeCloseTo(0.0625, 10);
    expect(res.effect?.value).toBeCloseTo(1, 10);
  });

  it('Wilcoxon signed-rank ties memakai varians peringkat dan koreksi kontinuitas', () => {
    // scipy.stats.wilcoxon(..., method='approx', correction=True)
    const res = wilcoxonSignedRank([3, 5, 6, 8, 12, 9], [2, 5, 4, 7, 10, 11]);
    expect(res.statistic).toBeCloseTo(4, 10);
    expect(res.p).toBeCloseTo(0.40762594770278093, 7);
  });

  it('Kruskal–Wallis memakai koreksi ties dan epsilon-kuadrat', () => {
    // scipy.stats.kruskal([1,2,2,3], [4,5,5,6], [2,3,4,4])
    const res = kruskalWallis([[1, 2, 2, 3], [4, 5, 5, 6], [2, 3, 4, 4]]);
    expect(res.statistic).toBeCloseTo(8.160326086956522, 8);
    expect(res.p).toBeCloseTo(0.016904709225411534, 7);
    expect(res.effect?.label).toBe('ε² (epsilon squared)');
  });

  it('chi-kuadrat independensi mendekati scipy chi2_contingency', () => {
    const res = chiSquareIndependence([[10, 20, 30], [6, 9, 17]]);
    expect(res.statistic).toBeCloseTo(0.27157465150403504, 8);
    expect(res.p).toBeCloseTo(0.873028283380073, 8);
    expect(res.effect?.label).toBe("Cramér's V");
  });

  it('chi-kuadrat 2×2 menerapkan koreksi Yates', () => {
    const res = chiSquareIndependence([[12, 5], [4, 9]]);
    expect(res.note).toMatch(/Yates/);
    expect(res.df).toBe('1');
    expect(res.p).toBeCloseTo(0.07232559320749553, 8);
    expect(res.effect?.value).toBeCloseTo(Math.sqrt(4.692954104718812 / 30), 8);
  });

  it('goodness-of-fit sama dengan scipy chisquare untuk frekuensi seimbang', () => {
    const res = chiSquareGoodnessOfFit([16, 18, 16, 14, 12, 12]);
    expect(res.statistic).toBeCloseTo(2, 10);
    expect(res.p).toBeCloseTo(0.8491450360846096, 8);
    expect(res.effect?.label).toBe("Cohen's w");
  });

  it('Fisher exact dua arah cocok dengan scipy dan odds ratio', () => {
    const res = fisherExact([[1, 9], [11, 3]]);
    expect(res.statistic).toBeCloseTo(0.030303030303030304, 10);
    expect(res.p).toBeCloseTo(0.0027594561852200836, 9);
  });

  it('memvalidasi bentuk tabel, nilai negatif, dan Fisher 2×2', () => {
    expect(() => chiSquareIndependence([[1, 2], [3]])).toThrow(/persegi panjang/);
    expect(() => chiSquareIndependence([[1, -1], [3, 4]])).toThrow(/tidak negatif/);
    expect(() => fisherExact([[1, 2, 3], [4, 5, 6]])).toThrow(/2 × 2/);
  });
});


describe('Shapiro–Wilk, Q–Q, dan interval kepercayaan', () => {
  it('Shapiro–Wilk W dan p sesuai acuan scipy (Royston)', () => {
    const sample = [1.2, 1.7, 2.1, 2.4, 2.8, 3.0, 3.1, 3.3, 3.7, 4.2, 4.4, 5.0];
    const res = shapiroWilkTest(sample);
    expect(res.statistic).toBeCloseTo(0.9875091559188982, 8);
    expect(res.p).toBeCloseTo(0.9988670041616671, 7);
    expect(res.name).toContain('Shapiro–Wilk');
  });

  it('Shapiro–Wilk menjaga presisi nilai-p sangat kecil pada n besar', () => {
    const sample = Array.from({ length: 5000 }, (_, i) => Math.sin(i * 1.7) + i * 0.002 + Math.cos(i * 0.17) * 0.4);
    const res = shapiroWilkTest(sample);
    expect(res.statistic).toBeCloseTo(0.9725800334161921, 8);
    expect(res.p).toBeGreaterThan(0);
    expect(res.p / 6.287746160277314e-30).toBeCloseTo(1, 5);
  });

  it('Shapiro–Wilk menandai n di luar rentang dan data konstan', () => {
    expect(Number.isNaN(shapiroWilkTest([1, 2, 3, 4, 5, 6, 7]).p)).toBe(true);
    const constant = shapiroWilkTest(Array(10).fill(4));
    expect(constant.statistic).toBe(1);
    expect(constant.p).toBe(1);
    expect(normalityTest([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).name).toContain('Shapiro');
  });

  it('Q–Q points menggunakan skor normal teoritis dan membatasi kepadatan', () => {
    const points = normalQQPoints(Array.from({ length: 1000 }, (_, i) => i + 1));
    expect(points.length).toBeLessThanOrEqual(251);
    expect(points[0].theoretical).toBeLessThan(0);
    expect(points[points.length - 1].theoretical).toBeGreaterThan(0);
  });

  it('t critical dan confidence interval menggunakan df t', () => {
    expect(tCritical(0.05, 10)).toBeCloseTo(2.2281388519649385, 6);
    const ci = tWelch([1, 2, 3, 4, 5], [2, 4, 6, 8, 10]).confidenceInterval!;
    expect(ci.lower).toBeCloseTo(-6.887741643736975, 5);
    expect(ci.upper).toBeCloseTo(0.887741643736975, 5);
  });
});

describe('validasi numerik dan kasus tepi', () => {
  it('menolak pasangan yang tidak sejajar dan variabel konstan', () => {
    expect(() => pearson([1, 2, 3], [1, 2])).toThrow(/jumlah observasi yang sama/);
    expect(() => pearson([1, 1, 1], [1, 2, 3])).toThrow(/tidak memiliki variasi/);
    expect(() => tPaired([1, 2, 3], [1, 2])).toThrow(/jumlah observasi yang sama/);
  });

  it('menangani skala data sangat kecil tanpa ambang absolut yang keliru pada Levene', () => {
    const result = levene([[0, 1e-8, 2e-8, 3e-8], [0, 1e-8, 1e-8, 1e-8]]);
    expect(Number.isFinite(result.statistic)).toBe(true);
    expect(result.statistic).toBeCloseTo(3.8571428571, 8);
  });

  it('memberi nilai ekor yang stabil untuk statistik tak hingga', () => {
    expect(chiSquareP(Infinity, 2)).toBe(0);
    expect(normCdf(-10)).toBeGreaterThan(0);
    expect(normCdf(-10)).toBeLessThan(1e-20);
  });

  it('menandai diagnostik residual nol sebagai tidak informatif', () => {
    const bp = breuschPagan([[1], [2], [3], [4]], [2, 4, 6, 8]);
    expect(Number.isNaN(bp.p)).toBe(true);
    expect(bp.note).toMatch(/residual nol/);
    const dw = durbinWatson([0, 0, 0]);
    expect(Number.isNaN(dw.statistic)).toBe(true);
    expect(dw.note).toMatch(/residual bernilai nol/);
  });

  it('tidak mengarang inferensi ketika regresi cocok sempurna', () => {
    const simple = linearRegression([1, 2, 3, 4], [3, 5, 7, 9]);
    expect(simple.r2).toBeCloseTo(1, 10);
    expect(Number.isNaN(simple.p)).toBe(true);
    const multiple = multipleRegression([[1], [2], [3], [4]], [3, 5, 7, 9]);
    expect(multiple.r2).toBeCloseTo(1, 10);
    expect(Number.isNaN(multiple.p)).toBe(true);
  });
});

