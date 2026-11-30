/**
 * Model dan logika murni menu Rancang Penelitian.
 *
 * Dipisahkan dari komponen React agar setiap aturan (gerbang tahap, kesesuaian
 * skala, validasi struktur data, draf) dapat diuji otomatis, termasuk untuk
 * memastikan setiap template contoh benar secara metodologis.
 */
import { uid } from '../../lib/engine';
import { DESIGNS, SAMPLINGS, SCENARIOS, TEST_DECISIONS, type Scenario } from './data';
import { SCENARIO_EXAMPLES, type ScenarioExample } from './templates';

export const FLOW_VERSION = 2;

export const QUANTITATIVE_INSTRUMENTS = ['Kuesioner', 'Tes/alat ukur terstandar', 'Lembar observasi terstruktur', 'Data administratif/dataset sekunder'];
export const QUALITATIVE_INSTRUMENTS = ['Wawancara mendalam', 'Diskusi kelompok terarah (FGD)', 'Observasi lapangan', 'Studi dokumen/arsip'];
export const ANALYSIS_GOALS_REQUIRING_X = ['hubungan', 'perbedaan2', 'perbedaan3', 'berpasangan', 'prediksi', 'kategori'];
/** Tujuan analisis yang menurut definisinya memakai TEPAT satu variabel X. */
export const SINGLE_X_GOALS = ['hubungan', 'perbedaan2', 'perbedaan3', 'berpasangan', 'kategori'];

export const STEPS = [
  { label: 'Masalah & tujuan', title: 'Masalah, celah, dan tujuan', purpose: 'Menetapkan persoalan yang layak diteliti serta pertanyaan yang dapat dijawab dengan bukti.', output: 'Rumusan masalah, pertanyaan, tujuan, dan batasan penelitian.' },
  { label: 'Pendekatan', title: 'Pendekatan penelitian', purpose: 'Menentukan jenis bukti yang dibutuhkan: angka, pengalaman/konteks, atau kombinasi keduanya.', output: 'Pilihan pendekatan beserta alasan metodologisnya.' },
  { label: 'Desain', title: 'Desain penelitian', purpose: 'Memilih strategi untuk mengumpulkan bukti yang benar-benar menjawab pertanyaan.', output: 'Desain yang konsisten dengan pendekatan dan tujuan penelitian.' },
  { label: 'Populasi & sampel', title: 'Unit, populasi, dan pemilihan sampel/informan', purpose: 'Menjelaskan siapa atau apa yang diteliti dan bagaimana unit dipilih.', output: 'Target penelitian, teknik pemilihan, serta dasar jumlah sampel/informan.' },
  { label: 'Variabel & instrumen', title: 'Operasionalisasi dan pengumpulan data', purpose: 'Menerjemahkan konsep menjadi ukuran/indikator atau panduan penggalian data.', output: 'Definisi operasional, indikator, sumber data, dan instrumen awal.' },
  { label: 'Analisis', title: 'Rencana analisis data', purpose: 'Menentukan cara menjawab pertanyaan sebelum melihat hasil, termasuk asumsi dan batas interpretasi.', output: 'Metode analisis dan alasan pemilihannya.' },
  { label: 'Etika & mutu', title: 'Etika dan mutu penelitian', purpose: 'Menjaga partisipan, data, dan proses penelitian agar dapat dipertanggungjawabkan.', output: 'Rencana persetujuan, perlindungan data, mitigasi risiko, dan mutu bukti.' },
  { label: 'Draf metode', title: 'Rangkuman rancangan penelitian', purpose: 'Menyatukan keputusan menjadi draf metode dan rencana penyajian hasil.', output: 'Draf yang tersimpan di Ruang Kerja untuk ditinjau dan disempurnakan.' },
] as const;

export type Paradigm = 'kuantitatif' | 'kualitatif' | 'campuran';
export type TemplateMode = '' | 'lengkap' | 'kerangka';

export interface RsSession {
  id: string;
  flowVersion: number;
  stepDone: number;
  view: number;
  scenarioId: string;
  /** Cara template dimuat: contoh lengkap (belajar) atau hanya kerangka. */
  templateMode: TemplateMode;
  title: string;
  problemContext: string;
  researchGap: string;
  question: string;
  objective: string;
  scope: string;
  varIndep: string;
  varDep: string;
  focus: string;
  h0: string;
  h1: string;
  paradigm: Paradigm | '';
  mixedDesign: string;
  rationale: string;
  designId: string;
  populationDesc: string;
  populationN: string;
  sampleN: string;
  samplingId: string;
  qualSamplingId: string;
  sampleRationale: string;
  sampleAdequacy: string;
  instrumentType: string;
  qualInstrument: string;
  dataSource: string;
  scale: string;
  scaleX: string;
  scaleY: string;
  xDefinition: string;
  yDefinition: string;
  xIndicator: string;
  yIndicator: string;
  qualGuide: string;
  items: string[];
  goal: string;
  testId: string;
  /** Banyak kelompok/kategori/kondisi pada X (diisi pada tahap analisis). */
  levelsX: string;
  /** Banyak kategori pada Y (hanya untuk uji asosiasi dua variabel kategorik). */
  levelsY: string;
  qualAnalysis: string;
  integrationStrategy: string;
  alpha: string;
  ethicsReview: string;
  reviewReason: string;
  consentPlan: string;
  privacyPlan: string;
  riskPlan: string;
  qualityPlan: string;
  methodText: string;
  resultText: string;
  draftStale: boolean;
  saved: boolean;
}

