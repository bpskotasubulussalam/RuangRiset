import { histogram, mean, mulberry32, quantile, randNormal, sd, type Bin } from './math';
import type { SimModule } from './types';

export type DescShape = 'symmetric' | 'right' | 'left';

export interface DescParams {
  shape: DescShape;
  n: number;
  spread: number;
  outliers: number;
  outlierValue: number;
}

export interface DescState {
  values: number[];
  bins: Bin[];
  xd: [number, number];
  yd: [number, number];
  mean: number;
  median: number;
  sd: number;
  q1: number;
  q3: number;
  iqr: number;
  min: number;
  max: number;
  fenceLo: number;
  fenceHi: number;
  whiskerLo: number;
  whiskerHi: number;
  flagged: number[];
}

const DOMAIN: [number, number] = [0, 220];
const BINS = 44;

export const descriptiveSim: SimModule<DescParams, DescState> = {
  id: 'descriptive-stats',
  title: 'Pemusatan & Penyebaran Data',
  description: 'Amati data pengeluaran harian (ribu rupiah). Ubah bentuk sebaran dan tambahkan pencilan, lalu bandingkan reaksi rata-rata, median, simpangan baku, dan IQR.',
  skills: ['deskriptif'],
  params: [
    {
      key: 'shape', label: 'Bentuk sebaran', type: 'select', default: 'symmetric',
      options: [
        { value: 'symmetric', label: 'Simetris' },
        { value: 'right', label: 'Miring kanan (ekor ke nilai besar)' },
        { value: 'left', label: 'Miring kiri (ekor ke nilai kecil)' },
      ],
      explain: 'Arah kemiringan ditentukan oleh arah ekor yang panjang, bukan letak puncak.',
    },
    { key: 'n', label: 'Jumlah data (n)', type: 'range', min: 10, max: 200, step: 5, default: 60, explain: 'Pada n kecil, satu pencilan lebih kuat pengaruhnya terhadap rata-rata.' },
    { key: 'spread', label: 'Keragaman data', type: 'range', min: 3, max: 20, step: 1, default: 10, explain: 'Semakin besar, data semakin menyebar dari pusatnya.' },
    { key: 'outliers', label: 'Banyak pencilan tambahan', type: 'range', min: 0, max: 5, step: 1, default: 0, explain: 'Menggantikan sebagian data dengan nilai yang sama dan jauh lebih besar.' },
    { key: 'outlierValue', label: 'Nilai pencilan', type: 'range', min: 100, max: 220, step: 5, default: 180, explain: 'Geser untuk melihat ukuran mana yang ikut tertarik.', hiddenWhen: { key: 'outliers', values: [0] } },
  ],
  defaults: { shape: 'symmetric', n: 60, spread: 10, outliers: 0, outlierValue: 180 },
  simulate(p, seed) {
    const rng = mulberry32(seed);
    const values = Array.from({ length: p.n }, () => {
      const normal = randNormal(rng);
      const exponential = -Math.log(1 - rng()) - 1; // rata-rata 0, simpangan baku 1
      const z = p.shape === 'symmetric' ? normal : p.shape === 'right' ? exponential : -exponential;
      return Math.min(DOMAIN[1], Math.max(DOMAIN[0], 80 + p.spread * z));
    });
    for (let i = 0; i < Math.min(p.outliers, p.n); i++) values[p.n - 1 - i] = p.outlierValue;
    const sorted = [...values].sort((a, b) => a - b);
    const q1 = quantile(sorted, 0.25);
    const q3 = quantile(sorted, 0.75);
    const iqr = q3 - q1;
    const fenceLo = q1 - 1.5 * iqr;
    const fenceHi = q3 + 1.5 * iqr;
    const inside = sorted.filter((v) => v >= fenceLo && v <= fenceHi);
    const bins = histogram(values, BINS, DOMAIN);
    return {
      values,
      bins,
      xd: DOMAIN,
      yd: [0, Math.max(1, ...bins.map((b) => b.count)) * 1.15],
      mean: mean(values),
      median: quantile(sorted, 0.5),
      sd: sd(values),
      q1, q3, iqr,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      fenceLo, fenceHi,
      whiskerLo: inside[0],
      whiskerHi: inside[inside.length - 1],
      flagged: sorted.filter((v) => v < fenceLo || v > fenceHi),
    };
  },
  checkpoints: [
    {
      id: 'desc-predict',
      phase: 'predict',
      prompt: 'Prediksi: beberapa orang dengan pengeluaran sangat besar masuk ke dalam data. Ukuran pusat mana yang paling terpengaruh?',
      options: [
        { id: 'a', text: 'Rata-rata (mean)', correct: true, explain: 'Tepat. Rata-rata menjumlahkan semua nilai, sehingga nilai ekstrem langsung menariknya.' },
        { id: 'b', text: 'Median', explain: 'Median hanya bergantung pada urutan di bagian tengah, sehingga relatif tahan terhadap pencilan.' },
        { id: 'c', text: 'Keduanya sama besar terpengaruh', explain: 'Median jauh lebih tahan. Tambahkan pencilan dan bandingkan pergeseran kedua garis.' },
      ],
    },
    {
      id: 'desc-explain',
      phase: 'explain',
      prompt: 'Data pendapatan rumah tangga sangat miring ke kanan. Ringkasan mana yang paling tepat dilaporkan sebagai gambaran "nilai tipikal"?',
      options: [
        { id: 'a', text: 'Median beserta IQR', correct: true, explain: 'Benar. Keduanya tahan terhadap ekor panjang. Rata-rata tetap boleh dilaporkan sebagai pelengkap, terutama bila yang dibutuhkan adalah total.' },
        { id: 'b', text: 'Rata-rata beserta simpangan baku saja', explain: 'Keduanya tertarik oleh nilai ekstrem sehingga kurang menggambarkan rumah tangga tipikal.' },
        { id: 'c', text: 'Nilai maksimum', explain: 'Maksimum hanya menggambarkan satu kasus ekstrem.' },
      ],
    },
  ],
  misconceptions: [
    { trigger: 'hapus-pencilan', text: 'Pencilan menurut aturan 1,5 × IQR hanyalah penanda untuk diperiksa. Jangan menghapusnya tanpa alasan substantif, misalnya terbukti salah entri.' },
    { trigger: 'mean-selalu', text: 'Rata-rata tidak selalu mewakili nilai tipikal. Periksa bentuk sebaran sebelum memilih ukuran pemusatan.' },
    { trigger: 'sd-negatif', text: 'Simpangan baku tidak pernah negatif; nilainya nol hanya jika seluruh data sama. Kuartil dapat sedikit berbeda antar perangkat lunak karena metode interpolasinya.' },
  ],
};
