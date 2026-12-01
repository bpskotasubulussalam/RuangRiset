import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, ArrowUpRight, BookOpen, BrainCircuit, BriefcaseBusiness,
  CheckCircle2, ClipboardCheck, Database, ExternalLink, FileCheck2,
  GraduationCap, HeartPulse, Info, Landmark, Link2,
  Microscope, Scale, MonitorCog, ShieldCheck, Signpost, Sprout, Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button, Card, Chip } from '@/components/ui';
import { SAMPLE_DATASETS } from '@/features/datalab/sampleDatasets';
import { stages } from '@/content';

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
const FOUNDATIONAL_STAGES = stages.slice(0, 5);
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
  'StatLab menyediakan panel Konsistensi Internal & Pemeriksaan Butir untuk menghitung Cronbach alpha konvensional (raw-score) dan korelasi butir–total terkoreksi. Pilih hanya butir skor dari satu konstruk/subskala dan pastikan penskoran butir terbalik sudah diperbaiki. Panel tidak menjalankan analisis faktor, tidak menghitung ordinal alpha atau omega, dan tidak membuktikan validitas konstruk/unidimensionalitas; ambang alpha bukan aturan lulus universal.',
  'Chi-kuadrat goodness-of-fit di StatLab saat ini mengasumsikan proporsi harapan sama dan belum menyediakan input proporsi harapan khusus. Panel sampel menampilkan pendekatan Slovin/Yamane yang sangat terbatas dan Cochran untuk estimasi satu proporsi; keduanya bukan pengganti power analysis untuk uji beda, korelasi, atau regresi.',
  'Navigator dan StatLab memberi bantuan pembelajaran/komputasi, bukan validasi otomatis bahwa rancangan, instrumen, data, atau kesimpulan penelitian sudah benar.',
] as const;