export function freshSession(): RsSession {
  return {
    id: uid(), flowVersion: FLOW_VERSION, stepDone: 0, view: 0,
    scenarioId: '', templateMode: '', title: '', problemContext: '', researchGap: '', question: '', objective: '', scope: '',
    varIndep: '', varDep: '', focus: '', h0: '', h1: '',
    paradigm: '', mixedDesign: '', rationale: '', designId: '',
    populationDesc: '', populationN: '', sampleN: '', samplingId: '', qualSamplingId: '',
    sampleRationale: '', sampleAdequacy: '',
    instrumentType: '', qualInstrument: '', dataSource: '', scale: '', scaleX: '', scaleY: '',
    xDefinition: '', yDefinition: '', xIndicator: '', yIndicator: '', qualGuide: '', items: ['', '', ''],
    goal: '', testId: '', levelsX: '', levelsY: '', qualAnalysis: '', integrationStrategy: '', alpha: '0.05',
    ethicsReview: '', reviewReason: '', consentPlan: '', privacyPlan: '', riskPlan: '', qualityPlan: '',
    methodText: '', resultText: '', draftStale: false, saved: false,
  };
}

export const SCENARIOS_BY_ID = new Map(SCENARIOS.map((scenario) => [scenario.id, scenario]));

export function migrateSession(saved: Partial<RsSession> & { stepDone?: number; view?: number }): RsSession {
  const base = freshSession();
  const merged = { ...base, ...saved } as RsSession;
  if ((saved.flowVersion ?? 1) < FLOW_VERSION) {
    const oldDone = Math.max(0, Math.min(7, Number(saved.stepDone) || 0));
    const oldView = Math.max(0, Math.min(6, Number(saved.view) || 0));
    // Versi lama memiliki tujuh tahap dan belum memiliki tahap etika.
    // Sesi lama yang selesai diarahkan ke tahap etika, bukan ditandai selesai otomatis.
    merged.stepDone = oldDone === 7 ? 6 : oldDone;
    merged.view = oldView === 6 ? 6 : oldView;
    if (oldDone === 7) {
      merged.saved = false;
      merged.draftStale = Boolean(merged.methodText || merged.resultText);
    }
    if (merged.paradigm === 'kualitatif' && !merged.qualSamplingId) merged.qualSamplingId = merged.samplingId;
    const selectedScenario = SCENARIOS_BY_ID.get(merged.scenarioId);
    if (!merged.problemContext && selectedScenario) merged.problemContext = selectedScenario.context;
    if (!merged.alpha) merged.alpha = '0.05';
    merged.flowVersion = FLOW_VERSION;
  }
  // Sesi yang disimpan sebelum ada isian "jumlah kelompok": sisipkan nilai yang
  // pasti dari tujuan analisis agar sesi lama tidak tiba-tiba tertahan.
  if (!merged.levelsX) {
    if (merged.goal === 'perbedaan2' || merged.goal === 'berpasangan') merged.levelsX = '2';
    else if (merged.goal === 'perbedaan3') merged.levelsX = '3';
  }
  merged.stepDone = Math.max(0, Math.min(STEPS.length, Number(merged.stepDone) || 0));
  merged.view = Math.max(0, Math.min(STEPS.length - 1, Number(merged.view) || 0));
  if (!Array.isArray(merged.items)) merged.items = ['', '', ''];
  return merged;
}

export function isQuantitative(s: RsSession) {
  return s.paradigm === 'kuantitatif' || s.paradigm === 'campuran';
}

export function isQualitative(s: RsSession) {
  return s.paradigm === 'kualitatif' || s.paradigm === 'campuran';
}

const GOAL_LABELS: Record<string, string> = {
  hubungan: 'hubungan dua variabel', perbedaan2: 'perbandingan dua kelompok independen', perbedaan3: 'perbandingan tiga kelompok atau lebih',
  berpasangan: 'perbandingan dua pengukuran berpasangan', prediksi: 'pemodelan/prediksi outcome numerik', kategori: 'asosiasi dua variabel kategorik', deskriptif: 'deskripsi',
};

/** Merapikan isian agar menyatu dalam kalimat: buang titik akhir dan (opsional) huruf kecil di awal. */
const clause = (text: string, lower = false) => {
  const t = text.trim().replace(/[.\s]+$/, '');
  return lower && /^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;
};

