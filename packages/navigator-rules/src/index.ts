import rulesJson from './rules.json';
import scenariosJson from './scenarios.json';
import type { Candidate, MethodDef, NavQuestion, NavResult, RuleGraph, Scenario, ShowCondition } from './types';

export * from './types';
export const graph = rulesJson as unknown as RuleGraph;
export const scenarios = scenariosJson as unknown as Scenario[];

function conditionsOf(question: NavQuestion): ShowCondition[] {
  if (!question.showIf) return [];
  return Array.isArray(question.showIf) ? question.showIf : [question.showIf];
}

export function visibleQuestions(g: RuleGraph, answers: Record<string, string>): NavQuestion[] {
  return g.questions.filter((question) =>
    conditionsOf(question).every((condition) => condition.in.includes(answers[condition.question] ?? '')),
  );
}

/**
 * Telusuri semua urutan jawaban yang dapat dicapai pengguna lewat wizard.
 * Dipakai oleh pengujian untuk memastikan tidak ada jalan buntu yang tidak dijelaskan.
 */
export function enumerateAnswerPaths(g: RuleGraph): Record<string, string>[] {
  const paths: Record<string, string>[] = [];
  const walk = (answers: Record<string, string>) => {
    const next = visibleQuestions(g, answers).find((question) => !answers[question.id]);
    if (!next) {
      paths.push(answers);
      return;
    }
    for (const option of next.options) walk({ ...answers, [next.id]: option.value });
  };
  walk({});
  return paths;
}

