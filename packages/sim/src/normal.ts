import { normalCdf, normalPdf } from './math';
import type { SimModule } from './types';

export interface NormalParams {
  mu: number;
  sigma: number;
  a: number;
  b: number;
  region?: 'between' | 'below' | 'above';
}

export interface NormalState {
  curve: { x: number; y: number }[];
  area: number;
  xd: [number, number];
  yd: [number, number];
  shade: { from: number; to: number };
  region: 'between' | 'below' | 'above';
  a: number;
  b: number;
  za: number;
  zb: number;
}

/** Sumbu dibuat tetap agar pergeseran μ dan perubahan σ benar-benar terlihat. */
const X_DOMAIN: [number, number] = [-10, 10];
const Y_DOMAIN: [number, number] = [0, 0.85];

export const normalSim: SimModule<NormalParams, NormalState> = {
  id: 'normal-distribution',
  title: 'Distribusi Normal',
  description: 'Kurva normal banyak dijumpai pada data riil. Atur rerata (μ) dan simpangan baku (σ), lalu prediksikan persentase data di antara dua batas.',
  skills: ['distribusi'],
  params: [
    {
      key: 'region', label: 'Area yang dihitung', type: 'select', default: 'between',
      options: [
        { value: 'between', label: 'Di antara a dan b' },
        { value: 'below', label: 'Di bawah b (sisi kiri)' },
        { value: 'above', label: 'Di atas a (sisi kanan)' },
      ],
      explain: 'Pilih bagian kurva yang ingin dihitung peluangnya.',
    },
    { key: 'mu', label: 'Mean (μ)', type: 'range', min: -3, max: 3, step: 0.1, default: 0, explain: 'Pusat sebaran. Menggeser μ menggeser seluruh kurva.' },
    { key: 'sigma', label: 'Simpangan baku (σ)', type: 'range', min: 0.5, max: 2.5, step: 0.1, default: 1, explain: 'Lebar sebaran. σ besar berarti data lebih menyebar dan kurva lebih landai.' },
    { key: 'a', label: 'Batas bawah (a)', type: 'range', min: -6, max: 6, step: 0.1, default: -1, explain: 'Awal area yang diarsir.', hiddenWhen: { key: 'region', values: ['below'] } },
    { key: 'b', label: 'Batas atas (b)', type: 'range', min: -6, max: 6, step: 0.1, default: 1, explain: 'Akhir area yang diarsir.', hiddenWhen: { key: 'region', values: ['above'] } },
  ],
  defaults: { region: 'between', mu: 0, sigma: 1, a: -1, b: 1 },
  simulate(p, _seed) {
    const region = p.region ?? 'between';
    const a = region === 'between' ? Math.min(p.a, p.b) : p.a;
    const b = region === 'between' ? Math.max(p.a, p.b) : p.b;
    const shade = {
      from: region === 'below' ? X_DOMAIN[0] : a,
      to: region === 'above' ? X_DOMAIN[1] : b,
    };
    // Batas arsiran dimasukkan sebagai titik kurva supaya arsiran tepat di a dan b.
    const grid = Array.from({ length: 401 }, (_, i) => X_DOMAIN[0] + (i * (X_DOMAIN[1] - X_DOMAIN[0])) / 400);
    const curve = [...grid, shade.from, shade.to]
      .sort((x, y) => x - y)
      .map((x) => ({ x, y: normalPdf(x, p.mu, p.sigma) }));
    const cdf = (x: number) => normalCdf(x, p.mu, p.sigma);
    const area = region === 'below' ? cdf(b) : region === 'above' ? 1 - cdf(a) : cdf(b) - cdf(a);
    return {
      curve,
      area,
      xd: X_DOMAIN,
      yd: Y_DOMAIN,
      shade,
      region,
      a,
      b,
      za: (a - p.mu) / p.sigma,
      zb: (b - p.mu) / p.sigma,
    };
  },
  checkpoints: [
    {
      id: 'normal-predict',
      phase: 'predict',
      prompt: 'Prediksi: dengan μ=0 dan σ=1, berapa persen data berada antara −1 dan +1 (area yang diarsir)?',
      options: [
        { id: 'a', text: 'Sekitar 34%', explain: '34% adalah area dari rerata ke +1σ saja. Rentang −1σ sampai +1σ mencakup dua kali lipat area tersebut.' },
        { id: 'b', text: 'Sekitar 68%', correct: true, explain: 'Tepat. Sesuai aturan empiris, rentang ±1σ memuat sekitar 68% data.' },
        { id: 'c', text: 'Sekitar 95%', explain: 'Angka 95% berlaku untuk rentang ±2σ. Jalankan simulasi untuk memeriksa areanya.' },
      ],
    },
    {
      id: 'normal-explain',
      phase: 'explain',
      prompt: 'Observasi: dengan μ tetap 0, ketika σ diperbesar (kurva melebar), apa yang terjadi pada area antara −1 dan +1?',
      options: [
        { id: 'a', text: 'Area mengecil, karena data lebih menyebar keluar dari rentang itu', correct: true, explain: 'Benar. σ yang besar menghasilkan sebaran yang lebar, sehingga proporsi data pada rentang tetap menyusut.' },
        { id: 'b', text: 'Area membesar, karena kurvanya lebih lebar', explain: 'Lebar kurva bukan berarti lebih banyak data pada rentang tetap — justru sebaliknya.' },
        { id: 'c', text: 'Area tetap 68%', explain: 'Angka 68% hanya berlaku untuk rentang ±1σ. Rentang −1 sampai +1 setara dengan ±1σ hanya ketika σ=1.' },
      ],
    },
  ],
  misconceptions: [
    { trigger: 'sigma-tinggi', text: 'σ bukan ukuran tinggi kurva, melainkan lebar sebaran. Kurva yang landai justru menandakan data yang lebih beragam.' },
    { trigger: 'area-total', text: 'Total area di bawah kurva selalu 1 (100%). Area yang diarsir merupakan proporsi data pada rentang terkait.' },
  ],
};