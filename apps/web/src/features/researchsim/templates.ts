/**
 * Contoh lengkap (worked example) untuk setiap skenario Rancang Penelitian.
 *
 * Tujuannya: pengguna awam dapat memuat satu skenario, membaca isian yang sudah
 * konsisten secara metodologis, lalu menjalankan tahap demi tahap tanpa harus
 * menulis semuanya dari nol. Setiap angka ukuran sampel pada contoh dihitung
 * dengan `planning.ts` dan diperiksa oleh tes otomatis (lihat researchsim.test.ts).
 *
 * Teks "celah penelitian" hanyalah contoh. Pengguna harus memverifikasinya
 * melalui telaah literatur/data awal sebelum memakainya untuk penelitian nyata.
 */

export interface ScenarioExample {
  researchGap: string;
  objective: string;
  scope: string;
  rationale: string;

  // Komponen kuantitatif
  populationN?: string;
  sampleN?: string;
  sampleRationale?: string;
  instrumentType?: string;
  dataSource?: string;
  yDefinition?: string;
  yIndicator?: string;
  scaleY?: string;
  xDefinition?: string;
  xIndicator?: string;
  scaleX?: string;
  items?: string[];
  levelsX?: string;
  levelsY?: string;
  alpha?: string;

  // Komponen kualitatif / campuran
  qualSamplingId?: string;
  sampleAdequacy?: string;
  focus?: string;
  qualInstrument?: string;
  qualGuide?: string;
  integrationStrategy?: string;

  // Etika dan mutu
  ethicsReview: string;
  reviewReason?: string;
  consentPlan: string;
  privacyPlan: string;
  riskPlan: string;
  qualityPlan: string;

  // Pedagogi
  /** Catatan belajar khusus skenario per tahap (0–7); tahap lain memakai catatan umum. */
  learn: Partial<Record<number, string>>;
  /** Catatan kritis seorang ahli statistik/metode: batas klaim dan hal yang sering keliru. */
  critique: string[];
  /** Latihan menjalankan jenis analisis yang sama pada dataset sintetis StatLab. */
  practice?: { dataset: string; method: string; note: string };
}

/** Catatan belajar umum per tahap, dipakai bila skenario tidak menimpanya. */
export const GENERIC_LEARN: Record<'kuantitatif' | 'kualitatif' | 'campuran', Record<number, string>> = {
  kuantitatif: {
    0: 'Periksa rantai konsistensi: fenomena → celah → pertanyaan → tujuan → batasan. Tujuan harus menjawab pertanyaan yang sama persis, memakai kata kerja seperti mengestimasi atau membandingkan, bukan "membuktikan".',
    1: 'Pendekatan mengikuti jenis pertanyaan. "Berapa", "seberapa kuat", atau "apakah berbeda" membutuhkan angka, sehingga kuantitatif.',
    2: 'Desain menentukan klaim yang boleh dibuat. Desain observasional (survei, korelasional) hanya mendukung klaim asosiasi, bukan sebab-akibat.',
    3: 'Ukuran sampel kuantitatif dihitung dari power atau presisi, lalu dinaikkan untuk nonrespons dan efek desain. Gunakan kalkulator di bawah untuk mengecek angka contoh dan mencoba nilai lain.',
    4: 'Setiap konsep perlu definisi operasional, indikator, dan skala. Skala menentukan uji yang boleh dipakai pada tahap berikutnya, dan arah skor (tinggi = baik atau buruk) harus ditulis eksplisit.',
    5: 'Pilih tujuan analisis dahulu, baru metode. Tetapkan H0/H1, α, dan jumlah kelompok sebelum melihat data. Baca kotak "Perhatikan" pada metode, karena itu asumsi yang harus diperiksa.',
    6: 'Etika bukan formalitas: tentukan persetujuan, perlindungan data, risiko, dan strategi mutu. Mutu kuantitatif mencakup validitas, reliabilitas, data hilang, dan diagnostik model.',
    7: 'Draf hanyalah rangkuman keputusan Anda. Baca ulang untuk memeriksa konsistensi antarbagian dan jangan menuliskan hasil empiris sebelum data dianalisis.',
  },
  kualitatif: {
    0: 'Pertanyaan kualitatif biasanya berbentuk "bagaimana" atau "makna apa", bukan "seberapa besar". Tujuan memakai kata kerja seperti memahami atau mendeskripsikan.',
    1: 'Pendekatan kualitatif dipilih karena yang dicari adalah makna, pengalaman, dan proses yang tidak dapat direduksi menjadi angka.',
    2: 'Setiap desain kualitatif (fenomenologi, studi kasus, grounded theory) memiliki logika pengumpulan dan analisis sendiri. Pilih yang paling cocok dengan pertanyaan.',
    3: 'Kecukupan informan kualitatif dinilai dari kedalaman dan kekayaan informasi, bukan rumus sampel. Angka pada contoh hanyalah perkiraan awal yang boleh berubah.',
    4: 'Tidak ada variabel bebas dan terikat. Yang disusun adalah fokus penelitian dan panduan pertanyaan terbuka yang tidak mengarahkan jawaban.',
    5: 'Strategi analisis kualitatif harus sesuai dengan desain. Jelaskan langkah koding, pengembangan tema, dan cara menjaga keterkaitan antara temuan dan bukti.',
    6: 'Etika kualitatif menuntut perhatian pada kerahasiaan kutipan, relasi kuasa, dan risiko sosial. Mutu dijaga lewat triangulasi, member checking, jejak audit, dan refleksivitas.',
    7: 'Draf menjelaskan keputusan metodologis, bukan temuan. Pastikan alasan pemilihan informan dan strategi analisis tertulis jelas.',
  },
  campuran: {
    0: 'Pertanyaan campuran biasanya punya dua bagian, yaitu "seberapa besar/berbeda" dan "mengapa/bagaimana". Tujuan harus menunjukkan bagaimana keduanya saling terkait.',
    1: 'Metode campuran dipilih bila satu jenis bukti saja tidak cukup. Alasannya harus berupa hubungan antara kedua strand, bukan sekadar "agar lengkap".',
    2: 'Desain campuran menetapkan urutan dan hubungan fase: sekuensial (satu fase memandu fase lain) atau konvergen (dua strand berjalan paralel lalu dibandingkan).',
    3: 'Kedua strand punya logika sampel sendiri: kuantitatif dengan power/presisi, kualitatif dengan kecukupan informasi. Jelaskan bagaimana informan kualitatif dipilih dari atau dikaitkan dengan responden kuantitatif.',
    4: 'Lengkapi kedua komponen: variabel/skala/instrumen untuk strand kuantitatif dan fokus/panduan untuk strand kualitatif.',
    5: 'Tentukan analisis tiap strand, lalu strategi integrasi, misalnya tabel gabungan (joint display). Rencanakan juga penanganan temuan yang saling bertentangan.',
    6: 'Etika dan mutu berlaku untuk kedua strand, termasuk persetujuan terpisah bila peserta wawancara dipilih dari responden survei.',
    7: 'Periksa apakah draf memperlihatkan bagaimana kedua strand terhubung, bukan dua penelitian yang ditempelkan.',
  },
};