function matches(candidate: { when: Record<string, string> }, answers: Record<string, string>): boolean {
  return Object.entries(candidate.when).every(([key, value]) => answers[key] === value);
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

export function evaluate(g: RuleGraph, answers: Record<string, string>): NavResult {
  const visible = visibleQuestions(g, answers);
  const missingQuestionIds = visible.filter((question) => !answers[question.id]).map((question) => question.id);
  if (missingQuestionIds.length > 0) {
    return {
      status: 'incomplete',
      missingQuestionIds,
      methods: [],
      alternatives: [],
      cautions: [],
      message: 'Lengkapi informasi desain dan tujuan analisis sebelum StatLab merekomendasikan metode.',
    };
  }

  if (answers.goal !== 'describe') {
    const samplingDesign = answers.sampling_design;
    if (samplingDesign === 'complex_design') {
      return {
        status: 'blocked',
        missingQuestionIds: [],
        methods: [],
        alternatives: [],
        cautions: [
          'Desain survei berstrata, berklaster/PSU, bertahap, atau berbobot memerlukan estimator varians yang menghormati desain. Inferensi SRS standar diblokir pada versi ini.',
          'Diperlukan setidaknya informasi bobot, strata, PSU/klaster, tahap pemilihan, dan FPC/replicate weights sesuai desain.',
        ],
        message: 'StatLab belum mendukung inferensi untuk desain sampel kompleks. Gunakan perangkat analisis survei yang mendukung desain tersebut.',
      };
    }
    if (samplingDesign === 'unknown') {
      return {
        status: 'blocked',
        missingQuestionIds: [],
        methods: [],
        alternatives: [],
        cautions: ['Jangan mengasumsikan sampel acak sederhana ketika proses pemilihan unit belum diketahui.'],
        message: 'Pastikan desain pengambilan data sebelum menjalankan analisis inferensial.',
      };
    }
    if (samplingDesign === 'census') {
      return {
        status: 'blocked',
        missingQuestionIds: [],
        methods: [],
        alternatives: [],
        cautions: ['Untuk sensus lengkap pada populasi terbatas, statistik deskriptif biasanya menjawab parameter populasi tersebut tanpa sampling error. Inferensi superpopulasi memerlukan target dan model eksplisit.'],
        message: 'Data ditandai sebagai sensus. Gunakan ringkasan deskriptif untuk populasi terbatas; target inferensi superpopulasi perlu dirumuskan tersendiri.',
      };
    }
  }

  if (answers.observation_design === 'unknown') {
    return {
      status: 'blocked',
      missingQuestionIds: [],
      methods: [],
      alternatives: [],
      cautions: ['Hubungan antar-pengamatan harus ditetapkan dari rancangan: independen, berpasangan, atau pengukuran berulang.'],
      message: 'Struktur pengamatan belum diketahui; rekomendasi uji ditahan untuk mencegah salah memilih metode.',
    };
  }

  const matched = g.candidates.filter((candidate) => matches(candidate, answers));
  const seen = new Set<string>();
  const methods: MethodDef[] = [];
  const cautions: string[] = [];

  for (const candidate of matched) {
    for (const id of candidate.methods) {
      if (seen.has(id)) continue;
      seen.add(id);
      const method = g.methods[id];
      if (method) methods.push(method);
    }
    cautions.push(...(candidate.cautions ?? []));
  }

  if (methods.length === 0) {
    const redirect = (g.redirects ?? []).find((item) => matches(item, answers));
    return {
      status: 'no_match',
      missingQuestionIds: [],
      methods: [],
      alternatives: [],
      cautions: unique(cautions),
      message: redirect?.message
        ?? 'Kombinasi tujuan, skala, dan desain ini belum memiliki aturan rekomendasi yang tervalidasi. Jangan memaksakan metode yang paling mirip.',
    };
  }

  // The first method in each rule is the primary candidate. Alternatives remain
  // visible but are explicitly distinguished by their estimand and conditions.
  const recommended = methods[0];
  return {
    status: 'ready',
    missingQuestionIds: [],
    methods,
    recommended,
    alternatives: methods.slice(1),
    cautions: unique(cautions),
    message: recommended.runnable
      ? 'Metode utama ditemukan. Tetap periksa pemetaan variabel, audit data, dan prasyarat sebelum menjalankan.'
      : 'Metode yang sesuai ditemukan, tetapi belum tersedia sebagai perhitungan di StatLab.',
  };
}

export function validateGraph(g: RuleGraph): string[] {
  const errors: string[] = [];
  const questionIds = new Set(g.questions.map((question) => question.id));
  const optionValues = new Map(g.questions.map((question) => [question.id, new Set(question.options.map((option) => option.value))]));

  for (const question of g.questions) {
    if (question.options.length < 2) errors.push(`Pertanyaan "${question.id}" punya kurang dari 2 opsi.`);
    if (new Set(question.options.map((option) => option.value)).size !== question.options.length) errors.push(`Opsi duplikat di pertanyaan "${question.id}".`);
    for (const condition of conditionsOf(question)) {
      if (!questionIds.has(condition.question)) errors.push(`showIf pertanyaan "${question.id}" merujuk pertanyaan tak dikenal "${condition.question}".`);
      else {
        const valid = optionValues.get(condition.question)!;
        for (const value of condition.in) if (!valid.has(value)) errors.push(`showIf pertanyaan "${question.id}" memakai nilai tak dikenal "${value}".`);
        const dependsIndex = g.questions.findIndex((item) => item.id === condition.question);
        if (dependsIndex >= g.questions.findIndex((item) => item.id === question.id)) errors.push(`Pertanyaan "${question.id}" bergantung pada "${condition.question}" yang muncul setelahnya.`);
      }
    }
  }

  for (const [index, redirect] of (g.redirects ?? []).entries()) {
    for (const [key, value] of Object.entries(redirect.when)) {
      if (!questionIds.has(key)) errors.push(`Redirect #${index}: kunci when "${key}" bukan pertanyaan yang dikenal.`);
      else if (!optionValues.get(key)!.has(value)) errors.push(`Redirect #${index}: nilai when "${key}=${value}" bukan opsi yang sah.`);
    }
    if (!redirect.message.trim()) errors.push(`Redirect #${index} tanpa pesan.`);
  }

  for (const [index, candidate] of g.candidates.entries()) {
    for (const [key, value] of Object.entries(candidate.when)) {
      if (!questionIds.has(key)) errors.push(`Kandidat #${index}: kunci when "${key}" bukan pertanyaan yang dikenal.`);
      else if (!optionValues.get(key)!.has(value)) errors.push(`Kandidat #${index}: nilai when "${key}=${value}" bukan opsi yang sah.`);
    }
    if (candidate.methods.length === 0) errors.push(`Kandidat #${index} tidak punya metode.`);
    for (const id of candidate.methods) if (!g.methods[id]) errors.push(`Kandidat #${index}: metode "${id}" tidak ada di registry.`);
  }

  for (const [id, method] of Object.entries(g.methods)) {
    if (method.id !== id) errors.push(`Method "${id}" punya field id berbeda ("${method.id}").`);
    if (method.assumptions.length === 0) errors.push(`Method "${id}" tanpa asumsi.`);
    if (method.runnable !== Boolean(method.statLabMethod)) errors.push(`Method "${id}" memiliki status runnable yang tidak konsisten dengan statLabMethod.`);
  }
  return errors;
}
