/**
 * Refleksi terstruktur per tahap.
 *
 * Tujuan desain:
 * - Mahasiswa memilih opsi yang memiliki penjelasan metodologis, bukan mengisi kotak kosong.
 * - Setiap pertanyaan tetap menyediakan pilihan manual dan status "belum diputuskan".
 * - Jawaban disimpan sebagai data terstruktur pada Block.meta, sedangkan Block.text menjadi
 *   ringkasan yang mudah dibaca dan dapat dirangkai ke draf proposal.
 * - Refleksi lama yang hanya berupa teks tetap dapat dibaca tanpa migrasi paksa.
 */
export interface ReflectionOption {
  id: string;
  label: string;
  description: string;
}

export interface ReflectionQuestion {
  id: string;
  prompt: string;
  help: string;
  type: 'single' | 'multiple';
  options: ReflectionOption[];
  required: boolean;
  proposalSection?: string;
  proposalLabel?: string;
}

export interface RefleksiGuide {
  section: string;
  intro: string;
  questions: ReflectionQuestion[];
}

export interface ReflectionAnswer {
  selected: string[];
  otherText?: string;
  rationale?: string;
}

export interface StructuredReflection {
  version: 1;
  answers: Record<string, ReflectionAnswer>;
  additionalNote?: string;
}

export interface ReflectionProposalFragment {
  stageId: string;
  sectionId: string;
  text: string;
  unresolved: boolean;
}

const option = (id: string, label: string, description: string): ReflectionOption => ({ id, label, description });
const question = (
  id: string,
  prompt: string,
  help: string,
  type: ReflectionQuestion['type'],
  options: ReflectionOption[],
  proposalSection?: string,
  proposalLabel?: string,
): ReflectionQuestion => ({ id, prompt, help, type, options, required: true, proposalSection, proposalLabel });

export const REFLECTION_OTHER_ID = '__other__';
export const REFLECTION_UNDECIDED_ID = '__undecided__';

