export interface Scenario {
  id: string;
  title: string;
  field: string;
  summary: string;
  context: string;
  paradigm: 'kuantitatif' | 'kualitatif' | 'campuran';
  design: string;
  sampling: string;
  population: string;
  varIndep: string | null;
  varDep: string | null;
  focus: string | null;
  h0: string | null;
  h1: string | null;
  test: string;
  scale: string | null;
  recommendedGoal?: string;
  recommendedTestId?: string;
  recommendedQualAnalysisId?: string;
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'SC-01', title: 'Layar Gawai dan Kualitas Tidur Remaja', field: 'Kesehatan / Pendidikan',
    summary: 'Apakah durasi penggunaan gawai sebelum tidur berhubungan dengan kualitas tidur siswa SMA?',
    context: 'Penggunaan gawai di kalangan remaja meningkat pesat. Guru dan orang tua melaporkan banyak siswa mengantuk di kelas. Peneliti ingin mengetahui hubungan antara lama penggunaan gawai pada malam hari dengan kualitas tidur.',
    paradigm: 'kuantitatif', design: 'korelasional', sampling: 'stratified',
    population: 'Seluruh siswa SMA Negeri X kelas X, XI, dan XII (N ≈ 900)',
    varIndep: 'Durasi penggunaan gawai berlayar dalam 2 jam sebelum tidur (menit per malam)', varDep: 'Skor global kualitas tidur (PSQI, rentang 0–21; skor lebih tinggi = kualitas tidur lebih buruk)', focus: null,
    h0: 'Tidak terdapat hubungan linear antara durasi penggunaan gawai sebelum tidur dan skor PSQI (ρ = 0).',
    h1: 'Terdapat hubungan linear antara durasi penggunaan gawai sebelum tidur dan skor PSQI (ρ ≠ 0).',
    test: 'Korelasi Pearson', scale: 'rasio', recommendedGoal: 'hubungan', recommendedTestId: 'pearson',
  },
  {
    id: 'SC-02', title: 'Kepuasan Pasien Layanan Rawat Jalan Puskesmas', field: 'Kesehatan Masyarakat',
    summary: 'Sejauh mana dimensi kualitas layanan berhubungan dengan skor kepuasan pasien rawat jalan di Puskesmas?',
    context: 'Puskesmas merupakan ujung tombak layanan kesehatan tingkat pertama. Kepala Puskesmas ingin mengevaluasi kepuasan pasien berdasarkan data yang valid untuk meningkatkan kualitas pelayanan.',
    paradigm: 'kuantitatif', design: 'survei', sampling: 'systematic',
    population: 'Seluruh pasien rawat jalan Puskesmas X dalam satu bulan (N ≈ 400)',
    varIndep: 'Bukti fisik; Keandalan; Daya tanggap; Jaminan; Empati', varDep: 'Skor kepuasan pasien (rerata butir Likert 1–5)', focus: null,
    h0: 'Kelima dimensi kualitas layanan secara bersama-sama tidak berhubungan dengan skor kepuasan pasien (semua koefisien regresi = 0).',
    h1: 'Sedikitnya satu dimensi kualitas layanan berhubungan dengan skor kepuasan pasien setelah memperhitungkan dimensi lain (minimal satu koefisien ≠ 0).',
    test: 'Regresi Berganda', scale: 'interval', recommendedGoal: 'prediksi', recommendedTestId: 'regk',
  },
  {
    id: 'SC-03', title: 'Pengalaman Guru Mendampingi Siswa Berkebutuhan Khusus', field: 'Pendidikan',
    summary: 'Bagaimana pengalaman dan strategi guru kelas dalam mendampingi siswa berkebutuhan khusus di sekolah inklusif?',
    context: 'Sekolah inklusif mengintegrasikan siswa berkebutuhan khusus ke kelas reguler. Peneliti ingin memahami secara mendalam tantangan, strategi adaptasi, dan makna yang dirasakan guru — hal yang tidak dapat ditangkap oleh angka semata.',
    paradigm: 'kualitatif', design: 'fenomenologi', sampling: 'purposive',
    population: 'Guru kelas yang telah mengajar di sekolah inklusif minimal dua tahun (informan 8–12 orang)',
    varIndep: null, varDep: null, focus: 'Pengalaman hidup (lived experience) guru di sekolah inklusif',
    h0: null, h1: null, test: 'Analisis fenomenologis (IPA/Colaizzi/Giorgi)', scale: null, recommendedQualAnalysisId: 'phenomenological',
  },
  {
    id: 'SC-04', title: 'Motivasi Kerja dan Produktivitas Karyawan UMKM', field: 'Manajemen',
    summary: 'Sejauh mana skor motivasi kerja berhubungan dengan atau memprediksi indeks produktivitas karyawan UMKM kuliner?',
    context: 'UMKM kuliner di kota X mengalami pergantian karyawan yang tinggi. Pemilik usaha menduga motivasi berkaitan dengan produktivitas. Peneliti ingin mengestimasi pola hubungan linear antara skor motivasi kerja (satu skor gabungan) dan produktivitas karyawan, tanpa langsung menganggap hubungan tersebut sebagai sebab-akibat.',
    paradigm: 'kuantitatif', design: 'korelasional', sampling: 'simple',
    population: 'Seluruh karyawan tetap UMKM kuliner binaan Dinas Koperasi kota X (N ≈ 150)',
    varIndep: 'Skor motivasi kerja (rerata butir Likert 1–5; kerangka teori dua faktor Herzberg)', varDep: 'Indeks produktivitas karyawan (jumlah porsi per jam kerja)', focus: null,
    h0: 'Tidak terdapat hubungan linear antara skor motivasi kerja dan produktivitas karyawan (slope β₁ = 0).',
    h1: 'Terdapat hubungan linear antara skor motivasi kerja dan produktivitas karyawan (slope β₁ ≠ 0).',
    test: 'Regresi Sederhana', scale: 'interval', recommendedGoal: 'prediksi', recommendedTestId: 'reg1',
  },
  {
    id: 'SC-05', title: 'Persepsi Masyarakat terhadap Program Vaksinasi', field: 'Kesehatan Masyarakat',
    summary: 'Bagaimana pola status penerimaan vaksinasi dan bagaimana warga menjelaskan alasan menerima, menunda, atau menolak vaksin?',
    context: 'Cakupan vaksinasi di kecamatan X masih di bawah target. Tim puskesmas ingin mengetahui seberapa banyak warga yang menerima, menunda, atau menolak vaksin serta apakah tingkat pengetahuan berasosiasi dengan status itu (kuantitatif), lalu memahami alasan di balik keputusan warga (kualitatif). Faktor lain seperti kepercayaan dan akses informasi dapat dianalisis terpisah, karena satu uji chi-square hanya menilai satu pasang variabel.',
    paradigm: 'campuran', design: 'sekuensial-explanatori', sampling: 'stratified',
    population: 'Warga dewasa (≥18 tahun) kecamatan X (N ≈ 5.000)',
    varIndep: 'Tingkat pengetahuan tentang vaksinasi (rendah/sedang/tinggi)', varDep: 'Status penerimaan vaksinasi (menerima/menunda/menolak)', focus: null,
    h0: 'Tingkat pengetahuan dan status penerimaan vaksinasi saling bebas (tidak berasosiasi).',
    h1: 'Tingkat pengetahuan dan status penerimaan vaksinasi berasosiasi (tidak saling bebas).',
    test: 'Uji Chi-Square', scale: 'nominal', recommendedGoal: 'kategori', recommendedTestId: 'chi2_independence', recommendedQualAnalysisId: 'thematic',
  },
  {
    id: 'SC-06', title: 'Perbandingan Hasil PBL dan Ceramah pada Nilai IPA', field: 'Pendidikan',
    summary: 'Apakah terdapat perbedaan nilai pascates IPA antara kelas yang menerapkan Problem-Based Learning dan kelas yang menggunakan ceramah?',
    context: 'Guru IPA di SMP X ingin membandingkan nilai pascates antara kelas yang menerapkan PBL dan kelas ceramah. Kelas sudah terbentuk sebelum penelitian sehingga alokasi perlakuan tidak acak; catat kemungkinan perbedaan awal antarkelas dan faktor perancu. Siswa tersarang dalam kelas, jadi pengamatan tidak sepenuhnya independen dan hanya ada enam klaster. Uji t biasa di StatLab tidak menangani struktur klaster ini, sehingga hasilnya perlu dibaca sangat hati-hati.',
    paradigm: 'kuantitatif', design: 'kuasi-ekperimen', sampling: 'census',
    population: 'Seluruh siswa kelas VIII SMP X (6 kelas, N ≈ 210 siswa; 3 kelas PBL dan 3 kelas ceramah)',
    varIndep: 'Metode pembelajaran (PBL vs ceramah)', varDep: 'Nilai pascates IPA (skala 0–100)', focus: null,
    h0: 'Tidak terdapat perbedaan rerata nilai pascates IPA antara kelas PBL dan kelas ceramah (μPBL = μceramah).',
    h1: 'Terdapat perbedaan rerata nilai pascates IPA antara kelas PBL dan kelas ceramah (μPBL ≠ μceramah).',
    test: 'Uji t Dua Kelompok', scale: 'rasio', recommendedGoal: 'perbedaan2', recommendedTestId: 'ttest',
  },
  {
    id: 'SC-07', title: 'Makna Kewirausahaan bagi Perempuan di Desa', field: 'Sosial / Ekonomi',
    summary: 'Apa makna berwirausaha bagi perempuan di daerah terpencil dan bagaimana mereka membangun identitas sebagai wirausahawan?',
    context: 'Program pemberdayaan perempuan telah berjalan tiga tahun di desa X. Peneliti ingin memahami bagaimana perempuan memaknai pengalaman berwirausaha: perubahan identitas, relasi keluarga, dan hambatan struktural yang dihadapi.',
    paradigm: 'kualitatif', design: 'teori-berlandaskan-data', sampling: 'theoretical',
    population: 'Perempuan peserta program kewirausahaan desa X (informan 10–15 orang)',
    varIndep: null, varDep: null, focus: 'Konstruksi makna dan identitas wirausahawan perempuan',
    h0: null, h1: null, test: 'Pengkodean teori berlandaskan data', scale: null, recommendedQualAnalysisId: 'grounded',
  },
  {
    id: 'SC-08', title: 'Kepatuhan Minum Obat Pasien Hipertensi', field: 'Farmasi / Kesehatan',
    summary: 'Apakah skor pengetahuan tentang hipertensi berhubungan dengan tingkat kepatuhan minum obat pada pasien hipertensi?',
    context: 'Banyak pasien hipertensi di Puskesmas X tidak rutin mengambil obat. Apoteker ingin mengetahui faktor yang berhubungan dengan kepatuhan (pengetahuan, dukungan keluarga, jarak ke fasilitas kesehatan) untuk merancang intervensi yang tepat.',
    paradigm: 'kuantitatif', design: 'survei', sampling: 'purposive',
    population: 'Pasien hipertensi terdaftar di Puskesmas X dengan terapi ≥ 3 bulan (N ≈ 200)',
    varIndep: 'Skor pengetahuan tentang hipertensi (0–100)', varDep: 'Skor kepatuhan minum obat (MMAS-8, rentang 0–8; skor lebih tinggi = lebih patuh)', focus: null,
    h0: 'Tidak terdapat hubungan monoton antara skor pengetahuan dan skor kepatuhan minum obat (ρs = 0).',
    h1: 'Terdapat hubungan monoton antara skor pengetahuan dan skor kepatuhan minum obat (ρs ≠ 0).',
    test: 'Korelasi Spearman', scale: 'ordinal', recommendedGoal: 'hubungan', recommendedTestId: 'spearman',
  },
  {
    id: 'SC-09', title: 'Media Sosial dan Citra Tubuh Mahasiswi', field: 'Psikologi',
    summary: 'Apakah intensitas penggunaan Instagram berhubungan dengan citra tubuh negatif pada mahasiswi?',
    context: 'Penelitian global menunjukkan paparan konten kecantikan di media sosial memengaruhi persepsi tubuh perempuan muda. Peneliti ingin menguji apakah fenomena serupa terjadi pada mahasiswi di sebuah universitas di Indonesia.',
    paradigm: 'kuantitatif', design: 'korelasional', sampling: 'stratified',
    population: 'Mahasiswi aktif Universitas X (N ≈ 3.000)',
    varIndep: 'Intensitas penggunaan Instagram (rata-rata menit per hari)', varDep: 'Skor citra tubuh (misalnya BESAA; skor lebih tinggi = citra tubuh lebih positif)', focus: null,
    h0: 'Tidak terdapat hubungan linear antara intensitas penggunaan Instagram dan skor citra tubuh mahasiswi (ρ = 0).',
    h1: 'Terdapat hubungan linear antara intensitas penggunaan Instagram dan skor citra tubuh mahasiswi (ρ ≠ 0).',
    test: 'Korelasi Pearson', scale: 'interval', recommendedGoal: 'hubungan', recommendedTestId: 'pearson',
  },
  {
    id: 'SC-10', title: 'Konflik dalam Kelompok Belajar Daring', field: 'Pendidikan / Komunikasi',
    summary: 'Bagaimana dinamika konflik terjadi dan diselesaikan dalam kelompok belajar daring mahasiswa?',
    context: 'Pembelajaran daring meningkatkan gesekan dalam kerja kelompok: jadwal berbeda, komunikasi terbatas, dan beban kerja tidak merata. Peneliti ingin memahami pola konflik dan mekanisme resolusinya dari perspektif mahasiswa.',
    paradigm: 'kualitatif', design: 'studi-kasus', sampling: 'purposive',
    population: 'Mahasiswa yang pernah mengalami konflik kelompok dalam kuliah daring (informan 6–10 orang per kasus)',
    varIndep: null, varDep: null, focus: 'Pola dan dinamika konflik dalam kelompok belajar daring',
    h0: null, h1: null, test: 'Analisis tematik', scale: null, recommendedQualAnalysisId: 'thematic',
  },
  {
    id: 'SC-11', title: 'Status Gizi dan Prestasi Belajar Anak SD', field: 'Gizi / Pendidikan',
    summary: 'Apakah terdapat perbedaan prestasi belajar antara siswa dengan status gizi baik, kurang, dan lebih?',
    context: 'Ahli gizi Puskesmas X menduga status gizi memengaruhi konsentrasi dan prestasi siswa SD. Data status gizi dari posyandu dan nilai rapor tersedia sehingga analisis komparatif antarkelompok dimungkinkan.',
    paradigm: 'kuantitatif', design: 'survei', sampling: 'stratified',
    population: 'Siswa kelas IV–VI SD di Kecamatan X (N ≈ 600)',
    varIndep: 'Status gizi (kurang/baik/lebih berdasarkan z-score IMT/U)', varDep: 'Rata-rata nilai rapor semester terakhir (0–100)', focus: null,
    h0: 'Rerata nilai rapor sama pada ketiga kelompok status gizi (μkurang = μbaik = μlebih).',
    h1: 'Sedikitnya satu rerata nilai rapor kelompok status gizi berbeda dari yang lain.',
    test: 'ANOVA Satu Arah', scale: 'rasio', recommendedGoal: 'perbedaan3', recommendedTestId: 'anova',
  },
  {
    id: 'SC-12', title: 'Perubahan Kesejahteraan Rumah Tangga dalam Program CSR', field: 'Manajemen / Sosial',
    summary: 'Bagaimana perubahan indeks kesejahteraan rumah tangga dari pengukuran awal ke pengukuran lanjutan, dan bagaimana warga memaknai program CSR?',
    context: 'Perusahaan X menjalankan program CSR di tiga desa selama lima tahun. Data pengukuran awal dan lanjutan tersedia untuk rumah tangga yang sama, sehingga perubahan dalam rumah tangga dapat dianalisis secara berpasangan. Wawancara dilakukan untuk memahami pengalaman warga. Desain sebelum-sesudah tanpa kelompok pembanding dapat menggambarkan perubahan, tetapi tidak dengan sendirinya mengisolasi dampak kausal program dari perubahan lain yang terjadi selama periode tersebut.',
    paradigm: 'campuran', design: 'berkonvergens-paralel', sampling: 'census',
    population: 'Warga tiga desa penerima program CSR (N ≈ 1.200 kepala keluarga)',
    varIndep: 'Waktu pengukuran (sebelum dan sesudah program) pada rumah tangga yang sama', varDep: 'Indeks kesejahteraan rumah tangga (0–100)', focus: null,
    h0: 'Rerata selisih indeks kesejahteraan rumah tangga (sesudah − sebelum) sama dengan nol.',
    h1: 'Rerata selisih indeks kesejahteraan rumah tangga (sesudah − sebelum) tidak sama dengan nol.',
    test: 'Uji t Berpasangan', scale: 'interval', recommendedGoal: 'berpasangan', recommendedTestId: 'paired', recommendedQualAnalysisId: 'thematic',
  },
];

