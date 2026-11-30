import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  CircleDashed,
  Copy,
  Download,
  FileCheck2,
  FileText,
  Lightbulb,
  PenLine,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { useStore } from '@/lib/store';
import { ARTIFACT_META, upsertBlock } from '@/lib/artifacts';
import { loadState } from '@/lib/db';
import { PROPOSAL_SECTIONS, buildProposal, proposalToMarkdown, type ProposalSection, type SectionStatus } from '@/lib/proposal';
import type { Block } from '@/lib/types';
import { Markdown } from '@/components/Markdown';
import { Button, Card, Chip, PageHeader, ProgressBar } from '@/components/ui';
import { JourneyNavigator } from '@/components/JourneyNavigator';

const TANGGAL = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

const STATUS_META: Record<SectionStatus, { label: string; className: string }> = {
  lengkap: { label: 'Bahan awal tersedia', className: 'bg-ok/10 text-ok' },
  sebagian: { label: 'Perlu dilengkapi', className: 'bg-warn/10 text-warn' },
  kosong: { label: 'Belum diisi', className: 'bg-surface2 text-muted' },
  tidak_diperlukan: { label: 'Tidak diwajibkan', className: 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300' },
};

const PROPOSAL_FIELDS = [
  {
    id: 'benefits',
    title: 'Manfaat Penelitian',
    why: 'Jelaskan manfaat yang realistis bagi pengembangan ilmu, praktik, organisasi, atau kebijakan. Hindari klaim bahwa satu penelitian langsung menyelesaikan persoalan besar.',
    prompts: ['Siapa pengguna hasil penelitian?', 'Pengetahuan atau keputusan apa yang dapat dibantu?', 'Apa manfaat akademik dan praktisnya?'],
    placeholder: 'Contoh: Secara akademik, penelitian ini diharapkan memperkaya bukti mengenai ... Secara praktis, hasilnya dapat menjadi bahan evaluasi bagi ... Temuan ini tidak dimaksudkan untuk menggeneralisasi di luar ...',
    example: 'Pisahkan manfaat teoretis dan praktis. Gunakan frasa “dapat menjadi bahan pertimbangan” apabila penelitian tidak menguji langsung dampak kebijakan.',
  },
  {
    id: 'literature',
    title: 'Tinjauan Pustaka dan Celah Penelitian',
    why: 'Bagian ini bukan daftar ringkasan artikel. Tunjukkan pola temuan, perbedaan hasil, keterbatasan metode, dan posisi penelitian Anda di antara bukti yang sudah tersedia.',
    prompts: ['Konsep/teori apa yang menjelaskan fenomena?', 'Apa kesamaan dan perbedaan hasil penelitian terdahulu?', 'Celah spesifik apa yang masih belum terjawab?', 'Bagaimana penelitian Anda menanggapi celah tersebut?'],
    placeholder: 'Susun per tema, bukan satu paragraf untuk setiap artikel. Untuk setiap tema, rangkum temuan utama, konteks/populasi, metode atau ukuran yang digunakan, keterbatasan, lalu simpulkan apa yang belum terjawab. Cantumkan sitasi penulis dan tahun.',
    example: 'Contoh sintesis: “Sebagian penelitian menemukan hubungan positif antara ..., sedangkan penelitian lain melaporkan hubungan yang lemah. Perbedaan ini mungkin terkait ... Namun, bukti pada kelompok ... masih terbatas. Penelitian ini memeriksa ... dengan ...”.',
  },
  {
    id: 'framework',
    title: 'Landasan Teori dan Kerangka Konseptual',
    why: 'Kerangka konseptual menjelaskan mengapa variabel diperkirakan saling berhubungan. Kerangka ini harus berasal dari teori dan bukti, bukan sekadar gambar panah.',
    prompts: ['Konstruk utama apa yang digunakan?', 'Teori atau mekanisme apa yang menghubungkan variabel?', 'Variabel mana berperan sebagai prediktor, hasil, kontrol, atau perancu?', 'Apa dasar setiap hubungan yang diajukan?'],
    placeholder: 'Tuliskan teori/konstruk utama, definisi ringkas tiap konstruk, alasan hubungan antarvariabel, dan arah dugaan bila ada. Anda dapat menuliskan kerangka dalam bentuk teks, misalnya X → Y, lalu jelaskan makna setiap hubungan.',
    example: 'Contoh: “Durasi belajar diperkirakan berkaitan dengan capaian akademik karena ... Namun, motivasi dan pengetahuan awal juga dapat memengaruhi keduanya sehingga dipertimbangkan sebagai variabel perancu.”',
  },
  {
    id: 'procedure',
    title: 'Prosedur Pengumpulan dan Pengendalian Mutu Data',
    why: 'Pembaca perlu tahu bagaimana data benar-benar akan diperoleh dan bagaimana kesalahan pengukuran, nonrespons, atau ketidakkonsistenan akan dikendalikan.',
    prompts: ['Apa urutan kegiatan dari persiapan hingga data siap dianalisis?', 'Bagaimana rekrutmen/pemilihan unit dan pelaksanaan pengukuran?', 'Apakah instrumen akan diuji coba?', 'Apa pemeriksaan mutu dan dokumentasi yang dilakukan?'],
    placeholder: 'Tuliskan alur secara berurutan: persiapan/izin → uji coba → pemilihan unit → pengumpulan/ekstraksi → pemeriksaan lapangan → validasi dan penyimpanan → penyiapan data. Jelaskan petugas, waktu, dan aturan tindak lanjut jika ada masalah.',
    example: 'Gunakan langkah yang dapat diaudit, misalnya pemeriksaan duplikasi, kelengkapan isian, nilai di luar rentang, konsistensi antarvariabel, dan pencatatan setiap perubahan data.',
  },
  {
    id: 'ethics',
    title: 'Etika Penelitian dan Perlindungan Data',
    why: 'Etika tidak berhenti pada persetujuan responden. Pertimbangkan risiko, kerahasiaan, keamanan penyimpanan, pembatasan akses, serta izin dari institusi atau pemilik data.',
    prompts: ['Bagaimana partisipan diberi informasi dan diminta persetujuannya?', 'Bagaimana hak menolak atau mengundurkan diri dijaga?', 'Bagaimana identitas dan data disimpan/dibatasi aksesnya?', 'Izin atau penelaahan etik apa yang diperlukan?'],
    placeholder: 'Jelaskan persetujuan setelah memperoleh informasi, partisipasi sukarela, kerahasiaan, penghilangan identitas langsung bila memungkinkan, pembatasan akses, lokasi/masa penyimpanan, pemusnahan data, dan izin yang diperlukan sesuai jenis penelitian.',
    example: 'Jangan menjanjikan “anonim” apabila data masih menyimpan pengenal. Jelaskan secara tepat apakah data dianonimkan, dipseudonimkan, atau hanya dibatasi aksesnya.',
  },
  {
    id: 'timeline',
    title: 'Jadwal Penelitian',
    why: 'Jadwal membantu menguji kelayakan rancangan. Alokasikan waktu untuk izin, revisi instrumen, uji coba, nonrespons, pembersihan data, dan konsultasi—bukan hanya pengumpulan data.',
    prompts: ['Aktivitas apa yang harus selesai sebelum aktivitas berikutnya?', 'Berapa lama izin dan akses data diperkirakan?', 'Kapan analisis, penulisan, dan revisi dilakukan?'],
    placeholder: 'Bulan 1: telaah pustaka dan finalisasi rancangan. Bulan 2: izin dan penyusunan/uji coba instrumen. Bulan 3: pengumpulan data. Bulan 4: penyiapan dan analisis data. Bulan 5: penulisan, konsultasi, dan revisi. Sesuaikan dengan kondisi penelitian Anda.',
    example: 'Perhatikan ketergantungan kegiatan. Analisis tidak dapat dimulai sebelum data terkumpul dan lolos pemeriksaan kualitas.',
  },
  {
    id: 'references',
    title: 'Daftar Pustaka Awal',
    why: 'Daftar pustaka membantu pembaca memeriksa asal konsep, instrumen, metode, dan temuan yang Anda gunakan. Jangan memasukkan sumber yang belum dibaca atau tidak dapat diverifikasi.',
    prompts: ['Apakah semua kutipan di dalam teks memiliki entri daftar pustaka?', 'Apakah sumber primer dan sumber metodologis relevan?', 'Apakah nama penulis, tahun, judul, jurnal/penerbit, volume, halaman, atau DOI benar?'],
    placeholder: 'Tuliskan referensi dengan satu gaya sitasi yang konsisten. Contoh struktur artikel: Nama belakang, Inisial. (Tahun). Judul artikel. Nama Jurnal, volume(nomor), halaman. DOI/URL.',
    example: 'Prioritaskan artikel primer, buku metodologi yang relevan, dokumentasi instrumen, dan sumber data resmi. Periksa kembali metadata bibliografi sebelum proposal dikirim.',
  },
] as const;


const PROPOSAL_OUTLINE = [
  { title: 'A. Arah dan masalah penelitian', ids: ['latar', 'rumusan', 'pertanyaan', 'tujuan', 'manfaat'] },
  { title: 'B. Dasar ilmiah dan kerangka', ids: ['tinjauan', 'kerangka', 'hipotesis'] },
  { title: 'C. Rancangan dan pelaksanaan', ids: ['variabel', 'desain', 'sampel', 'prosedur', 'etika', 'jadwal'] },
  { title: 'D. Analisis dan pertanggungjawaban', ids: ['analisis', 'interpretasi', 'referensi'] },
] as const;

const METHODOLOGY_REVIEW = [
  {
    title: 'Masalah, pertanyaan, dan tujuan',
    detail: 'Setiap pertanyaan benar-benar berasal dari masalah dan celah bukti; tujuan dipasangkan satu per satu dengan pertanyaan serta menyebutkan populasi/konteks yang dituju.',
  },
  {
    title: 'Unit analisis dan estimand',
    detail: 'Nyatakan siapa/apa unit analisisnya, parameter atau estimand yang ingin diperoleh, periode rujukan, dan populasi tempat hasil akan ditafsirkan.',
  },
  {
    title: 'Desain dan struktur pengamatan',
    detail: 'Pastikan desain sesuai tujuan dan nyatakan apakah data independen, berpasangan, berulang, berklaster, atau berasal dari survei kompleks; batasi klaim kausal sesuai desain.',
  },
  {
    title: 'Populasi, sampel, dan ukuran sampel',
    detail: 'Jelaskan populasi sasaran, kerangka sampel, peluang pemilihan atau strategi rekrutmen, kriteria, nonrespons, serta dasar ukuran sampel yang sesuai dengan estimasi atau power yang dituju.',
  },
  {
    title: 'Pengukuran dan mutu instrumen',
    detail: 'Definisikan konstruk, indikator, skala, cara skoring, sumber instrumen, uji coba, serta bukti validitas/reliabilitas yang sesuai; jangan menyamakan konsistensi internal dengan validitas.',
  },
  {
    title: 'Rencana analisis dan diagnostik',
    detail: 'Petakan pertanyaan → variabel → estimand → metode. Sebutkan alasan metode, asumsi, diagnostik, penanganan data hilang/pencilan, pengujian multipel, dan analisis sensitivitas bila relevan.',
  },
  {
    title: 'Estimasi, ketidakpastian, dan batas interpretasi',
    detail: 'Rencanakan pelaporan ukuran sampel, estimasi, ukuran efek, interval kepercayaan/ketidakpastian, dan nilai-p bila relevan; hindari klaim yang melampaui data serta desain.',
  },
  {
    title: 'Etika, keamanan, dan keterlacakan',
    detail: 'Jelaskan persetujuan/izin, perlindungan identitas, akses dan penyimpanan data, dokumentasi perubahan, sitasi yang dapat diverifikasi, serta kesesuaian dengan pedoman institusi.',
  },
] as const;

/** Tujuan tautan pengisian: artefak pembelajaran, editor tambahan proposal, atau refleksi tahap. */
function editHref(section: ProposalSection): string {
  const def = PROPOSAL_SECTIONS.find((item) => item.id === section.id)!;
  if (def.fieldId) return `/proposal#editor-${def.fieldId}`;
  if (def.artifact) return `/workspace?tipe=${def.artifact}`;
  return `/tahap/${def.reflectionStage ?? 's1'}`;
}

export default function ProposalPreviewPage() {
  const profile = useStore((s) => s.profile);
  const projects = useStore((s) => s.projects);
  const artifacts = useStore((s) => s.artifacts);
  const saveArtifact = useStore((s) => s.saveArtifact);
  const toast = useStore((s) => s.toast);
  const completeEnrichment = useStore((s) => s.completeEnrichment);
  const navigate = useNavigate();
  const { hash } = useLocation();
  const [rsDraft, setRsDraft] = useState<{ method: string; result: string; title: string } | null>(null);
  const [fieldDraft, setFieldDraft] = useState<Record<string, string>>({});
  const [editorOpen, setEditorOpen] = useState(true);

  useEffect(() => {
    void loadState<{ methodText?: string; resultText?: string; title?: string }>('researchsim:session').then((rs) => {
      if (rs && (rs.methodText?.trim() || rs.resultText?.trim())) {
        setRsDraft({ method: rs.methodText ?? '', result: rs.resultText ?? '', title: rs.title ?? '' });
      }
    });
  }, []);

  const projectId = projects[0]?.id;
  const projectArtifacts = artifacts.filter((artifact) => artifact.projectId === projectId);
  const draftArtifact = projectArtifacts.find((artifact) => artifact.type === 'draft');
  const savedFields = useMemo(() => Object.fromEntries(
    PROPOSAL_FIELDS.map((field) => [field.id, draftArtifact?.blocks.find((block) => block.id === `proposal-field:${field.id}`)?.text ?? '']),
  ), [draftArtifact]);

  useEffect(() => {
    setFieldDraft(savedFields);
  }, [savedFields]);

  const proposal = useMemo(() => buildProposal(projectArtifacts), [projectArtifacts]);
  const projectTitle = projects[0]?.title || 'Usulan Penelitian';
  const total = proposal.sections.length;
  const completedOrExempt = proposal.completeCount + proposal.notRequiredCount;
  const proposalReady = proposal.requiredCount > 0 && completedOrExempt === total;
  const fieldsFilled = PROPOSAL_FIELDS.filter((field) => (fieldDraft[field.id] ?? '').trim().length > 0).length;
  const fieldsDirty = PROPOSAL_FIELDS.some((field) => (fieldDraft[field.id] ?? '').trim() !== (savedFields[field.id] ?? '').trim());

  useEffect(() => {
    if (proposalReady) completeEnrichment('proposal-complete');
  }, [proposalReady, completeEnrichment]);

  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash, proposal.sections.length]);

  const markdown = useMemo(
    () => proposalToMarkdown(proposal, {
      title: projectTitle,
      author: profile.name,
      dateLabel: TANGGAL.format(new Date()),
      extraAppendix: rsDraft
        ? [{ title: 'Draf Metode dan Rencana Hasil (Rancang Penelitian)', text: [rsDraft.method.trim(), rsDraft.result.trim()].filter(Boolean).join('\n\n') }]
        : [],
    }),
    [proposal, projectTitle, profile.name, rsDraft],
  );

  const saveProposalFields = () => {
    const retained = (draftArtifact?.blocks ?? []).filter((block) => !block.id.startsWith('proposal-field:'));
    const fieldBlocks: Block[] = PROPOSAL_FIELDS
      .filter((field) => (fieldDraft[field.id] ?? '').trim())
      .map((field) => ({
        id: `proposal-field:${field.id}`,
        type: 'draft',
        text: fieldDraft[field.id].trim(),
        meta: { proposalField: field.id },
      }));
    saveArtifact('draft', 's8', ARTIFACT_META.draft.title, [...retained, ...fieldBlocks], 'Melengkapi bagian penguatan proposal');
    toast('Bagian tambahan proposal tersimpan. Pratinjau akan diperbarui otomatis.', 'success');
  };

  const salin = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      toast('Teks proposal disalin ke papan klip.', 'success');
    } catch {
      toast('Peramban menolak akses papan klip. Gunakan tombol unduh.', 'info');
    }
  };

  const unduh = () => {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'proposal-penelitian.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  const simpan = () => {
    const block: Block = { id: 'proposal:pratinjau', type: 'draft', text: markdown };
    const existing = projectArtifacts.find((artifact) => artifact.type === 'draft');
    saveArtifact('draft', 's9', ARTIFACT_META.draft.title, upsertBlock(existing?.blocks ?? [], block), 'Pratinjau Proposal');
    toast('Salinan proposal disimpan ke Ruang Kerja (Draf Hasil & Naskah).', 'success');
  };

  const qualityChecks = [
    { id: 'tinjauan', label: 'Tinjauan pustaka dan celah penelitian', section: proposal.sections.find((section) => section.id === 'tinjauan') },
    { id: 'desain', label: 'Desain dan definisi operasional', section: proposal.sections.find((section) => section.id === 'desain') },
    { id: 'sampel', label: 'Populasi, sampel, dan instrumen', section: proposal.sections.find((section) => section.id === 'sampel') },
    { id: 'analisis', label: 'Rencana analisis dan asumsi', section: proposal.sections.find((section) => section.id === 'analisis') },
    { id: 'etika', label: 'Etika dan perlindungan data', section: proposal.sections.find((section) => section.id === 'etika') },
    { id: 'referensi', label: 'Daftar pustaka awal', section: proposal.sections.find((section) => section.id === 'referensi') },
  ];

  return (
    <div>
      <PageHeader
        title="Proposal Penelitian"
        subtitle="Bangun proposal dari keputusan yang Anda hasilkan di setiap tahap. Bagian yang berasal dari artefak akan tersinkron otomatis; bagian penguatan dapat Anda lengkapi di halaman ini."
        action={<Chip className="bg-brand-100 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200">{completedOrExempt}/{total} bagian tersedia/NA</Chip>}
      />
      <JourneyNavigator compact />

      <Card className="mb-5">
        <div className="flex flex-wrap items-center gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <div className="gov-label text-muted">Kelengkapan bahan proposal · {proposal.percent}%</div>
              <span className="text-xs text-muted">{proposal.completeCount} memenuhi ambang awal · {proposal.notRequiredCount} tidak diwajibkan</span>
            </div>
            <ProgressBar value={proposal.percent / 100} className="mt-2 max-w-md" />
            <p className="mt-2 text-sm text-muted">
              {proposalReady
                ? 'Semua bagian wajib sudah memiliki bahan awal. Ini belum berarti proposal otomatis benar atau siap disetujui; lanjutkan dengan pemeriksaan bukti, konsistensi, metode, dan pedoman institusi.'
                : proposal.firstIncomplete
                  ? `Prioritas berikutnya: ${proposal.firstIncomplete.title}. ${proposal.firstIncomplete.status === 'kosong' ? proposal.firstIncomplete.guide : 'Perkuat isi bagian ini agar substansinya lebih jelas.'}`
                  : 'Tinjau kembali seluruh bagian dan pastikan keputusan penelitian sudah final.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" onClick={salin}><Copy size={15} /> Salin</Button>
            <Button variant="secondary" size="sm" onClick={unduh}><Download size={15} /> Unduh Markdown</Button>
            <Button size="sm" onClick={simpan}><FileText size={15} /> Simpan salinan</Button>
          </div>
        </div>
      </Card>

      <Card className="mb-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold"><ShieldCheck size={17} className="text-brand-600" /> Pemeriksaan kesiapan proposal</div>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-muted">Panel ini hanya memeriksa ketersediaan bahan berdasarkan isian dan ambang teks. Panel ini tidak menguji ketepatan statistik, validitas desain, atau kebenaran keputusan ilmiah. Gunakan telaah metodologis di bawah dan verifikasi bersama pembimbing.</p>
          </div>
          <Link to="/workspace?tab=keselarasan" className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline dark:text-brand-300">Periksa hubungan antarbagian <ArrowRight size={13} /></Link>
        </div>
        <p className="mt-2 text-[0.68rem] text-muted">Gunakan navigasi draf di bawah untuk membuka dan melengkapi bagian yang masih kurang.</p>
        <div className="mt-4 grid gap-2 md:grid-cols-2">
          {qualityChecks.map((item) => {
            const status = item.section?.status ?? 'kosong';
            const complete = status === 'lengkap';
            return (
              <div key={item.id} className="flex items-start gap-2.5 rounded-xl bg-surface2/70 px-3 py-2.5">
                {complete ? <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-ok" /> : <AlertTriangle size={15} className="mt-0.5 shrink-0 text-warn" />}
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold">{item.label}</div>
                  <div className="mt-0.5 text-[0.68rem] text-muted">{complete ? 'Bahan awal sudah tersedia; periksa akurasi dan sumbernya.' : status === 'sebagian' ? 'Bahan sudah ada, tetapi masih perlu dilengkapi.' : 'Belum ada bahan yang cukup untuk bagian ini.'}</div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="mb-5">
        <details>
          <summary className="flex cursor-pointer list-none items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold"><ShieldCheck size={17} className="text-brand-600" /> Telaah statistik dan metodologi</div>
              <p className="mt-1 max-w-3xl text-xs leading-relaxed text-muted">Gunakan daftar ini untuk menilai substansi proposal. Ketersediaan teks atau selesainya sertifikat tidak otomatis berarti seluruh butir sudah terpenuhi.</p>
            </div>
            <Chip className="shrink-0 bg-surface2 text-muted">8 aspek</Chip>
          </summary>
          <ol className="mt-4 grid gap-2 border-t border-line pt-4 md:grid-cols-2">
            {METHODOLOGY_REVIEW.map((item, index) => (
              <li key={item.title} className="rounded-xl bg-surface2/70 p-3">
                <div className="flex items-center gap-2 text-xs font-bold"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-brand-100 text-[0.65rem] text-brand-800 dark:bg-brand-900/40 dark:text-brand-200">{index + 1}</span>{item.title}</div>
                <p className="mt-2 text-xs leading-relaxed text-muted">{item.detail}</p>
              </li>
            ))}
          </ol>
        </details>
      </Card>

      <Card className="mb-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold"><FileCheck2 size={17} className="text-brand-600" /> Navigasi draf proposal</div>
            <p className="mt-1 text-xs leading-relaxed text-muted">Pilih bagian untuk langsung menuju isinya. Susunan ini adalah kerangka kerja; sesuaikan dengan pedoman institusi Anda.</p>
          </div>
          <Chip className="bg-surface2 text-muted">{total} bagian utama</Chip>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {PROPOSAL_OUTLINE.map((group) => {
            const sections = group.ids.map((id) => proposal.sections.find((section) => section.id === id)).filter((section): section is ProposalSection => !!section);
            const ready = sections.filter((section) => section.status === 'lengkap' || section.status === 'tidak_diperlukan').length;
            return (
              <section key={group.title} className="rounded-xl border border-line p-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold">{group.title}</h3>
                  <span className="text-[0.65rem] font-semibold text-muted">{ready}/{sections.length} siap awal</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {sections.map((section) => (
                    <Link key={section.id} to={`#bagian-${section.id}`} className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2 py-1 text-[0.68rem] font-semibold transition hover:border-brand-400 hover:bg-brand-50/60 dark:hover:bg-brand-900/20 ${section.status === 'lengkap' || section.status === 'tidak_diperlukan' ? 'border-ok/25 bg-ok/5' : section.status === 'sebagian' ? 'border-warn/30 bg-warn/5' : 'border-line bg-surface2/40'}`}>
                      <span className={section.status === 'lengkap' || section.status === 'tidak_diperlukan' ? 'text-ok' : section.status === 'sebagian' ? 'text-warn' : 'text-muted'}>{section.status === 'lengkap' || section.status === 'tidak_diperlukan' ? '✓' : section.status === 'sebagian' ? '◐' : '○'}</span>
                      {section.number}. {section.title}
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </Card>

      <Card className="mb-5 overflow-hidden p-0">
        <button onClick={() => setEditorOpen((value) => !value)} className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-4 text-left md:px-5">
          <div className="flex items-start gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300"><BookOpen size={18} /></div>
            <div>
              <div className="font-display text-base font-bold">Lengkapi bagian penguatan proposal</div>
              <p className="mt-1 text-xs text-muted">Tujuh bagian tambahan ini melengkapi keluaran tahap pembelajaran. Simpan sekali setelah selesai mengedit.</p>
              <p className="mt-1 text-[0.68rem] font-semibold text-brand-700 dark:text-brand-300">{fieldsFilled}/7 bagian sudah memiliki bahan</p>
            </div>
          </div>
          <span className="text-xs font-bold text-brand-700 dark:text-brand-300">{editorOpen ? 'Tutup editor' : 'Buka editor'} <span className="ml-1">{editorOpen ? '−' : '+'}</span></span>
        </button>
        {editorOpen && (
          <div className="border-t border-line px-4 py-4 md:px-5">
            <div className="grid gap-3 xl:grid-cols-2">
              {PROPOSAL_FIELDS.map((field) => (
                <div key={field.id} id={`editor-${field.id}`} className="scroll-mt-24 rounded-2xl border border-line p-3.5 md:p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-sm font-bold">{field.title}</h3>
                    <Chip className={(fieldDraft[field.id] ?? '').trim() ? 'bg-ok/10 text-ok' : 'bg-surface2 text-muted'}>{(fieldDraft[field.id] ?? '').trim() ? 'Terisi' : 'Belum diisi'}</Chip>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted">{field.why}</p>
                  <div className="mt-3 rounded-xl bg-surface2/70 p-3">
                    <div className="text-[0.65rem] font-bold uppercase tracking-wide text-muted">Pertanyaan yang perlu dijawab</div>
                    <ul className="mt-1.5 space-y-1">
                      {field.prompts.map((prompt) => <li key={prompt} className="text-xs leading-relaxed text-muted">• {prompt}</li>)}
                    </ul>
                  </div>
                  <textarea
                    value={fieldDraft[field.id] ?? ''}
                    onChange={(event) => setFieldDraft((current) => ({ ...current, [field.id]: event.target.value }))}
                    rows={6}
                    placeholder={field.placeholder}
                    className="mt-3 min-h-36 w-full resize-y rounded-xl border border-line bg-surface px-3 py-2.5 text-sm leading-relaxed outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-500/10"
                  />
                  <p className="mt-2 text-[0.68rem] leading-relaxed text-muted"><Lightbulb size={12} className="mr-1 inline text-amber-600" /> {field.example}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <p className="text-xs text-muted">Isian disimpan pada perangkat ini bersama artefak proposal. Gunakan sitasi dan data yang benar-benar dapat diverifikasi.</p>
              <Button onClick={saveProposalFields} disabled={!fieldsDirty}><Save size={15} /> Simpan bagian tambahan</Button>
            </div>
          </div>
        )}
      </Card>

      <Card className="mb-5">
        <div className="text-center">
          <div className="gov-label text-muted">Pratinjau Draf Proposal</div>
          <h2 className="mt-1 font-display text-2xl font-extrabold">{projectTitle}</h2>
          <p className="mt-1 text-sm text-muted">{profile.name || 'Peserta'} · Ruang Riset BPS Kota Jakarta Timur · {TANGGAL.format(new Date())}</p>
          <p className="mx-auto mt-3 max-w-3xl rounded-xl bg-amber-50 px-3 py-2 text-left text-xs leading-relaxed text-amber-900 dark:bg-amber-900/20 dark:text-amber-100">
            Draf ini merupakan kerangka kerja yang dirangkai dari artefak dan isian Anda. Sesuaikan urutan bab, format, gaya sitasi, dan persyaratan etik dengan pedoman institusi serta arahan pembimbing. Bagian yang belum dilakukan tidak boleh ditulis seolah-olah sudah menjadi hasil penelitian.
          </p>
        </div>
      </Card>

      <div className="space-y-4">
        {proposal.sections.map((section) => {
          const meta = STATUS_META[section.status];
          return (
            <Card key={section.id} id={`bagian-${section.id}`} className={`scroll-mt-20 ${section.status === 'kosong' ? 'border-dashed' : ''}`}>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-lg font-bold">{section.number}. {section.title}</h3>
                <Chip className={meta.className}>
                  {section.status === 'lengkap' || section.status === 'tidak_diperlukan'
                    ? <Check size={13} />
                    : section.status === 'sebagian' ? <CircleDashed size={13} /> : <PenLine size={13} />}
                  {meta.label}
                </Chip>
                {section.origin === 'artefak' && <Chip className="bg-surface2 text-muted">dari artefak</Chip>}
                {section.origin === 'refleksi' && <Chip className="bg-surface2 text-muted">dari refleksi Tahap {section.reflectionUsed?.replace('s', '')}</Chip>}
                {section.origin === 'campuran' && <Chip className="bg-surface2 text-muted">artefak + refleksi</Chip>}
                <Link to={editHref(section)} className="ml-auto inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline dark:text-brand-300">
                  {section.status === 'kosong' ? 'Isi sekarang' : 'Sunting'} <ArrowRight size={14} />
                </Link>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted">{section.guide}</p>
              {section.text ? (
                <div className="mt-3 space-y-2 text-sm leading-relaxed"><Markdown text={section.text} /></div>
              ) : section.status === 'tidak_diperlukan' ? (
                <p className="mt-2 text-sm text-muted">Hipotesis statistik tidak diwajibkan untuk rancangan penelitian deskriptif/eksploratif yang Anda pilih. Pastikan keputusan ini tetap sesuai dengan pertanyaan dan tujuan penelitian.</p>
              ) : (
                <p className="mt-2 text-sm text-muted">Belum diisi — {PROPOSAL_SECTIONS.find((definition) => definition.id === section.id)?.fieldId ? 'lengkapi editor bagian penguatan di atas.' : <>kerjakan di <Link to={`/modul/${section.moduleId}`} className="font-semibold text-brand-700 hover:underline dark:text-brand-300">{section.moduleLabel}</Link>.</>} {section.guide}</p>
              )}
              {section.status === 'sebagian' && <p className="mt-2 text-xs text-warn">Bahan masih berada di bawah ambang panjang awal atau masih mengandung keputusan yang belum ditetapkan. Lengkapi dan periksa substansinya.</p>}
              {section.note && <p className="mt-2 text-xs text-muted">{section.note}</p>}
            </Card>
          );
        })}
      </div>

      {(proposal.appendix.length > 0 || rsDraft) && (
        <Card className="mt-5">
          <h3 className="font-display text-lg font-bold">Lampiran — Catatan Proses</h3>
          <p className="mt-1 text-xs text-muted">Refleksi tahap dan draf dari Rancang Penelitian. Bukan bagian utama proposal, tetapi dapat membantu menelusuri keputusan dan proses penyusunan.</p>
          <div className="mt-3 space-y-4">
            {proposal.appendix.map((entry) => (
              <div key={entry.stageId}>
                <div className="text-sm font-bold">{entry.title}</div>
                <div className="mt-1 text-sm leading-relaxed"><Markdown text={entry.text} /></div>
              </div>
            ))}
            {rsDraft && (
              <div>
                <div className="text-sm font-bold">Draf Metode dan Rencana Hasil{rsDraft.title ? ` — “${rsDraft.title}”` : ''}</div>
                {rsDraft.method.trim() && <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{rsDraft.method}</p>}
                {rsDraft.result.trim() && <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{rsDraft.result}</p>}
              </div>
            )}
          </div>
        </Card>
      )}

      <div className="mt-6 flex flex-wrap justify-between gap-3">
        <Button variant="ghost" onClick={() => navigate('/workspace')}>Ke Ruang Kerja</Button>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => navigate('/navigator')}>Pilih Metode Analisis</Button>
          <Button variant="secondary" onClick={() => navigate('/peta')}>Lanjutkan pembelajaran <ArrowRight size={16} /></Button>
        </div>
      </div>
    </div>
  );
}
