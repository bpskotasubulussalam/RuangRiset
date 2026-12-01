export interface SimExperiment {
  label: string;
  /** Digabungkan dengan nilai awal simulasi. */
  params: Record<string, number | string>;
  observe: string;
}

export interface SimGuide {
  question: string;
  useInResearch: string;
  howToRead: string[];
  formulas: { label: string; value: string }[];
  experiments: SimExperiment[];
}

export const SIM_GUIDES: Record<string, SimGuide> = {
  'descriptive-stats': {
    question: 'Angka mana yang paling jujur mewakili data saya?',
    useInResearch: 'Bab hasil hampir selalu diawali statistik deskriptif. Pilihan antara rata-rata ± simpangan baku dan median + IQR ditentukan oleh bentuk sebaran.',
    howToRead: [
      'Histogram: batang tinggi berarti banyak data pada rentang nilai itu.',
      'Garis oranye adalah rata-rata, garis hijau adalah median.',
      'Box plot: kotak memuat 50% data di tengah; titik merah adalah nilai di luar pagar 1,5 × IQR.',
    ],
    formulas: [
      { label: 'Rata-rata', value: 'x̄ = Σxᵢ / n' },
      { label: 'Simpangan baku sampel', value: 's = √[ Σ(xᵢ − x̄)² / (n − 1) ]' },
      { label: 'Rentang antarkuartil', value: 'IQR = Q3 − Q1' },
    ],
    experiments: [
      { label: 'Data simetris', params: {}, observe: 'Garis rata-rata dan median hampir berimpit.' },
      { label: 'Miring kanan', params: { shape: 'right', spread: 18 }, observe: 'Rata-rata berada di kanan median karena tertarik ekor panjang.' },
      { label: 'Tambah 3 pencilan', params: { outliers: 3, outlierValue: 210, n: 30 }, observe: 'Rata-rata dan simpangan baku melonjak; median dan IQR hampir tidak berubah.' },
    ],
  },
  'normal-distribution': {
    question: 'Berapa peluang sebuah nilai jatuh pada rentang tertentu?',
    useInResearch: 'Dipakai untuk memahami skor baku (z), menentukan batas kategori, dan menjadi dasar banyak uji statistik.',
    howToRead: [
      'Sumbu datar adalah nilai data; tinggi kurva adalah kepadatan, bukan peluang.',
      'Peluang dibaca dari LUAS daerah yang diarsir.',
      'Skor z menyatakan jarak suatu nilai dari μ dalam satuan σ.',
    ],
    formulas: [
      { label: 'Skor baku', value: 'z = (x − μ) / σ' },
      { label: 'Peluang rentang', value: 'P(a < X < b) = Φ(z_b) − Φ(z_a)' },
    ],
    experiments: [
      { label: '±1σ', params: { a: -1, b: 1 }, observe: 'Luasnya sekitar 68,3%.' },
      { label: '±2σ', params: { a: -2, b: 2 }, observe: 'Luasnya sekitar 95,4%.' },
      { label: '±3σ', params: { a: -3, b: 3 }, observe: 'Luasnya sekitar 99,7%.' },
      { label: 'Ekor kanan z > 1,6', params: { region: 'above', a: 1.6 }, observe: 'Hanya sekitar 5,5% nilai yang lebih besar dari 1,6σ di atas rata-rata.' },
      { label: 'σ besar', params: { sigma: 2.5 }, observe: 'Kurva melandai dan luas antara −1 dan 1 menyusut.' },
    ],
  },
  'sampling-methods': {
    question: 'Cara memilih sampel mana yang paling presisi untuk populasi ini?',
    useInResearch: 'Menjadi dasar penulisan teknik sampling di bab metode, termasuk alasan memilih desain dan konsekuensinya terhadap presisi.',
    howToRead: [
      'Peta titik memperlihatkan unit yang terpilih pada satu kali pengambilan.',
      'Box plot memperlihatkan sebaran hasil jika pengambilan diulang berkali-kali.',
      'Makin sempit sebaran di sekitar μ, makin presisi desainnya. Efek desain (deff) di bawah 1 berarti lebih presisi daripada acak sederhana.',
    ],
    formulas: [
      { label: 'Bias', value: 'rata-rata(μ̂) − μ' },
      { label: 'Efek desain', value: 'deff = Var(desain) / Var(acak sederhana)' },
    ],
    experiments: [
      { label: 'Berstrata', params: { method: 'stratified' }, observe: 'Setiap wilayah terwakili dan sebaran estimasinya jauh lebih sempit daripada acak sederhana.' },
      { label: 'Klaster', params: { method: 'cluster' }, observe: 'Hanya sedikit klaster terambil, sehingga estimasi jauh lebih bervariasi.' },
      { label: 'Klaster, n = 120', params: { method: 'cluster', n: 120 }, observe: 'Lebih banyak klaster mengurangi variasi, walau tetap kalah dari berstrata.' },
      { label: 'Sistematis, n = 100', params: { method: 'systematic', n: 100 }, observe: 'Interval 2,4: pilihan unit melompat 2 atau 3 posisi, peluang tiap unit tetap sama.' },
    ],
  },
  'sampling-clt': {
    question: 'Dalam kondisi apa distribusi rata-rata sampel mendekati normal walau data individu tidak normal?',
    useInResearch: 'Membantu memahami distribusi sampling rata-rata; penerapan inferensi tetap memerlukan desain, independensi, dan asumsi yang sesuai.',
    howToRead: [
      'Grafik atas adalah data populasi; grafik bawah adalah kumpulan rata-rata sampel.',
      'Kedua grafik memakai rentang sumbu yang sama sehingga lebarnya dapat dibandingkan langsung.',
      'Garis oranye adalah kurva normal teoretis; kemiringan mendekati 0 berarti makin simetris.',
    ],
    formulas: [
      { label: 'Galat baku rata-rata', value: 'SE = σ / √n' },
      { label: 'Kemiringan rata-rata sampel', value: 'γ(x̄) = γ(populasi) / √n' },
    ],
    experiments: [
      { label: 'n = 2', params: { n: 2 }, observe: 'Rata-rata sampel masih jelas miring ke kanan.' },
      { label: 'n = 30 (amati kondisi)', params: { n: 30 }, observe: 'Bandingkan kemencengan dan lebar distribusi. n = 30 bukan jaminan normalitas untuk semua populasi.' },
      { label: 'Dua puncak, n = 2', params: { shape: 'bimodal', n: 2 }, observe: 'Muncul tiga puncak, jelas belum normal.' },
      { label: 'Dua puncak, n = 30 (amati)', params: { shape: 'bimodal', n: 30 }, observe: 'Lihat apakah distribusi rata-rata lebih halus/mendekati normal; hasil bergantung pada bentuk populasi dan kondisi simulasi.' },
    ],
  },
  'ci-capture': {
    question: 'Apa sebenarnya arti "tingkat kepercayaan 95%"?',
    useInResearch: 'Setiap estimasi survei sebaiknya dilaporkan bersama selang kepercayaannya, bukan hanya satu angka.',
    howToRead: [
      'Setiap garis datar adalah selang dari satu sampel; titiknya adalah rata-rata sampel.',
      'Garis putus-putus adalah μ yang sebenarnya. Selang merah tidak memuat μ.',
      'Cakupan jangka panjang dihitung dari 4.000 sampel dan lebih stabil daripada hitungan pada grafik.',
    ],
    formulas: [
      { label: 'σ diketahui', value: 'x̄ ± z × σ / √n' },
      { label: 'σ tidak diketahui', value: 'x̄ ± t(n−1) × s / √n' },
    ],
    experiments: [
      { label: 'n = 100', params: { n: 100 }, observe: 'Lebar selang menjadi setengah dari saat n = 25.' },
      { label: 'Keyakinan 99%', params: { level: 0.99 }, observe: 'Selang melebar dan lebih sedikit yang meleset.' },
      { label: 'n = 5 keliru (s + z)', params: { method: 'zs', n: 5 }, observe: 'Cakupan jangka panjang turun jauh di bawah 95% (sekitar 88%).' },
      { label: 'n = 5 benar (s + t)', params: { method: 't', n: 5 }, observe: 'Selang lebih lebar, tetapi cakupan kembali sekitar 95%.' },
    ],
  },
  'pvalue-lab': {
    question: 'Seberapa mengejutkan data saya jika H0 benar?',
    useInResearch: 'Membantu membaca keluaran uji hipotesis dan menuliskan keputusan tanpa salah tafsir.',
    howToRead: [
      'Kurva menggambarkan statistik uji seandainya H0 benar.',
      'Garis tegak "z" adalah hasil Anda; arsiran adalah nilai-p.',
      'Garis "batas" memisahkan daerah penolakan sesuai α. Hasil melewati batas berarti p < α.',
    ],
    formulas: [
      { label: 'Contoh statistik uji', value: 'z = (x̄ − μ₀) / (σ / √n)' },
      { label: 'Dua ekor', value: 'p = 2 × [1 − Φ(|z|)]' },
      { label: 'Satu ekor', value: 'kanan: 1 − Φ(z) · kiri: Φ(z)' },
    ],
    experiments: [
      { label: 'z = 1,95', params: { z: 1.95 }, observe: 'p sedikit di atas 0,05; bukti hampir sama dengan z = 2, meski keputusannya berbeda.' },
      { label: 'z = 2,00', params: { z: 2 }, observe: 'p ≈ 0,046, H0 ditolak pada α = 0,05.' },
      { label: 'Satu ekor, z = 1,80', params: { z: 1.8, tails: 1 }, observe: 'p satu ekor setengah dari p dua ekor.' },
      { label: 'Arah berlawanan', params: { z: -2, tails: 1 }, observe: 'Uji kanan dengan z negatif menghasilkan p yang sangat besar.' },
    ],
  },
  'power-lab': {
    question: 'Cukupkah sampel saya untuk mendeteksi efek yang berarti?',
    useInResearch: 'Dipakai saat menyusun proposal untuk membenarkan ukuran sampel pada penelitian yang menguji hipotesis.',
    howToRead: [
      'Kurva abu-abu: statistik uji jika H0 benar. Kurva biru: jika efek sebesar d benar ada.',
      'Merah = galat tipe I (α), kuning = galat tipe II (β), hijau = kuasa (1 − β).',
      'Saat d = 0, kedua kurva berimpit dan setiap penolakan adalah galat tipe I.',
    ],
    formulas: [
      { label: 'Pergeseran', value: 'δ = d × √n' },
      { label: 'Kuasa (satu ekor)', value: '1 − Φ(z_{1−α} − δ)' },
      { label: 'Kuasa (dua ekor)', value: '1 − Φ(z_{1−α/2} − δ) + Φ(−z_{1−α/2} − δ)' },
    ],
    experiments: [
      { label: 'H0 benar (d = 0)', params: { effect: 0 }, observe: 'Sekitar 5% penelitian tetap "signifikan": itulah galat tipe I.' },
      { label: 'n = 50', params: { n: 50 }, observe: 'Kuasa naik melewati 80%.' },
      { label: 'Efek kecil', params: { effect: 0.2, n: 25 }, observe: 'Kuasa sangat rendah; sebagian besar penelitian melewatkan efeknya.' },
      { label: 'α = 0,01', params: { alpha: 0.01 }, observe: 'Galat tipe I turun, galat tipe II naik.' },
    ],
  },
  'correlation-guess': {
    question: 'Seberapa kuat hubungan linear dua variabel?',
    useInResearch: 'Dipakai pada penelitian korelasional. Diagram pencar wajib diperiksa sebelum memilih Pearson atau Spearman.',
    howToRead: [
      'Setiap titik adalah satu pengamatan (pasangan x dan y).',
      'Tanda r menunjukkan arah; |r| menunjukkan kerapatan terhadap garis lurus, bukan kecuraman.',
      'Spearman memakai peringkat sehingga lebih tahan pencilan dan menangkap pola yang selalu naik atau selalu turun.',
    ],
    formulas: [
      { label: 'Pearson', value: 'r = Σ(x−x̄)(y−ȳ) / √[Σ(x−x̄)² Σ(y−ȳ)²]' },
      { label: 'Spearman', value: 'r_s = r Pearson dari peringkat x dan y' },
    ],
    experiments: [
      { label: 'Tanpa hubungan', params: { targetR: 0, n: 60 }, observe: 'r tidak persis nol: itu fluktuasi sampel.' },
      { label: 'Sangat kuat', params: { targetR: 0.9 }, observe: 'Titik merapat pada garis menaik.' },
      { label: 'Satu pencilan', params: { pattern: 'outlier', targetR: 0.8, n: 20 }, observe: 'Satu titik saja menurunkan r Pearson secara tajam; Spearman biasanya lebih tahan.' },
      { label: 'Pola melengkung', params: { pattern: 'curve' }, observe: 'r mendekati 0 padahal hubungannya sangat jelas.' },
    ],
  },
  'regression-play': {
    question: 'Garis mana yang paling baik memprediksi y dari x?',
    useInResearch: 'Dasar analisis regresi: menafsirkan kemiringan, menilai kecocokan, dan memeriksa residual.',
    howToRead: [
      'Garis oranye adalah garis kuadrat terkecil (OLS).',
      'Residual adalah jarak tegak titik ke garis (y − ŷ). OLS meminimalkan jumlah KUADRAT residual.',
      'Plot residual yang baik tampak acak di sekitar nol, tanpa pola lengkung atau corong.',
    ],
    formulas: [
      { label: 'Model', value: 'ŷ = a + b x' },
      { label: 'Kemiringan', value: 'b = Σ(x−x̄)(y−ȳ) / Σ(x−x̄)²' },
      { label: 'Koefisien determinasi', value: 'R² = 1 − JKG / JKT' },
    ],
    experiments: [
      { label: 'Galat kecil', params: { noise: 0.3 }, observe: 'Titik rapat, R² tinggi, selang kemiringan sempit.' },
      { label: 'Galat besar', params: { noise: 3 }, observe: 'R² turun dan selang kemiringan melebar.' },
      { label: 'Menurun', params: { slope: -1.2 }, observe: 'Kemiringan negatif: y turun saat x naik.' },
      { label: 'Tanpa kemiringan', params: { slope: 0, n: 30 }, observe: 'Selang 95% kemiringan umumnya memuat 0.' },
    ],
  },
};