export interface ParadigmDef {
  id: 'kuantitatif' | 'kualitatif' | 'campuran';
  name: string;
  tagline: string;
  desc: string;
  strengths: string[];
  limits: string[];
  questions: string[];
}

export const PARADIGMS: ParadigmDef[] = [
  {
    id: 'kuantitatif', name: 'Kuantitatif', tagline: 'Mengukur pola, perbedaan, atau hubungan dengan data terstruktur',
    desc: 'Menggunakan pengukuran terstruktur dan data numerik/kategorik untuk menjawab pertanyaan penelitian. Analisis dapat bersifat deskriptif maupun inferensial. Generalisasi bergantung pada rancangan sampel dan kualitas pelaksanaan; klaim sebab-akibat memerlukan desain dan strategi identifikasi yang mendukung, bukan sekadar penggunaan statistik.',
    strengths: ['Membuat besaran, pola, dan ketidakpastian dapat diringkas', 'Prosedur pengukuran dapat distandardisasi', 'Dapat mengestimasi hubungan atau perbedaan secara terukur'],
    limits: ['Konstruk harus diterjemahkan menjadi ukuran yang layak', 'Pengukuran dapat kehilangan konteks dan makna', 'Hasil sensitif terhadap bias seleksi, pengukuran, dan spesifikasi model'],
    questions: ['Berapa proporsi atau tingkat suatu kondisi?', 'Seberapa kuat hubungan X dan Y?', 'Apakah hasil berbeda antar kelompok?'],
  },
  {
    id: 'kualitatif', name: 'Kualitatif', tagline: 'Memahami pengalaman, makna, proses, dan konteks',
    desc: 'Mempelajari fenomena secara mendalam melalui wawancara, observasi, dokumen, atau sumber naratif lain. Peneliti perlu menjelaskan posisi/refleksivitas, pemilihan informan, proses analisis, serta strategi menjaga kredibilitas temuan. Tujuannya bukan generalisasi statistik.',
    strengths: ['Menangkap pengalaman dan konteks secara mendalam', 'Memungkinkan tema atau penjelasan berkembang dari data', 'Cocok untuk proses dan fenomena yang belum dipahami dengan baik'],
    limits: ['Membutuhkan keterlibatan dan refleksivitas peneliti', 'Pengumpulan serta analisis data dapat memerlukan waktu', 'Keteralihan temuan perlu dijelaskan melalui konteks, bukan klaim representativitas statistik'],
    questions: ['Bagaimana pengalaman seseorang terhadap fenomena?', 'Mengapa suatu proses berlangsung dalam konteks tertentu?', 'Makna apa yang diberikan partisipan?'],
  },
  {
    id: 'campuran', name: 'Metode Campuran (Mixed Methods)', tagline: 'Menggabungkan bukti kuantitatif dan kualitatif secara terencana',
    desc: 'Menggunakan komponen kuantitatif dan kualitatif dalam satu rancangan. Keduanya harus dihubungkan secara eksplisit—misalnya melalui urutan pengumpulan, pemilihan partisipan, pengembangan instrumen, atau integrasi hasil—agar bukan sekadar dua studi yang ditempelkan.',
    strengths: ['Dapat menjawab pertanyaan tentang pola sekaligus penjelasan konteks', 'Memungkinkan hasil kedua pendekatan saling memperkaya atau menguji', 'Dapat menjelaskan temuan yang saling menguatkan maupun bertentangan'],
    limits: ['Memerlukan kompetensi dan sumber daya untuk dua pendekatan', 'Hubungan antarfase harus dirancang sejak awal', 'Integrasi dan meta-inferensi dapat menjadi tantangan tersendiri'],
    questions: ['Pola apa yang terlihat dan bagaimana partisipan menjelaskannya?', 'Bagaimana temuan kualitatif membantu membangun/menerangkan ukuran kuantitatif?'],
  },
];

