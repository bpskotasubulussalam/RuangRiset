import { mean, mulberry32, quantile, randNormal, sd } from './math';
import type { SimModule } from './types';

export type SamplingMethodId = 'srs' | 'systematic' | 'stratified' | 'cluster';

export interface SamplingParams {
  method: SamplingMethodId;
  n: number;
  repetitions: number;
}

export interface PopulationUnit {
  id: string;
  stratum: number;
  cluster: number;
  value: number;
}

export interface SamplingSummary {
  method: SamplingMethodId;
  estimates: number[];
  estimateMean: number;
  bias: number;
  empiricalSe: number;
  rmse: number;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
}

export interface SamplingMethodsState {
  method: SamplingMethodId;
  population: PopulationUnit[];
  populationMean: number;
  populationSd: number;
  sample: PopulationUnit[];
  sampleIndexes: number[];
  sampleEstimate: number;
  sampleStratumCounts: number[];
  selectedClusters: number[];
  n: number;
  repetitions: number;
  summaries: SamplingSummary[];
}

export const SAMPLING_METHODS: { id: SamplingMethodId; label: string }[] = [
  { id: 'srs', label: 'Acak sederhana' },
  { id: 'systematic', label: 'Sistematis' },
  { id: 'stratified', label: 'Acak berstrata' },
  { id: 'cluster', label: 'Klaster' },
];

const STRATA_COUNT = 6;
const CLUSTERS_PER_STRATUM = 2;
const CLUSTER_SIZE = 20;
const STRATUM_SIZE = CLUSTERS_PER_STRATUM * CLUSTER_SIZE;
const POPULATION_SIZE = STRATA_COUNT * STRATUM_SIZE;
const STRATUM_MEANS = [42, 50, 58, 66, 74, 82];

function createPopulation(rng: () => number): PopulationUnit[] {
  const population: PopulationUnit[] = [];
  for (let stratum = 0; stratum < STRATA_COUNT; stratum++) {
    for (let clusterInStratum = 0; clusterInStratum < CLUSTERS_PER_STRATUM; clusterInStratum++) {
      const cluster = stratum * CLUSTERS_PER_STRATUM + clusterInStratum;
      // Anggota dalam satu klaster berbagi efek klaster, sehingga unit dalam
      // klaster cenderung lebih mirip daripada unit dari wilayah berbeda.
      const clusterEffect = clusterInStratum === 0 ? -4 : 4;
      for (let member = 0; member < CLUSTER_SIZE; member++) {
        const value = STRATUM_MEANS[stratum] + clusterEffect + randNormal(rng, 0, 5.5);
        population.push({
          id: `W${stratum + 1}-K${clusterInStratum + 1}-${String(member + 1).padStart(2, '0')}`,
          stratum,
          cluster,
          value,
        });
      }
    }
  }
  return population;
}

function chooseWithoutReplacement(pool: number[], size: number, rng: () => number): number[] {
  const shuffled = [...pool];
  const take = Math.min(size, shuffled.length);
  for (let i = 0; i < take; i++) {
    const j = i + Math.floor(rng() * (shuffled.length - i));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, take);
}

