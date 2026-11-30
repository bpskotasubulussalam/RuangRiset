import nilaiCsv from '@content/datasets/nilai-siswa.csv?raw';
import surveyCsv from '@content/datasets/survei-kontak.csv?raw';
import educationCsv from '@content/datasets/pendidikan-literasi.csv?raw';
import healthCsv from '@content/datasets/kesehatan-mahasiswa.csv?raw';
import umkmCsv from '@content/datasets/umkm-digital.csv?raw';
import publicServiceCsv from '@content/datasets/layanan-publik.csv?raw';
import psychologyCsv from '@content/datasets/psikologi-kesejahteraan.csv?raw';
import engineeringCsv from '@content/datasets/teknik-usability.csv?raw';
import agricultureCsv from '@content/datasets/pertanian-pupuk.csv?raw';
import communicationCsv from '@content/datasets/komunikasi-literasi-media.csv?raw';
import socialCsv from '@content/datasets/sosial-partisipasi.csv?raw';
import lawCsv from '@content/datasets/hukum-literasi.csv?raw';

export interface SampleDataset {
  /** Stable identifier used by the DataLab deep link. */
  name: string;
  label: string;
  field: string;
  rowCount: number;
  columnCount: number;
  desc: string;
  question: string;
  variables: string;
  analyses: string[];
  caution: string;
  csv: string;
}

/**
 * Entire catalogue is made from synthetic teaching data. Do not treat these
 * records as empirical evidence or as a substitute for a real study.
 */