export interface DesignDef {
  id: string;
  name: string;
  paradigm: 'kuantitatif' | 'kualitatif' | 'campuran';
  desc: string;
  weeks: number;
  strengths: string;
  limits: string;
  threat: string;
}

export const DESIGNS: DesignDef[] = [
  { id: 'survei', name: 'Survei', paradigm: 'kuantitatif', desc: 'Mengumpulkan ukuran terstruktur dari responden. Survei dapat bersifat deskriptif atau analitik; kemampuan generalisasi bergantung pada kerangka dan cara pemilihan sampel.', weeks: 6, strengths: 'Dapat menjangkau banyak unit dan mengukur beberapa konstruk.', limits: 'Rentan nonrespons, bias ingatan, dan kesalahan pengukuran.', threat: 'Periksa cakupan kerangka sampel, nonrespons, validitas konstruk, serta cara pengukuran.' },
  { id: 'korelasional', name: 'Korelasional', paradigm: 'kuantitatif', desc: 'Mengestimasi arah dan kekuatan hubungan antarvariabel tanpa manipulasi perlakuan.', weeks: 8, strengths: 'Sesuai untuk menelaah hubungan yang terjadi secara alami.', limits: 'Hubungan tidak dengan sendirinya membuktikan sebab-akibat.', threat: 'Perancu, arah hubungan, seleksi, dan kesalahan pengukuran dapat memengaruhi estimasi.' },
  { id: 'kuasi-ekperimen', name: 'Kuasi-Eksperimen', paradigm: 'kuantitatif', desc: 'Mengevaluasi perlakuan/intervensi tanpa randomisasi penuh, misalnya menggunakan kelompok yang sudah terbentuk.', weeks: 12, strengths: 'Dapat mengevaluasi intervensi dalam konteks lapangan.', limits: 'Kelompok dapat berbeda sejak sebelum intervensi.', threat: 'Periksa selection bias, tren awal, history, maturation, dan strategi pembanding.' },
  { id: 'eksperimen', name: 'Eksperimen dengan Randomisasi', paradigm: 'kuantitatif', desc: 'Mengalokasikan perlakuan secara acak sesuai protokol untuk memperkuat validitas internal.', weeks: 14, strengths: 'Randomisasi dapat menyeimbangkan faktor perancu yang terukur maupun tidak terukur secara ekspektasi.', limits: 'Tidak selalu etis, praktis, atau dapat diterapkan pada semua pertanyaan.', threat: 'Periksa kepatuhan, attrition, kontaminasi antarkelompok, dan pelaksanaan protokol.' },
  { id: 'fenomenologi', name: 'Fenomenologi', paradigm: 'kualitatif', desc: 'Memahami makna pengalaman hidup partisipan atas fenomena tertentu.', weeks: 10, strengths: 'Menggali pengalaman dan makna dari perspektif partisipan.', limits: 'Memerlukan refleksivitas dan kedalaman wawancara/analisis.', threat: 'Jelaskan posisi peneliti, proses interpretasi, dan bukti yang mendukung tema.' },
  { id: 'studi-kasus', name: 'Studi Kasus', paradigm: 'kualitatif', desc: 'Mempelajari satu atau beberapa kasus yang dibatasi konteks, waktu, organisasi, atau lokasi secara mendalam.', weeks: 12, strengths: 'Menggabungkan beberapa sumber bukti dalam konteks nyata.', limits: 'Batas kasus dan logika pemilihan kasus harus jelas.', threat: 'Definisikan unit kasus, batas konteks, sumber bukti, dan triangulasi.' },
  { id: 'teori-berlandaskan-data', name: 'Grounded Theory', paradigm: 'kualitatif', desc: 'Mengembangkan penjelasan teoretis melalui siklus pengumpulan dan analisis data yang saling memengaruhi.', weeks: 16, strengths: 'Dapat membangun penjelasan proses dari data.', limits: 'Memerlukan analisis iteratif dan pengembangan konsep yang mendalam.', threat: 'Dokumentasikan coding, constant comparison, memo analitis, dan kecukupan teoretis.' },
  { id: 'etnografi', name: 'Etnografi', paradigm: 'kualitatif', desc: 'Memahami praktik dan makna budaya melalui keterlibatan/observasi dalam konteks kelompok.', weeks: 16, strengths: 'Menggambarkan praktik sosial dalam konteks alaminya.', limits: 'Akses lapangan dan durasi keterlibatan dapat menjadi kendala.', threat: 'Refleksikan posisi peneliti, relasi kuasa, dan pengaruh kehadiran peneliti.' },
  { id: 'sekuensial-explanatori', name: 'Sekuensial Eksplanatori (QUAN → QUAL)', paradigm: 'campuran', desc: 'Mengumpulkan dan menganalisis data kuantitatif terlebih dahulu, lalu memilih kasus/informan atau pertanyaan kualitatif untuk menjelaskan hasil kuantitatif.', weeks: 14, strengths: 'Memberi penjelasan kontekstual terhadap pola atau hasil kuantitatif.', limits: 'Memerlukan perencanaan hubungan fase pertama dan kedua.', threat: 'Jelaskan bagaimana hasil kuantitatif menentukan pemilihan informan dan fokus fase kualitatif.' },
  { id: 'sekuensial-eksploratori', name: 'Sekuensial Eksploratori (QUAL → QUAN)', paradigm: 'campuran', desc: 'Memulai dari eksplorasi kualitatif, lalu menggunakan temuannya untuk membangun instrumen, kategori, atau pengujian kuantitatif.', weeks: 16, strengths: 'Membantu mengembangkan ukuran atau hipotesis yang berakar pada konteks.', limits: 'Perlu proses translasi temuan kualitatif menjadi komponen kuantitatif yang dapat dipertanggungjawabkan.', threat: 'Jelaskan bagaimana tema kualitatif diterjemahkan dan diuji pada fase kuantitatif.' },
  { id: 'berkonvergens-paralel', name: 'Konvergen Paralel (QUAN + QUAL)', paradigm: 'campuran', desc: 'Mengumpulkan data kuantitatif dan kualitatif pada periode yang relatif bersamaan, menganalisis masing-masing, lalu membandingkan atau menggabungkan temuannya.', weeks: 12, strengths: 'Memungkinkan perbandingan dua jenis bukti pada isu yang sama.', limits: 'Perbedaan temuan dan ketidakseimbangan bobot kedua strand perlu dikelola.', threat: 'Tetapkan cara menggabungkan hasil dan menangani temuan yang tidak sejalan.' },
  { id: 'embedded', name: 'Embedded / Tersemat', paradigm: 'campuran', desc: 'Satu pendekatan menjadi komponen utama, sedangkan pendekatan lain disisipkan untuk menjawab pertanyaan pendukung.', weeks: 14, strengths: 'Dapat menambah bukti pendukung tanpa menjadikan kedua strand sama dominan.', limits: 'Peran dan bobot strand pendukung harus jelas.', threat: 'Jelaskan kapan, untuk apa, dan bagaimana data pendukung memengaruhi kesimpulan utama.' },
];