export const STAGE_REFLEKSI: Record<string, RefleksiGuide> = {
  s1: {
    section: 'Kesiapan Peneliti',
    intro: 'Kenali alasan, bekal, dan dukungan yang Anda perlukan. Jawaban tahap ini menjadi catatan proses, bukan keputusan metodologis final.',
    questions: [
      question('s1_interest', 'Apa yang mendorong Anda ingin melakukan penelitian?', 'Pilih sumber motivasi yang paling sesuai. Anda boleh memilih lebih dari satu.', 'multiple', [
        option('experience', 'Pengalaman atau pengamatan pribadi', 'Ada fenomena yang Anda temui dan ingin dipahami dengan bukti.'),
        option('academic', 'Pertanyaan dari teori atau penelitian terdahulu', 'Ada konsep atau temuan ilmiah yang ingin Anda periksa lebih lanjut.'),
        option('community', 'Kebutuhan masyarakat atau organisasi', 'Hasil penelitian diharapkan membantu memahami persoalan nyata.'),
        option('policy', 'Kebutuhan evaluasi program atau kebijakan', 'Penelitian diarahkan untuk menyediakan informasi bagi pengambilan keputusan.'),
        option('curiosity', 'Rasa ingin tahu atau pengembangan kompetensi', 'Anda ingin membangun pemahaman dan keterampilan penelitian.'),
      ]),
      question('s1_preparation', 'Bekal apa yang sudah Anda miliki saat ini?', 'Pilih hal yang benar-benar sudah tersedia, bukan yang baru direncanakan.', 'multiple', [
        option('topic', 'Gambaran awal topik penelitian', 'Anda sudah mengenali fenomena atau isu yang ingin dipelajari.'),
        option('literature', 'Beberapa referensi awal', 'Anda sudah menemukan artikel, buku, laporan, atau data pendukung.'),
        option('data_access', 'Akses awal ke sumber data atau responden', 'Akses masih perlu diverifikasi sebelum penelitian ditetapkan.'),
        option('methods', 'Pemahaman dasar metode dan statistik', 'Anda mengenali konsep dasar tetapi mungkin masih perlu latihan.'),
        option('support', 'Dukungan pembimbing atau lingkungan akademik', 'Ada pihak yang dapat memberi masukan dan arahan.'),
      ]),
      question('s1_support', 'Bagian apa yang paling perlu Anda perkuat?', 'Pilihan ini membantu mengarahkan pengulangan materi dan bantuan berikutnya.', 'multiple', [
        option('topic_gap', 'Mencari masalah dan celah penelitian', 'Memperjelas alasan penelitian perlu dilakukan.'),
        option('design', 'Memilih pendekatan dan desain', 'Memastikan rancangan dapat menjawab pertanyaan penelitian.'),
        option('sampling', 'Populasi, sampel, dan ukuran sampel', 'Menentukan siapa yang diteliti dan bagaimana memilih unitnya.'),
        option('instrument', 'Instrumen dan kualitas pengukuran', 'Memastikan data yang dikumpulkan benar-benar mewakili konsep.'),
        option('statistics', 'Memilih dan memahami analisis statistik', 'Menghubungkan tujuan, tipe data, rancangan, asumsi, dan metode analisis.'),
        option('writing', 'Menulis dan menyusun argumen ilmiah', 'Menata bukti, kutipan, hasil, dan keterbatasan secara runtut.'),
      ]),
    ],
  },
  s2: {
    section: 'Latar Belakang dan Rumusan Masalah',
    intro: 'Bangun alasan penelitian dari fenomena dan bukti awal. Pilihan di sini akan menjadi butir-butir awal Latar Belakang dan Rumusan Masalah.',
    questions: [
      question('s2_source', 'Dari mana masalah penelitian Anda berasal?', 'Pilih semua sumber yang benar-benar mendasari topik. Sumber masalah bukan pengganti bukti literatur.', 'multiple', [
        option('field', 'Masalah atau kebutuhan di lapangan', 'Ada kondisi nyata yang perlu dijelaskan atau diperbaiki.'),
        option('literature', 'Celah dari penelitian terdahulu', 'Literatur menunjukkan pertanyaan yang belum terjawab atau belum konsisten.'),
        option('theory', 'Perbedaan atau ketegangan penjelasan teori', 'Ada penjelasan konseptual yang perlu dibandingkan atau diuji.'),
        option('data', 'Pola dari data atau laporan statistik', 'Data awal memperlihatkan tren, kesenjangan, atau variasi yang perlu dijelaskan.'),
        option('replication', 'Replikasi pada kelompok atau konteks berbeda', 'Temuan sebelumnya perlu diperiksa pada konteks yang berbeda dengan alasan yang jelas.'),
      ], 'latar', 'Sumber dan konteks masalah'),
      question('s2_gap', 'Apa bentuk celah penelitian yang ingin Anda isi?', 'Celah harus didukung penelusuran pustaka, bukan sekadar pernyataan bahwa topik belum pernah diteliti.', 'single', [
        option('unknown', 'Ada aspek yang belum diketahui', 'Literatur belum menjawab pertanyaan spesifik yang Anda ajukan.'),
        option('inconsistent', 'Temuan terdahulu belum konsisten', 'Hasil penelitian berbeda dan perlu ditelaah kemungkinan penyebabnya.'),
        option('context', 'Konteks atau populasi belum cukup dikaji', 'Temuan yang ada belum tentu berlaku pada kelompok atau lokasi Anda.'),
        option('method', 'Pengukuran atau metode terdahulu memiliki keterbatasan', 'Ada alasan metodologis untuk menggunakan pengukuran atau rancangan yang lebih sesuai.'),
        option('replication', 'Perlu pemeriksaan ulang atas temuan penting', 'Replikasi harus memiliki alasan ilmiah, bukan hanya mengganti lokasi.'),
      ], 'latar', 'Celah penelitian'),
      question('s2_importance', 'Mengapa masalah ini penting diteliti?', 'Pilih pihak atau jenis manfaat yang relevan. Hindari klaim manfaat yang belum didukung.', 'multiple', [
        option('scientific', 'Menambah bukti atau memperjelas teori', 'Manfaat utama bersifat akademik dan memperkuat pemahaman ilmiah.'),
        option('practice', 'Membantu praktik atau layanan', 'Temuan berpotensi membantu pihak pelaksana atau pengguna layanan.'),
        option('policy', 'Mendukung keputusan atau kebijakan', 'Hasil dapat menjadi salah satu masukan, bukan satu-satunya dasar keputusan.'),
        option('community', 'Menjelaskan persoalan kelompok masyarakat', 'Penelitian membantu memahami kondisi kelompok sasaran.'),
      ], 'latar', 'Urgensi dan manfaat awal'),
      question('s2_scope', 'Bagaimana batas awal penelitian Anda?', 'Batasan perlu membuat penelitian dapat dikerjakan dan menjelaskan siapa atau apa yang tidak termasuk.', 'single', [
        option('one_population', 'Satu populasi yang didefinisikan jelas', 'Contoh: mahasiswa aktif semester tertentu pada satu perguruan tinggi.'),
        option('one_location', 'Satu wilayah atau organisasi', 'Contoh: rumah tangga di satu kecamatan atau pegawai satu instansi.'),
        option('one_period', 'Satu periode waktu tertentu', 'Periode rujukan harus dinyatakan secara eksplisit.'),
        option('one_issue', 'Satu aspek khusus dari masalah yang luas', 'Fokus dipersempit agar variabel dan data dapat ditentukan.'),
      ], 'rumusan', 'Batas masalah dan cakupan'),
    ],
  },
  s3: {
    section: 'Pertanyaan, Tujuan, dan Hipotesis',
    intro: 'Pastikan pertanyaan dapat dijawab oleh data. Tidak semua pertanyaan penelitian memerlukan hipotesis statistik.',
    questions: [
      question('s3_question', 'Jenis pertanyaan apa yang paling sesuai dengan tujuan Anda?', 'Pilih berdasarkan hal yang ingin diketahui, bukan berdasarkan uji statistik yang ingin digunakan.', 'single', [
        option('descriptive', 'Deskriptif: menggambarkan kondisi', 'Contoh: bagaimana distribusi tingkat literasi statistik mahasiswa?'),
        option('comparative', 'Komparatif: membandingkan kelompok atau kondisi', 'Contoh: apakah rerata skor berbeda antara dua kelompok?'),
        option('associative', 'Asosiatif: menilai hubungan antarvariabel', 'Contoh: apakah durasi belajar berkaitan dengan nilai?'),
        option('predictive', 'Prediktif: memperkirakan nilai atau kategori hasil', 'Contoh: seberapa baik variabel tertentu memprediksi kelulusan?'),
        option('causal', 'Kausal/evaluatif: menilai dampak intervensi', 'Memerlukan desain dan asumsi yang mendukung identifikasi dampak; hubungan biasa tidak cukup.'),
      ], 'pertanyaan', 'Bentuk pertanyaan penelitian'),
      question('s3_population', 'Siapa atau unit apa yang menjadi sasaran jawaban?', 'Nyatakan unit analisis secara spesifik. Responden, unit observasi, dan unit analisis tidak selalu sama.', 'single', [
        option('individual', 'Individu', 'Contoh: mahasiswa, pasien, pegawai, atau pelaku usaha.'),
        option('household', 'Rumah tangga atau keluarga', 'Perlu menjelaskan siapa yang memberi jawaban dan bagaimana rumah tangga didefinisikan.'),
        option('organization', 'Organisasi, sekolah, atau perusahaan', 'Perlu memastikan apakah data merepresentasikan organisasi atau individu di dalamnya.'),
        option('area', 'Wilayah atau satuan geografis', 'Contoh: desa, kecamatan, kabupaten/kota.'),
        option('document', 'Dokumen, transaksi, atau rekaman digital', 'Perlu batas inklusi, periode, dan aturan pemilihan dokumen/rekaman.'),
      ], 'pertanyaan', 'Unit analisis'),
      question('s3_objective', 'Apa keluaran utama yang ingin dicapai?', 'Tujuan harus menggunakan kata kerja yang sesuai dengan pertanyaan dan desain.', 'single', [
        option('describe', 'Menggambarkan atau mengestimasi kondisi', 'Keluaran berupa distribusi, proporsi, rerata, atau estimasi parameter.'),
        option('compare', 'Membandingkan kelompok atau periode', 'Keluaran berupa estimasi perbedaan beserta ketidakpastiannya.'),
        option('associate', 'Mengukur arah dan kekuatan hubungan', 'Keluaran berupa ukuran asosiasi yang sesuai dengan data.'),
        option('predict', 'Membangun atau mengevaluasi model prediksi', 'Keluaran perlu disertai evaluasi performa dan validasi yang sesuai.'),
        option('evaluate', 'Mengevaluasi program atau intervensi', 'Keluaran berupa estimasi dampak dengan strategi pembanding yang memadai.'),
      ], 'tujuan', 'Tujuan penelitian'),
      question('s3_hypothesis', 'Apakah penelitian ini memerlukan hipotesis?', 'Hipotesis biasanya relevan untuk pertanyaan inferensial tertentu. Pertanyaan deskriptif murni tidak harus memiliki H0 dan H1.', 'single', [
        option('none', 'Tidak, fokus penelitian bersifat deskriptif/eksploratif', 'Tidak perlu memaksakan hipotesis statistik bila pertanyaan tidak menguji perbedaan atau hubungan.'),
        option('directional', 'Ya, hipotesis berarah', 'Arah dugaan harus memiliki dasar teori atau bukti terdahulu yang memadai.'),
        option('nondirectional', 'Ya, hipotesis tidak berarah', 'Menyatakan adanya perbedaan atau hubungan tanpa menetapkan arah sebelumnya.'),
        option('research_only', 'Ada dugaan substantif, tetapi belum siap dirumuskan statistik', 'Perlu memperjelas konstruk, variabel, dan parameter yang akan diuji.'),
      ], 'hipotesis', 'Kebutuhan dan bentuk hipotesis'),
    ],
  },
  s4: {
    section: 'Pendekatan, Desain, dan Variabel',
    intro: 'Pilihan desain menentukan jenis kesimpulan yang dapat dibuat. Jika memilih pendekatan kualitatif atau campuran, materi jalur kuantitatif saat ini belum mencakup seluruh kebutuhan metodologisnya.',
    questions: [
      question('s4_approach', 'Pendekatan penelitian apa yang sedang Anda rencanakan?', 'Pilih berdasarkan pertanyaan dan jenis bukti yang dibutuhkan. Pilihan selain kuantitatif akan ditandai sebagai kebutuhan jalur materi tambahan.', 'single', [
        option('quantitative', 'Kuantitatif', 'Menggunakan pengukuran numerik dan analisis statistik untuk menjawab pertanyaan.'),
        option('qualitative', 'Kualitatif', 'Menggali makna, pengalaman, proses, atau konteks melalui data nonnumerik.'),
        option('mixed', 'Metode campuran', 'Mengintegrasikan data kuantitatif dan kualitatif dalam satu rancangan yang jelas.'),
        option('undecided', 'Belum ditentukan', 'Perlu meninjau kembali tujuan dan jenis bukti yang dibutuhkan.'),
      ], 'desain', 'Pendekatan penelitian'),
      question('s4_design', 'Desain apa yang paling mendekati rencana penelitian Anda?', 'Desain harus sesuai pertanyaan dan kelayakan lapangan. Opsi berikut adalah orientasi awal, bukan pengganti rancangan rinci.', 'single', [
        option('cross_sectional', 'Observasional potong lintang', 'Mengamati unit pada satu periode; urutan waktu dan sebab-akibat biasanya terbatas.'),
        option('longitudinal', 'Observasional longitudinal/kohort', 'Mengikuti unit atau mengamati data pada beberapa waktu; perlu mengantisipasi kehilangan tindak lanjut.'),
        option('case_control', 'Kasus-kontrol', 'Memilih unit berdasarkan status hasil lalu menelusuri paparan; perlu memperhatikan bias seleksi dan ingatan.'),
        option('randomized', 'Eksperimen dengan pengacakan', 'Pengacakan perlakuan dapat memperkuat estimasi dampak bila pelaksanaan dan pembanding memadai.'),
        option('quasi', 'Kuasi-eksperimen', 'Mengevaluasi intervensi tanpa pengacakan penuh; strategi mengatasi perbedaan awal perlu dijelaskan.'),
      ], 'desain', 'Desain penelitian'),
      question('s4_time', 'Kapan pengukuran akan dilakukan?', 'Pertimbangkan urutan waktu, periode rujukan, dan apakah unit diukur lebih dari sekali.', 'single', [
        option('once', 'Satu kali pengukuran', 'Rancangan satu waktu; perubahan individu tidak dapat diamati langsung.'),
        option('repeated', 'Pengukuran berulang pada unit yang sama', 'Analisis harus memperhitungkan ketergantungan pengukuran dalam unit.'),
        option('independent_periods', 'Perbandingan beberapa periode dengan unit berbeda', 'Perlu memastikan definisi populasi dan keterbandingan antarperiode.'),
        option('before_after', 'Sebelum dan sesudah intervensi', 'Tanpa pembanding, perubahan dapat dipengaruhi tren atau kejadian lain.'),
      ], 'desain', 'Waktu dan struktur pengukuran'),
      question('s4_variables', 'Peran variabel apa yang sudah dapat Anda identifikasi?', 'Satu variabel dapat memiliki peran berbeda tergantung pertanyaan dan model analisis.', 'multiple', [
        option('outcome', 'Variabel hasil/terikat', 'Hasil yang ingin digambarkan, dibandingkan, atau diprediksi.'),
        option('predictor', 'Variabel penjelas/prediktor', 'Faktor yang diasosiasikan dengan atau digunakan untuk memprediksi hasil.'),
        option('confounder', 'Variabel perancu potensial', 'Faktor yang dapat berkaitan dengan paparan/prediktor dan hasil.'),
        option('mediator', 'Mediator atau mekanisme perantara', 'Dugaan proses yang menghubungkan prediktor dan hasil; interpretasi memerlukan asumsi khusus.'),
        option('moderator', 'Moderator atau variabel pemodifikasi hubungan', 'Hubungan mungkin berbeda menurut kategori atau nilai variabel lain.'),
      ], 'variabel', 'Peran variabel'),
    ],
  },
  s5: {
    section: 'Populasi, Sampel, Instrumen, dan Etika',
    intro: 'Jangan menentukan jumlah sampel sebelum mendefinisikan populasi, unit, kerangka sampel, tujuan estimasi/analisis, dan desain pemilihan.',
    questions: [
      question('s5_population', 'Siapa populasi sasaran penelitian Anda?', 'Tuliskan batas populasi, unit, lokasi, dan periode. Contoh: seluruh mahasiswa aktif semester 5 di Universitas X pada tahun akademik 2026/2027.', 'single', [
        option('defined', 'Populasi dan batasnya sudah dapat didefinisikan', 'Definisi mencakup unit, wilayah, periode, dan kriteria keanggotaan.'),
        option('partial', 'Populasi baru terdefinisi sebagian', 'Masih perlu memperjelas periode, kriteria, atau unit yang dicakup.'),
        option('not_yet', 'Populasi belum ditentukan', 'Jangan menetapkan metode sampling atau ukuran sampel sebelum sasaran jelas.'),
      ], 'sampel', 'Definisi populasi sasaran'),
      question('s5_frame', 'Bagaimana ketersediaan kerangka sampel atau daftar unit?', 'Kerangka sampel membantu mengetahui unit yang berpeluang terpilih dan cakupan yang mungkin tidak terjangkau.', 'single', [
        option('complete', 'Daftar unit tersedia dan relatif lengkap', 'Perlu memeriksa duplikasi, unit tidak memenuhi syarat, serta kemutakhiran daftar.'),
        option('partial', 'Daftar tersedia tetapi belum lengkap', 'Risiko kesalahan cakupan perlu dianalisis dan dijelaskan.'),
        option('none', 'Tidak tersedia daftar lengkap', 'Pertimbangkan desain nonprobabilitas atau strategi membangun kerangka yang dapat dipertanggungjawabkan.'),
        option('register', 'Menggunakan register atau data administratif', 'Definisi unit, kualitas pencatatan, dan izin akses harus diperiksa.'),
      ], 'sampel', 'Kerangka sampel dan cakupan'),
      question('s5_sampling', 'Teknik pemilihan unit apa yang sedang dipertimbangkan?', 'Teknik probabilitas memungkinkan peluang pemilihan diketahui. Teknik nonprobabilitas tidak otomatis mendukung generalisasi berbasis desain.', 'single', [
        option('simple_random', 'Acak sederhana', 'Setiap unit dalam kerangka memiliki peluang terpilih yang diketahui dan sama.'),
        option('systematic', 'Sistematis', 'Memilih setiap unit ke-k setelah titik awal acak; periksa pola periodik pada daftar.'),
        option('stratified', 'Acak berstrata', 'Membagi populasi menjadi strata dan mengambil sampel dari tiap strata.'),
        option('cluster', 'Klaster/bertahap', 'Memilih kelompok terlebih dahulu; perhitungkan efek desain dan bobot bila diperlukan.'),
        option('purposive', 'Purposif', 'Memilih unit berdasarkan kriteria relevan; generalisasi statistik perlu dibatasi.'),
        option('convenience', 'Kemudahan/insidental', 'Mudah dijangkau tetapi rentan bias seleksi dan tidak otomatis mewakili populasi.'),
        option('quota', 'Kuota', 'Memenuhi jumlah tiap kategori tanpa pemilihan acak; keterwakilan tetap perlu dipertimbangkan.'),
        option('snowball', 'Bola salju', 'Dapat menjangkau populasi sulit diakses, tetapi jaringan rekrutmen dapat membatasi cakupan.'),
        option('census', 'Sensus seluruh unit yang memenuhi syarat', 'Tidak ada pemilihan sampel, tetapi nonrespons dan kesalahan pengukuran tetap mungkin terjadi.'),
      ], 'sampel', 'Teknik pemilihan sampel'),
      question('s5_size', 'Apa dasar penentuan jumlah sampel?', 'Jangan menggunakan satu rumus secara otomatis. Dasar perhitungan harus sesuai tujuan, desain, dan metode analisis.', 'single', [
        option('precision', 'Ketelitian estimasi (margin of error dan tingkat kepercayaan)', 'Umum untuk estimasi rerata atau proporsi; perlu perkiraan variasi dan desain sampling.'),
        option('power', 'Analisis daya untuk pengujian hipotesis', 'Pertimbangkan ukuran efek bermakna, alpha, daya, jumlah kelompok, dan desain.'),
        option('design', 'Perhitungan dengan efek desain/klaster dan nonrespons', 'Penyesuaian diperlukan pada desain kompleks atau ketika nonrespons diperkirakan.'),
        option('census', 'Seluruh populasi yang memenuhi kriteria', 'Tetap dokumentasikan cakupan, unit yang tidak merespons, dan keterbatasan data.'),
        option('availability', 'Keterbatasan sumber daya sebagai batas praktis', 'Batas ini harus dinyatakan; jangan mengklaim sampel cukup tanpa dasar presisi atau daya.'),
      ], 'sampel', 'Dasar ukuran sampel'),
      question('s5_instrument', 'Sumber atau instrumen pengumpulan data apa yang akan digunakan?', 'Pilih cara yang sesuai dengan konstruk dan sumber data; satu penelitian dapat menggunakan lebih dari satu cara.', 'multiple', [
        option('questionnaire', 'Kuesioner terstruktur', 'Perlu kisi-kisi, uji coba, dan evaluasi kualitas butir.'),
        option('interview', 'Wawancara', 'Perlu pedoman, pelatihan pewawancara, dan pencatatan proses.'),
        option('observation', 'Observasi atau pengukuran langsung', 'Perlu definisi operasional dan standar pencatatan antarpetugas.'),
        option('test', 'Tes atau instrumen pengukuran', 'Perlu bukti validitas dan reliabilitas yang sesuai tujuan penggunaan.'),
        option('administrative', 'Data administratif/sekunder', 'Perlu menilai definisi, cakupan, kualitas, izin, dan kesesuaian periode.'),
        option('digital', 'Jejak digital atau data platform', 'Perlu menilai keterwakilan pengguna, akses, persetujuan, dan batas penggunaan data.'),
      ], 'sampel', 'Sumber data dan instrumen'),
      question('s5_ethics', 'Perlindungan etika apa yang perlu disiapkan?', 'Pilih perlindungan yang relevan. Kewajiban etik dan persetujuan etik formal mengikuti jenis penelitian serta kebijakan institusi.', 'multiple', [
        option('consent', 'Persetujuan setelah penjelasan', 'Partisipan memahami tujuan, prosedur, risiko, manfaat, dan hak untuk menolak/berhenti.'),
        option('privacy', 'Pembatasan identitas dan akses data', 'Kumpulkan identitas seperlunya, batasi akses, dan tetapkan masa simpan.'),
        option('risk', 'Penilaian dan pengurangan risiko', 'Pertanyaan atau prosedur sensitif perlu ditinjau agar tidak menimbulkan kerugian yang tidak perlu.'),
        option('permission', 'Izin institusi atau pemilik data', 'Pastikan penggunaan data sesuai perjanjian, izin, dan tujuan pengumpulan.'),
        option('ethics_review', 'Telaah etik institusi', 'Periksa apakah penelitian memerlukan persetujuan komite etik atau prosedur khusus.'),
      ], 'sampel', 'Etika dan perlindungan partisipan'),
    ],
  },
  s6: {
    section: 'Sumber, Pengumpulan, dan Pengolahan Data',
    intro: 'Catat asal data dan perlakuan terhadap data sebelum analisis. Jangan menghapus atau mengisi nilai hanya agar data tampak rapi.',
    questions: [
      question('s6_source', 'Data apa yang akan menjadi sumber analisis?', 'Bedakan data primer, sekunder, administratif, dan data digital. Sumber data memengaruhi cakupan serta keterbatasan.', 'multiple', [
        option('primary', 'Data primer yang dikumpulkan khusus untuk penelitian', 'Peneliti dapat mengendalikan instrumen dan prosedur, tetapi tetap perlu mengelola nonrespons dan kesalahan pengukuran.'),
        option('secondary', 'Data sekunder dari penelitian atau publikasi lain', 'Periksa definisi variabel, populasi, periode, dan izin penggunaan.'),
        option('administrative', 'Data administratif', 'Periksa proses pencatatan, cakupan, perubahan definisi, dan data yang tidak tercatat.'),
        option('digital', 'Data digital atau jejak platform', 'Periksa proses pembentukan data, pengguna yang tidak teramati, dan bias platform.'),
      ], 'sampel', 'Sumber data'),
      question('s6_collection', 'Bagaimana prosedur pengumpulan atau ekstraksi data dilakukan?', 'Tuliskan urutan, periode, petugas/perangkat, serta kontrol mutu yang diperlukan.', 'multiple', [
        option('survey', 'Survei/kuesioner', 'Perlu kontrol duplikasi, konsistensi skip logic, dan tindak lanjut nonrespons.'),
        option('interview', 'Wawancara atau observasi', 'Perlu pelatihan, pedoman seragam, dan catatan lapangan.'),
        option('records', 'Ekstraksi data administratif/dokumen', 'Perlu aturan ekstraksi, definisi unit, dan pencatatan perubahan sumber.'),
        option('api', 'Pengambilan data digital/API', 'Perlu dokumentasi endpoint, waktu ekstraksi, batas akses, dan perubahan skema.'),
      ], 'sampel', 'Prosedur pengumpulan data'),
      question('s6_quality', 'Masalah kualitas data apa yang paling mungkin muncul?', 'Pilih risiko yang perlu diperiksa pada tahap profil data.', 'multiple', [
        option('missing', 'Nilai hilang atau nonrespons', 'Pola dan penyebab missingness perlu ditinjau sebelum menentukan penanganan.'),
        option('duplicate', 'Duplikasi unit atau rekaman', 'Perlu kunci identifikasi dan aturan deduplikasi yang terdokumentasi.'),
        option('outlier', 'Nilai ekstrem atau tidak wajar', 'Telusuri apakah kesalahan, kejadian nyata, atau bagian dari distribusi.'),
        option('coding', 'Kesalahan kode, format, atau satuan', 'Gunakan kamus data dan aturan validasi untuk menjaga konsistensi.'),
        option('coverage', 'Kesalahan cakupan atau seleksi', 'Data yang tersedia mungkin tidak mencakup seluruh populasi sasaran.'),
      ], 'analisis', 'Risiko kualitas data'),
      question('s6_missing', 'Bagaimana pendekatan awal terhadap nilai hilang?', 'Jangan langsung memilih imputasi. Periksa pola, alasan, proporsi, variabel terkait, dan asumsi metode.', 'single', [
        option('investigate', 'Memeriksa pola dan penyebab terlebih dahulu', 'Langkah awal yang tepat sebelum memilih complete-case, imputasi, atau metode lain.'),
        option('complete_case', 'Mempertimbangkan analisis kasus lengkap', 'Dapat mengurangi ukuran sampel dan berisiko bias bila kehilangan data tidak acak.'),
        option('imputation', 'Mempertimbangkan imputasi dengan model yang sesuai', 'Perlu asumsi dan model imputasi yang dapat dipertanggungjawabkan; satu nilai pengganti sederhana tidak selalu tepat.'),
        option('not_decided', 'Belum memutuskan penanganan', 'Tunda keputusan sampai pola dan mekanisme data hilang diperiksa.'),
      ], 'analisis', 'Rencana penanganan nilai hilang'),
      question('s6_cleaning', 'Langkah pengolahan apa yang perlu dicatat dalam jejak audit?', 'Setiap perubahan perlu menyimpan tindakan, alasan, dampak terhadap jumlah/nilai data, dan aturan yang digunakan.', 'multiple', [
        option('codebook', 'Membuat kamus data dan memeriksa rentang nilai', 'Memastikan definisi, label, satuan, dan tipe setiap variabel jelas.'),
        option('duplicate', 'Memeriksa duplikasi dengan kunci yang tepat', 'Jangan menghapus rekaman sebelum memastikan duplikat bukan unit yang sah.'),
        option('outlier', 'Meninjau pencilan berdasarkan konteks', 'Jangan otomatis menghapus pencilan hanya karena jauh dari pusat distribusi.'),
        option('recode', 'Mendokumentasikan pengkodean ulang dan variabel turunan', 'Sertakan rumus, label, kategori, serta alasan perubahan.'),
        option('raw_copy', 'Mempertahankan salinan data mentah', 'Pembersihan dilakukan pada salinan kerja agar proses dapat ditelusuri.'),
      ], 'analisis', 'Rencana pengolahan dan kendali mutu'),
    ],
  },
  s7: {
    section: 'Metode Analisis',
    intro: 'Pilihan analisis harus mengikuti pertanyaan, desain, skala data, struktur pengamatan, dan asumsi. Rekomendasi alat bantu tetap perlu diverifikasi.',
    questions: [
      question('s7_objective', 'Apa tujuan analisis utama Anda?', 'Satu penelitian dapat memiliki beberapa analisis, tetapi setiap analisis harus menjawab pertanyaan yang jelas.', 'single', [
        option('describe', 'Deskripsi atau estimasi parameter', 'Fokus pada ringkasan data atau estimasi populasi dengan ketidakpastian.'),
        option('compare', 'Perbandingan kelompok atau waktu', 'Perlu menentukan kelompok independen/berpasangan dan outcome yang dibandingkan.'),
        option('association', 'Hubungan atau asosiasi', 'Perlu menilai skala variabel, bentuk hubungan, dan kemungkinan perancu.'),
        option('prediction', 'Prediksi hasil', 'Perlu menentukan metrik performa, validasi, dan risiko overfitting.'),
        option('causal', 'Estimasi dampak/kausal', 'Memerlukan desain dan asumsi identifikasi kausal; regresi biasa tidak otomatis menghasilkan efek kausal.'),
      ], 'analisis', 'Tujuan analisis'),
      question('s7_outcome', 'Bagaimana skala variabel hasil utama?', 'Skala outcome adalah petunjuk penting, tetapi bukan satu-satunya dasar pemilihan uji.', 'single', [
        option('continuous', 'Numerik kontinu', 'Contoh: berat, durasi, skor, atau pendapatan.'),
        option('count', 'Hitungan', 'Contoh: jumlah kunjungan atau kejadian; distribusi dan paparan perlu dipertimbangkan.'),
        option('binary', 'Dikotomis', 'Contoh: lulus/tidak lulus; model atau uji harus sesuai outcome biner.'),
        option('categorical', 'Kategorik nominal', 'Contoh: jenis layanan atau program studi.'),
        option('ordinal', 'Ordinal', 'Contoh: tingkat kepuasan atau kategori risiko berurutan.'),
      ], 'analisis', 'Skala outcome'),
      question('s7_structure', 'Bagaimana struktur kelompok atau pengamatan Anda?', 'Pilih struktur yang sesuai. Data berulang atau berkelompok tidak boleh dianggap independen tanpa alasan.', 'single', [
        option('one_group', 'Satu kelompok/satu populasi', 'Fokus dapat berupa estimasi nilai atau proporsi.'),
        option('two_independent', 'Dua kelompok independen', 'Unit pada satu kelompok berbeda dari unit kelompok lainnya.'),
        option('paired', 'Dua pengukuran berpasangan', 'Unit yang sama atau pasangan yang telah dicocokkan diukur dua kali.'),
        option('three_plus', 'Tiga kelompok atau lebih', 'Perlu mempertimbangkan perbandingan keseluruhan dan prosedur lanjutan.'),
        option('clustered', 'Pengamatan berkelompok/berulang', 'Perlu model atau prosedur yang memperhitungkan korelasi dalam kelompok/unit.'),
      ], 'analisis', 'Struktur kelompok dan pengamatan'),
      question('s7_candidate', 'Apa status pilihan metode analisis saat ini?', 'Gunakan menu Pilih Metode Analisis untuk menyaring alternatif, kemudian dokumentasikan asumsi dan alasan keputusan.', 'single', [
        option('navigator', 'Sudah memperoleh kandidat metode analisis', 'Simpan nama metode, jawaban pohon keputusan, alasan, dan pemeriksaan asumsi.'),
        option('supervisor', 'Masih perlu konfirmasi pembimbing/statistisi', 'Catat pilihan sementara dan pertanyaan yang perlu dikonsultasikan.'),
        option('manual', 'Memiliki metode kandidat dari literatur atau rancangan', 'Pastikan metode tersebut menjawab estimand/pertanyaan dan sesuai struktur data.'),
        option('unknown', 'Belum mengetahui metode yang sesuai', 'Jangan menebak uji berdasarkan judul penelitian saja.'),
      ], 'analisis', 'Status pemilihan metode'),
      question('s7_assumptions', 'Asumsi atau diagnostik apa yang perlu Anda periksa?', 'Pilih pemeriksaan yang relevan dengan metode. Tidak semua pemeriksaan berlaku untuk semua uji.', 'multiple', [
        option('independence', 'Independensi atau ketergantungan pengamatan', 'Periksa desain sampling, pasangan, klaster, dan pengukuran berulang.'),
        option('linearity', 'Linearitas dan bentuk hubungan', 'Gunakan grafik dan diagnostik model, bukan hanya satu angka korelasi.'),
        option('residual', 'Distribusi dan pola residual', 'Untuk inferensi model tertentu, periksa residual dan pencilan berpengaruh.'),
        option('variance', 'Kesamaan varians/heteroskedastisitas', 'Pilih pendekatan yang sesuai bila varians antarkelompok atau sepanjang prediksi berbeda.'),
        option('influence', 'Pencilan dan titik berpengaruh', 'Periksa dampak terhadap estimasi; jangan menghapus tanpa alasan.'),
        option('multiplicity', 'Pengujian berganda atau banyak perbandingan', 'Pertimbangkan pengendalian kesalahan pengujian sesuai tujuan analisis.'),
      ], 'analisis', 'Pemeriksaan asumsi dan diagnostik'),
    ],
  },
  s8: {
    section: 'Interpretasi dan Pelaporan Hasil',
    intro: 'Hasil statistik harus dibaca bersama ukuran efek, ketidakpastian, desain, dan konteks substantif. Signifikansi statistik bukan satu-satunya ukuran arti temuan.',
    questions: [
      question('s8_reporting', 'Informasi apa yang akan Anda laporkan bersama hasil utama?', 'Pilih elemen yang sesuai dengan estimasi dan metode analisis Anda.', 'multiple', [
        option('estimate', 'Estimasi atau koefisien utama', 'Laporkan nilai, satuan, dan arah estimasi.'),
        option('ci', 'Selang kepercayaan atau ukuran ketidakpastian', 'Menunjukkan presisi estimasi dan rentang nilai yang masih masuk akal menurut model.'),
        option('effect', 'Ukuran efek', 'Membantu menilai besar temuan, bukan hanya apakah hasil melewati alpha.'),
        option('pvalue', 'Nilai-p dan taraf signifikansi', 'Tafsirkan dengan asumsi uji; jangan menyatakan sebagai peluang H0 benar.'),
        option('sample', 'Jumlah pengamatan dan data yang dianalisis', 'Sertakan n dan, bila relevan, jumlah data hilang/tereksklusi.'),
        option('diagnostics', 'Diagnostik model atau asumsi', 'Laporkan pemeriksaan yang penting bagi keabsahan inferensi.'),
      ], 'interpretasi', 'Elemen pelaporan hasil'),
      question('s8_result', 'Bagaimana Anda akan memperlakukan hasil yang tidak sesuai dugaan?', 'Hasil yang tidak signifikan atau berbeda dari hipotesis tetap perlu dilaporkan secara jujur.', 'single', [
        option('report_all', 'Melaporkan hasil sesuai estimasi dan ketidakpastiannya', 'Tidak menyembunyikan hasil hanya karena tidak mendukung dugaan.'),
        option('review_power', 'Meninjau presisi, daya, dan kualitas data', 'Hasil belum pasti tidak otomatis berarti tidak ada efek.'),
        option('alternative', 'Membahas penjelasan alternatif berbasis bukti', 'Penjelasan harus ditandai sebagai interpretasi, bukan fakta yang sudah diuji.'),
        option('no_claim', 'Menghindari klaim berlebihan', 'Gunakan bahasa sesuai desain dan bukti; jangan menyamakan hubungan dengan sebab-akibat.'),
      ], 'interpretasi', 'Prinsip interpretasi hasil'),
      question('s8_limitations', 'Keterbatasan apa yang paling mungkin memengaruhi kesimpulan?', 'Pilih keterbatasan yang benar-benar relevan dan jelaskan dampaknya pada hasil.', 'multiple', [
        option('sampling', 'Cakupan, seleksi sampel, atau nonrespons', 'Membatasi keterwakilan atau generalisasi hasil.'),
        option('measurement', 'Validitas atau reliabilitas pengukuran', 'Dapat memengaruhi ketepatan pengukuran konstruk.'),
        option('design', 'Desain dan urutan waktu', 'Membatasi klaim kausal atau pemahaman perubahan.'),
        option('confounding', 'Variabel perancu yang belum terukur', 'Dapat menjelaskan sebagian hubungan yang diamati.'),
        option('missing', 'Data hilang atau eksklusi', 'Dapat mengurangi presisi dan menimbulkan bias bila mekanismenya terkait hasil.'),
        option('external', 'Keterbatasan generalisasi ke konteks lain', 'Temuan perlu dibatasi pada populasi, periode, dan situasi yang benar-benar diteliti.'),
      ], 'interpretasi', 'Keterbatasan penelitian'),
    ],
  },
  s9: {
    section: 'Kesimpulan dan Rencana Penulisan',
    intro: 'Tahap akhir membantu Anda merangkai argumen dan menetapkan pekerjaan lanjutan. Draf otomatis tetap perlu disesuaikan dengan pedoman kampus dan arahan pembimbing.',
    questions: [
      question('s9_structure', 'Bagian naskah mana yang sudah memiliki bahan paling kuat?', 'Pilih bagian yang sudah didukung artefak atau referensi, bukan sekadar bagian yang sudah memiliki judul.', 'multiple', [
        option('background', 'Pendahuluan dan rumusan masalah', 'Ada fenomena, bukti, urgensi, serta pertanyaan yang jelas.'),
        option('literature', 'Tinjauan pustaka dan kerangka konseptual', 'Ada sintesis referensi dan hubungan konsep yang logis.'),
        option('method', 'Metode penelitian', 'Desain, populasi, sampling, instrumen, dan analisis mulai terdefinisi.'),
        option('result', 'Hasil dan interpretasi', 'Ada data atau simulasi yang jelas statusnya dan pelaporan yang sesuai.'),
        option('conclusion', 'Kesimpulan dan saran', 'Kesimpulan diarahkan untuk menjawab pertanyaan penelitian.'),
      ]),
      question('s9_revision', 'Apa yang masih perlu diperbaiki sebelum draf dibahas?', 'Gunakan ini sebagai daftar kerja, bukan sebagai penilaian kualitas akhir.', 'multiple', [
        option('evidence', 'Memperkuat bukti dan referensi', 'Lengkapi sumber primer, telaah mutu, dan sintesis penelitian terdahulu.'),
        option('alignment', 'Memeriksa keselarasan pertanyaan–metode–analisis', 'Pastikan setiap pertanyaan memiliki data dan analisis yang tepat.'),
        option('sampling', 'Memperjelas populasi, sampel, dan ukuran sampel', 'Jelaskan kerangka, metode pemilihan, dasar jumlah sampel, dan nonrespons.'),
        option('instrument', 'Menguji atau memperbaiki instrumen', 'Lakukan uji coba dan kumpulkan bukti kualitas pengukuran.'),
        option('writing', 'Memperjelas struktur dan bahasa ilmiah', 'Pisahkan hasil, interpretasi, dan keterbatasan.'),
        option('ethics', 'Memastikan kelayakan etik dan perlindungan data', 'Periksa persetujuan, izin, risiko, dan keamanan penyimpanan.'),
      ]),
      question('s9_next', 'Apa langkah konkret berikutnya?', 'Pilih satu fokus utama agar proses revisi dapat ditindaklanjuti.', 'single', [
        option('meet_supervisor', 'Membahas rancangan dengan pembimbing', 'Siapkan pertanyaan spesifik tentang keputusan yang belum pasti.'),
        option('literature', 'Melakukan penelusuran dan sintesis literatur', 'Gunakan kata kunci, kriteria inklusi, dan catatan sintesis.'),
        option('data_access', 'Memastikan akses dan izin data', 'Periksa izin, kerangka sampel, dan kelayakan pengumpulan.'),
        option('pilot', 'Melakukan uji coba instrumen/prosedur', 'Gunakan hasil uji coba untuk memperbaiki instrumen dan alur kerja.'),
        option('analysis', 'Memvalidasi rencana analisis', 'Tinjau tipe data, struktur, asumsi, dan estimasi yang akan dilaporkan.'),
        option('revise', 'Merevisi draf proposal', 'Perbaiki bagian yang paling lemah berdasarkan bukti dan masukan.'),
      ]),
    ],
  },
};

