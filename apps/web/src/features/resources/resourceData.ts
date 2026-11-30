export type LearningVideo = {
  id: string;
  title: string;
  creator: string;
  category: string;
  description: string;
  youtubeId: string;
  tags: string[];
};

export type LearningModule = {
  id: string;
  title: string;
  description: string;
  topic: string;
  file: string;
  fileSize: string;
  pages: number;
  level: 'Dasar' | 'Menengah' | 'Lanjutan';
  badge?: string;
  readingTime: string;
  outcomes?: string;
};

/**
 * Video contoh ditampilkan dari YouTube melalui embed.
 * Untuk mengganti/menambah video, cukup tambahkan data pada daftar ini.
 */
export const LEARNING_VIDEOS: LearningVideo[] = [
  {
    id: 'jenis-penelitian',
    title: 'Jenis-Jenis Penelitian: Kualitatif, Kuantitatif, dan Mixed Methods',
    creator: 'Indonesian Publication Center',
    category: 'Dasar Metode',
    description: 'Pengantar untuk mengenali karakteristik pendekatan kualitatif, kuantitatif, dan metode campuran, beserta contoh penggunaannya dalam penelitian.',
    youtubeId: 'MNxd8w3Dgk0',
    tags: ['Kualitatif', 'Kuantitatif', 'Mixed methods'],
  },
  {
    id: 'pengumpulan-data',
    title: 'Teknik Pengumpulan Data dan Instrumen Penelitian Kuantitatif',
    creator: 'Rabbani Ischak',
    category: 'Pengumpulan Data',
    description: 'Membahas sumber data dan berbagai cara pengumpulan data seperti tes, kuesioner, wawancara, observasi, serta dokumentasi.',
    youtubeId: 'sW1SlUSfnS0',
    tags: ['Instrumen', 'Kuesioner', 'Data primer & sekunder'],
  },
  {
    id: 'penelitian-kualitatif',
    title: 'Metode Penelitian Data Kualitatif',
    creator: 'Dedi Irwansyah',
    category: 'Pendekatan Penelitian',
    description: 'Materi pengantar mengenai metode penelitian kualitatif. Tautan video dirujuk melalui repositori institusi pendidikan.',
    youtubeId: '-suudNQ9X34',
    tags: ['Kualitatif', 'Data naratif', 'Metodologi'],
  },
];

/**
 * Tambahkan berkas PDF ke apps/web/public/modul-pembelajaran lalu daftarkan
 * metadata dan path-nya pada daftar ini agar otomatis tampil di pustaka.
 */
export const LEARNING_MODULES: LearningModule[] = [
  {
    id: 'pengantar-metode-penelitian',
    title: 'Pengantar Metode Penelitian',
    description: 'Mengenali alur penelitian, membedakan pendekatan, serta memahami hubungan masalah, data, instrumen, dan analisis.',
    topic: 'Dasar Metode',
    file: '/modul-pembelajaran/01-pengantar-metode-penelitian.pdf',
    fileSize: '69 KB',
    pages: 5,
    level: 'Dasar',
    badge: 'Materi pilihan',
    readingTime: '10 menit',
    outcomes: 'Memahami alur umum penelitian dan memilih pendekatan awal yang sesuai dengan pertanyaan penelitian.',
  },
  {
    id: 'rumusan-masalah-tujuan-hipotesis',
    title: 'Merumuskan Masalah, Tujuan, dan Hipotesis',
    description: 'Latihan menyusun pertanyaan penelitian yang fokus serta menurunkan tujuan dan hipotesis yang konsisten.',
    topic: 'Perancangan Riset',
    file: '/modul-pembelajaran/02-rumusan-masalah-tujuan-hipotesis.pdf',
    fileSize: '70 KB',
    pages: 5,
    level: 'Dasar',
    badge: 'Materi contoh',
    readingTime: '12 menit',
    outcomes: 'Menghasilkan rumusan masalah dan tujuan yang selaras dengan rancangan penelitian.',
  },
  {
    id: 'teknik-sampling-populasi-sampel',
    title: 'Teknik Sampling: Populasi dan Sampel',
    description: 'Memahami unit analisis, kerangka sampel, teknik pemilihan sampel, dan pertimbangan ukuran sampel.',
    topic: 'Sampling',
    file: '/modul-pembelajaran/03-teknik-sampling-populasi-sampel.pdf',
    fileSize: '70 KB',
    pages: 5,
    level: 'Menengah',
    badge: 'Materi contoh',
    readingTime: '15 menit',
    outcomes: 'Membedakan teknik sampling dan menjelaskan konsekuensi desain sampel secara transparan.',
  },
  {
    id: 'dasar-analisis-statistik-deskriptif',
    title: 'Dasar Analisis Statistik Deskriptif',
    description: 'Menyajikan data dengan tabel, ukuran pemusatan dan penyebaran, serta visualisasi yang sesuai.',
    topic: 'Analisis Data',
    file: '/modul-pembelajaran/04-analisis-statistik-deskriptif.pdf',
    fileSize: '70 KB',
    pages: 5,
    level: 'Dasar',
    badge: 'Materi contoh',
    readingTime: '14 menit',
    outcomes: 'Memilih ringkasan numerik dan grafik yang sesuai dengan skala serta karakteristik data.',
  },
];

export const VIDEO_CATEGORIES = ['Semua', ...new Set(LEARNING_VIDEOS.map((video) => video.category))];
export const MODULE_CATEGORIES = ['Semua', ...new Set(LEARNING_MODULES.map((module) => module.topic))];