export interface SamplingDef {
  id: string;
  name: string;
  probability: boolean;
  approaches: Array<'kuantitatif' | 'kualitatif' | 'campuran'>;
  desc: string;
  best: string;
  weakness: string;
}

export const SAMPLINGS: SamplingDef[] = [
  { id: 'simple', name: 'Acak Sederhana', probability: true, approaches: ['kuantitatif', 'campuran'], desc: 'Unit dipilih secara acak dari kerangka sampel; setiap unit memiliki peluang terpilih yang diketahui dan sama bila prosedurnya benar.', best: 'Kerangka sampel individu lengkap dan unit relatif mudah dijangkau.', weakness: 'Membutuhkan daftar unit yang memadai; dapat kurang efisien bila populasi tersebar.' },
  { id: 'systematic', name: 'Acak Sistematis', probability: true, approaches: ['kuantitatif', 'campuran'], desc: 'Memilih titik awal secara acak, kemudian mengambil setiap interval ke-k dari kerangka sampel yang sesuai.', best: 'Daftar unit tersedia dan tidak memiliki pola periodik yang berimpit dengan interval.', weakness: 'Pola periodik pada urutan daftar dapat menimbulkan bias.' },
  { id: 'stratified', name: 'Acak Berstrata', probability: true, approaches: ['kuantitatif', 'campuran'], desc: 'Membagi populasi ke strata yang relevan, lalu mengambil sampel probabilitas dari setiap strata.', best: 'Subkelompok penting perlu terwakili dan informasi strata tersedia.', weakness: 'Membutuhkan variabel strata dan alokasi sampel yang direncanakan.' },
  { id: 'cluster', name: 'Acak Klaster', probability: true, approaches: ['kuantitatif', 'campuran'], desc: 'Memilih kelompok alami (misalnya sekolah atau desa) secara acak; unit di dalam klaster dapat dicacah seluruhnya atau disampel lagi pada desain bertahap.', best: 'Kerangka individu sulit diperoleh tetapi daftar klaster tersedia.', weakness: 'Kemiripan unit dalam klaster dapat meningkatkan varians; perhitungan harus mempertimbangkan efek desain.' },
  { id: 'census', name: 'Sensus / Total Sampling', probability: true, approaches: ['kuantitatif', 'campuran'], desc: 'Seluruh unit populasi sasaran dilibatkan, sehingga tidak ada pemilihan sampel dan tidak ada galat penarikan sampel.', best: 'Populasi kecil dan seluruh unitnya dapat dijangkau, atau data seluruh unit sudah tersedia.', weakness: 'Nonrespons dan kualitas data tetap dapat menimbulkan bias. Pada uji hipotesis, nilai-p ditafsirkan terhadap proses pembangkit data (superpopulasi). Struktur klaster (mis. siswa dalam kelas) tidak hilang karena seluruh unit dilibatkan.' },
  { id: 'purposive', name: 'Purposive (Bertujuan)', probability: false, approaches: ['kuantitatif', 'kualitatif', 'campuran'], desc: 'Memilih unit/informan berdasarkan kriteria yang relevan dengan pertanyaan penelitian.', best: 'Informan kaya informasi, kasus khusus, atau populasi yang sulit dijangkau.', weakness: 'Tidak mendukung inferensi probabilitas ke populasi tanpa asumsi dan desain tambahan.' },
  { id: 'criterion', name: 'Criterion Sampling', probability: false, approaches: ['kualitatif', 'campuran'], desc: 'Memilih partisipan yang memenuhi kriteria pengalaman atau karakteristik yang ditetapkan sejak awal.', best: 'Fenomena membutuhkan pengalaman atau paparan tertentu.', weakness: 'Kriteria perlu dijustifikasi dan dapat mengecualikan perspektif lain.' },
  { id: 'maximum-variation', name: 'Maximum Variation', probability: false, approaches: ['kualitatif', 'campuran'], desc: 'Memilih kasus dengan variasi karakteristik yang relevan untuk memahami rentang pengalaman.', best: 'Mencari pola dan perbedaan lintas konteks.', weakness: 'Memerlukan alasan dimensi variasi dan kedalaman analisis yang memadai.' },
  { id: 'snowball', name: 'Rujukan Berantai (Snowball)', probability: false, approaches: ['kualitatif', 'campuran'], desc: 'Partisipan awal membantu menghubungkan peneliti dengan partisipan lain yang relevan.', best: 'Populasi tersembunyi atau jaringan yang sulit diakses.', weakness: 'Jaringan rujukan dapat homogen dan mengecilkan keragaman perspektif.' },
  { id: 'theoretical', name: 'Theoretical Sampling', probability: false, approaches: ['kualitatif'], desc: 'Pemilihan kasus berikutnya dipandu oleh kategori dan kebutuhan pengembangan teori yang muncul selama analisis.', best: 'Penelitian grounded theory.', weakness: 'Memerlukan analisis berjalan seiring pengumpulan data dan alasan pemilihan yang terdokumentasi.' },
  { id: 'quota', name: 'Kuota', probability: false, approaches: ['kuantitatif', 'campuran'], desc: 'Menetapkan target jumlah pada kategori tertentu, tetapi pemilihan unit di dalam kategori tidak dilakukan secara acak.', best: 'Survei eksploratif dengan batas komposisi responden.', weakness: 'Tidak menghasilkan peluang pemilihan yang diketahui; batasi generalisasi.' },
  { id: 'accidental', name: 'Kemudahan (Convenience)', probability: false, approaches: ['kuantitatif', 'kualitatif', 'campuran'], desc: 'Memilih unit yang mudah dijangkau dan tersedia.', best: 'Uji coba awal atau studi eksploratif dengan batasan yang dinyatakan.', weakness: 'Sangat rentan bias seleksi dan tidak mendukung generalisasi probabilitas.' },
];