export default function PracticeGuidePage() {
  const [selectedField, setSelectedField] = useState('Semua bidang');
  const [selectedStepIndex, setSelectedStepIndex] = useState(0);
  const visibleCases = useMemo(
    () => selectedField === 'Semua bidang' ? CASES : CASES.filter((dataset) => dataset.field === selectedField),
    [selectedField],
  );
  const selectedStep = STEPS[selectedStepIndex];
  const SelectedIcon = selectedStep.icon;
  const STEP_HINTS = [
    'Masih mencari fokus dan pertanyaan penelitian',
    'Sudah memiliki draf atau beberapa bagian proposal',
    'Belum yakin metode yang sesuai dengan tujuan',
    'Dataset sudah tersedia dan siap diperiksa',
  ];

  return (
    <div className="practice-page">
      <header className="practice-hero">
        <div className="practice-hero__copy">
          <span className="practice-eyebrow">RUANG KERJA PENELITIAN</span>
          <h1>Pusat Praktik</h1>
          <p>Temukan langkah berikutnya dalam penelitian Anda. Pilih kondisi yang paling mendekati posisi pekerjaan saat ini, lalu masuk ke alat yang tepat.</p>
        </div>
        <div className="practice-hero__flow" aria-label="Alur penelitian: rancang, pilih metode, olah data, dan laporkan">
          <span className="practice-hero__flow-label">DARI IDE MENJADI HASIL</span>
          <div className="practice-hero__flow-items">
            <span><Microscope size={15} /> Rancang</span>
            <i />
            <span><Link2 size={15} /> Metode</span>
            <i />
            <span><Database size={15} /> Data</span>
            <i />
            <span><FileCheck2 size={15} /> Hasil</span>
          </div>
          <small>Alur yang fleksibel — Anda dapat masuk dari tahap mana pun.</small>
        </div>
      </header>

      <section className="practice-curriculum" aria-labelledby="practice-curriculum-title">
        <div className="practice-curriculum__heading">
          <div>
            <span className="practice-eyebrow">JALUR PEMBELAJARAN TERSTRUKTUR</span>
            <h2 id="practice-curriculum-title">Tahap 01–05: bangun fondasi penelitian</h2>
            <p>Pelajari urutan konsep sebelum mengerjakan proyek penelitian. Setiap tahap memiliki materi, contoh berkelanjutan, bukti kerja, dan refleksi.</p>
          </div>
          <Link to="/peta" className="practice-curriculum__all">Lihat seluruh 9 tahap <ArrowUpRight size={14} /></Link>
        </div>
        <div className="practice-curriculum__grid">
          {FOUNDATIONAL_STAGES.map((stage) => (
            <Link key={stage.id} to={`/tahap/${stage.id}`} className="practice-curriculum__card">
              <span className="practice-curriculum__number">{String(stage.order).padStart(2, '0')}</span>
              <span className="practice-curriculum__copy">
                <strong>{stage.short}</strong>
                <small>{stage.outcome}</small>
              </span>
              <ArrowUpRight size={15} className="practice-curriculum__arrow" />
            </Link>
          ))}
        </div>
        <p className="practice-curriculum__note"><BookOpen size={13} /> Tahapan ini adalah kurikulum belajar; empat alur di bawahnya adalah pintasan kerja yang dapat digunakan sesuai kebutuhan proyek.</p>
      </section>

      <section className="practice-start-section" aria-labelledby="practice-start-title">
        <div className="practice-section-heading">
          <div>
            <span className="practice-eyebrow">MULAI DARI KONDISI ANDA</span>
            <h2 id="practice-start-title">Bagian pekerjaan mana yang ingin Anda lanjutkan?</h2>
            <p>Pilih alur kerja yang paling sesuai dengan kondisi proyek Anda. Anda tidak harus memulai dari awal bila sebagian pekerjaan sudah selesai.</p>
          </div>
          <span className="practice-step-count">4 ALUR PRAKTIK</span>
        </div>

        <div className="practice-stage-picker" role="group" aria-label="Pilih alur praktik">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            const active = index === selectedStepIndex;
            return (
              <button
                key={step.number}
                type="button"
                className={`practice-stage-option${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => setSelectedStepIndex(index)}
              >
                <span className="practice-stage-option__number">{step.number}</span>
                <span className="practice-stage-option__icon"><Icon size={19} /></span>
                <span className="practice-stage-option__copy">
                  <strong>{step.title}</strong>
                  <small>{STEP_HINTS[index]}</small>
                </span>
                <ArrowRight className="practice-stage-option__arrow" size={16} />
              </button>
            );
          })}
        </div>

        <article className="practice-selected-step" aria-live="polite">
          <div className="practice-selected-step__main">
            <div className="practice-selected-step__meta"><span>LANGKAH {selectedStep.number}</span><span>REKOMENDASI UNTUK POSISI ANDA</span></div>
            <div className="practice-selected-step__title-row">
              <span className="practice-selected-step__icon"><SelectedIcon size={21} /></span>
              <h3>{selectedStep.title}</h3>
            </div>
            <p className="practice-selected-step__intro">{selectedStep.start}</p>
            <div className="practice-selected-step__task">
              <strong>Yang perlu dikerjakan</strong>
              <p>{selectedStep.task}</p>
            </div>
            <div className="practice-selected-step__output">
              <span>HASIL YANG DIHARAPKAN</span>
              <p>{selectedStep.output}</p>
            </div>
            <p className="practice-selected-step__tip"><Info size={14} /> {selectedStep.next}</p>
          </div>
          <div className="practice-selected-step__action">
            <span>ALAT YANG DISARANKAN</span>
            <p>Langsung buka alat untuk mulai mengerjakan tahap ini.</p>
            <Link to={selectedStep.link} className="practice-primary-action">{selectedStep.action} <ArrowRight size={16} /></Link>
          </div>
        </article>
      </section>

      <section className="practice-support-section" aria-labelledby="practice-support-title">
        <div className="practice-section-heading practice-section-heading--compact">
          <div>
            <span className="practice-eyebrow">PANDUAN TAMBAHAN</span>
            <h2 id="practice-support-title">Informasi lain, saat Anda membutuhkannya.</h2>
            <p>Bagian berikut tidak harus dibaca sekaligus. Buka hanya topik yang relevan dengan pekerjaan Anda sekarang.</p>
          </div>
        </div>

        <div className="practice-accordion-list">
          <details className="practice-accordion" id="cek-mutu">
            <summary>
              <span className="practice-accordion__icon"><ClipboardCheck size={18} /></span>
              <span className="practice-accordion__copy"><strong>Periksa mutu metode dan hasil analisis</strong><small>Checklist metodologi dan catatan penting saat memilih uji statistik</small></span>
              <span className="practice-accordion__count">6 pemeriksaan · 7 catatan</span>
            </summary>
            <div className="practice-accordion__content">
              <div className="practice-content-heading"><h3>Checklist sebelum menerima hasil analisis</h3><p>Gunakan sebagai pemeriksaan mandiri. Tidak semua pemeriksaan berlaku untuk setiap metode; pilih diagnostik berdasarkan desain dan model yang benar-benar digunakan.</p></div>
              <div className="practice-check-grid">
                {QUALITY_CHECKS.map((item, index) => (
                  <article className="practice-check-item" key={item.title}>
                    <span>{index + 1}</span><div><h4>{item.title}</h4><p>{item.detail}</p></div>
                  </article>
                ))}
              </div>
              <div className="practice-method-notes">
                <div className="practice-content-heading"><h3>Nuansa penting saat memilih uji statistik</h3><p>Ringkasan berikut membantu menghindari pemilihan metode hanya berdasarkan nama uji atau satu hasil pengujian asumsi.</p></div>
                <div className="practice-method-notes__grid">
                  {METHOD_NOTES.map((item) => (
                    <article key={item.title}><h4>{item.title}</h4><p>{item.detail}</p></article>
                  ))}
                </div>
              </div>
            </div>
          </details>

          <details className="practice-accordion" id="kasus-latihan">
            <summary>
              <span className="practice-accordion__icon"><BookOpen size={18} /></span>
              <span className="practice-accordion__copy"><strong>Latihan dengan contoh kasus penelitian</strong><small>Dataset sintetis lintas bidang untuk mencoba keputusan analisis</small></span>
              <span className="practice-accordion__count">{CASES.length} contoh kasus</span>
            </summary>
            <div className="practice-accordion__content">
              <div className="practice-content-heading practice-content-heading--row">
                <div><h3>Contoh lintas bidang</h3><p>Pilih kasus berdasarkan bidang. Dataset terkait adalah data sintetis; pertanyaan dan metode merupakan contoh pembelajaran, bukan rekomendasi otomatis untuk data penelitian Anda.</p></div>
                <Chip className="bg-surface2 text-muted">{visibleCases.length} dari {CASES.length} kasus</Chip>
              </div>
              <div className="practice-case-filter">
                <label htmlFor="practice-field-filter">Saring bidang</label>
                <select id="practice-field-filter" value={selectedField} onChange={(event) => setSelectedField(event.target.value)}>
                  {CASE_FIELDS.map((field) => <option key={field} value={field}>{field}</option>)}
                </select>
                {selectedField !== 'Semua bidang' && <button type="button" onClick={() => setSelectedField('Semua bidang')}>Reset filter</button>}
              </div>
              <div className="practice-case-grid">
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
                      <div className="mt-3 rounded-xl bg-surface2 px-3 py-2.5"><p className="text-[0.65rem] font-bold uppercase tracking-wide text-muted">Contoh pertanyaan penelitian</p><p className="mt-1 text-sm font-semibold leading-relaxed">{example.question}</p></div>
                      <div className="mt-3"><p className="text-[0.68rem] font-bold text-ink">Variabel utama</p><p className="mt-0.5 break-words text-xs leading-relaxed text-muted">{example.variables}</p></div>
                      <div className="mt-3"><p className="text-[0.68rem] font-bold text-ink">Analisis yang dapat dipelajari</p><div className="mt-1 flex flex-wrap gap-1.5">{example.analyses.map((analysis) => <Chip key={analysis} className="bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300">{analysis}</Chip>)}</div></div>
                      <p className="mt-3 text-xs leading-relaxed text-muted"><strong className="text-ink">Catatan metodologis:</strong> {example.caution}</p>
                      <Link to={`/datalab?dataset=${encodeURIComponent(example.name)}`} className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-brand-200 px-3 py-2 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 dark:border-brand-800 dark:text-brand-300 dark:hover:bg-brand-900/20">Praktikkan dataset ini <ArrowRight size={15} /></Link>
                    </Card>
                  );
                })}
              </div>
              {visibleCases.length === 0 && <Card><p className="text-sm text-muted">Tidak ada kasus untuk bidang ini.</p></Card>}
            </div>
          </details>

          <details className="practice-accordion" id="batas-alat">
            <summary>
              <span className="practice-accordion__icon"><Info size={18} /></span>
              <span className="practice-accordion__copy"><strong>Kenali kemampuan dan batas alat</strong><small>Fitur yang tersedia, batas penggunaan, serta perbedaan fungsi menu</small></span>
              <span className="practice-accordion__count">Transparansi fitur</span>
            </summary>
            <div className="practice-accordion__content">
              <div className="practice-content-heading"><h3>Apa yang dapat dan belum dapat dikerjakan alat?</h3><p>Keterbatasan fitur perlu diketahui sebelum memilih metode dan menulis hasil.</p></div>
              <ul className="practice-limit-list">{TOOL_LIMITS.map((item) => <li key={item}>{item}</li>)}</ul>
              <div className="practice-content-heading"><h3>Bedakan fungsi menu yang saling melengkapi</h3><p>Peta pembelajaran, alat penelitian, dan ruang penyimpanan memiliki peran yang berbeda.</p></div>
              <div className="practice-menu-grid">
                <article><div><BookOpen size={17} /><h4>Peta Jalur Sertifikasi</h4></div><p>Jalur belajar kurikuler untuk memahami konsep dan menyelesaikan sembilan tahap pembelajaran.</p><p><strong>Bukan:</strong> alat untuk mengelola satu proyek penelitian tertentu.</p><Link to="/peta">Buka peta belajar <ArrowUpRight size={13} /></Link></article>
                <article><div><ClipboardCheck size={17} /><h4>Pilih Metode Analisis</h4></div><p>Navigator menyaring kandidat metode berdasarkan tujuan, skala data, struktur pengamatan, dan desain sampel.</p><p><strong>Bukan:</strong> mesin yang menghitung hasil dari dataset.</p><Link to="/navigator">Buka navigator <ArrowUpRight size={13} /></Link></article>
                <article><div><Microscope size={17} /><h4>Simulasi Statistik</h4></div><p>Tempat mengubah parameter dan mengamati konsep statistik melalui skenario simulasi.</p><p><strong>Bukan:</strong> pengolahan data penelitian yang Anda unggah.</p><Link to="/playground">Buka simulasi <ArrowUpRight size={13} /></Link></article>
                <article><div><FileCheck2 size={17} /><h4>Ruang Kerja dan Proposal</h4></div><p>Ruang Kerja menyimpan rencana analisis, artefak, dan catatan proses; Proposal merangkai bagian yang tersedia menjadi draf untuk diperiksa.</p><p><strong>Bukan:</strong> pengganti evaluasi akademik, pedoman kampus, atau arahan pembimbing.</p><div className="practice-menu-grid__links"><Link to="/workspace">Ruang Kerja <ArrowUpRight size={13} /></Link><Link to="/proposal">Proposal <ArrowUpRight size={13} /></Link></div></article>
              </div>
              <div className="practice-ethics-note"><ShieldCheck size={19} /><div><h3>Dataset sintetis, etika, dan privasi</h3><p>Seluruh dataset latihan lintas bidang dibuat secara sintetis untuk pembelajaran, bukan hasil survei atau temuan empiris. Jangan menuliskan hasil latihan sebagai temuan skripsi. Untuk penelitian nyata, gunakan data yang diperoleh secara sah, ikuti persetujuan etik dan ketentuan institusi yang berlaku, minimalkan data identitas, serta lindungi kerahasiaan partisipan.</p></div></div>
              <div className="practice-inline-actions"><Link to="/navigator"><Button size="sm" variant="secondary">Pilih metode <ArrowRight size={14} /></Button></Link><Link to="/datalab"><Button size="sm">Buka Laboratorium Data <ArrowRight size={14} /></Button></Link></div>
            </div>
          </details>

          <details className="practice-accordion" id="rujukan">
            <summary>
              <span className="practice-accordion__icon"><ExternalLink size={18} /></span>
              <span className="practice-accordion__copy"><strong>Rujukan metodologi dan statistik</strong><small>Sumber dari asosiasi profesi, lembaga standar, universitas, dan pedoman pelaporan</small></span>
              <span className="practice-accordion__count">{REFERENCES.length} sumber</span>
            </summary>
            <div className="practice-accordion__content">
              <div className="practice-content-heading"><h3>Bacaan pendukung</h3><p>Baca bagian yang relevan dengan metode penelitian Anda.</p></div>
              <div className="practice-reference-grid">
                {REFERENCES.map((reference) => (
                  <article key={reference.title}><span>{reference.organisation}</span><h4>{reference.title}</h4><p>{reference.use}</p><a href={reference.href} target="_blank" rel="noopener noreferrer">Buka sumber <ExternalLink size={13} /></a></article>
                ))}
              </div>
              <p className="practice-reference-note">Rujukan internasional ini merupakan bahan metodologis, bukan pengganti peraturan Indonesia, pedoman fakultas, arahan pembimbing, atau persetujuan komite etik yang berlaku pada institusi Anda.</p>
            </div>
          </details>
        </div>
      </section>

      <footer className="practice-footer-note">
        <CheckCircle2 size={17} />
        <p>Catat alasan pemilihan metode, keputusan pembersihan, pemeriksaan asumsi, jumlah data yang dianalisis, dan batas interpretasi di Ruang Kerja agar proses penelitian dapat ditinjau ulang.</p>
        <Link to="/workspace">Buka Ruang Kerja <ArrowRight size={14} /></Link>
      </footer>
    </div>
  );
}