function proportionalAllocation(n: number, groupSizes: number[]): number[] {
  const total = groupSizes.reduce((sum, size) => sum + size, 0);
  const exact = groupSizes.map((size) => (n * size) / total);
  const allocation = exact.map(Math.floor);
  let remaining = n - allocation.reduce((sum, count) => sum + count, 0);
  const order = exact
    .map((value, index) => ({ index, remainder: value - allocation[index] }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (let i = 0; i < remaining; i++) allocation[order[i].index]++;
  return allocation;
}

function drawSample(
  method: SamplingMethodId,
  population: PopulationUnit[],
  n: number,
  rng: () => number,
): { indexes: number[]; estimate: number } {
  const allIndexes = population.map((_, index) => index);
  let indexes: number[];
  let estimate: number;

  if (method === 'srs') {
    indexes = chooseWithoutReplacement(allIndexes, n, rng);
    estimate = mean(indexes.map((index) => population[index].value));
    return { indexes, estimate };
  }

  if (method === 'systematic') {
    const interval = population.length / n;
    // Interval boleh pecahan (mis. 240/100 = 2,4). Awal acak pecahan lalu dibulatkan
    // ke bawah menjaga peluang terpilih tiap unit tetap n/N.
    const randomStart = rng() * interval;
    indexes = Array.from({ length: n }, (_, i) => Math.min(population.length - 1, Math.floor(randomStart + i * interval)));
    estimate = mean(indexes.map((index) => population[index].value));
    return { indexes, estimate };
  }

  if (method === 'stratified') {
    const groups = Array.from({ length: STRATA_COUNT }, (_, stratum) =>
      allIndexes.filter((index) => population[index].stratum === stratum),
    );
    const allocation = proportionalAllocation(n, groups.map((group) => group.length));
    indexes = groups.flatMap((group, stratum) => chooseWithoutReplacement(group, allocation[stratum], rng));
    // Estimator menggunakan bobot ukuran strata; tidak sekadar rerata mentah
    // apabila alokasi sampel antarstrata tidak sama.
    estimate = groups.reduce((sum, group, stratum) => {
      const selected = indexes.filter((index) => population[index].stratum === stratum);
      const stratumMean = mean(selected.map((index) => population[index].value));
      return sum + (group.length / population.length) * stratumMean;
    }, 0);
    return { indexes, estimate };
  }

  // One-stage cluster sampling: pilih m klaster secara acak, lalu amati
  // seluruh unit dalam klaster terpilih. Semua klaster pada populasi contoh
  // memiliki ukuran sama, sehingga rerata unit sampel merupakan estimator μ.
  const clusterCount = population.length / CLUSTER_SIZE;
  const selectedClusterIds = chooseWithoutReplacement(
    Array.from({ length: clusterCount }, (_, index) => index),
    n / CLUSTER_SIZE,
    rng,
  );
  const clusterSet = new Set(selectedClusterIds);
  indexes = allIndexes.filter((index) => clusterSet.has(population[index].cluster));
  estimate = mean(indexes.map((index) => population[index].value));
  return { indexes, estimate };
}

function summarize(
  method: SamplingMethodId,
  estimates: number[],
  populationMean: number,
): SamplingSummary {
  const estimateMean = mean(estimates);
  const sorted = [...estimates].sort((a, b) => a - b);
  const rmse = Math.sqrt(mean(estimates.map((estimate) => (estimate - populationMean) ** 2)));
  return {
    method,
    estimates,
    estimateMean,
    bias: estimateMean - populationMean,
    empiricalSe: sd(estimates),
    rmse,
    min: sorted[0],
    q1: quantile(sorted, 0.25),
    median: quantile(sorted, 0.5),
    q3: quantile(sorted, 0.75),
    max: sorted[sorted.length - 1],
  };
}

export const samplingMethodsSim: SimModule<SamplingParams, SamplingMethodsState> = {
  id: 'sampling-methods',
  title: 'Laboratorium Metode Sampling',
  description: 'Bandingkan empat desain pemilihan sampel pada populasi yang sama. Amati unit terpilih, bias, galat baku, dan kestabilan estimasi dari pengambilan berulang.',
  skills: ['sampling'],
  params: [
    {
      key: 'method', label: 'Metode untuk ditampilkan', type: 'select', default: 'stratified',
      options: SAMPLING_METHODS.map((method) => ({ value: method.id, label: method.label })),
      explain: 'Metode terpilih ditandai pada peta populasi. Keempat metode tetap dibandingkan pada ukuran sampel yang sama.',
    },
    {
      key: 'n', label: 'Ukuran sampel (n)', type: 'range', min: 20, max: 120, step: 20, default: 60,
      explain: 'Populasi contoh berisi 240 unit. Ukuran sampel dibuat kelipatan 20 agar perbandingan dengan klaster berukuran sama tetap setara.',
    },
    {
      key: 'repetitions', label: 'Pengulangan simulasi', type: 'range', min: 50, max: 500, step: 50, default: 250,
      explain: 'Setiap metode diulang sebanyak ini. Lebih banyak pengulangan membuat ringkasan sebaran estimasi lebih stabil, tetapi membutuhkan lebih banyak komputasi.',
    },
  ],
  defaults: { method: 'stratified', n: 60, repetitions: 250 },
  simulate(params, seed) {
    const populationRng = mulberry32(seed);
    const population = createPopulation(populationRng);
    // Pisahkan aliran acak sampel yang sedang ditampilkan dari Monte Carlo.
    // Dengan demikian, mengganti pilihan metode tidak mengubah hasil
    // perbandingan empat distribusi estimator pada seed yang sama.
    const sampleRng = mulberry32((seed ^ 0xa5a5a5a5) >>> 0);
    const repetitionsRng = mulberry32((seed ^ 0x5a5a5a5a) >>> 0);
    const populationValues = population.map((unit) => unit.value);
    const populationMean = mean(populationValues);
    const populationSd = sd(populationValues, false);
    const n = Math.max(20, Math.min(120, Math.round(params.n / 20) * 20));
    const repetitions = Math.max(50, Math.min(500, Math.round(params.repetitions / 50) * 50));
    const method = params.method;
    const selected = drawSample(method, population, n, sampleRng);
    const summaries = SAMPLING_METHODS.map(({ id }) => {
      const estimates = Array.from({ length: repetitions }, () => drawSample(id, population, n, repetitionsRng).estimate);
      return summarize(id, estimates, populationMean);
    });
    const sample = selected.indexes.map((index) => population[index]);
    const sampleStratumCounts = Array.from({ length: STRATA_COUNT }, (_, stratum) =>
      sample.filter((unit) => unit.stratum === stratum).length,
    );
    const selectedClusters = method === 'cluster'
      ? [...new Set(sample.map((unit) => unit.cluster))].sort((a, b) => a - b)
      : [];

    return {
      method,
      population,
      populationMean,
      populationSd,
      sample,
      sampleIndexes: selected.indexes,
      sampleEstimate: selected.estimate,
      sampleStratumCounts,
      selectedClusters,
      n,
      repetitions,
      summaries,
    };
  },
  checkpoints: [
    {
      id: 'sampling-methods-predict',
      phase: 'predict',
      prompt: 'Populasi terdiri atas enam wilayah yang rata-ratanya mungkin berbeda. Kita ingin setiap wilayah terwakili dalam sampel. Rancangan mana yang secara langsung menjamin pengambilan sampel dari setiap wilayah?',
      options: [
        { id: 'a', text: 'Acak sederhana, karena setiap unit punya peluang terpilih yang sama', explain: 'Acak sederhana tidak menjamin setiap wilayah terwakili pada satu sampel tertentu; keterwakilan terjadi secara peluang.' },
        { id: 'b', text: 'Acak berstrata, dengan wilayah sebagai strata', correct: true, explain: 'Tepat. Populasi dibagi menjadi strata yang saling lepas, lalu unit dipilih dari setiap strata. Alokasi dapat dibuat proporsional atau sesuai tujuan presisi.' },
        { id: 'c', text: 'Klaster, dengan memilih satu wilayah lalu mencacah semuanya', explain: 'Itu adalah contoh pengambilan klaster, bukan menjamin setiap wilayah terwakili. Hanya klaster terpilih yang dicacah.' },
      ],
    },
    {
      id: 'sampling-methods-explain',
      phase: 'explain',
      prompt: 'Dalam one-stage cluster sampling, setelah beberapa klaster dipilih secara acak, unit mana yang menjadi sampel?',
      options: [
        { id: 'a', text: 'Sebagian unit dipilih lagi dari setiap klaster terpilih', explain: 'Itu menggambarkan two-stage cluster sampling, karena ada pemilihan tahap kedua di dalam klaster.' },
        { id: 'b', text: 'Seluruh unit di dalam klaster yang terpilih', correct: true, explain: 'Benar. Pada one-stage cluster sampling, seluruh elemen dalam klaster terpilih diamati. Jika masih mengambil sebagian elemen di dalamnya, desainnya menjadi sampling dua tahap.' },
        { id: 'c', text: 'Seluruh unit pada semua klaster', explain: 'Jika seluruh klaster dicacah, tidak ada lagi pemilihan klaster sebagai sampel.' },
      ],
    },
  ],
  misconceptions: [
    { trigger: 'strata-klaster', text: 'Stratifikasi mengambil sampel dari setiap strata; cluster sampling memilih hanya sebagian klaster. Keduanya bukan istilah yang dapat dipertukarkan.' },
    { trigger: 'systematic-periodicity', text: 'Systematic sampling memerlukan titik awal acak. Pola periodik pada kerangka sampel yang berimpit dengan interval dapat membuat sampel tidak representatif.' },
    { trigger: 'cluster-size', text: 'Simulasi menyetarakan ukuran klaster. Pada praktik dengan ukuran klaster berbeda, estimator dan peluang pemilihan perlu disesuaikan; rerata sederhana belum tentu tepat.' },
  ],
};

// Menjaga konstanta desain dapat diperiksa oleh pengujian dan komponen belajar.
export const SAMPLING_POPULATION_SIZE = POPULATION_SIZE;
export const SAMPLING_CLUSTER_SIZE = CLUSTER_SIZE;
