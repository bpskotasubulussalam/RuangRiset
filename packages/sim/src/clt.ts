import { histogram, mean, mulberry32, normalPdf, randNormal, sd } from './math';
import type { Bin } from './math';
import type { SimModule } from './types';

export type PopShape = 'normal' | 'uniform' | 'exponential' | 'bimodal';

export interface CltParams {
  shape: PopShape;
  n: number;
  draws: number;
}

export interface CltState {
  populationSample: number[];
  popMean: number;
  popSd: number;
  means: number[];
  bins: Bin[];
  overlay: { x: number; y: number }[];
  meanOfMeans: number;
  sdOfMeans: number;
  theoreticalSd: number;
  xd: [number, number];
  yd: [number, number];
  popXd: [number, number];
  popSkew: number;
  meanSkew: number;
  theoreticalSkew: number;
}

/** Rentang sumbu tetap per bentuk populasi: penyempitan sebaran saat n naik jadi terlihat. */
const DOMAINS: Record<PopShape, [number, number]> = {
  normal: [15, 85],
  uniform: [15, 85],
  exponential: [8, 78],
  bimodal: [15, 85],
};
const BIN_COUNT = 70;

function skewness(xs: number[]): number {
  if (xs.length < 3) return 0;
  const m = mean(xs);
  const m2 = mean(xs.map((x) => (x - m) ** 2));
  const m3 = mean(xs.map((x) => (x - m) ** 3));
  return m2 === 0 ? 0 : m3 / m2 ** 1.5;
}

function drawPopulation(shape: PopShape, rng: () => number, count: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    switch (shape) {
      case 'normal':
        out.push(randNormal(rng, 50, 10));
        break;
      case 'uniform':
        out.push(20 + rng() * 60);
        break;
      case 'exponential':
        out.push(-Math.log(1 - rng()) * 15 + 10);
        break;
      case 'bimodal':
        out.push(rng() < 0.5 ? randNormal(rng, 32, 5) : randNormal(rng, 68, 5));
        break;
    }
  }
  return out;
}

