import { mulberry32, pearson, randNormal } from './math';
import type { SimModule } from './types';

export type CorrPattern = 'linear' | 'curve' | 'outlier';

export interface CorrParams {
  pattern?: CorrPattern;
  targetR: number;
  n: number;
}

export interface CorrPoint {
  id: string;
  x: number;
  y: number;
}

export interface CorrState {
  points: CorrPoint[];
  r: number;
  xd: [number, number];
  yd: [number, number];
}

export function generateCorrelated(targetR: number, n: number, seed: number, pattern: CorrPattern = 'linear'): CorrPoint[] {
  const rng = mulberry32(seed);
  const points: CorrPoint[] = [];
  const k = Math.sqrt(Math.max(0, 1 - targetR * targetR));
  // Sebaran 1,4 membuat pemotongan di tepi sumbu sangat jarang, sehingga r tidak bias.
  const clip = (v: number) => Math.min(10, Math.max(0, v));
  for (let i = 0; i < n; i++) {
    if (pattern === 'curve') {
      // Pola parabola simetris: hubungan kuat, tetapi tidak linear.
      const x = 0.5 + (9 * i) / Math.max(1, n - 1);
      const y = 8.8 - 0.36 * (x - 5) ** 2 + randNormal(rng, 0, 0.45);
      points.push({ id: `p${i}`, x, y: clip(y) });
      continue;
    }
    const z1 = randNormal(rng);
    const z2 = randNormal(rng);
    const x = 5 + 1.4 * z1;
    const y = 5 + 1.4 * (targetR * z1 + k * z2);
    points.push({ id: `p${i}`, x: clip(x), y: clip(y) });
  }
  if (pattern === 'outlier' && n > 0) {
    // Satu titik ekstrem yang berlawanan dengan arah pola.
    points[n - 1] = { id: `p${n - 1}`, x: 9.7, y: targetR >= 0 ? 0.3 : 9.7 };
  }
  return points;
}

export function corrFromPoints(points: CorrPoint[]): number {
  return pearson(points.map((p) => p.x), points.map((p) => p.y));
}

export const correlationSim: SimModule<CorrParams, CorrState> = {
  id: 'correlation-guess',
  title: 'Estimasi Korelasi',
  description: 'Amati diagram pencar dan estimasikan nilai r sebelum jawaban ditampilkan. Pada mode eksplorasi, geser titik data dan amati perubahan r secara langsung.',
  skills: ['korelasi'],
  params: [
    {
      key: 'pattern', label: 'Pola data', type: 'select', default: 'linear',
      options: [
        { value: 'linear', label: 'Linear' },
        { value: 'outlier', label: 'Linear + 1 pencilan' },
        { value: 'curve', label: 'Melengkung (parabola)' },
      ],
      explain: 'Bandingkan bagaimana r bereaksi terhadap pencilan dan pola yang tidak linear.',
    },
    { key: 'targetR', label: 'Korelasi populasi (ρ)', type: 'range', min: -0.95, max: 0.95, step: 0.05, default: 0.6, explain: 'Kekuatan hubungan linear pada populasi pembangkit. r pada sampel berfluktuasi di sekitar nilai ini.', hiddenWhen: { key: 'pattern', values: ['curve'] } },
    { key: 'n', label: 'Jumlah titik (n)', type: 'range', min: 10, max: 80, step: 5, default: 35, explain: 'Semakin banyak titik, semakin jelas pola terlihat; namun r tetap dapat menyesatkan pada pola non-linear.' },
  ],
  defaults: { pattern: 'linear', targetR: 0.6, n: 35 },
  simulate(p, seed) {
    const points = generateCorrelated(p.targetR, p.n, seed, p.pattern ?? 'linear');
    return { points, r: corrFromPoints(points), xd: [0, 10], yd: [0, 10] };
  },
  checkpoints: [
    {
      id: 'corr-predict',
      phase: 'predict',
      prompt: 'Prediksi: titik-titik menyebar lebar tanpa pola arah. Nilai r paling mendekati…',
      options: [
        { id: 'a', text: 'r ≈ 0', correct: true, explain: 'Tanpa pola linear, r mendekati 0. Namun dapat saja terdapat pola non-linear — selalu periksa diagram pencarnya.' },
        { id: 'b', text: 'r ≈ 1', explain: 'r ≈ 1 memerlukan titik-titik yang rapat pada garis menaik; sebaran lebar tanpa arah tidak menghasilkan nilai tersebut.' },
        { id: 'c', text: 'r ≈ −1', explain: 'r ≈ −1 memerlukan titik-titik yang rapat pada garis menurun, bukan sebaran tanpa arah.' },
      ],
    },
    {
      id: 'corr-explain',
      phase: 'explain',
      prompt: 'Observasi: geser satu titik jauh ke sudut diagram (pencilan). Apa yang terjadi pada r?',
      options: [
        { id: 'a', text: 'r bisa berubah drastis — Pearson sensitif terhadap outlier', correct: true, explain: 'Benar. Satu pencilan dapat menaikkan atau menurunkan r secara signifikan; karena itu data selalu layak divisualisasikan terlebih dahulu.' },
        { id: 'b', text: 'r tidak terpengaruh sama sekali', explain: 'Nilai r justru sangat terpengaruh; korelasi Pearson tidak robust terhadap pencilan.' },
        { id: 'c', text: 'r selalu menjadi 0', explain: 'Tidak selalu; arah perubahan bergantung pada posisi pencilan.' },
      ],
    },
  ],
  misconceptions: [
    { trigger: 'r-nol', text: 'r = 0 berarti tidak ada hubungan LINEAR, bukan berarti tidak ada hubungan sama sekali. Pola melengkung dapat memiliki r ≈ 0.' },
    { trigger: 'kausal', text: 'r yang kuat tidak menyimpulkan hubungan sebab-akibat. Contoh klasik: penjualan es krim dan kasus tenggelam berkorelasi karena musim panas, bukan karena hubungan kausal.' },
  ],
};