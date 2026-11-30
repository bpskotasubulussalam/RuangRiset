import { describe, expect, it } from 'vitest';
import { runTemplate, hasRunner } from './templateRunners';
import { TEMPLATES } from './templates';

// Setiap angka utama dari contoh praktik dibandingkan dengan scipy / statsmodels pada data yang sama.
const GOLD: [string, string, string][] = [["welch_t", "t", "3,31"], ["welch_t", "p", "0,003"], ["mann_whitney", "p", "0,005"], ["paired_t", "t", "4,68"], ["paired_t", "p", "< 0,001"], ["anova_one", "F", "10,45"], ["anova_one", "p", "< 0,001"], ["welch_anova", "Welch F", "5,91"], ["welch_anova", "p", "0,019"], ["kruskal_wallis", "H", "6,34"], ["kruskal_wallis", "p", "0,042"], ["chi_square", "χ²", "12,40"], ["chi_square", "p", "0,002"], ["fisher", "p (dua arah)", "0,047"], ["pearson", "r", "0,91"], ["pearson", "p", "< 0,001"], ["spearman", "ρ (Spearman)", "0,83"], ["spearman", "p", "< 0,001"], ["kendall_tau", "τ-b (Kendall)", "0,83"], ["kendall_tau", "p", "< 0,001"], ["reg_simple", "R²", "0,86"], ["reg_simple", "Slope", "6,789"], ["reg_simple", "p (slope)", "< 0,001"], ["reg_multiple", "R²", "0,89"], ["reg_multiple", "R² disesuaikan", "0,88"], ["reg_multiple", "F", "57,43"], ["reg_categorical", "R²", "0,87"], ["reg_categorical", "R² disesuaikan", "0,85"], ["chi2_gof", "χ²", "6,08"], ["chi2_gof", "p", "0,108"], ["binomial_test", "p eksak", "0,134"], ["one_sample_t", "t", "1,90"], ["one_sample_t", "p", "0,083"], ["wilcoxon_one_sample", "p", "0,006"], ["mcnemar", "p eksak", "0,077"], ["cochran_q", "Q", "16,77"], ["cochran_q", "p", "< 0,001"], ["friedman", "χ² Friedman", "15,08"], ["friedman", "p", "< 0,001"], ["anova_rm", "F", "94,43"], ["anova_rm", "ε Greenhouse–Geisser", "0,823"], ["anova_rm", "p GG", "< 0,001"], ["logistic", "χ² model", "29,14"], ["logistic", "McFadden R²", "0,55"], ["poisson_regression", "Deviance", "32,27"], ["poisson_regression", "Dispersi Pearson", "1,05"], ["stuart_maxwell", "χ² Stuart–Maxwell", "0,84"], ["stuart_maxwell", "p", "0,658"]];

const paramsOf = (id: string) => Object.fromEntries(TEMPLATES[id].params.map((p) => [p.id, p.value]));

describe('contoh praktik: kecocokan dengan scipy/statsmodels', () => {
  for (const [id, label, expected] of GOLD) {
    it(`${id} · ${label} = ${expected}`, () => {
      const out = runTemplate(id, TEMPLATES[id].csv, paramsOf(id));
      const stat = out.stats.find((s) => s.label === label);
      expect(stat, `statistik "${label}" tidak ditemukan`).toBeDefined();
      expect(stat!.value).toBe(expected);
    });
  }
});

describe('contoh praktik: kelengkapan', () => {
  it('setiap templat yang dapat dihitung berhasil dijalankan dan menghasilkan penjelasan lengkap', () => {
    for (const t of Object.values(TEMPLATES)) {
      expect(hasRunner(t.methodId), t.methodId).toBe(t.computable);
      if (!t.computable) continue;
      const out = runTemplate(t.methodId, t.csv, paramsOf(t.methodId));
      expect(out.headline.length, t.methodId).toBeGreaterThan(5);
      expect(out.reading.length, t.methodId).toBeGreaterThan(0);
      expect(out.report.length, t.methodId).toBeGreaterThan(20);
      expect(out.checks.length, t.methodId).toBeGreaterThan(0);
      expect(JSON.stringify(out), t.methodId).not.toMatch(/NaN|undefined/);
    }
  });

  it('pesan galat berbahasa Indonesia untuk data yang salah', () => {
    expect(() => runTemplate('welch_t', 'a,b\nA,1\nA,2\nA,3', {})).toThrow(/tepat 2 kelompok/);
    expect(() => runTemplate('pearson', 'x,y\n1,2\n3,abc\n4,5', {})).toThrow(/bukan angka/);
    expect(() => runTemplate('paired_t', 'id,a,b\nS1,1,2\nS1,2,3\nS2,3,5', {})).toThrow(/ID subjek harus unik/);
    expect(() => runTemplate('chi2_gof', 'k,o,p\nA,10,0.5\nB,10,0.2', {})).toThrow(/berjumlah 1/);
    expect(() => runTemplate('mcnemar', 'id,a,b\n1,Ya,Tidak\n2,Maybe,Ya', {})).toThrow(/2 kategori/);
  });

  it('toleran terhadap data kosong dan melaporkan jumlah baris yang dibuang', () => {
    const out = runTemplate('pearson', 'x,y\n1,2\n2,\n3,5\n4,8\n5,9', {});
    expect(out.checks.some((c) => /dikeluarkan/.test(c.title))).toBe(true);
  });
});