export const cltSim: SimModule<CltParams, CltState> = {
  id: 'sampling-clt',
  title: 'Teorema Limit Pusat',
  description: 'Sebaran populasi tidak harus normal. Ambil sampel secara berulang dan amati distribusi rata-rata sampel yang mendekati normal sesuai Teorema Limit Pusat.',
  skills: ['sampling', 'distribusi'],
  params: [
    {
      key: 'shape', label: 'Bentuk populasi', type: 'select', default: 'exponential',
      options: [
        { value: 'normal', label: 'Normal (lonceng)' },
        { value: 'uniform', label: 'Seragam (rata)' },
        { value: 'exponential', label: 'Miring kanan (exponential)' },
        { value: 'bimodal', label: 'Dua puncak (bimodal)' },
      ],
      explain: 'Simulasi mengambil observasi secara independen dengan pengembalian dari populasi buatan yang sama dan bervarians hingga. Kedekatan ke normal bergantung pada bentuk populasi serta n; tidak ada batas n universal.',
    },
    { key: 'n', label: 'Ukuran sampel (n)', type: 'range', min: 2, max: 60, step: 1, default: 5, explain: 'Banyak nilai dalam setiap sampel. Ketika n bertambah, galat baku rata-rata mengecil; pendekatan normal bergantung pada bentuk populasi dan asumsi CLT.' },
    { key: 'draws', label: 'Jumlah sampel diambil', type: 'range', min: 10, max: 2000, step: 10, default: 500, explain: 'Banyaknya pengulangan pengambilan sampel. Semakin banyak, histogram semakin halus.' },
  ],
  defaults: { shape: 'exponential', n: 5, draws: 500 },
  simulate(p, seed) {
    const rng = mulberry32(seed);
    const population = drawPopulation(p.shape, rng, 4000);
    const popMean = mean(population);
    // Sampel diambil dengan pengembalian dari 4.000 unit ini, sehingga σ memakai pembagi N.
    const popSd = sd(population, false);
    const means: number[] = [];
    for (let d = 0; d < p.draws; d++) {
      let sum = 0;
      for (let i = 0; i < p.n; i++) sum += population[Math.floor(rng() * population.length)];
      means.push(sum / p.n);
    }
    const mMean = means.length ? mean(means) : popMean;
    const mSd = means.length > 1 ? sd(means) : 0;
    const theoreticalSd = popSd / Math.sqrt(p.n);
    const xd = DOMAINS[p.shape];
    // Nilai yang sangat jarang di luar sumbu ditumpuk di batang tepi agar tidak hilang.
    const clamp = (v: number) => Math.min(xd[1], Math.max(xd[0], v));
    const bins = histogram(means.map(clamp), BIN_COUNT, xd);
    const binWidth = (xd[1] - xd[0]) / BIN_COUNT;
    const overlay = Array.from({ length: 281 }, (_, i) => {
      const x = xd[0] + ((xd[1] - xd[0]) * i) / 280;
      return { x, y: normalPdf(x, popMean, theoreticalSd) * means.length * binWidth };
    });
    const maxY = Math.max(1, ...bins.map((b) => b.count), ...overlay.map((o) => o.y));
    const popSkew = skewness(population);
    return {
      populationSample: population.map(clamp),
      popMean, popSd, means, bins, overlay,
      meanOfMeans: mMean, sdOfMeans: mSd, theoreticalSd,
      xd, yd: [0, maxY * 1.15], popXd: xd,
      popSkew,
      meanSkew: skewness(means),
      theoreticalSkew: popSkew / Math.sqrt(p.n),
    };
  },
  checkpoints: [
    {
      id: 'clt-predict',
      phase: 'predict',
      prompt: 'Prediksi: populasi berbentuk miring kanan (eksponensial). Dengan n=5 dan 500 sampel, histogram rata-rata sampel akan berbentuk…',
      options: [
        { id: 'a', text: 'Tetap miring kanan persis seperti populasi', explain: 'Kurang tepat. Kemiringannya sudah jauh berkurang dibanding populasi, walaupun belum hilang.' },
        { id: 'b', text: 'Mulai menyerupai lonceng, walau masih sedikit miring', correct: true, explain: 'Tepat. Pada n=5 puncaknya sudah mulai terbentuk, tetapi ekor kanannya masih lebih panjang. Naikkan n dan lihat kemiringannya mengecil.' },
        { id: 'c', text: 'Berubah jadi seragam (rata)', explain: 'Teorema Limit Pusat mengarahkan sebaran ke bentuk normal, bukan seragam.' },
      ],
    },
    {
      id: 'clt-explain',
      phase: 'explain',
      prompt: 'Observasi: ketika n dinaikkan dari 5 ke 50, apa yang terjadi pada sebaran rata-rata sampel (sdOfMeans)?',
      options: [
        { id: 'a', text: 'Makin rapat ke mean populasi, mengikuti σ/√n', correct: true, explain: 'Benar. Galat baku (standard error) = σ/√n; menaikkan n 10 kali (5 ke 50) mengecilkan sebaran sekitar √10 ≈ 3,2 kali.' },
        { id: 'b', text: 'Makin lebar karena lebih banyak data', explain: 'Sebaran justru semakin rapat. Rata-rata dari lebih banyak nilai bersifat lebih stabil.' },
        { id: 'c', text: 'Tidak berubah', explain: 'Sebaran berubah secara nyata — sesuai hukum √n yang menjadikan sampel besar lebih presisi.' },
      ],
    },
  ],
  misconceptions: [
    { trigger: 'populasi-normal', text: 'Teorema Limit Pusat tidak mensyaratkan populasi berdistribusi normal. Syarat pokoknya: pengamatan acak dan saling bebas, serta ragam populasi berhingga.' },
    { trigger: 'n-30', text: 'Tidak ada batas n ≥ 30 yang berlaku untuk semua populasi. Kedekatan distribusi rata-rata sampel ke normal bergantung pada bentuk/ekor populasi, ukuran sampel, independensi, dan varians.' },
    { trigger: 'data-jadi-normal', text: 'Yang mendekati normal adalah distribusi RATA-RATA sampel, bukan data mentahnya. Memperbesar n tidak mengubah bentuk populasi.' },
  ],
};