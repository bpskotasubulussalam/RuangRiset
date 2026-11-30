import { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Lightbulb, Sparkles } from 'lucide-react';

type WritingExample = {
  id: string;
  discipline: string;
  title: string;
  sample: string;
  note: string;
};

type WritingSupport = {
  intro: string;
  examples: WritingExample[];
};

const SUPPORT: Record<string, WritingSupport> = {
  'a-m2-deliverable': {
    intro: 'Pilih bidang yang paling dekat dengan jurusan atau minat Anda. Contoh di bawah bersifat ilustratif, bukan temuan penelitian nyata. Perhatikan alur berpikirnya, lalu sesuaikan fenomena, kelompok, lokasi, dan bukti awal dengan kondisi yang benar-benar dapat Anda periksa.',
    examples: [
      {
        id: 'education', discipline: 'Pendidikan', title: 'Penggunaan platform belajar dan ketepatan pengumpulan tugas',
        sample: 'Platform pembelajaran digital telah digunakan untuk membagikan materi dan tugas kuliah. Namun, dalam pengamatan awal pada program studi yang akan diteliti, ketepatan waktu pengumpulan tugas mahasiswa terlihat bervariasi. Belum diketahui apakah keteraturan mengakses platform pembelajaran berkaitan dengan ketepatan pengumpulan tugas mahasiswa semester tertentu. Informasi ini penting untuk membantu dosen mengevaluasi dukungan pembelajaran digital tanpa langsung menganggap platform sebagai penyebab keterlambatan.',
        note: 'Tentukan platform, program studi, semester, dan ukuran keteraturan akses. Untuk studi korelasional, gunakan istilah “berkaitan” atau “berhubungan”, bukan “menyebabkan”.',
      },
      {
        id: 'health', discipline: 'Kesehatan', title: 'Kebiasaan tidur dan kelelahan mahasiswa',
        sample: 'Mahasiswa pada program kesehatan perlu mengikuti kegiatan perkuliahan dan praktik yang dapat memiliki jadwal berbeda. Durasi tidur yang cukup diharapkan mendukung kondisi tubuh saat beraktivitas, tetapi pola tidur mahasiswa dapat bervariasi. Belum diketahui bagaimana hubungan durasi tidur dengan tingkat kelelahan yang dilaporkan mahasiswa pada periode praktik tertentu. Penelitian ini penting sebagai bahan memahami kebutuhan dukungan kesehatan dan pengaturan aktivitas mahasiswa.',
        note: 'Tentukan definisi durasi tidur, instrumen pengukuran kelelahan, periode pengamatan, dan populasi. Jangan menyimpulkan diagnosis klinis dari kuesioner umum.',
      },
      {
        id: 'economics', discipline: 'Ekonomi / Manajemen', title: 'Pencatatan transaksi digital pada UMKM',
        sample: 'Pembayaran digital dapat memudahkan transaksi pada usaha mikro, kecil, dan menengah. Namun, penggunaan pembayaran digital belum tentu diikuti pencatatan keuangan yang teratur. Belum diketahui bagaimana keteraturan pencatatan transaksi berbeda menurut intensitas penggunaan pembayaran digital pada UMKM di wilayah yang diteliti. Informasi ini penting untuk merancang pendampingan pencatatan keuangan yang sesuai dengan kebutuhan pelaku usaha.',
        note: 'Tentukan jenis usaha, wilayah, periode, serta indikator pencatatan keuangan. Jangan menganggap pembayaran digital otomatis meningkatkan kinerja usaha.',
      },
      {
        id: 'informatics', discipline: 'Teknik / Informatika', title: 'Kemudahan penggunaan aplikasi layanan',
        sample: 'Aplikasi layanan akademik dirancang agar mahasiswa dapat menyelesaikan urusan administrasi secara mandiri. Akan tetapi, keberadaan fitur belum menjamin setiap pengguna dapat menyelesaikan tugas dengan mudah. Belum diketahui bagian antarmuka mana yang paling sering menimbulkan kesulitan ketika mahasiswa menyelesaikan tugas tertentu. Penelitian ini penting untuk menentukan prioritas perbaikan berdasarkan pengalaman pengguna, bukan hanya berdasarkan asumsi pengembang.',
        note: 'Tentukan tugas yang diuji, karakteristik pengguna, indikator keberhasilan tugas, waktu penyelesaian, dan jenis kesalahan. Bedakan pengujian kegunaan dari pengujian keamanan atau kinerja teknis.',
      },
      {
        id: 'social', discipline: 'Sosial / Komunikasi', title: 'Paparan informasi media sosial dan kepercayaan informasi',
        sample: 'Media sosial menjadi salah satu saluran masyarakat memperoleh informasi mengenai isu publik. Namun, banyaknya paparan informasi tidak selalu menunjukkan bahwa seseorang menilai informasi tersebut dapat dipercaya. Belum diketahui bagaimana pola paparan informasi dari media sosial berkaitan dengan tingkat kepercayaan informasi pada kelompok pengguna tertentu. Penelitian ini penting untuk memahami kebutuhan literasi informasi pada kelompok tersebut.',
        note: 'Definisikan jenis paparan, sumber informasi, dan ukuran kepercayaan. Hindari menyimpulkan pengaruh sebab-akibat dari survei potong lintang.',
      },
      {
        id: 'public', discipline: 'Administrasi Publik / Hukum', title: 'Prosedur layanan dan pengalaman pengguna',
        sample: 'Layanan administrasi publik diharapkan mudah diakses, memiliki prosedur yang jelas, dan memberikan kepastian waktu. Dalam praktiknya, pengguna dapat memiliki pengalaman berbeda ketika mengikuti prosedur yang sama. Belum diketahui aspek prosedur mana yang paling sering dipersepsikan menyulitkan oleh pengguna layanan pada unit yang diteliti. Informasi ini penting sebagai bahan evaluasi proses layanan, tanpa terlebih dahulu menyimpulkan adanya pelanggaran atau kelalaian petugas.',
        note: 'Pilih satu jenis layanan dan satu unit analisis. Bedakan penilaian pengalaman pengguna dari kesimpulan hukum yang memerlukan dasar dan pemeriksaan tersendiri.',
      },
      {
        id: 'agriculture', discipline: 'Pertanian / Lingkungan', title: 'Praktik irigasi dan produktivitas lahan',
        sample: 'Pengelolaan air merupakan salah satu aspek penting dalam kegiatan budidaya tanaman. Petani pada wilayah yang berbeda dapat menerapkan jadwal dan cara pengairan yang beragam. Belum diketahui bagaimana produktivitas lahan bervariasi menurut praktik pengairan yang digunakan pada musim tanam tertentu. Penelitian ini penting untuk menyediakan informasi awal bagi evaluasi praktik pengelolaan air yang sesuai dengan kondisi setempat.',
        note: 'Tentukan komoditas, musim tanam, satuan produktivitas, dan cara mengukur praktik irigasi. Pertimbangkan juga jenis tanah, luas lahan, dan faktor lain yang dapat memengaruhi hasil.',
      },
    ],
  },
  'a-m3-deliverable': {
    intro: 'Contoh berikut menunjukkan hubungan antara pertanyaan, tujuan, dan hipotesis. Hipotesis statistik tidak selalu diperlukan; penelitian deskriptif atau eksploratif dapat memiliki pertanyaan dan tujuan tanpa H0/H1.',
    examples: [
      { id: 'education', discipline: 'Pendidikan', title: 'Hubungan umpan balik dan capaian belajar', sample: 'Pertanyaan: Apakah terdapat hubungan antara frekuensi umpan balik formatif dan skor evaluasi akhir mahasiswa pada mata kuliah X?\nTujuan: Menganalisis hubungan antara frekuensi umpan balik formatif dan skor evaluasi akhir mahasiswa.\nH0: Tidak terdapat hubungan antara kedua variabel pada populasi yang diteliti.\nH1: Terdapat hubungan antara kedua variabel pada populasi yang diteliti.', note: 'Rumusan hubungan tidak membuktikan sebab-akibat. Pastikan skor dan frekuensi umpan balik didefinisikan serta diukur secara konsisten.' },
      { id: 'business', discipline: 'Ekonomi / Manajemen', title: 'Perbedaan kepuasan antarjenis layanan', sample: 'Pertanyaan: Apakah terdapat perbedaan tingkat kepuasan pelanggan antara pengguna layanan tatap muka dan layanan digital pada organisasi X?\nTujuan: Membandingkan tingkat kepuasan pelanggan pada dua kelompok pengguna tersebut.\nH0: Distribusi/parameter kepuasan pada kedua kelompok tidak berbeda sesuai ukuran yang ditetapkan.\nH1: Terdapat perbedaan distribusi/parameter kepuasan pada kedua kelompok.', note: 'Pilih parameter dan uji setelah melihat skala data, desain kelompok, serta asumsi. Jangan menuliskan hipotesis arah bila tidak didukung teori.' },
      { id: 'social', discipline: 'Sosial / Administrasi Publik', title: 'Gambaran pengalaman pengguna layanan', sample: 'Pertanyaan: Bagaimana penilaian pengguna terhadap kejelasan informasi, kemudahan prosedur, dan kepastian waktu layanan X?\nTujuan: Mendeskripsikan penilaian pengguna pada ketiga aspek tersebut.\nHipotesis statistik: Tidak wajib untuk tujuan deskriptif ini.', note: 'Pertanyaan deskriptif tidak harus dipaksakan menjadi hipotesis hubungan atau perbedaan.' },
    ],
  },
  'a-m4-deliverable': {
    intro: 'Desain harus menjelaskan bagaimana pertanyaan akan dijawab. Contoh menekankan unit yang diteliti, waktu pengukuran, pembanding, dan batas kesimpulan.',
    examples: [
      { id: 'education', discipline: 'Pendidikan', title: 'Pembelajaran dua kelas tanpa pengacakan', sample: 'Rancangan: kuasi-eksperimen dengan kelompok pembanding non-ekuivalen. Partisipan: dua kelas yang sudah terbentuk. Pengukuran: skor sebelum dan sesudah pembelajaran. Pembanding: kelas yang mengikuti pembelajaran biasa. Batasan: karena penempatan kelas tidak diacak, perbedaan awal antarkelas dapat memengaruhi hasil.', note: 'Tuliskan bagaimana kesetaraan awal dinilai dan faktor lain yang mungkin menjelaskan perbedaan hasil.' },
      { id: 'health', discipline: 'Kesehatan', title: 'Durasi tidur dan kelelahan pada satu periode', sample: 'Rancangan: observasional potong lintang. Partisipan: mahasiswa pada populasi yang ditentukan. Pengukuran: durasi tidur dan skor kelelahan pada periode yang sama. Pembanding: analisis hubungan atau perbandingan menurut kategori yang ditetapkan sebelumnya. Batasan: urutan waktu dan sebab-akibat tidak dapat dipastikan dari pengukuran satu periode.', note: 'Pertimbangkan perancu seperti jadwal praktik, beban aktivitas, dan kondisi lain yang relevan.' },
      { id: 'informatics', discipline: 'Teknik / Informatika', title: 'Uji kegunaan aplikasi berbasis tugas', sample: 'Rancangan: evaluasi kegunaan dengan skenario tugas. Partisipan: pengguna sasaran aplikasi. Pengukuran: keberhasilan tugas, waktu penyelesaian, kesalahan, dan umpan balik pengguna. Pembanding: versi aplikasi atau alur tugas yang ditentukan. Batasan: hasil pada sampel dan tugas uji tidak otomatis mewakili seluruh konteks penggunaan.', note: 'Jelaskan kriteria keberhasilan, perangkat, skenario, dan prosedur pengujian yang sama untuk setiap partisipan.' },
    ],
  },
  'a-m5-deliverable': {
    intro: 'Definisi operasional menjawab: variabel apa yang diamati, bagaimana mengukurnya, satuan/kategorinya, dan skala datanya. Jangan menentukan uji statistik hanya dari nama variabel.',
    examples: [
      { id: 'education', discipline: 'Pendidikan', title: 'Frekuensi umpan balik dan skor evaluasi', sample: 'X — Frekuensi umpan balik: jumlah umpan balik formatif yang diterima mahasiswa selama empat minggu; satuan: kali; skala: rasio.\nY — Skor evaluasi akhir: jumlah skor jawaban benar pada tes yang telah ditetapkan; satuan: poin; skala perlakuan analisis perlu mengikuti karakteristik instrumen dan aturan penskoran.\nUnit analisis: mahasiswa.', note: 'Pastikan periode pengamatan sama dan skor memiliki aturan penskoran yang jelas.' },
      { id: 'management', discipline: 'Ekonomi / Manajemen', title: 'Penggunaan pembayaran digital dan pencatatan', sample: 'X — Intensitas penggunaan pembayaran digital: jumlah transaksi digital dalam satu bulan; satuan: transaksi; skala: rasio.\nY — Keteraturan pencatatan: frekuensi pencatatan transaksi dibanding hari operasional dalam periode yang sama; definisikan aturan kategorinya sebelum pengumpulan data.\nUnit analisis: UMKM.', note: 'Pisahkan ukuran frekuensi dari penilaian subjektif. Jelaskan sumber pencatatan dan cara memeriksa kelengkapannya.' },
      { id: 'social', discipline: 'Sosial / Komunikasi', title: 'Kepercayaan terhadap informasi', sample: 'Konstruk — Kepercayaan informasi: skor dari beberapa butir yang mengukur penilaian responden terhadap akurasi, keterlacakan sumber, dan konsistensi informasi.\nUnit pengukuran awal: butir Likert individual yang bersifat ordinal. Skor gabungan memerlukan alasan pembentukan, pemeriksaan kualitas butir, dan pertimbangan analisis yang sesuai.', note: 'Jangan otomatis menyebut satu butir Likert sebagai data interval. Jelaskan apakah skor dianalisis per butir atau sebagai skor komposit.' },
    ],
  },
  'a-m7-deliverable': {
    intro: 'Instrumen harus diturunkan dari definisi variabel dan indikator. Contoh butir hanya draf awal; kualitasnya tetap harus ditelaah dan diuji pada konteks penggunaannya.',
    examples: [
      { id: 'education', discipline: 'Pendidikan', title: 'Kuesioner pengalaman menerima umpan balik', sample: 'Variabel: pengalaman menerima umpan balik.\nIndikator: kejelasan, ketepatan waktu, dan kegunaan umpan balik.\nContoh butir draf: “Umpan balik yang saya terima menjelaskan bagian jawaban yang perlu diperbaiki.”\nSkala respons: sangat tidak setuju sampai sangat setuju.\nRencana mutu: telaah kesesuaian isi oleh ahli, wawancara kognitif/uji coba, analisis butir, dan estimasi konsistensi internal bila skor komposit memang dibentuk.', note: 'Satu butir tidak otomatis mewakili seluruh konstruk. Pastikan bahasa mudah dipahami oleh responden sasaran.' },
      { id: 'public', discipline: 'Administrasi Publik', title: 'Survei pengalaman layanan', sample: 'Variabel: pengalaman pengguna layanan.\nIndikator: kejelasan persyaratan, kemudahan prosedur, kepastian waktu, dan akses informasi.\nContoh butir draf: “Persyaratan layanan dijelaskan dengan cara yang mudah saya pahami.”\nTambahan: pertanyaan terbuka tentang hambatan yang dialami.\nRencana mutu: pemetaan butir terhadap indikator, telaah ahli, uji keterbacaan, uji coba pada pengguna yang serupa, dan revisi instrumen.', note: 'Jangan meminta data identitas yang tidak diperlukan. Persetujuan partisipan dan kerahasiaan harus dijelaskan.' },
      { id: 'informatics', discipline: 'Teknik / Informatika', title: 'Panduan uji kegunaan aplikasi', sample: 'Tujuan: mengamati apakah pengguna dapat menyelesaikan tugas utama pada aplikasi.\nTugas uji: masuk ke akun uji, mencari menu tertentu, lalu menyimpan satu perubahan.\nCatat: keberhasilan tugas, waktu, kesalahan, kebutuhan bantuan, serta komentar pengguna.\nRencana mutu: skenario dan instruksi dibuat konsisten, perangkat dicatat, dan uji coba dilakukan sebelum pengumpulan data utama.', note: 'Jangan menyamakan keberhasilan menyelesaikan tugas dengan keamanan atau keandalan sistem secara keseluruhan.' },
    ],
  },
  'a-m13-deliverable': {
    intro: 'Untuk bagian hasil, contoh harus didasarkan pada data yang benar-benar dianalisis. Gunakan kerangka berikut; jangan mengisi angka atau nilai signifikansi yang belum dihasilkan dari analisis.',
    examples: [
      { id: 'descriptive', discipline: 'Deskriptif', title: 'Melaporkan ringkasan satu kelompok', sample: 'Dari [n] unit analisis yang memenuhi kriteria, [ukuran pemusatan] variabel [nama variabel] sebesar [nilai dan satuan], dengan [ukuran sebaran] sebesar [nilai]. Nilai tersebut menggambarkan [deskripsi pola yang benar-benar terlihat]. Hasil ini terbatas pada [populasi/periode/data] yang dianalisis.', note: 'Pilih mean dan simpangan baku atau median dan rentang antarkuartil sesuai bentuk distribusi dan karakteristik data.' },
      { id: 'comparison', discipline: 'Perbandingan', title: 'Melaporkan perbedaan dua kelompok', sample: 'Kelompok A memiliki [ringkasan statistik] sebesar [nilai], sedangkan kelompok B sebesar [nilai]. Estimasi perbedaan sebesar [nilai] dengan interval kepercayaan [batas bawah, batas atas]. [Laporkan hasil uji dan ukuran efek bila relevan.] Temuan ini menunjukkan [interpretasi yang sepadan dengan desain], bukan otomatis membuktikan sebab-akibat.', note: 'Isi hanya setelah analisis. Sebutkan ukuran efek, interval kepercayaan, dan nilai-p sesuai kebutuhan; jangan hanya menulis “signifikan”.' },
      { id: 'qualitative', discipline: 'Kualitatif / Tematik', title: 'Melaporkan tema dari data kualitatif', sample: 'Analisis menghasilkan tema [nama tema] yang menggambarkan [makna ringkas]. Tema ini didukung oleh [jumlah/konteks kutipan yang relevan] dan memperlihatkan [pola atau variasi pengalaman]. Interpretasi perlu mempertimbangkan konteks partisipan dan proses analisis; kutipan dipilih tanpa membuka identitas partisipan.', note: 'Kurikulum utama aplikasi ini lebih berorientasi kuantitatif. Untuk penelitian kualitatif, lengkapi prosedur pengodean, refleksivitas, dan strategi kredibilitas sesuai rancangan.' },
    ],
  },
  'a-m14-deliverable': {
    intro: 'Gunakan kerangka untuk merangkai bahan, bukan mengisi bab dengan paragraf yang belum didukung. Tandai bagian yang belum memiliki sumber atau bukti.',
    examples: [
      { id: 'outline', discipline: 'Kerangka BAB I–V', title: 'Susunan awal naskah penelitian', sample: 'BAB I PENDAHULUAN\n1.1 Latar belakang dan bukti awal\n1.2 Identifikasi/batasan masalah\n1.3 Rumusan dan pertanyaan penelitian\n1.4 Tujuan dan manfaat\n\nBAB II TINJAUAN PUSTAKA\n2.1 Konsep dan teori\n2.2 Penelitian terdahulu dan celah penelitian\n2.3 Kerangka konseptual dan hipotesis (bila relevan)\n\nBAB III METODE PENELITIAN\n3.1 Desain dan lokasi/periode\n3.2 Populasi, sampel/unit analisis\n3.3 Variabel dan definisi operasional\n3.4 Instrumen, prosedur, etika, dan rencana analisis\n\nBAB IV HASIL DAN PEMBAHASAN\n4.1 Karakteristik data/partisipan\n4.2 Hasil sesuai pertanyaan penelitian\n4.3 Pembahasan, batasan, dan keterkaitan dengan studi terdahulu\n\nBAB V PENUTUP\n5.1 Kesimpulan yang menjawab pertanyaan\n5.2 Implikasi dan saran yang sepadan dengan bukti', note: 'Struktur akhir harus mengikuti pedoman institusi dan jenis penelitian. Jangan menulis hasil atau kesimpulan sebelum data tersedia.' },
    ],
  },
};

