import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, ArrowUpRight, BookOpen, BrainCircuit, BriefcaseBusiness,
  CheckCircle2, ClipboardCheck, Database, ExternalLink, FileCheck2,
  GraduationCap, HeartPulse, Info, Landmark, Lightbulb, Link2,
  Microscope, Scale, MonitorCog, ShieldCheck, Signpost, Sprout, Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button, Card, Chip, PageHeader } from '@/components/ui';
import { SAMPLE_DATASETS } from '@/features/datalab/sampleDatasets';

const STEPS = [
  {
    number: '01',
    title: 'Rancang penelitian',
    icon: Microscope,
    start: 'Anda baru memiliki topik, masalah, atau gagasan penelitian.',
    task: 'Rumuskan masalah, pertanyaan dan tujuan. Tetapkan pendekatan/desain, unit analisis, populasi atau sumber data, strategi sampel/informan, instrumen, rencana analisis, serta pertimbangan etik.',
    output: 'Draf rancangan yang menjelaskan apa yang diteliti, pada unit siapa/apa, bukti apa yang dibutuhkan, dan bagaimana bukti dikumpulkan.',
    link: '/riset',
    action: 'Mulai merancang penelitian',
    next: 'Pastikan pertanyaan, variabel/konsep, desain, dan rencana analisis saling terhubung.',
  },
  {
    number: '02',
    title: 'Cek konsistensi rancangan',
    icon: Link2,
    start: 'Anda sudah memiliki beberapa bagian rancangan atau draf proposal.',
    task: 'Periksa keterkaitan masalah, pertanyaan, tujuan, hipotesis bila relevan, definisi operasional, sumber data, teknik sampling, dan metode. Pastikan unit analisis dan struktur pengamatan dijelaskan.',
    output: 'Peta hubungan antarbagian dan daftar ketidaksesuaian yang perlu diperbaiki sebelum pengumpulan atau analisis data.',
    link: '/workspace?tab=keselarasan',
    action: 'Periksa konsistensi rancangan',
    next: 'Rencana analisis sebaiknya ditetapkan sebelum melihat hasil utama, bukan dipilih hanya karena menghasilkan nilai-p kecil.',
  },
  {
    number: '03',
    title: 'Tentukan metode analisis',
    icon: Signpost,
    start: 'Tujuan dan rancangan penelitian sudah cukup jelas, tetapi metode analisis masih perlu dipastikan.',
    task: 'Pilih berdasarkan pertanyaan, outcome/prediktor, skala pengukuran, jumlah kelompok, hubungan antar-pengamatan (independen atau berpasangan), dan desain sampel. Baca alasan, asumsi, keterbatasan, serta status ketersediaan metode di StatLab.',
    output: 'Rencana analisis yang disertai justifikasi tertulis dan daftar asumsi/prasyarat yang perlu diperiksa.',
    link: '/navigator',
    action: 'Buka navigator metode',
    next: 'Navigator menyaring kandidat; keputusan akhir tetap perlu mempertimbangkan konteks bidang dan rancangan aktual.',
  },
  {
    number: '04',
    title: 'Olah, analisis, dan laporkan data',
    icon: Database,
    start: 'Dataset latihan atau data penelitian yang sah sudah tersedia.',
    task: 'Di Laboratorium Data, muat data, periksa profil dan skala kolom, audit data kosong/duplikat/nilai tidak wajar, catat pembersihan, jelajahi pola, lalu jalankan metode di StatLab. Tinjau diagnostik yang relevan, interpretasikan estimasi dalam konteks, dan simpan proses serta hasil.',
    output: 'Dataset yang terdokumentasi, ringkasan eksplorasi, hasil analisis, interpretasi, keterbatasan, dan bahan untuk penulisan laporan.',
    link: '/datalab',
    action: 'Buka Laboratorium Data',
    next: 'Simpan alasan keputusan dan hasil di Ruang Kerja; gunakan Proposal untuk merangkai draf yang tetap harus ditinjau.',
  },
] as const;