export interface TestRec {
  id: string;
  name: string;
  when: string;
  caution: string;
  statLab: string | null;
  goals: string[];
  approaches: Array<'kuantitatif' | 'kualitatif' | 'campuran'>;
}

export const TEST_DECISIONS: TestRec[] = [
  { id: 'descriptive', name: 'Statistik deskriptif', when: 'Merangkum distribusi, frekuensi, proporsi, atau karakteristik data.', caution: 'Pilih ringkasan yang sesuai dengan skala data dan bentuk distribusi; tidak digunakan untuk menguji hipotesis inferensial.', statLab: null, goals: ['deskriptif'], approaches: ['kuantitatif', 'campuran'] },
  { id: 'pearson', name: 'Korelasi Pearson', when: 'Mengestimasi hubungan linear dua variabel numerik.', caution: 'Periksa linearitas, pencilan berpengaruh, dan ketidakpastian estimasi. Korelasi bukan bukti sebab-akibat.', statLab: 'pearson', goals: ['hubungan'], approaches: ['kuantitatif', 'campuran'] },
  { id: 'spearman', name: 'Korelasi Spearman', when: 'Mengestimasi asosiasi monoton berbasis peringkat; dapat dipertimbangkan untuk data ordinal.', caution: 'Spearman tidak otomatis menjadi pengganti Pearson hanya karena uji normalitas signifikan; tentukan apakah estimand hubungan monoton sesuai pertanyaan.', statLab: 'spearman', goals: ['hubungan'], approaches: ['kuantitatif', 'campuran'] },
  { id: 'ttest', name: 'Uji t Welch (dua kelompok independen)', when: 'Membandingkan rerata outcome numerik pada dua kelompok independen; lebih toleran terhadap varians kelompok yang berbeda.', caution: 'Tetap periksa independensi, bentuk distribusi/residual, pencilan, dan kecukupan ukuran sampel. StatLab menampilkan Welch sebagai hasil utama.', statLab: 'ttest', goals: ['perbedaan2'], approaches: ['kuantitatif', 'campuran'] },
  { id: 'mann_whitney', name: 'Mann–Whitney U', when: 'Membandingkan distribusi peringkat outcome pada dua kelompok independen.', caution: 'Tidak otomatis merupakan uji median; interpretasi sebagai pergeseran lokasi memerlukan bentuk distribusi yang sebanding.', statLab: 'mann_whitney', goals: ['perbedaan2'], approaches: ['kuantitatif', 'campuran'] },
  { id: 'anova', name: 'ANOVA satu arah', when: 'Membandingkan rerata outcome numerik pada tiga kelompok independen atau lebih.', caution: 'Periksa independensi, residual, dan varians; hasil omnibus tidak menunjukkan pasangan kelompok mana yang berbeda. Welch ANOVA dan post-hoc belum tersedia di StatLab.', statLab: 'anova', goals: ['perbedaan3'], approaches: ['kuantitatif', 'campuran'] },
  { id: 'kruskal_wallis', name: 'Kruskal–Wallis', when: 'Membandingkan distribusi peringkat pada tiga kelompok independen atau lebih.', caution: 'Hasil omnibus tidak menentukan pasangan yang berbeda. Interpretasi sebagai perbedaan median memerlukan bentuk distribusi yang sebanding.', statLab: 'kruskal_wallis', goals: ['perbedaan3'], approaches: ['kuantitatif', 'campuran'] },
  { id: 'paired', name: 'Uji t berpasangan', when: 'Menganalisis selisih dua pengukuran numerik pada subjek/unit yang sama.', caution: 'Periksa distribusi selisih dan pastikan pasangan diidentifikasi dengan ID yang benar.', statLab: 'paired', goals: ['berpasangan'], approaches: ['kuantitatif', 'campuran'] },
  { id: 'wilcoxon', name: 'Wilcoxon signed-rank', when: 'Menganalisis perbedaan berpasangan berbasis peringkat.', caution: 'Pasangan harus benar dan independen satu sama lain; interpretasi lokasi memerlukan asumsi bentuk distribusi selisih yang sesuai.', statLab: 'wilcoxon', goals: ['berpasangan'], approaches: ['kuantitatif', 'campuran'] },
  { id: 'reg1', name: 'Regresi linear sederhana', when: 'Memodelkan outcome numerik dengan satu prediktor.', caution: 'Periksa linearitas, residual, pencilan/influential points, dan tujuan inferensi atau prediksi.', statLab: 'reg1', goals: ['prediksi'], approaches: ['kuantitatif', 'campuran'] },
  { id: 'regk', name: 'Regresi linear berganda', when: 'Memodelkan outcome numerik dengan beberapa prediktor.', caution: 'Periksa multikolinearitas, spesifikasi model, residual, ukuran sampel, serta strategi penanganan confounding.', statLab: 'regk', goals: ['prediksi'], approaches: ['kuantitatif', 'campuran'] },
  { id: 'chi2_independence', name: 'Chi-square independensi', when: 'Menguji asosiasi dua variabel kategorik.', caution: 'Periksa frekuensi harapan dan independensi observasi. Uji ini menilai satu pasangan variabel pada satu waktu; beberapa prediktor kategorik memerlukan analisis terpisah atau model multivariabel. Gunakan pendekatan lain bila tabel terlalu jarang atau desainnya berpasangan/berklaster.', statLab: 'chi2_independence', goals: ['kategori'], approaches: ['kuantitatif', 'campuran'] },
  { id: 'fisher', name: 'Fisher exact (tabel 2×2)', when: 'Menguji asosiasi dua variabel kategorik pada tabel 2×2, khususnya ketika frekuensi harapan kecil.', caution: 'StatLab saat ini membatasi Fisher exact pada tabel 2×2.', statLab: 'fisher', goals: ['kategori'], approaches: ['kuantitatif', 'campuran'] },
  { id: 'thematic', name: 'Analisis tematik', when: 'Mengembangkan tema dari pola makna dalam data wawancara, observasi, atau dokumen.', caution: 'Jelaskan pendekatan coding, proses pengembangan tema, refleksivitas, dan bukti kutipan/observasi yang mendukung interpretasi.', statLab: null, goals: ['tematik'], approaches: ['kualitatif', 'campuran'] },
  { id: 'content', name: 'Analisis isi kualitatif', when: 'Mengategorikan dan menafsirkan isi teks/dokumen secara sistematis.', caution: 'Tetapkan unit analisis, kerangka kategori, aturan coding, dan cara menangani perbedaan interpretasi.', statLab: null, goals: ['tematik'], approaches: ['kualitatif', 'campuran'] },
  { id: 'phenomenological', name: 'Analisis fenomenologis (IPA/Colaizzi/Giorgi)', when: 'Mengungkap struktur esensial dan makna pengalaman hidup partisipan atas suatu fenomena, dengan menahan praanggapan peneliti (bracketing).', caution: 'Sebutkan prosedur yang dipakai (misalnya IPA, Colaizzi, atau Giorgi), cara menahan praanggapan, dan bagaimana setiap tema ditelusuri kembali ke pernyataan partisipan.', statLab: null, goals: ['tematik'], approaches: ['kualitatif', 'campuran'] },
  { id: 'narrative', name: 'Analisis naratif', when: 'Mengkaji struktur cerita, urutan pengalaman, dan cara partisipan membangun makna.', caution: 'Jaga konteks cerita dan jangan memecah narasi menjadi kategori yang menghilangkan urutan atau konteks.', statLab: null, goals: ['tematik'], approaches: ['kualitatif', 'campuran'] },
  { id: 'grounded', name: 'Analisis grounded theory', when: 'Mengembangkan kategori dan penjelasan proses melalui perbandingan konstan dan sampling teoretis.', caution: 'Pengumpulan data, coding, memo analitis, dan pengembangan teori berjalan iteratif.', statLab: null, goals: ['tematik'], approaches: ['kualitatif', 'campuran'] },
];