const GENERIC_FRAME = 'Konteks penelitian: [siapa/apa dan di mana].\nHal yang diamati: [fenomena atau kondisi].\nHal yang perlu diketahui: [pertanyaan yang belum terjawab].\nAlasan penting: [manfaat informasi atau keputusan yang dapat dibantu].';

export function WritingAssist({ activityId, hasDraft, onUseExample }: { activityId: string; hasDraft: boolean; onUseExample: (text: string) => void }) {
  const support = SUPPORT[activityId];
  const [open, setOpen] = useState(!hasDraft);
  const [selectedId, setSelectedId] = useState(support?.examples[0]?.id ?? '');
  const selected = support?.examples.find((example) => example.id === selectedId) ?? support?.examples[0];

  return (
    <section className="mt-4 overflow-hidden rounded-xl border border-brand-200 bg-brand-50/40 dark:border-brand-800 dark:bg-brand-900/10">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex min-h-12 w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition hover:bg-brand-50 dark:hover:bg-brand-900/20"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-brand-700 shadow-sm dark:bg-surface2 dark:text-brand-300"><Lightbulb size={16} /></span>
          <span className="min-w-0">
            <span className="block text-xs font-bold text-ink">Butuh inspirasi untuk mengisi?</span>
            <span className="mt-0.5 block text-[0.68rem] leading-snug text-muted">Lihat contoh penelitian dan cara menyusun jawaban</span>
          </span>
        </span>
        {open ? <ChevronUp size={16} className="shrink-0 text-muted" /> : <ChevronDown size={16} className="shrink-0 text-muted" />}
      </button>

      {open && (
        <div className="border-t border-brand-200/70 px-3.5 pb-3.5 pt-3 dark:border-brand-800/70">
          <p className="text-xs leading-relaxed text-muted">{support?.intro ?? 'Gunakan kerangka sederhana berikut sebagai titik awal. Isi bagian dalam tanda kurung dengan konteks penelitian Anda sendiri.'}</p>
          {selected && (
            <>
              <label className="mt-3 block">
                <span className="mb-1 block text-[0.68rem] font-bold text-muted">Pilih contoh berdasarkan bidang</span>
                <select
                  value={selected.id}
                  onChange={(event) => setSelectedId(event.target.value)}
                  className="min-h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/15"
                >
                  {support?.examples.map((example) => <option key={example.id} value={example.id}>{example.discipline} — {example.title}</option>)}
                </select>
              </label>
              <article className="mt-3 rounded-xl border border-line bg-surface p-3">
                <div className="flex items-center gap-2 text-[0.65rem] font-extrabold uppercase tracking-wide text-brand-700 dark:text-brand-300"><BookOpen size={13} /> Contoh ilustratif · {selected.discipline}</div>
                <h4 className="mt-1 text-sm font-bold leading-snug">{selected.title}</h4>
                <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-ink/90">{selected.sample}</p>
                <div className="mt-3 rounded-lg bg-surface2/70 px-3 py-2">
                  <p className="text-[0.65rem] font-bold text-muted">Hal yang perlu Anda sesuaikan</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{selected.note}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onUseExample(selected.sample)}
                  className="mt-3 inline-flex min-h-9 items-center gap-2 rounded-lg border border-brand-300 bg-brand-50 px-3 text-xs font-bold text-brand-800 transition hover:bg-brand-100 dark:border-brand-700 dark:bg-brand-900/30 dark:text-brand-200 dark:hover:bg-brand-900/50"
                >
                  <Sparkles size={13} /> Gunakan sebagai draf awal
                </button>
              </article>
            </>
          )}
          {!selected && (
            <div className="mt-3 rounded-xl border border-line bg-surface p-3">
              <p className="text-xs font-semibold text-ink">Kerangka jawaban sederhana</p>
              <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-muted">{GENERIC_FRAME}</p>
              <button type="button" onClick={() => onUseExample(GENERIC_FRAME)} className="mt-3 inline-flex min-h-9 items-center gap-2 rounded-lg border border-brand-300 bg-brand-50 px-3 text-xs font-bold text-brand-800 dark:border-brand-700 dark:bg-brand-900/30 dark:text-brand-200">
                <Sparkles size={13} /> Gunakan kerangka ini
              </button>
            </div>
          )}
          <p className="mt-2 text-[0.65rem] leading-relaxed text-muted">Gunakan contoh untuk memahami bentuk jawaban, bukan untuk disalin mentah. Pastikan isi akhir sesuai data, konteks, dan bidang penelitian Anda.</p>
        </div>
      )}
    </section>
  );
}
