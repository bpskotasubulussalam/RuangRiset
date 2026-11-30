import { mulberry32, normalCdf, normalInv, normalPdf, randNormal } from './math';
import type { SimModule } from './types';

export interface PowerParams {
  effect: number;
  n: number;
  alpha: number;
  tails: 1 | 2;
}

export interface PowerState {
  delta: number;
  critical: number[];
  power: number;
  beta: number;
  simulatedRate: number;
  rejections: number;
  studies: number;
  /** Ukuran sampel minimum untuk kuasa 80%; null bila efek nol. */
  nFor80: number | null;
  h0: { x: number; y: number }[];
  h1: { x: number; y: number }[];
  xd: [number, number];
  yd: [number, number];
}

const STUDIES = 2000;
const DOMAIN: [number, number] = [-4, 14];

export function zPower(effect: number, n: number, alpha: number, tails: 1 | 2): number {
  const delta = effect * Math.sqrt(n);
  const c = normalInv(1 - alpha / tails);
  const upper = 1 - normalCdf(c - delta);
  return tails === 2 ? upper + normalCdf(-c - delta) : upper;
}

export const powerSim: SimModule<PowerParams, PowerState> = {
  id: 'power-lab',
  title: 'Galat Uji & Kuasa Uji',
  description: 'Uji z satu sampel dengan H0: tidak ada efek. Atur besar efek sebenarnya, ukuran sampel, dan α, lalu lihat peluang galat tipe I, galat tipe II, serta kuasa uji.',
  skills: ['ujihipotesis', 'sampling'],
  params: [
    { key: 'effect', label: 'Besar efek sebenarnya (d)', type: 'range', min: 0, max: 1, step: 0.05, default: 0.4, explain: 'Selisih rata-rata sebenarnya dibagi σ. Pedoman kasar Cohen: 0,2 kecil; 0,5 sedang; 0,8 besar. Nilai 0 berarti H0 benar.' },
    { key: 'n', label: 'Ukuran sampel (n)', type: 'range', min: 5, max: 100, step: 5, default: 25, explain: 'Banyak responden dalam satu penelitian.' },
    { key: 'alpha', label: 'Taraf signifikansi (α)', type: 'select', options: [{ value: '0.1', label: '0,10' }, { value: '0.05', label: '0,05' }, { value: '0.01', label: '0,01' }], default: 0.05, explain: 'Peluang galat tipe I yang bersedia ditanggung ketika H0 benar.' },
    { key: 'tails', label: 'Jenis uji', type: 'select', options: [{ value: '2', label: 'Dua ekor' }, { value: '1', label: 'Satu ekor (kanan)' }], default: 2, explain: 'Tetapkan sebelum pengumpulan data.' },
  ],
  defaults: { effect: 0.4, n: 25, alpha: 0.05, tails: 2 },
  simulate(p, seed) {
    const delta = p.effect * Math.sqrt(p.n);
    const c = normalInv(1 - p.alpha / p.tails);
    const critical = p.tails === 2 ? [-c, c] : [c];
    const power = zPower(p.effect, p.n, p.alpha, p.tails);
    // Statistik z dari satu penelitian berdistribusi N(d√n, 1).
    const rng = mulberry32(seed);
    let rejections = 0;
    for (let i = 0; i < STUDIES; i++) {
      const z = randNormal(rng, delta, 1);
      if (p.tails === 2 ? Math.abs(z) > c : z > c) rejections++;
    }
    let nFor80: number | null = null;
    if (p.effect > 0) {
      nFor80 = Math.max(2, Math.floor(((c + normalInv(0.8)) / p.effect) ** 2) - 2);
      while (zPower(p.effect, nFor80, p.alpha, p.tails) < 0.8) nFor80++;
    }
    const grid = Array.from({ length: 721 }, (_, i) => DOMAIN[0] + ((DOMAIN[1] - DOMAIN[0]) * i) / 720);
    const xs = [...grid, ...critical].sort((a, b) => a - b);
    return {
      delta,
      critical,
      power,
      beta: 1 - power,
      simulatedRate: rejections / STUDIES,
      rejections,
      studies: STUDIES,
      nFor80,
      h0: xs.map((x) => ({ x, y: normalPdf(x) })),
      h1: xs.map((x) => ({ x, y: normalPdf(x, delta, 1) })),
      xd: DOMAIN,
      yd: [0, 0.48],
    };
  },
  checkpoints: [
    {
      id: 'power-predict',
      phase: 'predict',
      prompt: 'Prediksi: efek sebenarnya ada tetapi tidak besar (d = 0,4), n = 25, α = 0,05 dua ekor. Seberapa besar peluang penelitian ini mendeteksinya?',
      options: [
        { id: 'a', text: 'Sekitar 95%, karena α = 0,05', explain: '1 − α adalah peluang tidak menolak H0 ketika H0 benar, bukan peluang mendeteksi efek.' },
        { id: 'b', text: 'Sekitar separuh (±50%)', correct: true, explain: 'Tepat. Kuasanya sekitar 52%: hampir separuh penelitian semacam ini gagal mendeteksi efek yang sebenarnya ada.' },
        { id: 'c', text: 'Sekitar 5%', explain: '5% adalah peluang menolak H0 ketika efeknya nol.' },
      ],
    },
    {
      id: 'power-explain',
      phase: 'explain',
      prompt: 'Amati: dengan d dan n tetap, α diperketat dari 0,05 menjadi 0,01. Apa akibatnya?',
      options: [
        { id: 'a', text: 'Galat tipe I turun, tetapi galat tipe II naik (kuasa turun)', correct: true, explain: 'Benar. Batas penolakan menjauh, sehingga lebih jarang salah menolak tetapi lebih sering melewatkan efek. Menambah n dapat mengimbanginya.' },
        { id: 'b', text: 'Kedua jenis galat sama-sama turun', explain: 'Dengan n tetap, memperketat α menaikkan β.' },
        { id: 'c', text: 'Kuasa uji naik', explain: 'Kuasa justru turun karena menolak H0 menjadi lebih sulit.' },
      ],
    },
  ],
  misconceptions: [
    { trigger: 'tidak-signifikan', text: 'Hasil tidak signifikan pada penelitian berkuasa rendah tidak membuktikan bahwa efeknya tidak ada.' },
    { trigger: 'kuasa-setelah-data', text: 'Analisis kuasa dilakukan saat merancang penelitian, dengan efek terkecil yang bermakna secara substantif. Kuasa yang dihitung dari efek hasil pengamatan sendiri tidak memberi informasi baru.' },
    { trigger: 'rumus-t', text: 'Simulasi ini memakai uji z (σ diketahui). Untuk uji t atau dua kelompok, kebutuhan sampelnya berbeda; dua kelompok independen memerlukan jauh lebih banyak responden.' },
  ],
};
