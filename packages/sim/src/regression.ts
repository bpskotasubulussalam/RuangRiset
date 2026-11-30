import { mulberry32, ols, randNormal } from './math';
import type { CorrPoint } from './correlation';
import type { SimModule } from './types';

export interface RegParams {
  slope: number;
  noise: number;
  n: number;
}

export interface RegState {
  points: CorrPoint[];
  a: number;
  b: number;
  r2: number;
  xd: [number, number];
  yd: [number, number];
}

export function fitOLS(points: CorrPoint[]): { a: number; b: number; r2: number } {
  return ols(points.map((p) => p.x), points.map((p) => p.y));
}

export const regressionSim: SimModule<RegParams, RegState> = {
  id: 'regression-play',
  title: 'Regresi Interaktif',
  description: 'Geser titik data dan amati garis kuadrat terkecil berubah secara langsung. Aktifkan tampilan residual untuk melihat jarak yang diminimalkan oleh metode OLS.',
  skills: ['regresi'],
  params: [
    { key: 'slope', label: 'Kemiringan awal (b)', type: 'range', min: -2, max: 2, step: 0.1, default: 0.8, explain: 'Arah dan kecuraman garis awal. Titik data dibangkitkan mengikuti kemiringan ini.' },
    { key: 'noise', label: 'Sebaran galat (noise)', type: 'range', min: 0.2, max: 3, step: 0.1, default: 1, explain: 'Sejauh mana titik menyimpang dari garis. Gangguan (noise) besar menghasilkan R² yang kecil.' },
    { key: 'n', label: 'Jumlah titik (n)', type: 'range', min: 6, max: 40, step: 1, default: 14, explain: 'Semakin banyak titik, semakin stabil estimasi garis.' },
  ],
  defaults: { slope: 0.8, noise: 1, n: 14 },
  simulate(p, seed) {
    const rng = mulberry32(seed);
    const points: CorrPoint[] = [];
    for (let i = 0; i < p.n; i++) {
      const x = Math.min(10, Math.max(0, 0.5 + (9 * i) / Math.max(1, p.n - 1) + randNormal(rng, 0, 0.25)));
      const y = 5 + p.slope * (x - 5) + randNormal(rng, 0, p.noise);
      // y tidak dipotong: pemotongan akan membiaskan kemiringan dan R².
      points.push({ id: `p${i}`, x, y });
    }
    const { a, b, r2 } = fitOLS(points);
    const ys = points.map((pt) => pt.y);
    const yd: [number, number] = [
      Math.min(-2, Math.floor((Math.min(...ys) - 0.5) / 2) * 2),
      Math.max(12, Math.ceil((Math.max(...ys) + 0.5) / 2) * 2),
    ];
    return { points, a, b, r2, xd: [0, 10], yd };
  },
  checkpoints: [
    {
      id: 'reg-predict',
      phase: 'predict',
      prompt: 'Prediksi: apabila seluruh titik digeser membentuk garis menurun dari kiri atas ke kanan bawah, kemiringan (b) akan…',
      options: [
        { id: 'a', text: 'Negatif', correct: true, explain: 'Garis menurun berarti kemiringan negatif: setiap kenaikan x diikuti penurunan y.' },
        { id: 'b', text: 'Positif', explain: 'Kemiringan positif berlaku untuk garis menaik; kasus ini adalah garis menurun.' },
        { id: 'c', text: 'Nol', explain: 'Kemiringan nol berlaku untuk garis datar; garis menurun memiliki kemiringan negatif.' },
      ],
    },
    {
      id: 'reg-explain',
      phase: 'explain',
      prompt: 'Observasi: ketika gangguan (noise) diperbesar, apa yang terjadi pada R²?',
      options: [
        { id: 'a', text: 'R² mengecil — garis menjelaskan lebih sedikit variasi y', correct: true, explain: 'Benar. Selama ada kemiringan, gangguan menambah variasi yang tidak terjelaskan sehingga proporsi yang terjelaskan (R²) turun.' }, { id: 'b', text: 'R² membesar', explain: 'R² justru mengecil karena gangguan menambah variasi yang tidak dapat dijelaskan oleh x.' },
        { id: 'c', text: 'R² tetap 1', explain: 'R² = 1 hanya terjadi apabila seluruh titik berada tepat pada garis; keberadaan gangguan membuatnya kurang dari 1.' },
      ],
    },
  ],
  misconceptions: [
    { trigger: 'r2-tinggi', text: 'R² yang tinggi tidak menjamin model benar atau bersifat kausal; nilainya hanya menunjukkan kecocokan garis terhadap data ini.' },
    { trigger: 'ekstrapolasi', text: 'Garis regresi hanya dapat diandalkan pada rentang data. Prediksi jauh di luar rentang (ekstrapolasi) berisiko tinggi.' },
  ],
};