export function getDraft(s: RsSession): { method: string; result: string } {
  const design = DESIGNS.find((item) => item.id === s.designId && item.paradigm === s.paradigm);
  const quantSampling = isQuantitative(s) ? SAMPLINGS.find((item) => item.id === s.samplingId && item.approaches.includes('kuantitatif')) : undefined;
  const qualSampling = isQualitative(s) ? SAMPLINGS.find((item) => item.id === s.qualSamplingId && item.approaches.includes('kualitatif')) : undefined;
  const inferential = isQuantitative(s) && !!s.goal && s.goal !== 'deskriptif';
  const method = [
    `Penelitian berjudul “${s.title || '(judul belum diisi)'}” bertujuan ${s.objective ? clause(s.objective, true) : '(tujuan penelitian belum dirumuskan)'}. `,
    `Penelitian menggunakan pendekatan ${s.paradigm || '(belum dipilih)'}${design ? ` dengan desain ${design.name}` : ''}. `,
    s.rationale ? `Pendekatan dipilih karena ${clause(s.rationale, true)}. ` : '',
    s.populationDesc ? `Unit/target penelitian adalah ${s.populationDesc}. ` : '',
    isQuantitative(s) && s.populationN ? `Ukuran populasi yang diketahui adalah N = ${s.populationN}. ` : '',
    isQuantitative(s) && s.sampleN ? `Rencana sampel kuantitatif adalah n = ${s.sampleN}, dengan pertimbangan: ${s.sampleRationale ? clause(s.sampleRationale) : '(dasar jumlah sampel belum dijelaskan)'}. ` : '',
    quantSampling ? `Unit kuantitatif dipilih menggunakan teknik ${quantSampling.name.toLowerCase()}. ` : '',
    isQualitative(s) && s.sampleAdequacy ? `Kecukupan informan/data kualitatif direncanakan berdasarkan ${clause(s.sampleAdequacy, true)}. ` : '',
    qualSampling ? `Informan/kasus kualitatif dipilih menggunakan ${qualSampling.name.toLowerCase()}. ` : '',
    isQuantitative(s) && s.varDep ? `Outcome/variabel hasil yang menjadi fokus pengukuran adalah ${s.varDep}${s.yDefinition ? `, yang didefinisikan sebagai ${s.yDefinition}` : ''}${s.yIndicator ? ` dengan indikator ${s.yIndicator}` : ''}${s.scaleY ? ` pada skala ${s.scaleY}` : ''}. ` : '',
    isQuantitative(s) && s.varIndep ? `Variabel penjelas/pembanding/pengelompokan yang dikaji adalah ${s.varIndep}${s.xDefinition ? `, didefinisikan sebagai ${s.xDefinition}` : ''}${s.xIndicator ? ` dengan indikator ${s.xIndicator}` : ''}${s.scaleX ? ` pada skala ${s.scaleX}` : ''}. ` : '',
    isQuantitative(s) && s.dataSource ? `Sumber data kuantitatif: ${s.dataSource}. ` : '',
    isQuantitative(s) && s.instrumentType ? `Data kuantitatif dikumpulkan menggunakan ${s.instrumentType.toLowerCase()}. ` : '',
    isQualitative(s) && s.focus ? `Fokus kualitatif adalah ${s.focus}. ` : '',
    isQualitative(s) && s.qualInstrument ? `Data kualitatif dikumpulkan melalui ${s.qualInstrument.toLowerCase()}. ` : '',
    isQualitative(s) && s.qualGuide ? `Panduan penggalian data mencakup: ${s.qualGuide}. ` : '',
    isQuantitative(s) && s.h0 ? `Hipotesis nol (H0): ${s.h0}. ` : '',
    isQuantitative(s) && s.h1 ? `Hipotesis alternatif (H1): ${s.h1}. ` : '',
    isQuantitative(s) && s.testId ? `Rencana analisis kuantitatif${GOAL_LABELS[s.goal] ? ` untuk ${GOAL_LABELS[s.goal]}` : ''}: ${TEST_DECISIONS.find((item) => item.id === s.testId && item.approaches.includes(s.paradigm as Paradigm) && item.goals.includes(s.goal))?.name ?? '(metode perlu dipilih ulang)'}. ` : '',
    inferential ? 'Pengujian hipotesis dilakukan dua arah dan keputusan statistik dilengkapi estimasi interval kepercayaan serta ukuran efek. ' : '',
    isQualitative(s) && s.qualAnalysis ? `Rencana analisis kualitatif: ${TEST_DECISIONS.find((item) => item.id === s.qualAnalysis && item.goals.includes('tematik') && item.approaches.includes(s.paradigm as Paradigm))?.name ?? '(metode perlu dipilih ulang)'}. ` : '',
    s.paradigm === 'campuran' && s.integrationStrategy ? `Integrasi hasil dilakukan melalui ${clause(s.integrationStrategy, true)}. ` : '',
  ].join('');

  const result = s.paradigm === 'kualitatif'
    ? `Rencana penyajian temuan akan menguraikan tema/kategori yang dibangun dari data, disertai bukti yang relevan seperti kutipan atau catatan observasi. Interpretasi perlu menunjukkan bagaimana proses analisis mendukung setiap tema serta mempertimbangkan konteks dan refleksivitas peneliti.`
    : s.paradigm === 'campuran'
      ? `Hasil kuantitatif akan disajikan dengan estimasi yang relevan, ukuran ketidakpastian, dan ukuran efek bila sesuai. Hasil kualitatif akan disajikan sebagai tema/kategori beserta bukti pendukung. Kedua strand kemudian diintegrasikan melalui ${s.integrationStrategy || '(strategi integrasi belum ditetapkan)'}; perbedaan temuan perlu dibahas, bukan dihilangkan.${s.goal && s.goal !== 'deskriptif' ? ` Taraf signifikansi yang direncanakan untuk komponen inferensial adalah α = ${s.alpha || '0,05'}.` : ''}`
      : `Hasil akan disajikan sesuai tujuan analisis.${s.goal && s.goal !== 'deskriptif' ? ` Untuk analisis inferensial, laporkan estimasi, ukuran ketidakpastian (misalnya interval kepercayaan), nilai-p bila relevan, dan ukuran efek; interpretasi juga mempertimbangkan arti substantif. Taraf signifikansi yang direncanakan adalah α = ${s.alpha || '0,05'}.` : ' Untuk tujuan deskriptif, sajikan ringkasan yang sesuai skala dan distribusi data tanpa menyimpulkan hubungan atau perbedaan yang tidak diuji.'} Jangan menuliskan hasil empiris sebelum data benar-benar dianalisis.`;
  return { method: method.trim(), result };
}

export function getSamplingCheck(s: RsSession) {
  const n = Number(s.sampleN);
  const N = Number(s.populationN);
  const validN = s.sampleN.trim() !== '' && Number.isInteger(n) && n > 0 && (!s.populationN.trim() || (Number.isInteger(N) && N > 0 && n <= N));
  const quantSampling = SAMPLINGS.find((item) => item.id === s.samplingId && item.approaches.includes('kuantitatif'));
  const qualSampling = SAMPLINGS.find((item) => item.id === s.qualSamplingId && item.approaches.includes('kualitatif'));
  if (s.paradigm === 'kuantitatif') return !!quantSampling && validN && s.sampleRationale.trim().length >= 20;
  if (s.paradigm === 'kualitatif') return !!qualSampling && s.sampleAdequacy.trim().length >= 20;
  if (s.paradigm === 'campuran') return !!quantSampling && validN && s.sampleRationale.trim().length >= 20 && !!qualSampling && s.sampleAdequacy.trim().length >= 20;
  return false;
}

