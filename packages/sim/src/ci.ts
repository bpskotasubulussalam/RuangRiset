import { tInv } from './dist';
import { mean, mulberry32, normalInv, randNormal, sd } from './math';
import type { SimModule } from './types';

export type CiMethod = 'z' | 't' | 'zs';

export interface CiParams {
  method?: CiMethod;
  sigma: number;
  n: number;
  level: number;
  draws: number;
}

export interface CiInterval {
  lo: number;
  hi: number;
  mean: number;
  captured: boolean;
}

export interface CiState {
  mu: number;
  intervals: CiInterval[];
  captureRate: number;
  expected: number;
  halfWidth: number;
  xd: [number, number];
  method: CiMethod;
  critical: number;
  longRunRate: number;
  longRunDraws: number;
}

export const MU = 50;
const LONG_RUN_DRAWS = 4000;

export const ciSim: SimModule<CiParams, CiState> = {
  id: 'ci-capture',
  title: 'Selang Kepercayaan',
  description: 'Nilai populasi μ = 50 berada pada garis putus-putus. Setiap sampel menghasilkan satu selang kepercayaan. Amati berapa banyak selang yang menangkap μ serta pengaruh perubahan n dan tingkat kepercayaan.',
  skills: ['ujihipotesis', 'distribusi'],
  params: [
    {
      key: 'method', label: 'Cara menghitung selang', type: 'select', default: 'z',
      options: [
        { value: 'z', label: 'σ diketahui: pakai z' },
        { value: 't', label: 'σ tidak diketahui: pakai s dan t' },
        { value: 'zs', label: 'Keliru: pakai s tetapi z' },
      ],
      explain: 'Pada penelitian nyata σ hampir selalu tidak diketahui, sehingga dipakai simpangan baku sampel (s) dengan distribusi t.',
    },
    { key: 'sigma', label: 'Simpangan baku populasi (σ)', type: 'range', min: 2, max: 20, step: 1, default: 10, explain: 'Tingkat keragaman populasi. σ yang besar menghasilkan selang yang lebih lebar.' },
    { key: 'n', label: 'Ukuran sampel (n)', type: 'range', min: 5, max: 100, step: 5, default: 25, explain: 'Banyak data per sampel. n yang besar menghasilkan selang yang lebih sempit (presisi meningkat).' },
    { key: 'level', label: 'Tingkat kepercayaan', type: 'select', options: [{ value: '0.9', label: '90%' }, { value: '0.95', label: '95%' }, { value: '0.99', label: '99%' }], default: 0.95, explain: 'Jaminan prosedur: dalam jangka panjang, sekian persen selang akan memuat μ.' },
    { key: 'draws', label: 'Jumlah interval', type: 'range', min: 20, max: 100, step: 10, default: 100, explain: 'Banyaknya sampel independen yang diambil. Semakin banyak, semakin jelas pola jangka panjangnya.' },
  ],
  defaults: { method: 'z', sigma: 10, n: 25, level: 0.95, draws: 100 },
  simulate(p, seed) {
    const method = p.method ?? 'z';
    const q = 1 - (1 - p.level) / 2;
    const critical = method === 't' ? tInv(q, p.n - 1) : normalInv(q);
    const draw = (rng: () => number): CiInterval => {
      const sample = Array.from({ length: p.n }, () => randNormal(rng, MU, p.sigma));
      const m = mean(sample);
      const spread = method === 'z' ? p.sigma : sd(sample);
      const half = (critical * spread) / Math.sqrt(p.n);
      const lo = m - half;
      const hi = m + half;
      return { lo, hi, mean: m, captured: lo <= MU && MU <= hi };
    };
    const rng = mulberry32(seed);
    const intervals = Array.from({ length: p.draws }, () => draw(rng));
    const longRng = mulberry32((seed ^ 0x3c6ef372) >>> 0);
    let hits = 0;
    for (let i = 0; i < LONG_RUN_DRAWS; i++) if (draw(longRng).captured) hits++;
    const captured = intervals.filter((i) => i.captured).length;
    return {
      mu: MU,
      intervals,
      captureRate: captured / intervals.length,
      expected: p.level,
      halfWidth: mean(intervals.map((i) => (i.hi - i.lo) / 2)),
      // Sumbu tetap supaya selang yang melebar atau menyempit terlihat nyata.
      xd: [20, 80],
      method,
      critical,
      longRunRate: hits / LONG_RUN_DRAWS,
      longRunDraws: LONG_RUN_DRAWS,
    };
  },
  checkpoints: [
    {
      id: 'ci-predict',
      phase: 'predict',
      prompt: 'Prediksi dulu: tingkat kepercayaan 95%, kita mengambil 100 interval. Kira-kira berapa interval yang menangkap μ = 50?',
      options: [
        { id: 'a', text: 'Tepat 95, tidak lebih tidak kurang', explain: '95% adalah janji jangka panjang, bukan kuota pasti. Dalam 100 percobaan bisa 92, bisa 97.' },
        { id: 'b', text: 'Sekitar 95, bisa sedikit lebih atau kurang', correct: true, explain: 'Tepat! Ada variasi acak. Jalankan dengan 100 interval dan lihat.' },
        { id: 'c', text: 'Semua 100, karena 95% itu hampir pasti', explain: 'Justru sekitar 5% interval GAGAL menangkap μ. Itu bagian dari desainnya.' },
      ],
    },
    {
      id: 'ci-explain',
      phase: 'explain',
      prompt: 'Amati: ubah n dari 25 menjadi 100 (4 kali lipat). Apa yang terjadi pada lebar interval?',
      options: [
        { id: 'a', text: 'Lebar menyusut jadi setengah', correct: true, explain: 'Benar! Lebar ∝ 1/√n. n ×4 → √n ×2 → lebar ÷2. Presisi naik, tapi dengan hasil yang makin kecil.' },
        { id: 'b', text: 'Lebar menyusut jadi seperempat', explain: 'Itu jika lebar ∝ 1/n. Kenyataannya 1/√n — akar kuadrat, bukan linear.' },
        { id: 'c', text: 'Lebar tetap, yang berubah hanya posisinya', explain: 'Posisi memang berubah-ubah, tapi lebar juga menyusut karena standar error σ/√n mengecil.' },
      ],
    },
  ],
  misconceptions: [
    { trigger: 'peluang-mu-di-interval', text: 'μ itu tetap (50), tidak acak. Yang acak adalah intervalnya. "95% percaya" berarti 95% interval dari prosedur ini akan memuat μ — bukan peluang μ berada di satu interval tertentu.' },
    { trigger: 'lebar-akurasi', text: 'Interval lebar bukan berarti datanya buruk — bisa jadi σ memang besar atau n kecil. Interval sempit dengan tingkat kepercayaan rendah belum tentu lebih dapat dipercaya.' },
  ],
};