const FIELD_ICONS: Record<string, LucideIcon> = {
  Pendidikan: GraduationCap,
  Kesehatan: HeartPulse,
  'Ekonomi & Bisnis': BriefcaseBusiness,
  'Administrasi Publik': Landmark,
  Psikologi: BrainCircuit,
  'Teknik & Informatika': MonitorCog,
  Pertanian: Sprout,
  'Ilmu Komunikasi': BookOpen,
  'Ilmu Sosial': Users,
  'Ilmu Hukum': Scale,
};

const CASES = SAMPLE_DATASETS.filter((dataset) => dataset.name !== 'survei-kontak');
const CASE_FIELDS = ['Semua bidang', ...new Set(CASES.map((dataset) => dataset.field))];

const QUALITY_CHECKS = [
  {
    title: 'Pertanyaan dan besaran yang ingin dijawab jelas',
    detail: 'Tentukan apakah penelitian ingin mengestimasi prevalensi, rerata, selisih, asosiasi, atau prediksi. Pastikan outcome dan unit analisis sesuai dengan pertanyaan.',
  },
  {
    title: 'Desain dan hubungan antar-pengamatan diketahui',
    detail: 'Pastikan apakah kelompok independen, pengukuran berpasangan/berulang, atau unit berada dalam klaster. Struktur ini berasal dari cara data dikumpulkan, bukan bisa dipastikan hanya dari hasil uji.',
  },
  {
    title: 'Skala pengukuran dan pengkodean benar',
    detail: 'Angka kode kategori (misalnya 1 = Ya, 2 = Tidak) tetap nominal. Skor satu butir Likert umumnya ordinal; skor komposit perlu definisi operasional dan dukungan pengukuran.',
  },
  {
    title: 'Asumsi diperiksa pada objek yang tepat',
    detail: 'Untuk uji t berpasangan, periksa distribusi selisih pasangan. Untuk ANOVA/regresi klasik, evaluasi residual. Independensi, pemilihan sampel, dan potensi perancu ditelaah dari desain penelitian.',
  },
  {
    title: 'Hasil tidak berhenti pada nilai-p',
    detail: 'Laporkan jumlah observasi yang dianalisis, ringkasan data, estimasi/perbedaan atau ukuran asosiasi, ukuran efek dan interval kepercayaan bila tersedia, serta statistik uji, derajat bebas, dan nilai-p jika relevan.',
  },
  {
    title: 'Proses dan batas kesimpulan transparan',
    detail: 'Catat data hilang, eksklusi, transformasi, keputusan pembersihan, analisis tambahan, dan keterbatasan. Bila menguji banyak outcome, subkelompok, atau pasangan, rencanakan pengendalian pengujian multipel atau nyatakan analisis sebagai eksploratori. Bedakan analisis konfirmatori dari eksploratori; data observasional tidak otomatis mendukung klaim sebab-akibat.',
  },
] as const;