export function getInstrumentCheck(s: RsSession) {
  const goalNeedsX = ANALYSIS_GOALS_REQUIRING_X.includes(s.goal);
  const quantOk = QUANTITATIVE_INSTRUMENTS.includes(s.instrumentType) && !!s.dataSource && !!s.scaleY && s.varDep.trim().length >= 2
    && s.yDefinition.trim().length >= 10 && s.yIndicator.trim().length >= 5
    && (!goalNeedsX || s.varIndep.trim().length >= 2)
    && (!s.varIndep.trim() || (!!s.scaleX && s.xDefinition.trim().length >= 10 && s.xIndicator.trim().length >= 5))
    && (s.instrumentType !== 'Kuesioner' || s.items.some((item) => item.trim().length >= 10));
  const qualOk = QUALITATIVE_INSTRUMENTS.includes(s.qualInstrument) && s.focus.trim().length >= 10 && s.qualGuide.trim().length >= 20;
  if (s.paradigm === 'kuantitatif') return quantOk;
  if (s.paradigm === 'kualitatif') return qualOk;
  if (s.paradigm === 'campuran') return quantOk && qualOk;
  return false;
}

/** Memisahkan nama prediktor dengan titik koma/baris baru; titik koma di dalam tanda kurung diabaikan. */
export function getPredictorNames(value: string) {
  const names: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of value) {
    if (ch === '(') depth++;
    if (ch === ')') depth = Math.max(0, depth - 1);
    if ((ch === ';' || ch === '\n') && depth === 0) { names.push(current); current = ''; } else current += ch;
  }
  names.push(current);
  return names.map((name) => name.trim()).filter(Boolean);
}

export function getScaleCompatibilityError(methodId: string, s: RsSession): string | null {
  const numeric = (scale: string) => scale === 'interval' || scale === 'rasio';
  const rankedOrNumeric = (scale: string) => ['ordinal', 'interval', 'rasio'].includes(scale);
  const categorical = (scale: string) => scale === 'nominal' || scale === 'ordinal';
  if (methodId === 'descriptive') return null;
  if (methodId === 'pearson' && (!numeric(s.scaleX) || !numeric(s.scaleY))) return 'Korelasi Pearson memerlukan dua variabel numerik dengan hubungan linear yang relevan. Periksa kembali skala X dan Y.';
  if (methodId === 'spearman' && (!rankedOrNumeric(s.scaleX) || !rankedOrNumeric(s.scaleY))) return 'Korelasi Spearman memerlukan data yang dapat diurutkan, seperti ordinal atau numerik. Variabel nominal tanpa urutan tidak sesuai.';
  if (['ttest', 'anova'].includes(methodId) && (!numeric(s.scaleY) || !categorical(s.scaleX))) return 'Uji t/ANOVA memerlukan outcome numerik (Y) dan variabel kelompok kategorik (X).';
  if (['mann_whitney', 'kruskal_wallis'].includes(methodId) && (!rankedOrNumeric(s.scaleY) || !categorical(s.scaleX))) return 'Uji berbasis peringkat ini memerlukan outcome ordinal/numerik dan variabel kelompok kategorik.';
  if (methodId === 'paired' && (!numeric(s.scaleY) || !categorical(s.scaleX))) return 'Uji t berpasangan memerlukan outcome numerik dan penanda kondisi/waktu pasangan. Pastikan unit yang sama diukur pada kedua kondisi.';
  if (methodId === 'wilcoxon' && (!rankedOrNumeric(s.scaleY) || !categorical(s.scaleX))) return 'Wilcoxon signed-rank memerlukan outcome yang dapat diukur/diurutkan serta penanda kondisi pasangan. Pastikan pasangan benar dan unit antar pasangan independen.';
  if (['reg1', 'regk'].includes(methodId) && (!numeric(s.scaleY) || !numeric(s.scaleX))) return 'Regresi linear memerlukan outcome numerik dan prediktor numerik yang dapat dimasukkan ke model. Kategori perlu dikodekan dengan tepat sebelum analisis.';
  if (['chi2_independence', 'fisher'].includes(methodId) && (!categorical(s.scaleX) || !categorical(s.scaleY))) return 'Chi-square/Fisher memerlukan dua variabel kategorik. Periksa skala X dan Y serta struktur tabel kontingensi.';
  return null;
}