/** Id blok artefak tempat refleksi tahap disimpan. */
export const refleksiBlockId = (stageId: string) => `refleksi:${stageId}`;

/** Validasi ringan untuk membaca metadata refleksi baru tanpa mengganggu blok legacy. */
export function readStructuredReflection(meta?: Record<string, unknown>): StructuredReflection | null {
  const raw = meta?.reflectionV1;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const candidate = raw as Record<string, unknown>;
  if (candidate.version !== 1 || !candidate.answers || typeof candidate.answers !== 'object' || Array.isArray(candidate.answers)) return null;
  const answers: Record<string, ReflectionAnswer> = {};
  for (const [id, value] of Object.entries(candidate.answers as Record<string, unknown>)) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
    const item = value as Record<string, unknown>;
    answers[id] = {
      selected: Array.isArray(item.selected) ? item.selected.filter((x): x is string => typeof x === 'string') : [],
      otherText: typeof item.otherText === 'string' ? item.otherText : '',
      rationale: typeof item.rationale === 'string' ? item.rationale : '',
    };
  }
  return {
    version: 1,
    answers,
    additionalNote: typeof candidate.additionalNote === 'string' ? candidate.additionalNote : '',
  };
}

function answerLabels(q: ReflectionQuestion, answer: ReflectionAnswer): string[] {
  return answer.selected.map((id) => {
    if (id === REFLECTION_OTHER_ID) return answer.otherText?.trim() ? `Pilihan manual: ${answer.otherText.trim()}` : 'Pilihan manual belum dijelaskan';
    if (id === REFLECTION_UNDECIDED_ID) return 'Belum diputuskan; perlu ditelaah atau dikonsultasikan';
    return q.options.find((item) => item.id === id)?.label ?? id;
  });
}