const METHOD_NOTES = [
  {
    title: 'Uji t berpasangan dan Wilcoxon signed-rank',
    detail: 'Gunakan hanya untuk pasangan yang benar-benar cocok (misalnya orang yang sama sebelum–sesudah). Uji t berpasangan bekerja pada selisih pasangan, sehingga diagnostik distribusi berfokus pada selisih, bukan masing-masing kolom pretest dan posttest. Interpretasi lokasi Wilcoxon signed-rank memerlukan perhatian pada simetri distribusi selisih.',
  },
  {
    title: 'Welch dan Mann–Whitney untuk dua kelompok independen',
    detail: 'Uji t Welch membandingkan rerata tanpa mengharuskan varians populasi sama. Mann–Whitney membandingkan distribusi/peringkat; hasilnya tidak otomatis berarti median berbeda kecuali bentuk distribusi cukup sebanding. Keduanya tidak selalu menjawab pertanyaan atau estimand yang sama, sehingga jangan diperlakukan sebagai pengganti otomatis satu sama lain.',
  },
  {
    title: 'ANOVA satu arah dan Kruskal–Wallis',
    detail: 'ANOVA klasik memerlukan unit independen serta diagnostik residual dan kesebandingan varians yang layak. Kruskal–Wallis membandingkan peringkat/distribusi antar-kelompok independen; ia tidak langsung menunjukkan kelompok pasangan mana yang berbeda dan bukan otomatis uji median. Bila dilanjutkan dengan banyak perbandingan pasangan, kendalikan pengujian multipel dan laporkan prosedurnya.',
  },
  {
    title: 'Pearson, Spearman, dan regresi',
    detail: 'Pearson merangkum hubungan linear antarvariabel numerik; Spearman merangkum hubungan monoton berbasis peringkat. Untuk regresi, tinjau bentuk hubungan, residual, pencilan/pengamatan berpengaruh, dan multikolinearitas. R² tinggi saja tidak membuktikan model memadai atau hubungan kausal.',
  },
  {
    title: 'Chi-kuadrat dan Fisher',
    detail: 'Chi-kuadrat memerlukan frekuensi hitungan dari unit independen dan frekuensi harapan yang memadai. Fisher exact pada StatLab tersedia untuk tabel 2×2; untuk tabel yang lebih besar atau desain survei kompleks, diperlukan metode/perangkat yang sesuai.',
  },
  {
    title: 'Normalitas bukan tombol otomatis untuk memilih uji',
    detail: 'Periksa asumsi pada objek yang sesuai: selisih untuk uji t berpasangan dan residual untuk ANOVA/regresi. Gabungkan grafik Q–Q, pencilan, ukuran sampel, desain, dan ketahanan metode. Jangan otomatis mengganti uji parametrik hanya karena satu uji Shapiro–Wilk signifikan; uji berbasis peringkat juga menjawab sasaran inferensi yang dapat berbeda.',
  },
  {
    title: 'Reliabilitas instrumen',
    detail: 'Cronbach alpha adalah informasi konsistensi internal, bukan bukti tunggal validitas. Hitung per konstruk/subskala yang memang dimaksudkan mengukur satu dimensi; dukungan struktur faktor atau bukti unidimensionalitas perlu dipertimbangkan. Ambang 0,70 atau 0,80 hanyalah acuan praktis yang bergantung konteks, bukan batas lulus universal.',
  },
] as const;

const REFERENCES = [
  {
    organisation: 'American Association for Public Opinion Research (AAPOR)',
    title: 'Best Practices for Survey Research',
    use: 'Panduan merencanakan survei, menyusun sampel dan kuesioner, menguji instrumen, memantau pengumpulan data, serta menganalisis hasil survei.',
    href: 'https://aapor.org/standards-and-ethics/best-practices/',
  },
  {
    organisation: 'AAPOR',
    title: 'Disclosure Standards',
    use: 'Rujukan transparansi pelaporan: populasi, perekrutan dan pemilihan sampel, instrumen, waktu pengumpulan, pembobotan, pengolahan data, dan keterbatasan.',
    href: 'https://aapor.org/standards-and-ethics/disclosure-standards/',
  },
  {
    organisation: 'American Statistical Association (ASA)',
    title: 'Statement on Statistical Significance and P-Values',
    use: 'Menjelaskan bahwa nilai-p bukan probabilitas hipotesis benar dan tidak boleh menjadi satu-satunya dasar klaim ilmiah atau keputusan.',
    href: 'https://www.amstat.org/asa/files/pdfs/p-valuestatement.pdf',
  },
  {
    organisation: 'National Institute of Standards and Technology (NIST)',
    title: 'One-Way ANOVA: Model and Assumptions',
    use: 'Membahas model ANOVA satu arah serta asumsi yang perlu dipahami sebelum menarik kesimpulan.',
    href: 'https://itl.nist.gov/div898/handbook/prc/section4/prc432.htm',
  },
  {
    organisation: 'NIST',
    title: 'Regression and ANOVA: Checking Model Assumptions',
    use: 'Menekankan evaluasi residual dan penggunaan grafik diagnostik untuk memeriksa kecocokan model.',
    href: 'https://itl.nist.gov/div898/handbook/pri/section2/pri245.htm',
  },
  {
    organisation: 'Penn State, Department of Statistics',
    title: 'Hypothesis Testing: Paired Means',
    use: 'Menjelaskan mengapa analisis berpasangan dilakukan pada selisih dua pengukuran dari subjek/pasangan yang sama.',
    href: 'https://online.stat.psu.edu/stat800/Lesson05',
  },
  {
    organisation: 'Fay & Proschan, Statistics Surveys (2010)',
    title: 'Wilcoxon–Mann–Whitney or t-test? On assumptions for hypothesis tests',
    use: 'Ulasan metodologis mengenai perbedaan asumsi dan interpretasi uji t dua sampel dengan Wilcoxon–Mann–Whitney.',
    href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2857732/',
  },
  {
    organisation: 'COSMIN',
    title: 'COSMIN Manual: Internal Consistency',
    use: 'Menjelaskan bahwa interpretasi alpha/konsistensi internal membutuhkan dukungan bahwa item dalam skala atau subskala cukup unidimensional.',
    href: 'https://www.cosmin.nl/wp-content/uploads/COSMIN-manual-V2_final.pdf',
  },
  {
    organisation: 'U.S. Department of Health and Human Services (HHS)',
    title: 'The Belmont Report',
    use: 'Kerangka etika penelitian yang melibatkan manusia: penghormatan terhadap individu, manfaat-risiko, dan keadilan pemilihan partisipan.',
    href: 'https://www.hhs.gov/ohrp/regulations-and-policy/belmont-report/read-the-belmont-report/index.html',
  },
  {
    organisation: 'National Institutes of Health (NIH), OBSSR',
    title: 'Best Practices for Mixed Methods Research in the Health Sciences',
    use: 'Rujukan untuk merencanakan, menganalisis, dan mengintegrasikan komponen kuantitatif serta kualitatif dalam metode campuran.',
    href: 'https://obssr.od.nih.gov/sites/g/files/mnhszr296/files/Best_Practices_for_Mixed_Methods_Research.pdf',
  },
  {
    organisation: 'JAMA Network',
    title: 'Instructions for Authors: Statistical Reporting',
    use: 'Contoh standar pelaporan statistik: ukuran sampel, estimasi, interval kepercayaan, ringkasan variabilitas, dan pelaporan nilai-p secara kontekstual.',
    href: 'https://jamanetwork.com/journals/jama/pages/instructions-for-authors',
  },
] as const;