export const SCENARIO_EXAMPLES: Record<string, ScenarioExample> = {
  'SC-01': {
    researchGap: 'Belum ada data di SMA Negeri X yang menunjukkan seberapa kuat durasi penggunaan gawai sebelum tidur berhubungan dengan skor kualitas tidur siswa, sehingga sekolah belum punya dasar empiris untuk program literasi digital. (Contoh celah: verifikasi lewat telaah literatur sebelum dipakai.)',
    objective: 'Mengestimasi arah dan kekuatan hubungan linear antara durasi penggunaan gawai sebelum tidur dan skor kualitas tidur (PSQI) pada siswa SMA Negeri X.',
    scope: 'Siswa kelas X–XII SMA Negeri X pada tahun ajaran berjalan, hanya malam hari sekolah; tidak menilai penyebab atau efek intervensi.',
    rationale: 'Pertanyaan menanyakan seberapa kuat hubungan dua ukuran numerik pada banyak siswa, sehingga dibutuhkan data terstruktur yang dianalisis dengan korelasi; data dapat dikumpulkan lewat kuesioner di sekolah.',
    populationN: '900',
    sampleN: '140',
    sampleRationale: 'Power: r yang dianggap bermakna = 0,25, α = 0,05 (dua arah), power 80% → 124 siswa dengan data lengkap (transformasi Fisher-z). Ditambah antisipasi nonrespons/data tidak valid 10% → 138, dibulatkan 140. Alokasi proporsional per tingkat kelas (± 47 siswa per tingkat bila ukuran tingkat sebanding).',
    instrumentType: 'Kuesioner',
    dataSource: 'Primer',
    yDefinition: 'Skor global PSQI (jumlah tujuh komponen, rentang 0–21). Skor lebih tinggi berarti kualitas tidur lebih buruk.',
    yIndicator: 'Tujuh komponen PSQI: kualitas subjektif, latensi, durasi, efisiensi, gangguan, obat tidur, disfungsi siang hari',
    scaleY: 'interval',
    xDefinition: 'Rata-rata menit penggunaan gawai berlayar (ponsel, tablet, laptop) dalam 2 jam sebelum tidur pada malam hari sekolah, dilaporkan siswa untuk 7 hari terakhir.',
    xIndicator: 'Menit per malam (hari sekolah)',
    scaleX: 'rasio',
    items: [
      'Pada malam hari sekolah, berapa menit Anda biasanya memakai ponsel/tablet/laptop dalam 2 jam sebelum tidur?',
      'Dalam sebulan terakhir, pukul berapa Anda biasanya mulai tidur pada malam hari sekolah?',
    ],
    alpha: '0.05',
    ethicsReview: 'planned',
    consentPlan: 'Siswa berusia di bawah 18 tahun: izin sekolah, persetujuan orang tua/wali, dan persetujuan sukarela (assent) siswa setelah penjelasan tujuan, prosedur, dan hak mundur tanpa sanksi.',
    privacyPlan: 'Kuesioner memakai kode responden, bukan nama; daftar kode disimpan terpisah dari data analisis dan hanya diakses peneliti; berkas diberi kata sandi dan dihapus setelah masa penyimpanan yang ditetapkan.',
    riskPlan: 'Risiko rendah berupa rasa tidak nyaman membicarakan kebiasaan tidur. Dikurangi dengan menjelaskan bahwa tidak ada jawaban benar/salah, hasil individu tidak dilihat guru, dan menyediakan rujukan ke konselor sekolah.',
    qualityPlan: 'Uji coba kuesioner pada ± 20 siswa di luar sampel; gunakan PSQI versi Indonesia yang tervalidasi dengan izin penggunaan; periksa data hilang dan pencilan; lihat plot sebar sebelum korelasi; jalankan Spearman sebagai analisis sensitivitas bila hubungan tidak linear atau sebaran sangat miring.',
    learn: {
      4: 'Perhatikan arah skor PSQI: nilai tinggi berarti tidur LEBIH BURUK. Karena itu dugaan teoretisnya adalah korelasi positif antara durasi gawai dan skor PSQI, bukan negatif. Kesalahan arah skoring adalah sumber kekeliruan tafsir yang sangat umum.',
      5: 'H1 ditulis dua arah (ρ ≠ 0) karena StatLab menghitung uji dua arah. Arah yang diduga ditulis sebagai dugaan teoretis terpisah, bukan dengan mengubah H1 menjadi searah.',
    },
    critique: [
      'Arah skor: PSQI tinggi = tidur buruk, sehingga hubungan yang diharapkan terhadap skor berarah positif (bukan negatif). Tuliskan selalu arah skoring instrumen.',
      'Korelasi bukan bukti sebab-akibat. Arah sebaliknya (siswa sulit tidur lalu memakai gawai) dan perancu (kecemasan, beban belajar) sama masuk akal.',
      'Durasi gawai berupa laporan diri sehingga rentan bias ingatan; bila memungkinkan, bandingkan dengan catatan screen-time perangkat.',
      'Durasi gawai cenderung miring ke kanan dan Pearson peka terhadap pencilan; lihat plot sebar dan pertimbangkan Spearman sebagai sensitivitas.',
    ],
    practice: { dataset: 'kesehatan-mahasiswa', method: 'pearson', note: 'Pilih jam_tidur_per_malam dan skor_kelelahan sebagai dua variabel. Data sintetis dan hanya untuk berlatih cara menjalankan korelasi, bukan data skenario ini.' },
  },

  'SC-02': {
    researchGap: 'Puskesmas X belum mengetahui dimensi kualitas layanan mana yang paling berkaitan dengan kepuasan pasien rawat jalan, sehingga perbaikan layanan belum dapat difokuskan. (Contoh celah: verifikasi dengan data internal dan literatur.)',
    objective: 'Mengestimasi hubungan setiap dimensi kualitas layanan (bukti fisik, keandalan, daya tanggap, jaminan, empati) dengan skor kepuasan pasien, dengan memperhitungkan dimensi lain, serta menilai seberapa besar variasi kepuasan yang dijelaskan secara bersama.',
    scope: 'Pasien dewasa rawat jalan Puskesmas X selama satu bulan; kepuasan dinilai setelah pelayanan; tidak mencakup rawat inap.',
    rationale: 'Pertanyaan membutuhkan ukuran kepuasan dan lima dimensi layanan sebagai angka serta estimasi kontribusi tiap dimensi secara bersamaan, sehingga regresi berganda pada data survei terstruktur sesuai.',
    populationN: '400',
    sampleN: '200',
    sampleRationale: 'Power regresi berganda: 5 prediktor, f² = 0,08 (efek kecil–sedang), α = 0,05, power 80% → 166 pasien lengkap; dengan nonrespons 10% → 185. Dibulatkan 200 agar sampling sistematis memakai interval k = N/n = 2 (setiap kunjungan ke-2 pada daftar, titik awal acak 1 atau 2).',
    instrumentType: 'Kuesioner',
    dataSource: 'Primer',
    yDefinition: 'Rerata empat butir kepuasan keseluruhan (Likert 1–5; 1 = sangat tidak puas, 5 = sangat puas). Skor gabungan beberapa butir diperlakukan sebagai interval; butir tunggal tidak.',
    yIndicator: 'Kepuasan layanan, kesediaan merekomendasikan, kesesuaian harapan, kepuasan keseluruhan',
    scaleY: 'interval',
    xDefinition: 'Lima skor dimensi (masing-masing rerata beberapa butir Likert 1–5): bukti fisik, keandalan, daya tanggap, jaminan, dan empati (kerangka SERVQUAL).',
    xIndicator: 'Fasilitas, ketepatan layanan, kecepatan respons, keramahan/kompetensi, perhatian personal',
    scaleX: 'interval',
    items: [
      'Ruang tunggu dan peralatan Puskesmas bersih dan memadai (1–5).',
      'Petugas segera membantu ketika saya membutuhkan (1–5).',
      'Secara keseluruhan saya puas dengan pelayanan hari ini (1–5).',
    ],
    alpha: '0.05',
    ethicsReview: 'planned',
    consentPlan: 'Pasien dewasa menerima penjelasan singkat dan lembar persetujuan sebelum mengisi; partisipasi sukarela dan tidak memengaruhi pelayanan yang diterima.',
    privacyPlan: 'Tanpa nama dan nomor rekam medis; kuesioner dimasukkan ke kotak tertutup, bukan diserahkan ke petugas klinis; data dientri dengan kode dan hanya diakses tim peneliti.',
    riskPlan: 'Risiko kecil: pasien khawatir jawabannya dilihat petugas. Dikurangi dengan pengisian anonim di area terpisah dan penjelasan bahwa hasil dilaporkan secara agregat.',
    qualityPlan: 'Uji coba pada ± 30 pasien dan hitung Cronbach α tiap dimensi; periksa korelasi antardimensi dan VIF karena dimensi layanan cenderung berkorelasi tinggi; periksa residual, pencilan berpengaruh, dan data hilang.',
    learn: {
      3: 'Sampling sistematis butuh interval yang jelas. Dengan N = 400 dan n = 200, interval k = 2. Pastikan urutan daftar kunjungan tidak berpola yang berimpit dengan interval, misalnya selalu pasien jam sibuk pada urutan genap.',
      5: 'Regresi berganda menjawab "setelah memperhitungkan dimensi lain". Karena lima dimensi biasanya saling berkorelasi tinggi, periksa VIF sebelum menafsirkan koefisien satu per satu.',
    },
    critique: [
      'Lima dimensi SERVQUAL umumnya saling berkorelasi tinggi sehingga multikolinearitas membuat koefisien tidak stabil. Periksa VIF dan jangan menyimpulkan "dimensi terpenting" hanya dari satu koefisien.',
      'Pasien pada hari atau dokter yang sama dapat mirip (klaster). Catat hari dan poli, lalu pertimbangkan dalam analisis lanjutan.',
      'Skor gabungan beberapa butir Likert boleh diperlakukan sebagai interval dengan hati-hati, tetapi butir tunggal tetap ordinal.',
      'Kepuasan dan penilaian kualitas diukur dari orang yang sama pada waktu yang sama, sehingga hubungan dapat menggembung oleh gaya menjawab (common-method bias).',
    ],
    practice: { dataset: 'kesehatan-mahasiswa', method: 'regk', note: 'Pilih skor_kelelahan sebagai outcome, lalu jam_tidur_per_malam, aktivitas_fisik_menit_harian, dan skor_stres sebagai prediktor.' },
  },

  'SC-03': {
    researchGap: 'Pengalaman guru kelas di sekolah inklusif Kota X dalam mendampingi siswa berkebutuhan khusus belum terdokumentasi dari sudut pandang guru, padahal pemahaman ini dibutuhkan untuk merancang dukungan yang sesuai. (Contoh celah: verifikasi lewat telaah literatur.)',
    objective: 'Memahami pengalaman hidup guru kelas dalam mendampingi siswa berkebutuhan khusus di sekolah inklusif serta makna yang mereka berikan pada pengalaman tersebut.',
    scope: 'Guru kelas sekolah dasar/menengah negeri inklusif di Kota X dengan pengalaman minimal dua tahun; pengumpulan data selama dua bulan; tidak menilai kinerja guru atau efektivitas program.',
    rationale: 'Pertanyaan menanyakan makna dan pengalaman yang tidak dapat direduksi menjadi angka, sehingga dibutuhkan data naratif mendalam dari sudut pandang guru.',
    sampleAdequacy: 'Mulai dengan 8 informan yang memenuhi kriteria (guru kelas, minimal dua tahun mendampingi siswa berkebutuhan khusus) dengan variasi jenjang; tambah hingga 12 bila masih muncul tema baru. Kecukupan dinilai dari kedalaman informasi dan tidak munculnya tema baru pada dua wawancara berturut-turut, bukan dari rumus sampel.',
    focus: 'Pengalaman hidup guru mendampingi siswa berkebutuhan khusus di kelas reguler: tantangan, strategi, dan makna yang dirasakan.',
    qualInstrument: 'Wawancara mendalam',
    qualGuide: '1. Ceritakan pengalaman Anda pertama kali mendampingi siswa berkebutuhan khusus.\n2. Hal apa yang paling menantang dan bagaimana Anda menghadapinya?\n3. Apa arti pengalaman ini bagi Anda sebagai guru?\n4. Dukungan apa yang terasa membantu atau kurang?\n(Gunakan pertanyaan penggali seperti "Bisa diceritakan lebih lanjut?" tanpa mengarahkan jawaban.)',
    ethicsReview: 'planned',
    consentPlan: 'Persetujuan tertulis setelah penjelasan tujuan dan prosedur; informan dapat menolak menjawab atau mundur kapan saja; rekaman suara hanya dengan izin.',
    privacyPlan: 'Nama guru, siswa, dan sekolah disamarkan dengan pseudonim; rekaman dan transkrip disimpan dengan kata sandi dan akses terbatas; identitas siswa tidak dicatat.',
    riskPlan: 'Risiko sosial/reputasi bila kritik terhadap sekolah dapat dikenali. Dikurangi dengan pseudonim, penghapusan detail pengenal pada kutipan, dan hak informan meninjau kutipan.',
    qualityPlan: 'Triangulasi sumber (catatan lapangan dan, dengan izin, dokumen pembelajaran), member checking pada ringkasan temuan, jejak audit, jurnal refleksivitas peneliti, dan deskripsi tebal agar pembaca dapat menilai keteralihan temuan.',
    learn: {
      3: 'Jumlah 8–12 informan hanyalah perkiraan awal. Pada fenomenologi, yang dicari adalah kekayaan pengalaman dari orang yang benar-benar mengalaminya (kriteria jelas), bukan keterwakilan statistik.',
      5: 'Fenomenologi memiliki tradisi analisis sendiri (misalnya IPA, Colaizzi, atau Giorgi). Sebutkan yang dipakai dan alasannya, jangan hanya menulis "analisis tema".',
    },
    critique: [
      'Jumlah informan kualitatif ditentukan oleh kedalaman informasi, bukan rumus sampel. Angka 8–12 adalah perkiraan awal yang boleh berubah.',
      'Fenomenologi menuntut peneliti menyadari dan menahan praanggapan (bracketing). Tuliskan refleksivitas peneliti secara eksplisit.',
      'Hasil tidak digeneralisasi secara statistik; yang dinilai adalah keteralihan (transferability) melalui deskripsi konteks yang kaya.',
      'Wawancara dengan guru bisa memunculkan jawaban yang "ideal"; triangulasi dengan observasi kelas dapat memperkuat kredibilitas.',
    ],
  },

  'SC-04': {
    researchGap: 'Pemilik UMKM kuliner binaan Dinas Koperasi menduga motivasi berkaitan dengan produktivitas, tetapi belum ada ukuran yang menunjukkan seberapa besar perbedaan produktivitas yang berkaitan dengan perbedaan skor motivasi. (Contoh celah: verifikasi.)',
    objective: 'Mengestimasi kemiringan (slope) dan kekuatan hubungan linear antara skor motivasi kerja dan indeks produktivitas karyawan tetap UMKM kuliner binaan.',
    scope: 'Karyawan tetap UMKM kuliner binaan Dinas Koperasi kota X pada satu periode pengukuran (satu bulan kerja); tidak mencakup karyawan harian.',
    rationale: 'Pertanyaan menanyakan besarnya hubungan dua ukuran numerik pada karyawan, sehingga dibutuhkan data terstruktur dan model regresi linear yang menghasilkan estimasi slope beserta ketidakpastiannya.',
    populationN: '150',
    sampleN: '90',
    sampleRationale: 'Power regresi sederhana: f² = 0,10 (R² ≈ 0,09; efek kecil–sedang), α = 0,05, power 80% → 81 karyawan lengkap; dengan antisipasi 10% data tidak lengkap → 90. Dipilih acak sederhana dari daftar 150 karyawan (kerangka sampel lengkap).',
    instrumentType: 'Kuesioner',
    dataSource: 'Gabungan primer dan sekunder',
    yDefinition: 'Rata-rata jumlah porsi yang dihasilkan per jam kerja selama satu bulan, dihitung dari catatan produksi harian.',
    yIndicator: 'Porsi per jam dari catatan produksi',
    scaleY: 'rasio',
    xDefinition: 'Rerata 10 butir Likert 1–5 tentang dorongan bekerja (faktor motivator dan higienis menurut teori dua faktor Herzberg); skor lebih tinggi berarti motivasi lebih tinggi.',
    xIndicator: 'Pencapaian, pengakuan, tanggung jawab, upah, kondisi kerja',
    scaleX: 'interval',
    items: [
      'Saya merasa pekerjaan saya dihargai oleh pemilik usaha (1 = sangat tidak setuju, 5 = sangat setuju).',
      'Saya bersemangat menyelesaikan target kerja harian saya (1–5).',
    ],
    alpha: '0.05',
    ethicsReview: 'planned',
    consentPlan: 'Karyawan dijelaskan bahwa partisipasi sukarela dan tidak memengaruhi status kerja; izin pemilik usaha untuk akses catatan produksi dan persetujuan karyawan untuk menautkan kuesioner dengan catatannya.',
    privacyPlan: 'Skor motivasi dan produktivitas digabung memakai kode karyawan; pemilik usaha hanya menerima hasil agregat, bukan data individual.',
    riskPlan: 'Risiko sosial-ekonomi karena karyawan khawatir skor dipakai menilai kinerja. Dikurangi dengan menjamin data individual tidak diberikan kepada pemilik dan pelaporan hanya secara agregat.',
    qualityPlan: 'Uji keterbacaan kuesioner pada 10 karyawan; hitung Cronbach α skala motivasi; validasi catatan produksi; periksa plot sebar, pencilan berpengaruh, dan residual (linearitas, varians, normalitas residual) sebelum menafsirkan slope.',
    learn: {
      2: 'Desain korelasional memodelkan pola hubungan alami tanpa memberi perlakuan. Karena itu pertanyaan dan hipotesis memakai kata "hubungan", bukan "pengaruh".',
      3: 'Karena kerangka sampel lengkap (daftar 150 karyawan), sampling acak sederhana memungkinkan inferensi berbasis peluang. Bandingkan dengan SC-06 yang memakai sensus.',
    },
    critique: [
      'Satu usaha mempekerjakan banyak karyawan, sehingga pengamatan dapat tersarang dalam usaha (klaster) dan standar error menjadi terlalu kecil. Catat ID usaha dan pertimbangkan analisis lanjutan.',
      'Motivasi dan produktivitas dapat saling memengaruhi; regresi memodelkan pola, bukan sebab. Hindari kata "pengaruh".',
      'Periksa linearitas dan pencilan berpengaruh. R² kecil tetap bisa bermakna, tetapi laporkan slope dengan interval kepercayaannya.',
      'Faktor motivator dan higienis Herzberg dapat dipisah menjadi dua prediktor pada rancangan berikutnya (regresi berganda).',
    ],
    practice: { dataset: 'nilai-siswa', method: 'reg1', note: 'Pilih jam_belajar sebagai X dan nilai_akhir sebagai Y. Dataset ini sengaja memuat data kotor, jadi bersihkan dulu di tahap Olah Data.' },
  },

  'SC-05': {
    researchGap: 'Cakupan vaksinasi di Kecamatan X di bawah target, tetapi belum diketahui proporsi warga yang menerima, menunda, dan menolak, belum jelas apakah tingkat pengetahuan berasosiasi dengan status tersebut, dan alasan di balik keputusan warga belum dipahami. (Contoh celah: verifikasi dengan data puskesmas.)',
    objective: 'Mengestimasi proporsi status penerimaan vaksinasi, menilai asosiasinya dengan tingkat pengetahuan, lalu menjelaskan alasan menerima, menunda, atau menolak melalui wawancara.',
    scope: 'Warga dewasa (≥ 18 tahun) Kecamatan X; fase survei lalu fase wawancara pada subset responden; satu putaran pengumpulan data.',
    rationale: 'Pertanyaan pertama menuntut angka (proporsi dan asosiasi), sedangkan pertanyaan kedua menuntut penjelasan alasan. Hasil survei menentukan siapa yang diwawancarai, sehingga metode campuran sekuensial eksplanatori diperlukan.',
    populationN: '5000',
    sampleN: '400',
    sampleRationale: 'Estimasi proporsi: Cochran dengan p = 0,5, galat 5%, kepercayaan 95%, koreksi populasi terbatas N = 5.000 → 357; nonrespons 10% → 397, dibulatkan 400. Alokasi proporsional per kelurahan (strata). Untuk tabel 3×3 (db = 4) dengan w = 0,2 dibutuhkan 299 responden lengkap, jadi n = 400 (± 360 lengkap) mencukupi.',
    instrumentType: 'Kuesioner',
    dataSource: 'Primer',
    yDefinition: 'Status penerimaan vaksinasi: menerima (sudah divaksin lengkap), menunda (belum divaksin tetapi bersedia nanti), menolak (tidak bersedia), berdasarkan kartu vaksin dan pengakuan responden.',
    yIndicator: 'Status vaksin dan kesediaan',
    scaleY: 'nominal',
    xDefinition: 'Tingkat pengetahuan dari skor 8 butir benar/salah tentang manfaat, keamanan, dan jadwal vaksin, dikelompokkan menjadi rendah/sedang/tinggi dengan batas yang ditetapkan sebelum analisis (misalnya tertil).',
    xIndicator: 'Skor pengetahuan tentang manfaat, keamanan, jadwal',
    scaleX: 'ordinal',
    items: [
      'Vaksin membantu mencegah penyakit berat (benar / salah / tidak tahu).',
      'Apa status vaksinasi Anda saat ini? (sudah lengkap / belum, akan menunda / tidak bersedia).',
    ],
    levelsX: '3',
    levelsY: '3',
    alpha: '0.05',
    qualSamplingId: 'maximum-variation',
    sampleAdequacy: 'Pilih 12–16 informan dari responden survei (4–5 per status penerimaan) dengan variasi kelurahan, usia, dan tingkat pengetahuan (maximum variation). Tambah informan per kelompok hingga tidak ada alasan baru pada dua wawancara berturut-turut.',
    focus: 'Alasan, pengalaman, dan pertimbangan warga dalam menerima, menunda, atau menolak vaksin',
    qualInstrument: 'Wawancara mendalam',
    qualGuide: '1. Ceritakan bagaimana Anda memutuskan soal vaksin.\n2. Informasi dari siapa yang paling memengaruhi keputusan Anda?\n3. Apa yang membuat Anda ragu atau yakin?\n4. Apa yang dapat membantu Anda mengambil keputusan?',
    integrationStrategy: 'Sekuensial eksplanatori: hasil survei (proporsi status dan asosiasi dengan pengetahuan) dipakai memilih informan dan menyusun pertanyaan wawancara; tema wawancara lalu dibandingkan dengan pola kuantitatif dalam tabel gabungan (joint display) untuk menjelaskan mengapa pola muncul, termasuk kasus yang tidak sejalan.',
    ethicsReview: 'planned',
    consentPlan: 'Persetujuan tertulis/lisan untuk survei; wawancara lanjutan memerlukan persetujuan terpisah dari responden yang dipilih, dan responden boleh menolak tanpa konsekuensi.',
    privacyPlan: 'Data survei memakai kode; nomor kontak untuk undangan wawancara disimpan terpisah dari data analisis dan dihapus setelah wawancara; kutipan disamarkan.',
    riskPlan: 'Risiko stigma atau tekanan sosial terhadap warga yang menunda/menolak. Dikurangi dengan sikap netral, tidak menghakimi, serta pelaporan tanpa identitas.',
    qualityPlan: 'Uji coba kuesioner; reliabilitas skala pengetahuan (KR-20); periksa frekuensi harapan chi-square dan gabungkan kategori secara bermakna bila perlu; strand kualitatif memakai triangulasi, jejak audit, dan member checking.',
    learn: {
      0: 'Pertanyaan ini bersifat campuran: "seberapa banyak dan apakah berasosiasi" (kuantitatif) serta "mengapa" (kualitatif). Dua bagian itu yang membenarkan metode campuran.',
      5: 'Satu uji chi-square hanya untuk SATU pasang variabel. Contoh ini memilih satu X utama (tingkat pengetahuan). Faktor lain dianalisis terpisah dengan penyesuaian untuk banyak uji, atau dengan model multivariabel.',
    },
    critique: [
      'Satu uji chi-square hanya memeriksa satu pasang variabel. Rancangan awal memuat tiga faktor sekaligus; di sini disederhanakan menjadi satu X utama. Faktor lain dianalisis sebagai uji terpisah dengan penyesuaian multiplisitas, atau dengan regresi logistik multinomial (di luar StatLab).',
      'Pengetahuan berskala ordinal, sedangkan chi-square mengabaikan urutan. Uji tren (misalnya Spearman atau Cochran–Armitage) lebih sensitif untuk hubungan berurutan.',
      'Stratifikasi dengan alokasi proporsional membuat sampel hampir self-weighting; bila alokasi tidak proporsional, analisis perlu pembobotan.',
      'Kategori "menolak" mungkin langka. Periksa agar frekuensi harapan ≥ 5 pada sedikitnya 80% sel.',
    ],
    practice: { dataset: 'komunikasi-literasi-media', method: 'chi2_independence', note: 'Pilih platform_utama dan memeriksa_fakta_sebelum_membagikan sebagai dua variabel kategorik.' },
  },

  'SC-06': {
    researchGap: 'Guru IPA SMP X belum memiliki bukti dari kelasnya sendiri mengenai apakah nilai pascates pada PBL berbeda dari ceramah, sehingga keputusan mengganti metode belum berbasis data. (Contoh celah: verifikasi.)',
    objective: 'Mengestimasi selisih rerata nilai pascates IPA antara kelas yang menerapkan PBL dan kelas ceramah pada siswa kelas VIII SMP X, dengan memperhatikan kesetaraan awal antarkelas.',
    scope: 'Enam kelas VIII SMP X selama satu semester pada satu pokok bahasan IPA; kelas sudah terbentuk (tidak diacak); tidak menilai hasil jangka panjang.',
    rationale: 'Pertanyaan membandingkan hasil dua metode pembelajaran dengan skor numerik, dan perlakuan diberikan pada kelas yang sudah terbentuk, sehingga kuasi-eksperimen dengan tes terstruktur sesuai.',
    populationN: '210',
    sampleN: '210',
    sampleRationale: 'Sensus seluruh siswa enam kelas (3 kelas PBL, 3 kelas ceramah), sehingga tidak ada pemilihan sampel. Perhatikan: dengan ukuran kelas ± 35 dan ICC dugaan 0,10, efek desain ≈ 4,4 sehingga ukuran sampel efektif hanya ≈ 48 siswa (≈ 24 per kelompok). Power hanya ≈ 76% untuk efek besar (d = 0,8) dan ≈ 38% untuk d = 0,5. Ini batas desain (jumlah klaster kecil), bukan sesuatu yang diperbaiki dengan menambah siswa.',
    instrumentType: 'Tes/alat ukur terstandar',
    dataSource: 'Primer',
    yDefinition: 'Skor tes IPA pascates pada pokok bahasan yang sama (0–100), memakai butir pilihan ganda identik untuk semua kelas dan dinilai dengan kunci jawaban.',
    yIndicator: 'Skor tes pilihan ganda 0–100',
    scaleY: 'interval',
    xDefinition: 'Metode pembelajaran yang diterima kelas: PBL (3 kelas) atau ceramah (3 kelas), sesuai penetapan jadwal sekolah.',
    xIndicator: 'Kode kelompok: 1 = PBL, 0 = ceramah',
    scaleX: 'nominal',
    levelsX: '2',
    alpha: '0.05',
    ethicsReview: 'planned',
    consentPlan: 'Izin kepala sekolah dan persetujuan orang tua/wali (siswa di bawah 18 tahun); siswa diberi tahu bahwa nilai tes penelitian tidak memengaruhi nilai rapor.',
    privacyPlan: 'Data memakai kode siswa dan nama dihapus dari berkas analisis; hasil dilaporkan per kelompok, bukan per siswa atau per guru.',
    riskPlan: 'Risiko pembelajaran tidak setara karena kelas ceramah dapat merasa dirugikan. Dikurangi dengan memberi kelas pembanding materi PBL/pengayaan setelah penelitian selesai dan menjaga beban belajar sebanding.',
    qualityPlan: 'Kesetaraan awal diperiksa dengan pretes (bandingkan rerata pretes antarkelompok); tes diuji coba (validitas isi oleh guru sejawat, reliabilitas KR-20); keterlaksanaan PBL dicatat dengan lembar observasi; analisis lanjut yang memperhitungkan kelas (misalnya model multilevel) dilakukan di luar StatLab.',
    learn: {
      3: 'Ini SENSUS, bukan sampling klaster: semua enam kelas dilibatkan. Yang perlu dipahami adalah efek klaster. Siswa dalam satu kelas cenderung mirip, jadi 210 siswa tidak setara dengan 210 pengamatan independen.',
      5: 'StatLab menjalankan uji t Welch yang menganggap pengamatan independen. Hasilnya harus dibaca dengan sangat hati-hati dan dilengkapi analisis yang memperhitungkan kelas.',
    },
    critique: [
      'Kelas sudah terbentuk dan tidak diacak, sehingga perbedaan nilai bisa berasal dari perbedaan awal kelas atau guru, bukan metode. Kumpulkan pretes dan bandingkan kesetaraan awal; klaim sebab-akibat tidak dapat dibenarkan.',
      'Siswa tersarang dalam kelas. Uji t biasa menganggap 210 pengamatan independen sehingga galat tipe I menggembung. Dengan hanya 6 klaster, bahkan analisis multilevel pun lemah.',
      'Efek metode bercampur dengan efek kelas dan guru. Idealnya satu guru mengajar kedua metode atau jumlah kelas diperbanyak.',
      'Versi awal template menyebut "sampling klaster", padahal seluruh kelas dilibatkan (sensus). Istilahnya dikoreksi agar tidak menyesatkan.',
    ],
    practice: { dataset: 'teknik-usability', method: 'ttest', note: 'Pilih varian_antarmuka sebagai kelompok dan waktu_tugas_detik sebagai outcome.' },
  },

  'SC-07': {
    researchGap: 'Belum ada penjelasan teoretis yang berakar pada pengalaman perempuan peserta program pemberdayaan Desa X tentang bagaimana mereka memaknai berwirausaha dan membangun identitas sebagai wirausahawan. (Contoh celah: verifikasi lewat telaah literatur.)',
    objective: 'Mengembangkan penjelasan teoretis tentang bagaimana perempuan peserta program memaknai berwirausaha dan membangun identitas wirausahawan, termasuk hambatan struktural yang dihadapi.',
    scope: 'Perempuan peserta program kewirausahaan Desa X selama tiga tahun terakhir; data dikumpulkan bertahap selama 4–6 bulan; tidak membandingkan dengan desa lain.',
    rationale: 'Pertanyaan menanyakan proses dan konstruksi makna yang belum memiliki penjelasan kontekstual, sehingga grounded theory yang membangun penjelasan dari data melalui pengumpulan dan analisis yang berulang sesuai.',
    sampleAdequacy: 'Mulai dari 10 informan dengan variasi jenis usaha dan lama mengikuti program; informan berikutnya dipilih berdasarkan kategori yang muncul (theoretical sampling). Berhenti ketika kategori inti jenuh secara teoretis, yaitu data baru tidak lagi menambah properti kategori, yang dapat melebihi 15 informan.',
    focus: 'Konstruksi makna dan identitas wirausahawan perempuan peserta program di Desa X',
    qualInstrument: 'Wawancara mendalam',
    qualGuide: '1. Ceritakan bagaimana Anda mulai berwirausaha.\n2. Apa yang berubah pada cara Anda memandang diri sendiri sejak berusaha?\n3. Bagaimana keluarga dan lingkungan menanggapi usaha Anda?\n4. Hambatan apa yang paling Anda rasakan dan bagaimana menyikapinya?',
    ethicsReview: 'planned',
    consentPlan: 'Persetujuan tertulis atau lisan yang direkam bagi informan yang kurang nyaman menulis; penjelasan bahwa wawancara tidak terkait penilaian program dan informan boleh mundur kapan saja.',
    privacyPlan: 'Nama dan usaha disamarkan; rekaman disimpan terenkripsi dengan akses terbatas; detail yang mudah dikenali di desa kecil dihilangkan atau diubah pada kutipan.',
    riskPlan: 'Risiko relasi kuasa dengan penyelenggara program (informan merasa harus memuji) dan risiko konflik keluarga bila cerita dikenali. Dikurangi dengan peneliti independen dari penyelenggara dan kerahasiaan kutipan.',
    qualityPlan: 'Memo analitis, perbandingan konstan, analisis kasus negatif, jejak audit, member checking pada kategori inti, dan jurnal refleksivitas peneliti.',
    learn: {
      3: 'Pada grounded theory, informan berikutnya dipilih oleh analisis, bukan ditetapkan di muka (theoretical sampling). Perhatikan perbedaannya dengan purposive sampling.',
      5: 'Grounded theory bukan sekadar wawancara lalu tema. Pengumpulan dan analisis berjalan bergantian dan dicatat lewat memo analitis.',
    },
    critique: [
      'Grounded theory bukan "wawancara + tema": pengumpulan dan analisis berjalan bergantian. Dokumentasikan memo dan keputusan sampling teoretis.',
      'Jumlah informan tidak dapat ditetapkan di muka; angka 10–15 hanyalah perkiraan awal dan dapat lebih besar.',
      'Hindari merumuskan hipotesis atau variabel di awal karena dapat mengarahkan koding.',
      'Peneliti perlu mengelola relasi kuasa dengan penyelenggara program agar informan dapat berbicara jujur.',
    ],
  },

  'SC-08': {
    researchGap: 'Apoteker Puskesmas X belum mengetahui seberapa kuat skor pengetahuan pasien tentang hipertensi berhubungan dengan kepatuhan minum obat, padahal informasi ini diperlukan untuk menentukan apakah edukasi perlu diperkuat. (Contoh celah: verifikasi dengan data Puskesmas dan literatur.)',
    objective: 'Mengestimasi kekuatan dan arah hubungan monoton antara skor pengetahuan tentang hipertensi dan skor kepatuhan minum obat pada pasien hipertensi di Puskesmas X.',
    scope: 'Pasien hipertensi terdaftar di Puskesmas X dengan terapi minimal tiga bulan; satu waktu pengukuran; tidak mencakup pasien rujukan.',
    rationale: 'Pertanyaan menanyakan kekuatan hubungan dua skor pada pasien dengan data terstruktur. Skor kepatuhan berupa ordinal dengan banyak nilai kembar, sehingga korelasi berbasis peringkat (Spearman) lebih sesuai daripada Pearson.',
    populationN: '200',
    sampleN: '100',
    sampleRationale: 'Power korelasi Spearman: ρ = 0,30 (efek sedang), α = 0,05, power 80% → 89 pasien lengkap (aproksimasi Fisher-z dengan koreksi Bonett–Wright); ditambah 10% → 99, dibulatkan 100. Pasien dipilih bertujuan (kriteria: terapi ≥ 3 bulan dan terdaftar) sehingga hasil menggambarkan sampel dan bukan perkiraan probabilistik untuk seluruh pasien.',
    instrumentType: 'Kuesioner',
    dataSource: 'Primer',
    yDefinition: 'Skor kepatuhan minum obat dari 8 butir (misalnya MMAS-8; rentang 0–8, makin tinggi makin patuh). Gunakan instrumen berlisensi atau versi yang diizinkan dan tervalidasi.',
    yIndicator: 'Lupa minum obat, berhenti saat merasa baik, kesulitan menjalani terapi',
    scaleY: 'ordinal',
    xDefinition: 'Skor total tes pengetahuan hipertensi 20 butir benar/salah (0–100), semakin tinggi semakin baik pengetahuannya.',
    xIndicator: 'Pengetahuan penyebab, komplikasi, diet, dan obat',
    scaleX: 'ordinal',
    items: [
      'Apakah hipertensi dapat dipicu oleh pola makan tinggi garam? (benar / salah / tidak tahu)',
      'Apakah Anda kadang lupa minum obat tekanan darah? (ya / tidak)',
    ],
    alpha: '0.05',
    ethicsReview: 'planned',
    consentPlan: 'Pasien dewasa menerima penjelasan dan memberi persetujuan tertulis; partisipasi sukarela dan tidak memengaruhi layanan atau pengambilan obat.',
    privacyPlan: 'Tanpa nomor rekam medis pada data analisis; memakai kode responden; kuesioner disimpan terkunci dan data digital diberi kata sandi.',
    riskPlan: 'Risiko kecil berupa rasa malu mengaku tidak patuh. Dikurangi dengan menjelaskan bahwa jawaban tidak memengaruhi layanan dan pengisian dilakukan terpisah dari petugas yang merawat.',
    qualityPlan: 'Uji coba kuesioner; reliabilitas skala pengetahuan (KR-20); periksa sebaran dan banyaknya nilai kembar (ties); plot peringkat sebelum menafsirkan korelasi; laporkan ρ dengan interval kepercayaan.',
    learn: {
      3: 'Sampling purposive adalah nonprobabilitas. Bandingkan dengan SC-01 (berstrata, probabilitas): di sini nilai-p dan interval kepercayaan hanya menggambarkan sampel dan klaim generalisasi harus dibatasi.',
      5: 'Spearman dipilih karena skor kepatuhan ordinal dengan banyak nilai kembar, bukan "karena data tidak normal". Alasan pemilihan harus berbasis skala dan pertanyaan.',
    },
    critique: [
      'MMAS-8 adalah instrumen berlisensi; pastikan izin penggunaan atau pakai instrumen alternatif yang diizinkan.',
      'Sampel purposive: nilai-p dan interval kepercayaan tidak mewakili seluruh pasien hipertensi secara probabilistik. Batasi klaim sebagai hasil sampel ini.',
      'Pengetahuan bukan satu-satunya faktor (dukungan keluarga, jarak, efek samping). Hubungan sederhana bisa dikacaukan; rancangan lanjutan dapat memakai model multivariabel.',
      'Skor kepatuhan 0–8 menghasilkan banyak nilai kembar; laporkan ρ dengan interval kepercayaan dan gunakan koreksi nilai kembar.',
    ],
    practice: { dataset: 'layanan-publik', method: 'spearman', note: 'Pilih waktu_tunggu_menit dan skor_kepuasan_1_5 sebagai dua variabel.' },
  },

  'SC-09': {
    researchGap: 'Belum ada data pada mahasiswi Universitas X mengenai seberapa kuat intensitas penggunaan Instagram berhubungan dengan citra tubuh, padahal layanan konseling kampus membutuhkan dasar untuk program edukasi media sosial. (Contoh celah: verifikasi lewat telaah literatur.)',
    objective: 'Mengestimasi arah dan kekuatan hubungan linear antara intensitas penggunaan Instagram dan skor citra tubuh pada mahasiswi aktif Universitas X.',
    scope: 'Mahasiswi aktif Universitas X pada semester berjalan, pengukuran satu waktu; tidak mencakup mahasiswa laki-laki dan tidak menilai efek kausal.',
    rationale: 'Pertanyaan menanyakan kekuatan hubungan dua ukuran numerik pada banyak mahasiswi, sehingga survei terstruktur dengan analisis korelasi sesuai.',
    populationN: '3000',
    sampleN: '250',
    sampleRationale: 'Power korelasi Pearson: r yang dianggap bermakna = 0,20, α = 0,05, power 80% → 194 responden lengkap (Fisher-z). Survei daring diperkirakan 20% tidak lengkap → 243, dibulatkan 250. Strata = fakultas dengan alokasi proporsional.',
    instrumentType: 'Kuesioner',
    dataSource: 'Primer',
    yDefinition: 'Skor skala citra tubuh yang tervalidasi (misalnya BESAA), dihitung sebagai rerata butir; skor lebih tinggi berarti citra tubuh lebih positif.',
    yIndicator: 'Kepuasan penampilan, perbandingan tubuh, penilaian orang lain',
    scaleY: 'interval',
    xDefinition: 'Rata-rata menit per hari penggunaan Instagram dalam 7 hari terakhir, dari fitur Screen Time/laporan aktivitas bila tersedia atau laporan diri.',
    xIndicator: 'Menit per hari (7 hari terakhir)',
    scaleX: 'rasio',
    items: [
      'Dalam seminggu terakhir, rata-rata berapa menit per hari Anda memakai Instagram? (lihat Screen Time bila ada)',
      'Saya merasa puas dengan penampilan tubuh saya (1 = tidak pernah, 5 = selalu).',
    ],
    alpha: '0.05',
    ethicsReview: 'planned',
    consentPlan: 'Persetujuan daring (informed consent) sebelum kuesioner dibuka; partisipasi sukarela dan dapat berhenti kapan saja tanpa konsekuensi akademik.',
    privacyPlan: 'Tanpa nama dan NIM pada data analisis; tautan survei tidak merekam alamat IP; data disimpan di akun peneliti dengan autentikasi dua langkah.',
    riskPlan: 'Topik citra tubuh dapat memicu rasa tidak nyaman. Dikurangi dengan peringatan di awal kuesioner, hak melewati butir, dan informasi layanan konseling kampus.',
    qualityPlan: 'Uji coba pada ± 20 mahasiswi; hitung Cronbach α skala citra tubuh; periksa data tidak lengkap dan respons asal-asalan (straight-lining); periksa pencilan pada durasi Instagram; plot sebar dan Spearman sebagai sensitivitas.',
    learn: {
      4: 'Tuliskan arah skor citra tubuh. Pada contoh ini skor tinggi = citra tubuh lebih positif, sehingga dugaan teoretis hubungannya berarah negatif terhadap intensitas Instagram. Bila skala yang Anda pakai berarah sebaliknya, dugaan arahnya ikut terbalik.',
    },
    critique: [
      'Arah skoring harus didefinisikan: skor tinggi dapat berarti citra tubuh positif atau negatif, tergantung instrumen. Arah hubungan yang diharapkan bergantung padanya.',
      'Hubungan dapat dua arah (yang citra tubuhnya rendah mungkin lebih sering mencari konten tertentu) dan dikacaukan oleh usia, IMT, atau ciri kepribadian.',
      'Pengguna sangat berat (heavy users) menjadi pencilan berpengaruh bagi Pearson. Periksa plot sebar dan jalankan Spearman sebagai sensitivitas.',
      'Survei daring dengan nonrespons selektif dapat menggeser estimasi; laporkan tingkat respons dan jangan menggeneralisasi ke mahasiswa laki-laki.',
    ],
    practice: { dataset: 'sosial-partisipasi', method: 'pearson', note: 'Pilih skor_partisipasi dan skor_kesejahteraan sebagai dua variabel numerik.' },
  },

  'SC-10': {
    researchGap: 'Dinamika konflik dalam kelompok belajar daring mahasiswa belum dipahami dari sudut pandang mahasiswa sendiri, padahal dosen membutuhkan gambaran pola konflik dan cara penyelesaiannya untuk merancang tugas kelompok. (Contoh celah: verifikasi lewat telaah literatur.)',
    objective: 'Memahami pola dan dinamika konflik serta cara penyelesaiannya dalam kelompok belajar daring dari perspektif mahasiswa, pada setiap kasus kelompok yang diteliti.',
    scope: 'Tiga hingga empat kelompok belajar daring pada satu mata kuliah selama satu semester; kasus dibatasi pada kelompok yang melaporkan konflik; tidak menilai nilai akademik kelompok.',
    rationale: 'Pertanyaan menanyakan proses dan dinamika dalam konteks nyata yang terikat batas kelompok dan waktu, sehingga studi kasus dengan banyak sumber bukti sesuai.',
    sampleAdequacy: 'Setiap kasus berupa satu kelompok; pilih 3–4 kasus yang melaporkan konflik dengan variasi ukuran kelompok dan jenis konflik, dan wawancarai 6–10 mahasiswa per kasus. Kecukupan dinilai dari tercapainya pemahaman utuh tiap kasus dan tidak munculnya tema baru pada dua wawancara berturut-turut.',
    focus: 'Pola dan dinamika konflik serta mekanisme penyelesaiannya dalam kelompok belajar daring',
    qualInstrument: 'Wawancara mendalam',
    qualGuide: '1. Ceritakan bagaimana kelompok Anda bekerja sejak awal.\n2. Kapan dan bagaimana ketidaksepakatan pertama muncul?\n3. Bagaimana kelompok menanganinya dan apa hasilnya?\n4. Apa yang Anda lakukan secara berbeda bila mengulang?',
    ethicsReview: 'planned',
    consentPlan: 'Persetujuan tertulis dari setiap informan; ditegaskan bahwa cerita tidak diberikan kepada dosen atau anggota kelompok lain dan tidak memengaruhi penilaian.',
    privacyPlan: 'Nama mahasiswa dan mata kuliah disamarkan; tangkapan layar percakapan kelompok hanya dipakai dengan izin dan dengan nama dihapus; data disimpan terenkripsi.',
    riskPlan: 'Risiko relasi antaranggota kelompok dan reputasi akademik bila cerita dapat dikenali. Dikurangi dengan pseudonim, wawancara terpisah, dan tidak mempertemukan jawaban antaranggota.',
    qualityPlan: 'Triangulasi sumber (wawancara, log percakapan dengan izin, dokumen tugas), protokol studi kasus yang tertulis, member checking pada ringkasan kasus, perbandingan lintas kasus, dan jurnal refleksivitas peneliti.',
    learn: {
      2: 'Pada studi kasus, batas kasus harus jelas: apa yang termasuk dan tidak termasuk (kelompok, mata kuliah, periode). Tanpa batas, studi menjadi kumpulan wawancara.',
      3: 'Kasus dipilih karena kemampuannya menjelaskan fenomena, bukan karena mewakili populasi. Rasional pemilihan kasus perlu ditulis.',
    },
    critique: [
      'Definisikan unit kasus dan batas konteks sejak awal; tanpa itu temuan tidak dapat dipertanggungjawabkan.',
      'Triangulasi (wawancara, log percakapan, dokumen) membuat temuan lebih kredibel daripada wawancara saja.',
      'Informan pada kelompok yang sama dapat saling mengenali dari kutipan. Jaga kerahasiaan dengan pseudonim dan pengubahan detail pengenal.',
      'Temuan studi kasus tidak digeneralisasi statistik; kemampuan alih ke konteks lain dinilai dari deskripsi konteks yang rinci.',
    ],
  },

  'SC-11': {
    researchGap: 'Ahli gizi Puskesmas X belum memiliki ringkasan yang membandingkan prestasi belajar siswa SD menurut status gizi di Kecamatan X, sehingga prioritas program gizi di sekolah belum didukung data. (Contoh celah: verifikasi dengan data posyandu dan sekolah.)',
    objective: 'Membandingkan rerata nilai rapor siswa kelas IV–VI SD di Kecamatan X antara kelompok status gizi kurang, baik, dan lebih, serta mengestimasi besar perbedaan antarkelompok.',
    scope: 'Siswa kelas IV–VI SD di Kecamatan X pada semester terakhir dengan data status gizi dari posyandu dan nilai rapor tersedia; tidak menilai penyebab perbedaan.',
    rationale: 'Pertanyaan membandingkan satu outcome numerik pada tiga kelompok independen berdasarkan data yang sudah tersedia, sehingga survei analitik dengan perbandingan antarkelompok sesuai.',
    populationN: '600',
    sampleN: '180',
    sampleRationale: 'Power ANOVA 3 kelompok: f = 0,25 (sedang), α = 0,05, power 80% → 53 siswa per kelompok (159 total). Dengan nonrespons ± 10% → 59, dibulatkan 60 per kelompok = 180. Strata = status gizi (diketahui dari data posyandu) dengan alokasi sama, bukan proporsional, agar kelompok kecil (gizi kurang/lebih) tetap cukup besar. Alokasi sama menjaga power perbandingan antarkelompok; untuk estimasi populasi keseluruhan diperlukan pembobotan.',
    instrumentType: 'Data administratif/dataset sekunder',
    dataSource: 'Sekunder',
    yDefinition: 'Rata-rata nilai rapor pengetahuan semester terakhir (0–100) dari arsip sekolah, seluruh mata pelajaran.',
    yIndicator: 'Rerata nilai rapor semester terakhir',
    scaleY: 'interval',
    xDefinition: 'Status gizi menurut z-score IMT/U sesuai pedoman antropometri yang berlaku (gizi kurang, gizi baik, gizi lebih), dari pengukuran posyandu terakhir.',
    xIndicator: 'Kategori z-score IMT/U',
    scaleX: 'ordinal',
    levelsX: '3',
    alpha: '0.05',
    ethicsReview: 'planned',
    consentPlan: 'Izin dinas pendidikan, sekolah, dan posyandu untuk penggunaan data; persetujuan orang tua/wali atau dasar hukum penggunaan data sekunder anak yang jelas.',
    privacyPlan: 'Data anak dipseudonimkan sebelum analisis; hanya peneliti yang menautkan data posyandu dan sekolah; hasil dilaporkan agregat per kelompok, bukan per sekolah kecil atau per anak.',
    riskPlan: 'Risiko stigma pada anak berstatus gizi kurang atau lebih jika data bocor. Dikurangi dengan pseudonim, pelaporan agregat, dan pembatasan akses.',
    qualityPlan: 'Periksa kelengkapan dan kecocokan data posyandu dan rapor; periksa pencilan nilai; bandingkan sebaran antarsekolah karena standar penilaian dapat berbeda; periksa asumsi varians antarkelompok dan jalankan Kruskal–Wallis sebagai pembanding.',
    learn: {
      3: 'Strata yang sama dengan kelompok yang dibandingkan (status gizi) memungkinkan alokasi sama sehingga setiap kelompok punya power yang memadai. Alokasi proporsional akan menyisakan sedikit anak pada kelompok gizi lebih/kurang.',
      5: 'ANOVA hanya menunjukkan "ada perbedaan atau tidak" secara omnibus. StatLab belum menyediakan post-hoc atau Welch ANOVA, jadi perbandingan lanjutan harus dijelaskan sebagai rencana di luar alat.',
    },
    critique: [
      'Nilai rapor antarsekolah dan guru tidak setara. Bila sampel berasal dari banyak sekolah, sekolah perlu diperhitungkan sebagai blok/kovariat (di luar StatLab).',
      'Status gizi berkaitan dengan status sosial-ekonomi, usia, dan kehadiran. ANOVA hanya menunjukkan perbedaan rerata, bukan efek gizi.',
      'ANOVA omnibus tidak menunjukkan pasangan kelompok yang berbeda. Rencanakan uji lanjut (misalnya Tukey atau Bonferroni) di luar StatLab atau gunakan Kruskal–Wallis sebagai pembanding.',
      'Alokasi sama pada strata membuat estimasi rerata populasi memerlukan bobot, tetapi tidak merusak perbandingan antarkelompok.',
    ],
    practice: { dataset: 'pertanian-pupuk', method: 'anova', note: 'Pilih perlakuan_pupuk sebagai kelompok dan hasil_panen_kg_per_petak sebagai outcome.' },
  },

  'SC-12': {
    researchGap: 'Perusahaan X belum mengetahui seberapa besar perubahan indeks kesejahteraan rumah tangga di tiga desa setelah lima tahun program CSR dan bagaimana warga memaknai perubahan tersebut. (Contoh celah: verifikasi dengan laporan program dan literatur.)',
    objective: 'Mengestimasi rerata perubahan indeks kesejahteraan rumah tangga dari pengukuran awal ke pengukuran lanjutan serta memahami pengalaman warga terhadap program, lalu mengintegrasikan keduanya.',
    scope: 'Rumah tangga penerima program di tiga desa dengan data awal dan lanjutan; periode lima tahun; hasil menggambarkan perubahan, bukan menyimpulkan dampak kausal program.',
    rationale: 'Pertanyaan membutuhkan ukuran perubahan yang dapat dihitung serta penjelasan pengalaman warga. Dua jenis bukti dikumpulkan bersamaan dan dibandingkan, sehingga metode campuran konvergen sesuai.',
    populationN: '1200',
    sampleN: '1200',
    sampleRationale: 'Data awal dan lanjutan sudah tersedia untuk 1.200 KK sehingga seluruhnya dilibatkan (sensus) dan analisis memakai pasangan lengkap. Dengan atrisi hingga 25% masih ± 900 pasangan, jauh di atas 199 pasangan yang dibutuhkan untuk mendeteksi dz = 0,2 (α = 0,05, power 80%). Bandingkan karakteristik awal KK yang hilang dengan yang bertahan untuk memeriksa bias atrisi.',
    instrumentType: 'Data administratif/dataset sekunder',
    dataSource: 'Sekunder',
    yDefinition: 'Skor indeks kesejahteraan rumah tangga (gabungan pendapatan riil, aset, akses pendidikan, dan akses kesehatan; rentang 0–100) pada pengukuran awal dan lanjutan dengan cara penghitungan yang sama.',
    yIndicator: 'Pendapatan riil, aset, akses pendidikan, akses kesehatan',
    scaleY: 'interval',
    xDefinition: 'Waktu pengukuran pada rumah tangga yang sama: awal (sebelum program) dan lanjutan (setelah lima tahun), dipasangkan dengan ID rumah tangga yang cocok.',
    xIndicator: 'Kode waktu: awal / lanjutan',
    scaleX: 'nominal',
    levelsX: '2',
    alpha: '0.05',
    qualSamplingId: 'maximum-variation',
    sampleAdequacy: 'Pilih 15–20 informan dari tiga desa dengan variasi arah perubahan indeks (naik, tetap, turun) dan karakteristik KK; tambah hingga tidak muncul tema baru pada dua wawancara berturut-turut.',
    focus: 'Pengalaman dan pemaknaan warga terhadap program CSR dan perubahan kesejahteraan rumah tangga',
    qualInstrument: 'Wawancara mendalam',
    qualGuide: '1. Ceritakan perubahan apa yang Anda rasakan dalam kehidupan rumah tangga selama lima tahun terakhir.\n2. Bagian program mana yang paling terasa manfaatnya, dan mana yang kurang?\n3. Hal lain apa selain program yang memengaruhi perubahan itu?\n4. Apa yang perlu diperbaiki dari program ini?',
    integrationStrategy: 'Konvergen paralel: data kuantitatif (selisih indeks) dan kualitatif (tema wawancara) dikumpulkan dan dianalisis terpisah, lalu dibandingkan dalam tabel gabungan (joint display) per desa untuk melihat apakah arah dan besar perubahan sejalan dengan pengalaman warga. Ketidaksesuaian dianalisis sebagai temuan, bukan disingkirkan.',
    ethicsReview: 'planned',
    consentPlan: 'Izin perusahaan dan persetujuan KK untuk pemanfaatan data pemantauan yang ada; persetujuan terpisah untuk wawancara; warga boleh menolak tanpa memengaruhi manfaat program.',
    privacyPlan: 'ID KK dipseudonimkan sebelum analisis; hasil dilaporkan agregat per desa dan tidak per rumah tangga; kutipan wawancara disamarkan dan data disimpan dengan akses terbatas.',
    riskPlan: 'Risiko sosial dan ekonomi bila warga merasa jawabannya memengaruhi manfaat program, atau bila identitas terungkap di desa kecil. Dikurangi dengan peneliti independen dari penyelenggara program dan kerahasiaan kutipan.',
    qualityPlan: 'Periksa kecocokan ID dan konsistensi cara penghitungan indeks antarwaktu; sesuaikan komponen uang dengan inflasi; periksa distribusi selisih indeks (bukan tiap pengukuran) dan gunakan Wilcoxon bila sangat miring; strand kualitatif memakai triangulasi, jejak audit, dan member checking.',
    learn: {
      2: 'Konvergen paralel: kedua strand dikumpulkan pada periode yang relatif sama, dianalisis terpisah, baru digabungkan. Bedakan dengan sekuensial, tempat satu fase memandu fase berikutnya.',
      5: 'Uji t berpasangan menganalisis SELISIH tiap rumah tangga. Karena itu asumsi diperiksa pada distribusi selisih, bukan pada dua kolom secara terpisah, dan ID rumah tangga harus cocok.',
    },
    critique: [
      'Desain sebelum–sesudah tanpa kelompok pembanding tidak dapat memisahkan efek program dari perubahan lain selama lima tahun (inflasi, harga komoditas, kebijakan lain, regresi ke rerata). Hindari kata "dampak".',
      'Atrisi: rumah tangga yang pindah atau hilang mungkin berbeda secara sistematis; periksa dan laporkan.',
      'Komponen uang pada indeks harus disesuaikan inflasi (nilai riil) agar perbandingan awal–lanjutan bermakna.',
      'Dengan ± 900 pasangan, efek yang sangat kecil pun dapat "signifikan"; tafsirkan ukuran efek (dz) dan relevansi praktisnya.',
      'Seluruh KK dilibatkan (sensus): nilai-p ditafsirkan terhadap proses pembangkit data (superpopulasi), dan hal ini perlu dijelaskan.',
    ],
    practice: { dataset: 'pendidikan-literasi', method: 'paired', note: 'Pilih skor_pretest sebagai pengukuran sebelum dan skor_posttest sebagai pengukuran sesudah.' },
  },
};