export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    name: 'nilai-siswa',
    label: 'Jam Belajar dan Nilai Siswa',
    field: 'Pendidikan',
    rowCount: 40,
    columnCount: 5,
    desc: 'Latihan dasar membaca data pendidikan. Sengaja memuat nilai kosong, duplikat, dan pencilan agar pengguna berlatih memeriksa kualitas data.',
    question: 'Bagaimana hubungan jam belajar dengan nilai akhir siswa?',
    variables: 'jam_belajar, nilai_akhir, gender, metode_belajar',
    analyses: ['Profil dan pembersihan data', 'Korelasi Pearson / Spearman'],
    caution: 'Periksa data kosong, duplikasi, dan pencilan sebelum menilai hubungan. Pearson merangkum pola linear, sedangkan Spearman merangkum pola monoton berbasis peringkat; pilih setelah melihat scatterplot. Korelasi tidak membuktikan sebab-akibat.',
    csv: nilaiCsv,
  },
  {
    name: 'pendidikan-literasi',
    label: 'Program Literasi Digital (Pre–Post)',
    field: 'Pendidikan',
    rowCount: 42,
    columnCount: 4,
    desc: 'Skor peserta yang sama sebelum dan sesudah program. Cocok untuk latihan data berpasangan dan perubahan skor.',
    question: 'Apakah skor literasi digital peserta berubah setelah mengikuti program?',
    variables: 'skor_pretest, skor_posttest, kehadiran_persen',
    analyses: ['Uji t berpasangan', 'Wilcoxon signed-rank', 'Statistik deskriptif'],
    caution: 'Pretest dan posttest berasal dari peserta yang sama, sehingga gunakan analisis berpasangan dan ID yang cocok. Untuk uji t berpasangan, periksa distribusi selisih skor (bukan normalitas tiap kolom secara terpisah); Wilcoxon signed-rank juga memerlukan perhatian pada bentuk/simetri selisih untuk interpretasi lokasi. Perubahan sebelum–sesudah belum otomatis membuktikan dampak kausal.',
    csv: educationCsv,
  },
  {
    name: 'kesehatan-mahasiswa',
    label: 'Tidur, Aktivitas, dan Kelelahan',
    field: 'Kesehatan',
    rowCount: 60,
    columnCount: 6,
    desc: 'Data sintetis mahasiswa mengenai durasi tidur, aktivitas fisik, kelelahan, dan stres untuk latihan asosiasi antarvariabel.',
    question: 'Apakah durasi tidur dan aktivitas fisik berkaitan dengan skor kelelahan mahasiswa?',
    variables: 'jam_tidur_per_malam, aktivitas_fisik_menit_harian, skor_kelelahan, skor_stres',
    analyses: ['Korelasi Pearson / Spearman', 'Regresi linear sederhana / berganda', 'Statistik deskriptif'],
    caution: 'Data bersifat observasional dan sintetis. Perancu serta urutan waktu perlu dipertimbangkan; hubungan statistik bukan bukti sebab-akibat.',
    csv: healthCsv,
  },
  {
    name: 'umkm-digital',
    label: 'Promosi Digital dan Omzet UMKM',
    field: 'Ekonomi & Bisnis',
    rowCount: 60,
    columnCount: 5,
    desc: 'Data usaha mikro mengenai anggaran promosi, jumlah pekerja, pesanan digital, dan omzet bulanan.',
    question: 'Seberapa kuat promosi digital, jumlah pekerja, dan pesanan digital berkaitan dengan omzet bulanan?',
    variables: 'biaya_promosi_juta, jumlah_pekerja, pesanan_digital_per_bulan, omzet_bulanan_juta',
    analyses: ['Regresi linear berganda', 'Korelasi Pearson', 'Statistik deskriptif'],
    caution: 'Semua prediktor yang dipilih untuk runner regresi harus numerik. Periksa linearitas, residual, pencilan/pengamatan berpengaruh, dan multikolinearitas; hindari menafsirkan koefisien sebagai efek kausal pada data observasional.',
    csv: umkmCsv,
  },
  {
    name: 'layanan-publik',
    label: 'Pengalaman Pengguna Layanan Publik',
    field: 'Administrasi Publik',
    rowCount: 72,
    columnCount: 6,
    desc: 'Survei fiktif tentang kanal layanan, waktu tunggu, kepuasan, rekomendasi, dan penyelesaian permohonan.',
    question: 'Apakah kanal layanan berkaitan dengan kecenderungan merekomendasikan layanan, dan apakah waktu tunggu berbeda antar-kanal?',
    variables: 'kanal_layanan, waktu_tunggu_menit, skor_kepuasan_1_5, merekomendasikan_layanan, permohonan_selesai',
    analyses: ['Chi-kuadrat independensi', 'ANOVA satu arah untuk waktu tunggu', 'Korelasi Spearman'],
    caution: 'Skor kepuasan satu butir 1–5 bersifat ordinal. Untuk waktu tunggu, ANOVA klasik memerlukan unit independen serta diagnostik residual dan varians yang memadai; StatLab belum menyediakan Welch ANOVA atau uji lanjut otomatis. Chi-kuadrat perlu diperiksa frekuensi harapannya. Pendekatan berbasis peringkat juga membandingkan distribusi/peringkat, bukan otomatis median; sampel latihan tidak mewakili seluruh pengguna layanan.',
    csv: publicServiceCsv,
  },
  {
    name: 'psikologi-kesejahteraan',
    label: 'Dukungan Sosial dan Stres',
    field: 'Psikologi',
    rowCount: 64,
    columnCount: 16,
    desc: 'Item Likert sintetis untuk tiga konstruk psikologis, disertai skor kompositnya. Cocok untuk latihan reliabilitas, korelasi, dan model prediksi.',
    question: 'Bagaimana hubungan dukungan sosial dan regulasi emosi dengan skor stres?',
    variables: 'dukungan_item_1–4, regulasi_emosi_item_1–4, stres_item_1–4, skor_dukungan_sosial, skor_regulasi_emosi, skor_stres',
    analyses: ['Cronbach Alpha per kelompok item', 'Korelasi Pearson / Spearman', 'Regresi linear berganda'],
    caution: 'Item 1–5 bersifat ordinal. Hitung konsistensi internal per konstruk/subskala yang memang ditujukan mengukur satu dimensi, bukan mencampur semua item. Alpha bukan bukti validitas atau unidimensionalitas; dalam penelitian nyata periksa struktur faktor, pembalikan item, dasar skor komposit, dan bukti validitas instrumen.',
    csv: psychologyCsv,
  },
  {
    name: 'teknik-usability',
    label: 'Uji Usability Dua Antarmuka',
    field: 'Teknik & Informatika',
    rowCount: 60,
    columnCount: 5,
    desc: 'Dua kelompok pengguna mencoba varian antarmuka berbeda. Catat waktu penyelesaian tugas, kesalahan, dan skor usability.',
    question: 'Apakah waktu penyelesaian tugas berbeda antara pengguna antarmuka A dan B?',
    variables: 'varian_antarmuka, waktu_tugas_detik, jumlah_kesalahan, skor_usability',
    analyses: ['Uji t Welch dua kelompok independen', 'Mann–Whitney U', 'Statistik deskriptif'],
    caution: 'Contoh ini mengasumsikan dua kelompok pengguna yang berbeda. Jika pengguna yang sama menguji kedua antarmuka, gunakan rancangan berpasangan. Welch menguji perbedaan rerata tanpa asumsi varians sama; Mann–Whitney membandingkan distribusi/peringkat dan tidak otomatis menguji median kecuali bentuk distribusi kedua kelompok cukup sebanding.',
    csv: engineeringCsv,
  },
  {
    name: 'pertanian-pupuk',
    label: 'Perbandingan Perlakuan Pupuk',
    field: 'Pertanian',
    rowCount: 60,
    columnCount: 4,
    desc: 'Tiga kelompok petak menerima perlakuan pupuk berbeda; data memuat tinggi tanaman dan hasil panen per petak.',
    question: 'Apakah hasil panen berbeda di antara tiga perlakuan pupuk?',
    variables: 'perlakuan_pupuk, tinggi_tanaman_cm, hasil_panen_kg_per_petak',
    analyses: ['ANOVA satu arah', 'Kruskal–Wallis', 'Statistik deskriptif per kelompok'],
    caution: 'Dataset ini menggambarkan rancangan kelompok independen sederhana. Penelitian lapangan perlu mempertimbangkan randomisasi, blok, kondisi lahan, dan pengelolaan perlakuan. ANOVA memerlukan pemeriksaan residual dan varians; Kruskal–Wallis membandingkan peringkat/distribusi, bukan otomatis median, dan hasil omnibus belum menunjukkan pasangan kelompok yang berbeda (uji lanjut belum tersedia di StatLab).',
    csv: agricultureCsv,
  },
  {
    name: 'komunikasi-literasi-media',
    label: 'Konsumsi Media dan Cek Fakta',
    field: 'Ilmu Komunikasi',
    rowCount: 72,
    columnCount: 5,
    desc: 'Data latihan mengenai platform utama, durasi konsumsi media, skor kepercayaan, dan perilaku memeriksa fakta.',
    question: 'Apakah platform utama berkaitan dengan kebiasaan memeriksa fakta sebelum membagikan informasi?',
    variables: 'platform_utama, durasi_konsumsi_media_jam_hari, skor_kepercayaan_1_5, memeriksa_fakta_sebelum_membagikan',
    analyses: ['Chi-kuadrat independensi', 'Korelasi Spearman', 'Statistik deskriptif'],
    caution: 'Skor kepercayaan 1–5 adalah ordinal. Untuk chi-kuadrat, periksa frekuensi harapan dan independensi unit; untuk Spearman, pastikan hubungan yang diringkas monoton. Data potong lintang tidak cukup untuk menyimpulkan bahwa platform menyebabkan perilaku tertentu.',
    csv: communicationCsv,
  },
  {
    name: 'sosial-partisipasi',
    label: 'Partisipasi Komunitas dan Kesejahteraan',
    field: 'Ilmu Sosial',
    rowCount: 60,
    columnCount: 5,
    desc: 'Skor sintetis partisipasi komunitas, kepercayaan sosial, dan kesejahteraan untuk latihan analisis sosial.',
    question: 'Bagaimana hubungan partisipasi komunitas dan kepercayaan sosial dengan skor kesejahteraan?',
    variables: 'tingkat_partisipasi_komunitas, skor_partisipasi, skor_kepercayaan_sosial, skor_kesejahteraan',
    analyses: ['Korelasi Pearson / Spearman', 'Regresi linear berganda', 'Statistik deskriptif'],
    caution: 'Skor komposit memerlukan definisi operasional dan bukti validitas. Hubungan yang terlihat pada data sintetis tidak menggambarkan kondisi sosial nyata.',
    csv: socialCsv,
  },
  {
    name: 'hukum-literasi',
    label: 'Sosialisasi Hukum dan Pemahaman Prosedur',
    field: 'Ilmu Hukum',
    rowCount: 60,
    columnCount: 5,
    desc: 'Survei sintetis tentang bentuk sosialisasi hukum, skor pemahaman, kepatuhan prosedur, dan pengetahuan saluran pengaduan.',
    question: 'Apakah bentuk sosialisasi hukum berkaitan dengan pemahaman dan pengetahuan masyarakat tentang saluran pengaduan?',
    variables: 'jenis_sosialisasi_hukum, skor_pemahaman_hukum, skor_kepatuhan_prosedur_1_5, mengetahui_saluran_pengaduan',
    analyses: ['ANOVA satu arah / Kruskal–Wallis', 'Chi-kuadrat independensi', 'Korelasi Spearman'],
    caution: 'Skor kepatuhan 1–5 bersifat ordinal. ANOVA memerlukan pemeriksaan residual/varians dan Kruskal–Wallis merangkum peringkat/distribusi, bukan otomatis median; chi-kuadrat memerlukan frekuensi harapan yang memadai. Survei sintetis ini tidak mengukur kepatuhan hukum aktual dan tidak dapat digunakan untuk menyimpulkan efektivitas sosialisasi di dunia nyata.',
    csv: lawCsv,
  },
  {
    name: 'survei-kontak',
    label: 'Deteksi Data Pribadi pada Survei',
    field: 'Etika & Kualitas Data',
    rowCount: 24,
    columnCount: 6,
    desc: 'Data kontak sepenuhnya fiktif untuk latihan mengenali kolom identitas, menyamarkan informasi, dan meninjau privasi.',
    question: 'Kolom mana yang berpotensi mengidentifikasi responden dan bagaimana menanganinya sebelum analisis?',
    variables: 'nama_lengkap, no_hp, email, kepuasan, rekomendasi',
    analyses: ['Pemeriksaan profil data', 'Deteksi dan penanganan PII', 'Pembersihan dan ekspor data aman'],
    caution: 'Nama, telepon, dan alamat surel di berkas ini adalah data contoh buatan. Jangan unggah data kontak nyata untuk latihan.',
    csv: surveyCsv,
  },
];

export const SAMPLE_FIELDS = ['Semua bidang', ...new Set(SAMPLE_DATASETS.map((dataset) => dataset.field))];
