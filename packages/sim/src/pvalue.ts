import { normalCdf, normalInv, normalPdf } from './math';
import type { SimModule } from './types';

export interface PValueParams {
  z: number;
  alpha: number;
  /** 2 = dua arah, 1 = satu arah kanan, -1 = satu arah kiri. */
  tails: 1 | 2 | -1;
}

export interface PValueState {
  curve: { x: number; y: number }[];
  p: number;
  reject: boolean;
  critical: number[];
  xd: [number, number];
  yd: [number, number];
  shades: { from: number; to: number }[];
}

export const pvalueSim: SimModule<PValueParams, PValueState> = {
  id: 'pvalue-lab',
  title: 'Laboratorium Nilai-p',
  description: 'Nilai p sering disalahpahami. Simulasi ini menampilkannya secara langsung sebagai area ekor di bawah kurva hipotesis nol. Atur statistik uji z dan amati pada kondisi apa hasil disebut signifikan.',
  skills: ['ujihipotesis'],
  params: [
    { key: 'z', label: 'Statistik uji (z)', type: 'range', min: -4, max: 4, step: 0.05, default: 2, explain: 'Jarak hasil pengamatan dari pusat, dalam satuan simpangan baku. Semakin jauh, semakin kecil nilai p.' },
    { key: 'alpha', label: 'Taraf signifikansi (α)', type: 'select', options: [{ value: '0.1', label: '0,10' }, { value: '0.05', label: '0,05' }, { value: '0.01', label: '0,01' }], default: 0.05, explain: 'Ambang yang ditetapkan SEBELUM data diamati. p < α berarti H0 ditolak.' },
    { key: 'tails', label: 'Jenis uji', type: 'select', options: [{ value: '2', label: 'Dua ekor' }, { value: '1', label: 'Satu ekor kanan (H1: lebih besar)' }, { value: '-1', label: 'Satu ekor kiri (H1: lebih kecil)' }], default: 2, explain: 'Ikuti arah hipotesis alternatif, dan tetapkan sebelum melihat data.' },
  ],
  defaults: { z: 2, alpha: 0.05, tails: 2 },
  simulate(p, _seed) {
    const absZ = Math.abs(p.z);
    let pv: number;
    let shades: { from: number; to: number }[];
    let critical: number[];
    if (p.tails === 2) {
      pv = 2 * (1 - normalCdf(absZ));
      shades = [{ from: -4, to: -absZ }, { from: absZ, to: 4 }];
      const c = normalInv(1 - p.alpha / 2);
      critical = [-c, c];
    } else if (p.tails === -1) {
      pv = normalCdf(p.z);
      shades = [{ from: -4, to: p.z }];
      critical = [normalInv(p.alpha)];
    } else {
      pv = 1 - normalCdf(p.z);
      shades = [{ from: p.z, to: 4 }];
      critical = [normalInv(1 - p.alpha)];
    }
    const grid = Array.from({ length: 321 }, (_, i) => -4 + (8 * i) / 320);
    const curve = [...grid, ...shades.flatMap((s) => [s.from, s.to])]
      .sort((a, b) => a - b)
      .map((x) => ({ x, y: normalPdf(x) }));
    return {
      curve,
      p: Math.min(1, Math.max(0, pv)),
      reject: pv < p.alpha,
      critical,
      xd: [-4, 4],
      yd: [0, normalPdf(0) * 1.15],
      shades,
    };
  },
  checkpoints: [
    {
      id: 'pvalue-predict',
      phase: 'predict',
      prompt: 'Prediksi: z = 2 dengan uji dua ekor dan α = 0,05. Berapakah kira-kira nilai p, dan apakah hasilnya signifikan?',
      options: [
        { id: 'a', text: 'p ≈ 0,95 — tidak signifikan', explain: '0,95 adalah area di TENGAH (antara −2 dan +2), bukan di ekor. Nilai p menghitung area ekor.' },
        { id: 'b', text: 'p ≈ 0,046 — signifikan', correct: true, explain: 'Tepat. Area di luar ±2 kurang lebih 4,6%, lebih kecil dari 5%. Jalankan simulasi untuk memverifikasinya.' },
        { id: 'c', text: 'p ≈ 0,50 — tidak signifikan', explain: '0,5 merupakan area satu sisi kurva; untuk z = 2, area ekornya jauh lebih kecil.' },
      ],
    },
    {
      id: 'pvalue-explain',
      phase: 'explain',
      prompt: 'Amati areanya. Apabila p = 0,03, manakah interpretasi yang BENAR?',
      options: [
        { id: 'a', text: 'Peluang H0 benar adalah 3%', explain: 'Ini miskonsepsi yang paling umum: nilai p BUKAN peluang hipotesis nol benar.' },
        { id: 'b', text: 'Jika H0 benar, peluang mendapat data seekstrem ini (atau lebih) adalah 3%', correct: true, explain: 'Benar. Nilai p bersyarat pada H0 benar: seberapa besar tingkat kejut data Anda apabila H0 benar.' },
        { id: 'c', text: 'Efeknya sebesar 3% dan penting secara praktis', explain: 'Nilai p tidak mengukur besar efek. Efek kecil tetap dapat menghasilkan p yang kecil apabila sampel sangat besar.' },
      ],
    },
  ],
  misconceptions: [
    { trigger: 'p-adalah-peluang-h0', text: 'Nilai p bukan peluang H0 benar, melainkan peluang memperoleh data seekstrem ini ANDAIKATA H0 benar. Arah kondisionalnya berbeda.' },
    { trigger: 'signifikan-penting', text: 'Signifikan secara statistik berbeda dengan penting secara praktis. Pada n yang sangat besar, efek yang sepele pun dapat menghasilkan p < 0,05; selalu periksa pula besar efeknya.' },
    { trigger: 'gagal-tolak-terima', text: 'p ≥ α bukan berarti H0 terbukti benar, melainkan data Anda belum cukup kuat untuk menolaknya. Ketiadaan bukti bukan bukti ketiadaan.' },
  ],
};