const TOOL_LIMITS = [
  'Laboratorium Data menyediakan tahap profil dan eksplorasi deskriptif. Runner inferensial StatLab saat ini mendukung Pearson/Spearman, uji t Welch, uji t berpasangan, Wilcoxon signed-rank, Mann–Whitney, ANOVA satu arah, Kruskal–Wallis, chi-kuadrat, Fisher 2×2, serta regresi linear sederhana/berganda.',
  'Belum tersedia sebagai alur otomatis: desain survei kompleks berbobot/berklaster, Welch ANOVA, uji lanjut pasangan (post-hoc), dan pemodelan regresi dengan prediktor kategorik yang dikodekan melalui kontras/dummy.',
  'StatLab juga memiliki panel Reliabilitas & Validitas Instrumen untuk menghitung Cronbach alpha dan korelasi butir–total terkoreksi. Panel ini tidak menjalankan analisis faktor atau membuktikan validitas konstruk/unidimensionalitas. Ambang alpha 0,70/0,80 yang ditampilkan adalah acuan praktis kontekstual, bukan aturan lulus universal.',
  'Chi-kuadrat goodness-of-fit di StatLab saat ini mengasumsikan proporsi harapan sama dan belum menyediakan input proporsi harapan khusus. Panel perencanaan sampel di DataLab memberi estimasi awal untuk survei proporsi; itu bukan perhitungan power universal untuk uji beda, korelasi, atau regresi.',
  'Navigator dan StatLab memberi bantuan pembelajaran/komputasi, bukan validasi otomatis bahwa rancangan, instrumen, data, atau kesimpulan penelitian sudah benar.',
] as const;

