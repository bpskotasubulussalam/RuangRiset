import { describe, expect, it } from 'vitest';
import { enumerateAnswerPaths, evaluate, graph, scenarios, validateGraph, visibleQuestions } from './index';

describe('decision graph', () => {
  it('lolos validasi skema dan status metode', () => {
    expect(validateGraph(graph)).toEqual([]);
  });

  it('skenario keputusan menghasilkan metode dengan urutan utama lebih dulu', () => {
    for (const scenario of scenarios) {
      const result = evaluate(graph, scenario.answers);
      expect(result.methods.map((method) => method.id), scenario.name).toEqual(scenario.expect);
      if (scenario.status) expect(result.status, scenario.name).toBe(scenario.status);
      else expect(result.status, scenario.name).toBe('ready');
    }
  });

  it('tidak merekomendasikan metode sebelum pertanyaan wajib lengkap', () => {
    const result = evaluate(graph, { goal: 'compare', outcome_scale: 'numeric_continuous' });
    expect(result.status).toBe('incomplete');
    expect(result.methods).toHaveLength(0);
    expect(result.missingQuestionIds).toContain('sampling_design');
  });

  it('tidak memakai normalitas sebagai sakelar pemilihan metode', () => {
    expect(graph.questions.some((question) => question.id === 'normality')).toBe(false);
    const result = evaluate(graph, {
      goal: 'compare',
      outcome_scale: 'numeric_continuous',
      group_count: '2',
      observation_design: 'independent',
      sampling_design: 'independent_units',
    });
    expect(result.recommended?.id).toBe('welch_t');
  });

  it('meminta informasi desain berpasangan vs independen', () => {
    const firstQuestions = visibleQuestions(graph, { goal: 'compare' });
    expect(firstQuestions.map((question) => question.id)).toEqual([
      'goal', 'outcome_scale', 'group_count', 'sampling_design',
    ]);
    // Struktur pengamatan baru ditanyakan setelah jumlah kelompok diketahui (≥ 2 kelompok/kondisi).
    expect(visibleQuestions(graph, { goal: 'compare', group_count: '2' }).map((question) => question.id)).toContain('observation_design');
    expect(visibleQuestions(graph, { goal: 'compare', group_count: '1' }).map((question) => question.id)).not.toContain('observation_design');
    const missingDesign = evaluate(graph, {
      goal: 'compare', outcome_scale: 'numeric_continuous', group_count: '2', sampling_design: 'independent_units',
    });
    expect(missingDesign.status).toBe('incomplete');
    expect(missingDesign.missingQuestionIds).toContain('observation_design');
  });

  it('memblokir desain sampel kompleks dan desain tidak diketahui', () => {
    for (const sampling_design of ['complex_design', 'unknown']) {
      const result = evaluate(graph, {
        goal: 'compare', outcome_scale: 'numeric_continuous', group_count: '2',
        observation_design: 'independent', sampling_design,
      });
      expect(result.status).toBe('blocked');
      expect(result.methods).toHaveLength(0);
    }
  });

  it('menampilkan kandidat yang belum tersedia sebagai non-runnable', () => {
    const result = evaluate(graph, {
      goal: 'compare', outcome_scale: 'nominal', nominal_levels: 'binary', group_count: '2',
      observation_design: 'dependent', sampling_design: 'independent_units',
    });
    expect(result.recommended?.id).toBe('mcnemar');
    expect(result.recommended?.runnable).toBe(false);
    expect(result.recommended?.statLabMethod).toBeUndefined();
  });

  it('tidak pernah menawarkan pilihan yang mustahil secara desain', () => {
    // Opsi "berpasangan/berulang" tidak boleh muncul untuk satu kelompok; kategori nominal hanya ditanya bila outcome nominal.
    expect(visibleQuestions(graph, { goal: 'compare', outcome_scale: 'numeric_continuous', group_count: '1' }).map((q) => q.id)).not.toContain('observation_design');
    expect(visibleQuestions(graph, { goal: 'compare', outcome_scale: 'numeric_continuous' }).map((q) => q.id)).not.toContain('nominal_levels');
    expect(visibleQuestions(graph, { goal: 'goodness_of_fit' }).map((q) => q.id)).not.toContain('outcome_scale');
    expect(visibleQuestions(graph, { goal: 'associate', outcome_scale: 'nominal', predictor_scale: 'nominal' }).map((q) => q.id)).not.toContain('relationship_form');
    expect(visibleQuestions(graph, { goal: 'associate', outcome_scale: 'ordinal', predictor_scale: 'numeric' }).map((q) => q.id)).not.toContain('relationship_form');
    expect(visibleQuestions(graph, { goal: 'associate', outcome_scale: 'numeric_continuous', predictor_scale: 'numeric' }).map((q) => q.id)).toContain('relationship_form');
    expect(visibleQuestions(graph, { goal: 'predict', outcome_scale: 'nominal' }).map((q) => q.id)).not.toContain('predictor_type');
  });

  describe('keselarasan statistik pada seluruh jalur jawaban', () => {
    const paths = enumerateAnswerPaths(graph);
    const results = paths.map((answers) => ({ answers, result: evaluate(graph, answers) }));

    it('hanya memiliki jalan buntu yang dijelaskan dengan pengarahan khusus', () => {
      const redirectMessages = new Set((graph.redirects ?? []).map((redirect) => redirect.message));
      const dead = results.filter(({ result }) => result.status === 'no_match');
      for (const { answers, result } of dead) {
        expect(redirectMessages.has(result.message ?? ''), JSON.stringify(answers)).toBe(true);
      }
      // Regresi: versi lama memiliki 62 jalan buntu tanpa penjelasan pada 105 jalur sah.
      expect(dead.length).toBeLessThanOrEqual(8);
    });

    it('setiap jalur lengkap dan tidak mengandung jawaban di luar pertanyaan yang tampil', () => {
      for (const { answers } of results) {
        const visibleIds = new Set(visibleQuestions(graph, answers).map((question) => question.id));
        expect(Object.keys(answers).every((key) => visibleIds.has(key)), JSON.stringify(answers)).toBe(true);
        expect(evaluate(graph, answers).status).not.toBe('incomplete');
      }
    });

    it('rancangan berpasangan/berulang tidak pernah diarahkan ke uji kelompok independen, dan sebaliknya', () => {
      const independentOnly = new Set(['welch_t', 'mann_whitney', 'anova_one', 'welch_anova', 'kruskal_wallis', 'chi_square', 'fisher']);
      const dependentOnly = new Set(['paired_t', 'wilcoxon', 'anova_rm', 'friedman', 'mcnemar', 'cochran_q', 'stuart_maxwell']);
      for (const { answers, result } of results) {
        if (answers.goal !== 'compare' || result.status !== 'ready') continue;
        const ids = result.methods.map((method) => method.id);
        if (answers.observation_design === 'dependent') expect(ids.some((id) => independentOnly.has(id)), JSON.stringify(answers)).toBe(false);
        if (answers.observation_design === 'independent') expect(ids.some((id) => dependentOnly.has(id)), JSON.stringify(answers)).toBe(false);
      }
    });

    it('metode khusus outcome biner hanya direkomendasikan untuk outcome biner', () => {
      const binaryOnly = new Set(['mcnemar', 'cochran_q', 'logistic', 'binomial_test']);
      const multiOnly = new Set(['multinomial_logistic', 'stuart_maxwell']);
      for (const { answers, result } of results) {
        if (result.status !== 'ready' || answers.outcome_scale !== 'nominal' || answers.goal === 'associate') continue;
        const ids = result.methods.map((method) => method.id);
        if (answers.nominal_levels === 'multi') expect(ids.some((id) => binaryOnly.has(id) && id !== 'binomial_test'), JSON.stringify(answers)).toBe(false);
        if (answers.nominal_levels === 'binary') expect(ids.some((id) => multiOnly.has(id)), JSON.stringify(answers)).toBe(false);
      }
    });

    it('metode peringkat/numerik dibatasi menurut skala outcome', () => {
      const needNumeric = new Set(['welch_t', 'paired_t', 'anova_one', 'welch_anova', 'anova_rm', 'one_sample_t', 'pearson', 'reg_simple', 'reg_multiple']);
      for (const { answers, result } of results) {
        if (result.status !== 'ready') continue;
        const ids = result.methods.map((method) => method.id);
        if (answers.outcome_scale === 'ordinal' || answers.outcome_scale === 'nominal') {
          expect(ids.some((id) => needNumeric.has(id)), JSON.stringify(answers)).toBe(false);
        }
      }
    });

    it('Fisher hanya diusulkan untuk perbandingan dua kelompok biner atau asosiasi nominal', () => {
      for (const { answers, result } of results) {
        if (!result.methods.some((method) => method.id === 'fisher')) continue;
        const okCompare = answers.goal === 'compare' && answers.group_count === '2' && answers.nominal_levels === 'binary';
        const okAssociate = answers.goal === 'associate' && answers.outcome_scale === 'nominal' && answers.predictor_scale === 'nominal';
        expect(okCompare || okAssociate, JSON.stringify(answers)).toBe(true);
      }
    });

    it('metode yang dapat dijalankan di StatLab memiliki padanan runner yang dikenal', () => {
      const known = new Set(['ttest', 'mann_whitney', 'paired', 'wilcoxon', 'anova', 'kruskal_wallis', 'chi2_independence', 'fisher', 'pearson', 'spearman', 'reg1', 'regk', 'chi2_gof']);
      const runnable = Object.values(graph.methods).filter((method) => method.runnable);
      expect(runnable.map((method) => method.statLabMethod).sort()).toEqual([...known].sort());
    });
  });
});