/** Ringkasan yang dapat dibaca pengguna dan kompatibel dengan pembaca proposal lama berbasis Block.text. */
export function buildReflectionSummary(stageId: string, data: StructuredReflection): string {
  const guide = STAGE_REFLEKSI[stageId];
  if (!guide) return data.additionalNote?.trim() ?? '';
  const lines = [`## ${guide.section}`, ''];
  for (const q of guide.questions) {
    const answer = data.answers[q.id];
    if (!answer?.selected.length) continue;
    lines.push(`**${q.prompt}**`);
    lines.push(`- ${answerLabels(q, answer).join('; ')}`);
    if (answer.rationale?.trim()) lines.push(`- Alasan/konteks: ${answer.rationale.trim()}`);
    lines.push('');
  }
  if (data.additionalNote?.trim()) {
    lines.push('**Catatan tambahan**');
    lines.push(data.additionalNote.trim());
    lines.push('');
  }
  return lines.join('\n').trim();
}

/**
 * Mengubah jawaban pilihan menjadi poin untuk bagian proposal terkait.
 * Pilihan "belum diputuskan" tetap ditampilkan sebagai pekerjaan yang belum selesai,
 * bukan disajikan seolah-olah keputusan metodologis final.
 */
export function reflectionProposalFragments(stageId: string, data: StructuredReflection): ReflectionProposalFragment[] {
  const guide = STAGE_REFLEKSI[stageId];
  if (!guide) return [];
  const fragments: ReflectionProposalFragment[] = [];
  for (const q of guide.questions) {
    if (!q.proposalSection) continue;
    const answer = data.answers[q.id];
    if (!answer?.selected.length) continue;
    const labels = answerLabels(q, answer);
    const text = [
      `- **${q.proposalLabel ?? q.prompt}**: ${labels.join('; ')}.`,
      answer.rationale?.trim() ? `  Alasan/konteks: ${answer.rationale.trim()}` : '',
    ].filter(Boolean).join('\n');
    fragments.push({
      stageId,
      sectionId: q.proposalSection,
      text,
      unresolved: answer.selected.includes(REFLECTION_UNDECIDED_ID),
    });
  }
  return fragments;
}