export default function PracticeGuidePage() {
  const [selectedField, setSelectedField] = useState('Semua bidang');
  const visibleCases = useMemo(
    () => selectedField === 'Semua bidang' ? CASES : CASES.filter((dataset) => dataset.field === selectedField),
    [selectedField],
  );

  return (
    <div className="space-y-7">
      <PageHeader
        title="Pusat Praktik"
        subtitle="Pusat Praktik Penelitian membantu Anda memilih langkah kerja dari rancangan hingga laporan. Ini adalah alur mengerjakan penelitian, bukan urutan kurikulum sertifikasi. Masuk langsung ke alat sesuai posisi pekerjaan Anda."
        action={<Link to="/datalab" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-brand-700 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-brand-900/30"><Database size={15} /> Dataset latihan <ArrowUpRight size={14} /></Link>}
      />

      <nav aria-label="Navigasi bagian Pusat Praktik" className="sticky top-[3.85rem] z-20 -mx-1 sm:top-[4.05rem] lg:top-[4.35rem] flex gap-1.5 overflow-x-auto border-y border-line bg-surface/95 px-1 py-2 backdrop-blur">
        {[
          ['#alur-kerja', 'Alur kerja'],
          ['#cek-mutu', 'Cek mutu statistik'],
          ['#kasus-latihan', 'Kasus latihan'],
          ['#batas-alat', 'Batas alat'],
          ['#rujukan', 'Rujukan'],
        ].map(([href, label]) => (
          <a key={href} href={href} className="shrink-0 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-muted transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-brand-900/20 dark:hover:text-brand-300">
            {label}
          </a>
        ))}
      </nav>

      <Card className="border-brand-200 bg-brand-50/50 dark:border-brand-800 dark:bg-brand-900/10">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white"><Lightbulb size={21} /></div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-bold">Mulai dari posisi pekerjaan Anda</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">Belum punya rancangan? Mulai dari Rancang Penelitian. Sudah punya draf? Periksa konsistensinya. Sudah punya data? Profilkan dan periksa kualitasnya sebelum memilih atau menjalankan analisis.</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              <Link to="/riset" className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-brand-200 bg-surface px-3 py-2 text-sm font-semibold text-brand-700 hover:border-brand-400 dark:border-brand-800 dark:text-brand-300">
                Belum punya rancangan <ArrowRight size={15} />
              </Link>
              <Link to="/navigator" className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-brand-200 bg-surface px-3 py-2 text-sm font-semibold text-brand-700 hover:border-brand-400 dark:border-brand-800 dark:text-brand-300">
                Ragu memilih metode <ArrowRight size={15} />
              </Link>
              <Link to="/datalab" className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-brand-200 bg-surface px-3 py-2 text-sm font-semibold text-brand-700 hover:border-brand-400 dark:border-brand-800 dark:text-brand-300">
                Sudah punya dataset <ArrowRight size={15} />
              </Link>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted">Urutan 01–04 adalah alur rekomendasi, bukan kunci akses. Untuk penelitian yang belum mengumpulkan data, rencana analisis idealnya disusun sejak tahap rancangan; untuk data sekunder, sesuaikan setelah memahami dokumentasi dan kualitas dataset.</p>
          </div>
        </div>
      </Card>

      <section id="alur-kerja" className="scroll-mt-32 space-y-3">
        <div>
          <div className="text-[0.68rem] font-bold uppercase tracking-[0.12em] text-brand-700 dark:text-brand-300">ALUR KERJA UTAMA</div>
          <h2 className="mt-1 font-display text-xl font-bold">Empat langkah dari rancangan ke hasil yang dapat dipertanggungjawabkan</h2>
          <p className="mt-1 max-w-3xl text-sm text-muted">Setiap langkah memiliki tujuan, keluaran, dan alat yang jelas. Anda dapat kembali ke tahap sebelumnya ketika pemeriksaan data menunjukkan rancangan atau keputusan analisis perlu ditinjau ulang.</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <Card key={step.number} className="flex h-full flex-col p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 font-mono text-sm font-bold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">{step.number}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-brand-700 dark:text-brand-300"><Icon size={15} /><span className="text-[0.65rem] font-bold uppercase tracking-wide">LANGKAH {index + 1}</span></div>
                    <h3 className="mt-1 font-display text-base font-bold leading-snug">{step.title}</h3>
                  </div>
                </div>
                <div className="mt-4 space-y-3">
                  <div>
                    <p className="text-xs font-bold text-ink">Gunakan saat</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-muted">{step.start}</p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-ink">Yang dikerjakan</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-muted">{step.task}</p>
                  </div>
                  <div className="rounded-xl bg-surface2 px-3 py-2.5">
                    <p className="text-[0.66rem] font-bold uppercase tracking-wide text-muted">Hasil yang diharapkan</p>
                    <p className="mt-1 text-sm font-semibold leading-relaxed">{step.output}</p>
                  </div>
                </div>
                <div className="mt-auto pt-4">
                  <Link to={step.link} className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
                    {step.action} <ArrowRight size={15} />
                  </Link>
                  <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-muted"><ArrowRight size={13} className="mt-0.5 shrink-0" /> {step.next}</p>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      <section id="cek-mutu" className="scroll-mt-32 space-y-3">
        <div>
          <div className="text-[0.68rem] font-bold uppercase tracking-[0.12em] text-brand-700 dark:text-brand-300">KENDALI MUTU METODOLOGI</div>
          <h2 className="mt-1 font-display text-xl font-bold">Checklist sebelum menerima hasil analisis</h2>
          <p className="mt-1 max-w-3xl text-sm text-muted">Gunakan daftar ini sebagai pemeriksaan mandiri. Tidak semua pemeriksaan berlaku untuk setiap metode; pilih diagnostik berdasarkan desain dan model yang benar-benar digunakan.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {QUALITY_CHECKS.map((item, index) => (
            <Card key={item.title} className="p-4">
              <div className="flex items-start gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface2 text-xs font-bold text-brand-700 dark:text-brand-300">{index + 1}</span>
                <div>
                  <h3 className="text-sm font-bold leading-snug">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">{item.detail}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <Card>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300"><ClipboardCheck size={19} /></div>
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-base font-bold">Nuansa penting saat memilih uji statistik</h3>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                {METHOD_NOTES.map((item) => (
                  <div key={item.title} className="rounded-xl bg-surface2 px-3 py-3">
                    <h4 className="text-sm font-bold">{item.title}</h4>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{item.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </section>

      <section id="kasus-latihan" className="scroll-mt-32 space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-[0.68rem] font-bold uppercase tracking-[0.12em] text-brand-700 dark:text-brand-300">CONTOH LINTAS BIDANG</div>
            <h2 className="mt-1 font-display text-xl font-bold">Latih keputusan metode melalui kasus penelitian</h2>
            <p className="mt-1 max-w-3xl text-sm text-muted">Pilih kasus berdasarkan bidang. Dataset terkait adalah data sintetis; pertanyaan dan metode di bawah merupakan contoh pembelajaran, bukan rekomendasi otomatis untuk data penelitian Anda.</p>
          </div>
          <Chip className="bg-surface2 text-muted">{visibleCases.length} dari {CASES.length} kasus</Chip>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="practice-field-filter" className="text-xs font-semibold text-muted">Saring bidang</label>
          <select
            id="practice-field-filter"
            value={selectedField}
            onChange={(event) => setSelectedField(event.target.value)}
            className="min-h-10 min-w-52 rounded-xl border border-line bg-surface px-3 text-sm text-ink outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-200 dark:focus:ring-brand-900"
          >
            {CASE_FIELDS.map((field) => <option key={field} value={field}>{field}</option>)}
          </select>
          {selectedField !== 'Semua bidang' && <button type="button" onClick={() => setSelectedField('Semua bidang')} className="text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300">Reset filter</button>}
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visibleCases.map((example) => {
            const Icon = FIELD_ICONS[example.field] ?? BookOpen;
            return (
              <Card key={example.name} className="flex h-full flex-col p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface2 text-brand-700 dark:text-brand-300"><Icon size={19} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.66rem] font-bold uppercase tracking-wide text-brand-700 dark:text-brand-300">{example.field}</p>
                    <h3 className="mt-0.5 font-display text-sm font-bold leading-snug">{example.label}</h3>
                    <p className="mt-1 text-xs text-muted">{example.rowCount} baris · {example.columnCount} kolom · data sintetis</p>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted">{example.desc}</p>
                <div className="mt-3 rounded-xl bg-surface2 px-3 py-2.5">
                  <p className="text-[0.65rem] font-bold uppercase tracking-wide text-muted">Contoh pertanyaan penelitian</p>
                  <p className="mt-1 text-sm font-semibold leading-relaxed">{example.question}</p>
                </div>
                <div className="mt-3">
                  <p className="text-[0.68rem] font-bold text-ink">Variabel utama</p>
                  <p className="mt-0.5 break-words text-xs leading-relaxed text-muted">{example.variables}</p>
                </div>
                <div className="mt-3">
                  <p className="text-[0.68rem] font-bold text-ink">Analisis yang dapat dipelajari</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {example.analyses.map((analysis) => <Chip key={analysis} className="bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300">{analysis}</Chip>)}
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted"><strong className="text-ink">Catatan metodologis:</strong> {example.caution}</p>
                <Link to={`/datalab?dataset=${encodeURIComponent(example.name)}`} className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-brand-200 px-3 py-2 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 dark:border-brand-800 dark:text-brand-300 dark:hover:bg-brand-900/20">
                  Praktikkan dataset ini <ArrowRight size={15} />
                </Link>
              </Card>
            );
          })}
        </div>
        {visibleCases.length === 0 && <Card><p className="text-sm text-muted">Tidak ada kasus untuk bidang ini.</p></Card>}
      </section>

      <section id="batas-alat" className="scroll-mt-32 space-y-3">
        <div>
          <div className="text-[0.68rem] font-bold uppercase tracking-[0.12em] text-brand-700 dark:text-brand-300">TRANSPARANSI FITUR</div>
          <h2 className="mt-1 font-display text-xl font-bold">Apa yang dapat dan belum dapat dikerjakan alat?</h2>
          <p className="mt-1 text-sm text-muted">Keterbatasan fitur perlu diketahui sebelum memilih metode dan menulis hasil.</p>
        </div>
        <Card>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface2 text-brand-700 dark:text-brand-300"><Info size={19} /></div>
            <div className="min-w-0 flex-1">
              <ul className="space-y-2.5">
                {TOOL_LIMITS.map((item) => <li key={item} className="flex items-start gap-2 text-sm leading-relaxed text-muted"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />{item}</li>)}
              </ul>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
            <Link to="/navigator"><Button size="sm" variant="secondary">Pilih metode <ArrowRight size={14} /></Button></Link>
            <Link to="/datalab"><Button size="sm">Buka StatLab <ArrowRight size={14} /></Button></Link>
          </div>
        </Card>
      </section>

      <section className="space-y-3">
        <div>
          <div className="text-[0.68rem] font-bold uppercase tracking-[0.12em] text-brand-700 dark:text-brand-300">JANGAN TERTUKAR</div>
          <h2 className="mt-1 font-display text-xl font-bold">Bedakan fungsi menu yang saling melengkapi</h2>
          <p className="mt-1 text-sm text-muted">Peta pembelajaran, alat penelitian, dan ruang penyimpanan memiliki peran yang berbeda.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <Card className="p-4">
            <div className="flex items-center gap-2"><BookOpen size={17} className="text-brand-700 dark:text-brand-300" /><h3 className="text-sm font-bold">Peta Jalur Sertifikasi</h3></div>
            <p className="mt-2 text-sm leading-relaxed text-muted">Jalur belajar kurikuler untuk memahami konsep dan menyelesaikan sembilan tahap pembelajaran.</p>
            <p className="mt-2 text-xs"><strong>Bukan:</strong> alat untuk mengelola satu proyek penelitian tertentu.</p>
            <Link to="/peta" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300">Buka peta belajar <ArrowUpRight size={13} /></Link>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-2"><ClipboardCheck size={17} className="text-brand-700 dark:text-brand-300" /><h3 className="text-sm font-bold">Pilih Metode Analisis</h3></div>
            <p className="mt-2 text-sm leading-relaxed text-muted">Navigator menyaring kandidat metode berdasarkan tujuan, skala data, struktur pengamatan, dan desain sampel.</p>
            <p className="mt-2 text-xs"><strong>Bukan:</strong> mesin yang menghitung hasil dari dataset.</p>
            <Link to="/navigator" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300">Buka navigator <ArrowUpRight size={13} /></Link>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-2"><Microscope size={17} className="text-brand-700 dark:text-brand-300" /><h3 className="text-sm font-bold">Simulasi Statistik</h3></div>
            <p className="mt-2 text-sm leading-relaxed text-muted">Tempat mengubah parameter dan mengamati konsep statistik melalui skenario simulasi.</p>
            <p className="mt-2 text-xs"><strong>Bukan:</strong> pengolahan data penelitian yang Anda unggah.</p>
            <Link to="/playground" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300">Buka simulasi <ArrowUpRight size={13} /></Link>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-2"><FileCheck2 size={17} className="text-brand-700 dark:text-brand-300" /><h3 className="text-sm font-bold">Ruang Kerja dan Proposal</h3></div>
            <p className="mt-2 text-sm leading-relaxed text-muted">Ruang Kerja menyimpan rencana analisis, artefak, dan catatan proses; Proposal merangkai bagian yang tersedia menjadi draf untuk diperiksa.</p>
            <p className="mt-2 text-xs"><strong>Bukan:</strong> pengganti evaluasi akademik, pedoman kampus, atau arahan pembimbing.</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <Link to="/workspace" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300">Ruang Kerja <ArrowUpRight size={13} /></Link>
              <Link to="/proposal" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300">Proposal <ArrowUpRight size={13} /></Link>
            </div>
          </Card>
        </div>
      </section>

      <Card>
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ok/10 text-ok"><ShieldCheck size={20} /></div>
          <div>
            <h2 className="font-display text-base font-bold">Dataset sintetis, etika, dan privasi</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">Seluruh dataset latihan lintas bidang dibuat secara sintetis untuk pembelajaran, bukan hasil survei atau temuan empiris. Jangan menuliskan hasil latihan sebagai temuan skripsi. Untuk penelitian nyata, gunakan data yang diperoleh secara sah, ikuti persetujuan etik dan ketentuan institusi yang berlaku, minimalkan data identitas, serta lindungi kerahasiaan partisipan.</p>
          </div>
        </div>
      </Card>

      <section id="rujukan" className="scroll-mt-32 space-y-3">
        <div>
          <div className="text-[0.68rem] font-bold uppercase tracking-[0.12em] text-brand-700 dark:text-brand-300">BACAAN PENDUKUNG</div>
          <h2 className="mt-1 font-display text-xl font-bold">Rujukan metodologi dan statistik</h2>
          <p className="mt-1 text-sm text-muted">Rujukan dipilih dari asosiasi profesi, lembaga standar, universitas, dan pedoman pelaporan. Baca bagian yang relevan dengan metode penelitian Anda.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {REFERENCES.map((reference) => (
            <Card key={reference.title} className="flex h-full flex-col p-4">
              <div className="text-[0.68rem] font-bold uppercase tracking-wide text-muted">{reference.organisation}</div>
              <h3 className="mt-1 font-display text-sm font-bold">{reference.title}</h3>
              <p className="mt-2 flex-1 text-xs leading-relaxed text-muted">{reference.use}</p>
              <a href={reference.href} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300">Buka sumber <ExternalLink size={13} /></a>
            </Card>
          ))}
        </div>
        <p className="text-xs leading-relaxed text-muted">Rujukan internasional ini merupakan bahan metodologis, bukan pengganti peraturan Indonesia, pedoman fakultas, arahan pembimbing, atau persetujuan komite etik yang berlaku pada institusi Anda.</p>
      </section>

      <Card className="bg-surface2/60">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-brand-700 dark:text-brand-300"><CheckCircle2 size={20} /></div>
          <div className="flex-1">
            <h2 className="font-display text-sm font-bold">Simpan alasan dan proses pengambilan keputusan</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">Simpan bukan hanya tabel hasil, tetapi juga alasan memilih metode, keputusan pembersihan, pemeriksaan asumsi, jumlah data yang dianalisis, dan batas interpretasi agar pekerjaan dapat ditinjau ulang.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/workspace"><Button size="sm" variant="secondary">Buka Ruang Kerja</Button></Link>
            <Link to="/proposal"><Button size="sm" variant="ghost">Lihat Proposal <ArrowRight size={14} /></Button></Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