function positiveInt(value: string): number | null {
  if (!value.trim()) return null;
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/**
 * Struktur data yang dituntut tujuan/metode analisis: banyaknya variabel X dan
 * banyaknya kelompok/kategori. Aturan ini mencegah pasangan keliru seperti uji t
 * untuk tiga kelompok, Fisher untuk tabel 3×3, atau satu uji chi-square untuk
 * beberapa variabel X sekaligus.
 */
export function getDataStructureError(s: RsSession): string | null {
  if (!isQuantitative(s) || !s.goal) return null;
  if (SINGLE_X_GOALS.includes(s.goal)) {
    const names = getPredictorNames(s.varIndep);
    if (names.length > 1) {
      return `Tujuan analisis ini memakai satu variabel X, tetapi Anda menuliskan ${names.length} variabel (dipisah titik koma). Pilih satu variabel utama untuk uji ini. Variabel lain dianalisis dengan uji terpisah (laporkan sebagai analisis tambahan dan perhatikan penyesuaian untuk banyak uji) atau gunakan regresi berganda bila outcome numerik.`;
    }
  }
  const x = positiveInt(s.levelsX);
  const y = positiveInt(s.levelsY);
  if (s.goal === 'perbedaan2') {
    if (x === null) return 'Isi banyak kelompok pada X. Perbandingan dua kelompok independen memerlukan tepat 2 kelompok.';
    if (x !== 2) return `Anda menetapkan ${x} kelompok. Uji dua kelompok (uji t/Mann–Whitney) hanya untuk 2 kelompok; untuk 3 kelompok atau lebih pilih tujuan "membandingkan tiga kelompok atau lebih" agar tidak terjadi banyak uji berulang.`;
  }
  if (s.goal === 'perbedaan3') {
    if (x === null) return 'Isi banyak kelompok pada X (minimal 3).';
    if (x < 3) return 'ANOVA/Kruskal–Wallis memerlukan 3 kelompok atau lebih. Untuk 2 kelompok gunakan uji dua kelompok.';
  }
  if (s.goal === 'berpasangan') {
    if (x === null) return 'Isi banyak kondisi/waktu pengukuran. Uji berpasangan memerlukan tepat 2 pengukuran pada unit yang sama.';
    if (x !== 2) return 'Uji berpasangan membandingkan tepat 2 pengukuran. Untuk 3 pengukuran atau lebih diperlukan analisis ukuran berulang (di luar kandidat StatLab).';
  }
  if (s.goal === 'kategori') {
    if (x === null || y === null) return 'Isi banyak kategori pada X dan pada Y untuk menentukan ukuran tabel kontingensi.';
    if (x < 2 || y < 2) return 'Setiap variabel kategorik memerlukan minimal 2 kategori.';
    if (s.testId === 'fisher' && (x !== 2 || y !== 2)) return `Fisher exact di StatLab hanya untuk tabel 2×2, sedangkan rancangan Anda ${x}×${y}. Gunakan chi-square atau gabungkan kategori secara bermakna.`;
  }
  return null;
}

export function getAnalysisCheck(s: RsSession) {
  const qualMethod = TEST_DECISIONS.find((item) => item.id === s.qualAnalysis);
  const qualOk = !!qualMethod && qualMethod.goals.includes('tematik') && qualMethod.approaches.includes(s.paradigm as Paradigm);
  if (s.paradigm === 'kualitatif') return qualOk;
  const quantMethod = TEST_DECISIONS.find((item) => item.id === s.testId);
  const predictors = getPredictorNames(s.varIndep);
  const predictionCountOk = s.goal !== 'prediksi' || (s.testId === 'reg1' ? predictors.length === 1 : s.testId === 'regk' ? predictors.length >= 2 : false);
  const quantOk = !!s.goal && (!ANALYSIS_GOALS_REQUIRING_X.includes(s.goal) || s.varIndep.trim().length >= 2)
    && predictionCountOk && !!quantMethod && quantMethod.goals.includes(s.goal) && quantMethod.approaches.includes(s.paradigm as Paradigm)
    && !getScaleCompatibilityError(s.testId, s) && !getDataStructureError(s);
  if (s.paradigm === 'campuran') return quantOk && qualOk && s.integrationStrategy.trim().length >= 20;
  return quantOk;
}

export function qualityChecks(s: RsSession) {
  const design = DESIGNS.find((item) => item.id === s.designId);
  const checks = [
    { ok: s.title.trim().length >= 8 && s.problemContext.trim().length >= 20 && s.researchGap.trim().length >= 15 && s.question.trim().length >= 15 && s.objective.trim().length >= 15 && s.scope.trim().length >= 10, label: 'Masalah, celah, pertanyaan, tujuan, dan batasan saling terhubung' },
    { ok: !!s.paradigm && s.rationale.trim().length >= 20, label: 'Pendekatan dipilih dengan alasan yang sesuai pertanyaan' },
    { ok: !!design && design.paradigm === s.paradigm, label: 'Desain penelitian sesuai dengan pendekatan' },
    { ok: s.populationDesc.trim().length >= 10 && getSamplingCheck(s), label: 'Unit penelitian dan strategi sampling/informan memiliki dasar yang jelas' },
    { ok: getInstrumentCheck(s), label: 'Konsep, indikator, sumber data, dan instrumen telah direncanakan' },
    { ok: getAnalysisCheck(s), label: 'Metode analisis sesuai dengan tujuan, skala, dan struktur data' },
    { ok: !!s.ethicsReview && s.consentPlan.trim().length >= 15 && s.privacyPlan.trim().length >= 15 && s.riskPlan.trim().length >= 15 && s.qualityPlan.trim().length >= 20, label: 'Etika, perlindungan data, risiko, dan mutu penelitian dipertimbangkan' },
    { ok: (s.methodText || getDraft(s).method).trim().length >= 50 && (s.resultText || getDraft(s).result).trim().length >= 30 && !s.draftStale, label: 'Draf metode dan rencana interpretasi telah ditinjau' },
  ];
  return checks;
}

const DIRECTIONAL_H1 = /\b(positif|negatif|lebih\s+(?:tinggi|rendah|besar|kecil|baik|buruk)|meningkat|menurun|bertambah|berkurang)\b/i;

/**
 * Pengingat metodologis yang TIDAK menghalangi tahap (bukan galat), tetapi
 * perlu dibaca pemula karena sering menjadi sumber kekeliruan.
 */
export function getSoftWarnings(s: RsSession): string[] {
  const notes: string[] = [];
  if (!isQuantitative(s)) return notes;
  const inferential = !!s.goal && s.goal !== 'deskriptif';
  const n = positiveInt(s.sampleN);
  const quantSampling = SAMPLINGS.find((item) => item.id === s.samplingId && item.approaches.includes('kuantitatif'));

  if (inferential && s.h1.trim() && DIRECTIONAL_H1.test(s.h1)) {
    notes.push('H1 Anda menyebut arah tertentu (positif/negatif/lebih tinggi/meningkat). StatLab menghitung uji dua arah, sehingga H1 yang searah tidak sepenuhnya cocok dengan hasil yang akan Anda peroleh. Untuk latihan, rumuskan H1 dua arah (≠) dan tuliskan arah yang diharapkan secara teoretis sebagai dugaan terpisah. Bila tetap memakai uji satu arah, tetapkan sebelum data dikumpulkan dan pasangkan dengan H0 searah (mis. μ₁ ≤ μ₂).');
  }
  if (inferential && s.h0.trim() && s.h1.trim() && /\b(tidak\s+(?:terdapat|ada)|tidak\s+berbeda)\b/i.test(s.h0) && DIRECTIONAL_H1.test(s.h1)) {
    notes.push('H0 berbunyi "tidak ada hubungan/perbedaan" sedangkan H1 searah. Pasangan hipotesis yang lengkap: H0 "tidak ada" ↔ H1 "ada (≠)"; atau H0 "≤" ↔ H1 ">".');
  }
  if (inferential && quantSampling && !quantSampling.probability) {
    notes.push('Sampel dipilih secara nonprobabilitas. Nilai-p dan interval kepercayaan mengandaikan pemilihan acak, jadi hasilnya terutama menggambarkan sampel Anda. Batasi klaim generalisasi dan jelaskan hal ini sebagai keterbatasan.');
  }
  if (inferential && n !== null) {
    if (s.testId === 'regk') {
      const k = getPredictorNames(s.varIndep).length;
      if (k >= 2 && n < 10 * k) notes.push(`Dengan ${k} prediktor, n = ${n} sangat kecil (kurang dari 10 amatan per prediktor). Estimasi koefisien menjadi tidak stabil; gunakan perhitungan power di tahap populasi & sampel.`);
    }
    if (s.goal === 'kategori') {
      const x = positiveInt(s.levelsX);
      const y = positiveInt(s.levelsY);
      if (x && y && n / (x * y) < 5) notes.push(`Dengan tabel ${x}×${y} dan n = ${n}, rata-rata frekuensi harapan per sel kurang dari 5. Pendekatan chi-square menjadi tidak andal; tambah sampel atau gabungkan kategori secara bermakna.`);
    }
    if ((s.goal === 'perbedaan2' || s.goal === 'perbedaan3') && n < 20) notes.push(`n = ${n} sangat kecil untuk membandingkan kelompok; power untuk efek sedang akan rendah.`);
  }
  return notes;
}

export const FIELD_STAGE: Partial<Record<keyof RsSession, number>> = {
  scenarioId: 0, templateMode: 0, title: 0, problemContext: 0, researchGap: 0, question: 0, objective: 0, scope: 0,
  paradigm: 1, rationale: 1, mixedDesign: 2, designId: 2,
  populationDesc: 3, populationN: 3, sampleN: 3, samplingId: 3, qualSamplingId: 3, sampleRationale: 3, sampleAdequacy: 3,
  varIndep: 4, varDep: 4, focus: 4, instrumentType: 4, qualInstrument: 4, dataSource: 4,
  h0: 5, h1: 5,
  scale: 4, scaleX: 4, scaleY: 4, xDefinition: 4, yDefinition: 4, xIndicator: 4, yIndicator: 4, qualGuide: 4, items: 4,
  goal: 5, testId: 5, levelsX: 5, levelsY: 5, qualAnalysis: 5, integrationStrategy: 5, alpha: 5,
  ethicsReview: 6, reviewReason: 6, consentPlan: 6, privacyPlan: 6, riskPlan: 6, qualityPlan: 6,
  methodText: 7, resultText: 7, draftStale: 7, saved: 7,
};

/** Gerbang tiap tahap: mengembalikan pesan kekurangan, atau null bila tahap boleh diselesaikan. */
export function getGate(s: RsSession, index: number): string | null {
  const design = DESIGNS.find((item) => item.id === s.designId);
  switch (index) {
    case 0:
      if (s.title.trim().length < 8) return 'Judul perlu menjelaskan fokus penelitian (minimal 8 karakter).';
      if (s.problemContext.trim().length < 20) return 'Jelaskan fenomena atau masalah awal (minimal 20 karakter).';
      if (s.researchGap.trim().length < 15) return 'Jelaskan hal yang belum diketahui atau alasan masalah perlu diteliti (minimal 15 karakter).';
      if (s.question.trim().length < 15) return 'Tulis pertanyaan yang dapat dijawab menggunakan bukti/data (minimal 15 karakter).';
      if (s.objective.trim().length < 15) return 'Tulis tujuan yang secara langsung menjawab pertanyaan penelitian.';
      if (s.scope.trim().length < 10) return 'Tentukan batas subjek, lokasi, periode, atau konteks penelitian.';
      return null;
    case 1:
      if (!s.paradigm) return 'Pilih pendekatan penelitian terlebih dahulu.';
      if (s.rationale.trim().length < 20) return 'Jelaskan alasan pendekatan dipilih berdasarkan jenis pertanyaan dan bukti yang dibutuhkan.';
      return null;
    case 2:
      if (!design || design.paradigm !== s.paradigm) return 'Pilih desain yang sesuai dengan pendekatan penelitian saat ini.';
      return null;
    case 3: {
      if (s.populationDesc.trim().length < 10) return 'Jelaskan unit atau kelompok sasaran penelitian.';
      if (s.populationN.trim() && (!Number.isInteger(Number(s.populationN)) || Number(s.populationN) <= 0)) return 'Jumlah populasi harus berupa bilangan bulat positif, atau kosongkan bila belum diketahui.';
      if (isQuantitative(s)) {
        const n = Number(s.sampleN);
        const quantSampling = SAMPLINGS.find((item) => item.id === s.samplingId && item.approaches.includes('kuantitatif'));
        if (!quantSampling) return 'Pilih teknik sampling kuantitatif yang sesuai dengan pendekatan penelitian saat ini.';
        if (!s.sampleN.trim() || !Number.isInteger(n) || n <= 0) return 'Isi rencana jumlah sampel kuantitatif sebagai bilangan bulat positif.';
        if (s.populationN.trim() && n > Number(s.populationN)) return 'Jumlah sampel tidak boleh melebihi jumlah populasi yang dinyatakan.';
        if (s.sampleRationale.trim().length < 20) return 'Jelaskan dasar jumlah sampel, misalnya analisis power, presisi estimasi, atau keterbatasan kerangka sampel.';
      }
      if (isQualitative(s)) {
        const qualSampling = SAMPLINGS.find((item) => item.id === s.qualSamplingId && item.approaches.includes('kualitatif'));
        if (!qualSampling) return 'Pilih strategi pemilihan informan kualitatif yang sesuai dengan pendekatan penelitian saat ini.';
        if (s.sampleAdequacy.trim().length < 20) return 'Jelaskan bagaimana kecukupan informasi/jumlah informan akan dinilai.';
      }
      return null;
    }
    case 4:
      if (isQuantitative(s)) {
        if (!s.varDep.trim()) return 'Tentukan variabel hasil/outcome yang diukur.';
        if (ANALYSIS_GOALS_REQUIRING_X.includes(s.goal) && !s.varIndep.trim()) return 'Tujuan analisis yang dipilih membutuhkan variabel pembanding, kelompok, pasangan, atau prediktor. Lengkapi variabel X terlebih dahulu.';
        if (s.yDefinition.trim().length < 10 || s.yIndicator.trim().length < 5) return 'Tuliskan definisi operasional dan indikator variabel hasil.';
        if (!s.scaleY) return 'Pilih skala pengukuran variabel hasil.';
        if (s.varIndep.trim() && (s.xDefinition.trim().length < 10 || s.xIndicator.trim().length < 5 || !s.scaleX)) return 'Lengkapi definisi operasional, indikator, dan skala variabel penjelas.';
        if (!QUANTITATIVE_INSTRUMENTS.includes(s.instrumentType)) return 'Pilih instrumen atau sumber pengukuran kuantitatif yang tersedia.';
        if (!s.dataSource) return 'Tentukan sumber data kuantitatif.';
        if (s.instrumentType === 'Kuesioner' && !s.items.some((item) => item.trim().length >= 10)) return 'Tuliskan minimal satu contoh butir kuesioner. Ini contoh awal, bukan bukti instrumen sudah valid.';
      }
      if (isQualitative(s)) {
        if (s.focus.trim().length < 10) return 'Tentukan fokus pengalaman, proses, atau makna yang akan dipahami.';
        if (!QUALITATIVE_INSTRUMENTS.includes(s.qualInstrument)) return 'Pilih teknik pengumpulan data kualitatif yang tersedia.';
        if (s.qualGuide.trim().length < 20) return 'Tuliskan pokok panduan wawancara/observasi/dokumen (minimal 20 karakter).';
      }
      return null;
    case 5:
      if (isQuantitative(s)) {
        if (!s.goal) return 'Tentukan tujuan analisis untuk komponen kuantitatif.';
        if (ANALYSIS_GOALS_REQUIRING_X.includes(s.goal) && !s.varIndep.trim()) return 'Tujuan analisis ini membutuhkan variabel pembanding/pasangan/prediktor. Kembali ke tahap Operasionalisasi untuk melengkapi variabel X.';
        const selected = TEST_DECISIONS.find((item) => item.id === s.testId);
        if (!selected || !selected.goals.includes(s.goal) || !selected.approaches.includes(s.paradigm as Paradigm)) return 'Pilih metode analisis dari kandidat yang sesuai dengan tujuan dan pendekatan.';
        const scaleError = getScaleCompatibilityError(s.testId, s);
        if (scaleError) return scaleError;
        if (s.goal === 'prediksi') {
          const predictorCount = getPredictorNames(s.varIndep).length;
          if (s.testId === 'reg1' && predictorCount !== 1) return 'Regresi linear sederhana menggunakan tepat satu prediktor. Pisahkan nama prediktor dengan titik koma bila lebih dari satu.';
          if (s.testId === 'regk' && predictorCount < 2) return 'Regresi linear berganda memerlukan sedikitnya dua prediktor. Tuliskan nama setiap prediktor dan pisahkan dengan titik koma.';
        }
        const structureError = getDataStructureError(s);
        if (structureError) return structureError;
        if (s.goal !== 'deskriptif' && !['0.01', '0.05', '0.10'].includes(s.alpha)) return 'Pilih taraf signifikansi yang ditetapkan sebelum analisis.';
      }
      if (isQualitative(s)) {
        const qualMethod = TEST_DECISIONS.find((item) => item.id === s.qualAnalysis);
        if (!qualMethod || !qualMethod.goals.includes('tematik') || !qualMethod.approaches.includes(s.paradigm as Paradigm)) return 'Pilih strategi analisis kualitatif yang sesuai dengan pendekatan saat ini.';
      }
      if (s.paradigm === 'campuran') {
        if (s.integrationStrategy.trim().length < 20) return 'Jelaskan bagaimana hasil kuantitatif dan kualitatif akan diintegrasikan.';
      }
      return null;
    case 6:
      if (!s.ethicsReview) return 'Tentukan status kebutuhan penelaahan/izin etik.';
      if (s.ethicsReview === 'not-required' && s.reviewReason.trim().length < 15) return 'Jelaskan mengapa penelaahan etik formal tidak diperlukan dalam konteks ini.';
      if (s.consentPlan.trim().length < 15) return 'Jelaskan prosedur persetujuan partisipan atau dasar penggunaan data sekunder.';
      if (s.privacyPlan.trim().length < 15) return 'Jelaskan cara menjaga kerahasiaan dan keamanan data.';
      if (s.riskPlan.trim().length < 15) return 'Jelaskan risiko bagi partisipan dan cara meminimalkannya.';
      if (s.qualityPlan.trim().length < 20) return 'Jelaskan strategi menjaga mutu data/temuan sesuai pendekatan.';
      return null;
    case 7: {
      if (s.draftStale) return 'Keputusan pada tahap sebelumnya berubah. Perbarui draf otomatis atau tinjau ulang isinya sebelum menyimpan.';
      const draft = getDraft(s);
      if ((s.methodText || draft.method).trim().length < 50) return 'Lengkapi draf metode penelitian.';
      if ((s.resultText || draft.result).trim().length < 30) return 'Lengkapi rencana penyajian dan interpretasi hasil.';
      return null;
    }
    default:
      return null;
  }
}

/** Isian yang dikelola tiap tahap (kebalikan FIELD_STAGE), untuk "pulihkan contoh tahap ini". */
export function fieldsOfStage(stage: number): Array<keyof RsSession> {
  return (Object.keys(FIELD_STAGE) as Array<keyof RsSession>).filter((key) => FIELD_STAGE[key] === stage && key !== 'scenarioId' && key !== 'templateMode');
}

/** Isian awal ("kerangka") dari skenario: konteks, pendekatan, desain, dan saran awal. */
function skeletonPatch(selected: Scenario): Partial<RsSession> {
  return {
    scenarioId: selected.id,
    title: selected.title,
    problemContext: selected.context,
    researchGap: '', objective: '', scope: '',
    question: selected.summary,
    paradigm: selected.paradigm,
    rationale: '',
    designId: selected.design,
    populationDesc: selected.population,
    populationN: '', sampleN: '', sampleRationale: '', sampleAdequacy: '',
    samplingId: selected.paradigm === 'kualitatif' ? '' : selected.sampling,
    qualSamplingId: selected.paradigm === 'kualitatif' ? selected.sampling : '',
    focus: selected.focus ?? '',
    varIndep: selected.varIndep ?? '',
    varDep: selected.varDep ?? '',
    h0: selected.h0 ?? '', h1: selected.h1 ?? '',
    instrumentType: '', qualInstrument: '', dataSource: '', scale: '', scaleX: '', scaleY: '',
    xDefinition: '', yDefinition: '', xIndicator: '', yIndicator: '', qualGuide: '', items: ['', '', ''],
    goal: selected.recommendedGoal ?? '', testId: selected.recommendedTestId ?? '', levelsX: '', levelsY: '',
    qualAnalysis: selected.recommendedQualAnalysisId ?? '', integrationStrategy: '',
    ethicsReview: '', reviewReason: '', consentPlan: '', privacyPlan: '', riskPlan: '', qualityPlan: '',
  };
}

/** Isian contoh lengkap: kerangka + seluruh keputusan yang telah ditelaah secara metodologis. */
function examplePatch(selected: Scenario, example: ScenarioExample): Partial<RsSession> {
  const quant = selected.paradigm !== 'kualitatif';
  const qual = selected.paradigm !== 'kuantitatif';
  const patch: Partial<RsSession> = {
    researchGap: example.researchGap, objective: example.objective, scope: example.scope, rationale: example.rationale,
    ethicsReview: example.ethicsReview, reviewReason: example.reviewReason ?? '',
    consentPlan: example.consentPlan, privacyPlan: example.privacyPlan, riskPlan: example.riskPlan, qualityPlan: example.qualityPlan,
  };
  if (quant) {
    Object.assign(patch, {
      populationN: example.populationN ?? '', sampleN: example.sampleN ?? '', sampleRationale: example.sampleRationale ?? '',
      instrumentType: example.instrumentType ?? '', dataSource: example.dataSource ?? '',
      scaleX: example.scaleX ?? '', scaleY: example.scaleY ?? '', scale: example.scaleY ?? '',
      xDefinition: example.xDefinition ?? '', xIndicator: example.xIndicator ?? '',
      yDefinition: example.yDefinition ?? '', yIndicator: example.yIndicator ?? '',
      items: example.items && example.items.length ? example.items : ['', '', ''],
      levelsX: example.levelsX ?? '', levelsY: example.levelsY ?? '', alpha: example.alpha ?? '0.05',
    });
  }
  if (qual) {
    Object.assign(patch, {
      sampleAdequacy: example.sampleAdequacy ?? '', focus: example.focus ?? selected.focus ?? '',
      qualInstrument: example.qualInstrument ?? '', qualGuide: example.qualGuide ?? '',
      qualSamplingId: selected.paradigm === 'kualitatif' ? selected.sampling : (example.qualSamplingId ?? ''),
    });
  }
  if (selected.paradigm === 'campuran') patch.integrationStrategy = example.integrationStrategy ?? '';
  return patch;
}

export function buildScenarioPatch(selected: Scenario, mode: Exclude<TemplateMode, ''>): Partial<RsSession> {
  const patch: Partial<RsSession> = { ...skeletonPatch(selected), templateMode: mode };
  const example = SCENARIO_EXAMPLES[selected.id];
  if (mode === 'lengkap' && example) Object.assign(patch, examplePatch(selected, example));
  return patch;
}

/** Bagian contoh untuk satu tahap saja (tombol "pulihkan isian contoh"). */
export function buildStagePatch(selected: Scenario, stage: number): Partial<RsSession> {
  const example = SCENARIO_EXAMPLES[selected.id];
  if (!example) return {};
  const full = { ...skeletonPatch(selected), ...examplePatch(selected, example) } as Record<string, unknown>;
  const result: Record<string, unknown> = {};
  for (const key of fieldsOfStage(stage)) if (key in full) result[key] = full[key];
  return result as Partial<RsSession>;
}

/** Sesi lengkap hasil memuat sebuah template (dipakai tes dan, bila perlu, alat bantu lain). */
export function sessionFromScenario(selected: Scenario, mode: Exclude<TemplateMode, ''> = 'lengkap'): RsSession {
  return { ...freshSession(), ...buildScenarioPatch(selected, mode) } as RsSession;
}
