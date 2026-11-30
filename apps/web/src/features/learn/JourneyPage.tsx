import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  CircleDot,
  ClipboardCheck,
  Clock3,
  FileCheck2,
  FlaskConical,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { PHASES, currentStageId, modules, stages, stageProgress, phaseQuizByPhase } from '@/content';
import { useStore } from '@/lib/store';
import { buildProposal } from '@/lib/proposal';
import { Card, Chip, PageHeader, ProgressBar } from '@/components/ui';
import { JourneyMap } from '@/components/JourneyMap';
import type { StageDef } from '@/content/types';
import type { Phase } from '@/lib/types';

const PHASES_ORDER: Phase[] = ['A', 'B', 'C'];

const STAGE_PROPOSAL_OUTPUTS: Record<string, string> = {
  s1: 'Arah topik dan catatan kesiapan peneliti',
  s2: 'Latar belakang dan rumusan masalah',
  s3: 'Pertanyaan, tujuan, dan hipotesis',
  s4: 'Kerangka konseptual, variabel, dan desain',
  s5: 'Populasi, sampel, instrumen, dan etika',
  s6: 'Prosedur serta pengendalian mutu data',
  s7: 'Matriks pertanyaan, estimand, metode, dan keluaran analisis',
  s8: 'Rencana interpretasi, ukuran efek, ketidakpastian, dan keterbatasan',
  s9: 'Draf proposal utuh dan daftar revisi',
};

const PHASE_GUIDANCE: Record<Phase, { promise: string; gate: string }> = {
  A: {
    promise: 'Menetapkan alasan, bukti awal, dan batas masalah penelitian.',
    gate: 'Masalah penelitian jelas, relevan, memiliki dasar bukti, dan realistis dijawab dengan data.',
  },
  B: {
    promise: 'Mengubah masalah menjadi rancangan yang dapat dilaksanakan dan diuji.',
    gate: 'Pertanyaan, desain, unit analisis, pengukuran, sampling, dan etika saling mendukung.',
  },
  C: {
    promise: 'Menyiapkan data, merencanakan analisis, dan menyusun argumen ilmiah.',
    gate: 'Metode menjawab pertanyaan, asumsi diperiksa, dan kesimpulan tidak melampaui bukti.',
  },
};

const PROPOSAL_STANDARDS = [
  {
    title: 'Masalah dan pertanyaan terarah',
    detail: 'Latar belakang menunjukkan bukti dan celah; setiap pertanyaan memiliki tujuan, populasi, konteks, dan keluaran yang jelas.',
  },
  {
    title: 'Desain dan unit analisis tepat',
    detail: 'Desain sesuai tujuan; unit analisis, waktu pengukuran, independensi, pasangan, pengulangan, atau pengelompokan dinyatakan.',
  },
  {
    title: 'Pengukuran dapat dipertanggungjawabkan',
    detail: 'Variabel memiliki definisi operasional, indikator, skala, sumber data, aturan pembentukan skor, serta bukti mutu instrumen yang relevan.',
  },
  {
    title: 'Sampling dan ukuran sampel beralasan',
    detail: 'Populasi sasaran, kerangka sampel, teknik pemilihan, kriteria, nonrespons, dan dasar ukuran sampel dijelaskan sesuai tujuan serta desain.',
  },
  {
    title: 'Rencana analisis dapat ditelusuri',
    detail: 'Setiap pertanyaan dipetakan ke variabel, estimand/parameter, metode, asumsi, diagnostik, penanganan data hilang, dan keluaran analisis.',
  },
  {
    title: 'Pelaporan dan etika terencana',
    detail: 'Rencana pelaporan memuat estimasi, ukuran efek, ketidakpastian, jumlah pengamatan, batas klaim, perlindungan data, dan referensi terverifikasi.',
  },
];

function StageOverview({ stage, progress }: { stage: StageDef; progress: Record<string, { state: string }> }) {
  const pct = stageProgress(stage.id, progress);
  const done = pct >= 1;
  const output = STAGE_PROPOSAL_OUTPUTS[stage.id] ?? stage.outcome;

  return (
    <details className="rounded-xl border border-line bg-surface">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 px-3.5 py-3 hover:bg-surface2/60">
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-extrabold ${done ? 'bg-ok/10 text-ok' : 'bg-surface2 text-muted'}`}>
          {done ? <CheckCircle2 size={16} /> : String(stage.order).padStart(2, '0')}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-bold">{stage.title}</span>
          <span className="mt-0.5 block text-[0.68rem] text-muted">{output}</span>
        </span>
        <span className="shrink-0 text-[0.68rem] font-semibold tabular-nums text-muted">{Math.round(pct * 100)}%</span>
      </summary>
      <div className="grid gap-3 border-t border-line px-3.5 py-3 md:grid-cols-2">
        <div>
          <p className="text-[0.62rem] font-extrabold uppercase tracking-wide text-muted">Pertanyaan pengarah</p>
          <p className="mt-1 text-xs leading-relaxed">{stage.researchQuestion}</p>
          <p className="mt-3 text-[0.62rem] font-extrabold uppercase tracking-wide text-muted">Hasil untuk proposal</p>
          <p className="mt-1 text-xs font-semibold leading-relaxed">{output}</p>
        </div>
        <div className="rounded-lg bg-brand-50/70 p-3 dark:bg-brand-900/15">
          <p className="flex items-center gap-1.5 text-[0.65rem] font-bold text-brand-800 dark:text-brand-200">
            <ShieldCheck size={13} /> Pemeriksaan mutu mandiri
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ink/80 dark:text-slate-200">{stage.qualityGate}</p>
          <details className="mt-2 border-t border-brand-200/70 pt-2 dark:border-brand-800">
            <summary className="cursor-pointer text-[0.68rem] font-semibold text-brand-800 dark:text-brand-200">Lihat bukti kerja yang diharapkan</summary>
            <ul className="mt-2 space-y-1.5">
              {stage.qualityEvidence.map((item) => (
                <li key={item} className="flex items-start gap-2 text-[0.68rem] leading-relaxed text-muted">
                  <CheckCircle2 size={12} className="mt-0.5 shrink-0 text-ok" /> {item}
                </li>
              ))}
            </ul>
          </details>
        </div>
      </div>
    </details>
  );
}

export default function JourneyPage() {
  const progress = useStore((s) => s.progress);
  const profile = useStore((s) => s.profile);
  const project = useStore((s) => s.projects[0]);
  const artifacts = useStore((s) => s.artifacts);
  const projectArtifacts = artifacts.filter((artifact) => artifact.projectId === project?.id);
  const proposal = buildProposal(projectArtifacts);

  const completedStages = stages.filter((stage) => stageProgress(stage.id, progress) >= 1).length;
  const journeyPercent = Math.round((completedStages / stages.length) * 100);
  const firstIncomplete = stages.find((stage) => stageProgress(stage.id, progress) < 1);
  const activeStageId = firstIncomplete ? currentStageId(progress, profile.diagnostic?.recommendedStart) : stages[stages.length - 1].id;
  const activeStage = stages.find((stage) => stage.id === activeStageId) ?? stages[0];
  const passedPhases = PHASES_ORDER.filter((phase) => progress[`phase-quiz:${phase}`]?.state === 'done').length;
  const estimatedMinutes = modules.reduce((sum, module) => sum + module.estMinutes, 0);
  const estimatedHours = Math.round((estimatedMinutes / 60) * 10) / 10;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jalur Belajar & Sertifikasi"
        subtitle="Peta Jalur Sertifikasi adalah kurikulum belajar statistik dan metode penelitian. Ikuti tahap yang direkomendasikan untuk membangun kompetensi; jalur ini tidak wajib diikuti sebagai urutan kerja saat Anda sedang mengerjakan penelitian."
      />

      <section className="relative overflow-hidden rounded-[1.65rem] border border-[#244a72] bg-[linear-gradient(125deg,#102a43_0%,#183f62_58%,#1b5b68_100%)] p-5 text-white shadow-lg md:p-7">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[38px] border-white/[0.045]" />
        <div className="relative grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-cyan-100">
              <BookOpenCheck size={14} /> 3 fase · 9 tahap
            </div>
            <h2 className="mt-4 max-w-2xl font-display text-2xl font-extrabold leading-tight tracking-tight md:text-3xl">
              Dari pertanyaan penelitian menjadi proposal yang dapat dipertanggungjawabkan.
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200">
              Pada setiap tahap, Anda membuat satu kelompok keputusan dan menyimpan hasilnya. Hasil tersebut menjadi bahan latar belakang, rancangan, metode, analisis, hingga naskah proposal.
            </p>
            <div className="mt-4 inline-flex max-w-full items-center gap-2 rounded-xl border border-white/15 bg-white/[0.08] px-3 py-2 text-xs text-slate-100">
              <FlaskConical size={14} className="shrink-0 text-cyan-200" />
              <span className="truncate">Proyek aktif: <strong className="text-white">{project?.title || 'Penelitian Anda'}</strong></span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-white/10 bg-white/[0.09] p-3.5">
              <div className="text-[0.65rem] font-bold uppercase tracking-wide text-slate-300">Perjalanan</div>
              <div className="mt-1 font-display text-2xl font-extrabold tabular-nums">{completedStages}<span className="text-sm font-semibold text-slate-300">/{stages.length}</span></div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-cyan-300" style={{ width: `${journeyPercent}%` }} /></div>
              <div className="mt-1.5 text-[0.65rem] text-slate-300">Tahap tuntas</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.09] p-3.5">
              <div className="text-[0.65rem] font-bold uppercase tracking-wide text-slate-300">Sertifikat fase</div>
              <div className="mt-1 font-display text-2xl font-extrabold tabular-nums">{passedPhases}<span className="text-sm font-semibold text-slate-300">/3</span></div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-emerald-300" style={{ width: `${(passedPhases / 3) * 100}%` }} /></div>
              <div className="mt-1.5 text-[0.65rem] text-slate-300">Fase lulus</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.09] p-3.5">
              <div className="text-[0.65rem] font-bold uppercase tracking-wide text-slate-300">Bahan proposal</div>
              <div className="mt-1 font-display text-2xl font-extrabold tabular-nums">{proposal.percent}<span className="text-sm font-semibold text-slate-300">%</span></div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-amber-300" style={{ width: `${proposal.percent}%` }} /></div>
              <div className="mt-1.5 text-[0.65rem] text-slate-300">Kelengkapan bahan</div>
            </div>
          </div>
        </div>

        <div className="relative mt-6 grid gap-3 border-t border-white/15 pt-5 md:grid-cols-[1fr_auto] md:items-center">
          <div className="flex min-w-0 items-start gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cyan-300/15 text-cyan-100"><CircleDot size={19} /></div>
            <div className="min-w-0">
              <div className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-cyan-100">{firstIncomplete ? `Langkah berikutnya · Tahap ${activeStage.order}` : 'Seluruh tahap pembelajaran selesai'}</div>
              <div className="mt-0.5 font-display text-base font-bold text-white">{firstIncomplete ? activeStage.title : 'Saatnya meninjau draf proposal'}</div>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-300">{firstIncomplete ? activeStage.qualityGate : 'Periksa keterkaitan setiap bagian, ketepatan metode, sumber pustaka, etika, dan kesesuaian dengan pedoman institusi.'}</p>
            </div>
          </div>
          <Link
            to={firstIncomplete ? `/tahap/${activeStage.id}` : '/proposal'}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-white px-4 text-xs font-bold text-[#163b5a] transition hover:bg-cyan-50"
          >
            {firstIncomplete ? 'Lanjutkan tahap' : 'Tinjau proposal'} <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <Card className="min-w-0 p-4 md:p-5">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold"><Target size={17} className="text-brand-600" /> Peta perjalanan penelitian</div>
              <p className="mt-1 text-xs leading-relaxed text-muted">Peta ini adalah navigasi utama. Pilih tahap untuk membuka materi dan aktivitasnya.</p>
            </div>
            <Chip className="bg-surface2 text-muted">{journeyPercent}% selesai</Chip>
          </div>
          <JourneyMap />
        </Card>

        <Card className="flex flex-col p-4 md:p-5">
          <div className="flex items-center gap-2 text-sm font-bold"><ClipboardCheck size={17} className="text-brand-600" /> Gerbang pembelajaran per fase</div>
          <p className="mt-1 text-xs leading-relaxed text-muted">Kuis fase memeriksa pemahaman materi. Selesaikan tahap dalam fase untuk membuka kuis dan sertifikat pembelajaran.</p>
          <div className="mt-4 space-y-3">
            {PHASES_ORDER.map((phase) => {
              const phaseStages = stages.filter((stage) => stage.phase === phase);
              const done = phaseStages.filter((stage) => stageProgress(stage.id, progress) >= 1).length;
              const pct = phaseStages.length ? done / phaseStages.length : 0;
              const quiz = phaseQuizByPhase.get(phase);
              const passed = progress[`phase-quiz:${phase}`]?.state === 'done';
              const incompleteStage = phaseStages.find((stage) => stageProgress(stage.id, progress) < 1);
              const phaseReady = !incompleteStage;
              const actionTarget = passed ? `/sertifikat/${phase}` : `/kuis/${phase}`;
              const actionLabel = passed ? 'Lihat sertifikat' : 'Mulai kuis fase';
              return (
                <div key={phase} className="rounded-xl border border-line p-3" style={{ borderLeftWidth: 4, borderLeftColor: PHASES[phase].color }}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-display text-sm font-bold">Fase {phase} · {PHASES[phase].name}</div>
                    <span className="text-xs font-semibold tabular-nums text-muted">{done}/{phaseStages.length} tahap</span>
                  </div>
                  <ProgressBar value={pct} className="mt-2" color={PHASES[phase].color} />
                  <p className="mt-2 text-xs leading-relaxed text-muted">{PHASE_GUIDANCE[phase].promise} {PHASE_GUIDANCE[phase].gate}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1 text-[0.68rem] font-semibold ${passed ? 'text-ok' : 'text-muted'}`}>
                      {passed ? <CheckCircle2 size={13} /> : <Target size={13} />}
                      {passed ? 'Kuis lulus' : phaseReady ? `Siap kuis · ${quiz?.items.length ?? 0} soal · ambang ${Math.round((quiz?.passingScore ?? 0) * 100)}%` : `${phaseStages.length - done} tahap tersisa`}
                    </span>
                    {phaseReady && (
                      <Link to={actionTarget} className="text-[0.68rem] font-bold text-brand-700 hover:underline dark:text-brand-300">
                        {actionLabel} <ArrowRight size={12} className="inline" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="font-display text-lg font-extrabold">Hasil kerja di setiap tahap</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">Daftar ini adalah ringkasan keluaran dan standar pemeriksaan mandiri. Gunakan peta di atas untuk berpindah tahap.</p>
        </div>
        {PHASES_ORDER.map((phase) => {
          const phaseStages = stages.filter((stage) => stage.phase === phase);
          const done = phaseStages.filter((stage) => stageProgress(stage.id, progress) >= 1).length;
          return (
            <details key={phase} className="rounded-2xl border border-line bg-surface" open={phase === activeStage.phase}>
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 px-4 py-3.5 hover:bg-surface2/50">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: PHASES[phase].color }} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold">Fase {phase} · {PHASES[phase].name}</span>
                  <span className="mt-0.5 block text-xs text-muted">{PHASE_GUIDANCE[phase].promise}</span>
                </span>
                <span className="text-xs font-semibold tabular-nums text-muted">{done}/{phaseStages.length} tuntas</span>
              </summary>
              <div className="space-y-2 border-t border-line bg-surface2/30 p-3">
                {phaseStages.map((stage) => <StageOverview key={stage.id} stage={stage} progress={progress} />)}
              </div>
            </details>
          );
        })}
      </section>

      <section className="rounded-2xl border border-line bg-surface p-4 md:p-5">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300"><ShieldCheck size={19} /></div>
          <div>
            <h2 className="font-display text-base font-bold">Standar mutu draf proposal yang dituju</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">Sebelum draf digunakan, periksa setidaknya enam aspek berikut. Ini adalah panduan telaah, bukan skor otomatis atau pengganti pembimbing dan pedoman institusi.</p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {PROPOSAL_STANDARDS.map((item, index) => (
            <div key={item.title} className="rounded-xl bg-surface2/70 p-3">
              <div className="flex items-center gap-2 text-xs font-bold"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-brand-100 text-[0.65rem] text-brand-800 dark:bg-brand-900/40 dark:text-brand-200">{index + 1}</span>{item.title}</div>
              <p className="mt-2 text-xs leading-relaxed text-muted">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      <Card className="flex flex-wrap items-center justify-between gap-4 p-4 md:p-5">
        <div className="flex items-start gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300"><FileCheck2 size={21} /></div>
          <div>
            <h3 className="font-display text-base font-bold">Draf Proposal Penelitian · {proposal.completeCount + proposal.notRequiredCount}/{proposal.sections.length} bagian tersedia/NA</h3>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted">{proposal.percent}% menunjukkan kelengkapan bahan berdasarkan isi minimum, bukan mutu ilmiah. Draf tetap perlu diperiksa dari sisi bukti, keselarasan, ketepatan metode, etika, referensi, dan pedoman institusi.</p>
            <div className="mt-2 max-w-md"><ProgressBar value={proposal.percent / 100} /></div>
          </div>
        </div>
        <Link to="/proposal" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-brand-600 px-4 text-xs font-bold text-white hover:bg-brand-700">
          Buka draf proposal <ArrowRight size={14} />
        </Link>
      </Card>

      <div className="flex flex-wrap items-center justify-center gap-2 text-center text-[0.68rem] text-muted">
        <Clock3 size={13} /> Estimasi materi inti ±{estimatedHours} jam.
        <span>·</span>
        <span>Sertifikat menandai penyelesaian pembelajaran, bukan sertifikasi profesi atau akreditasi kompetensi formal.</span>
      </div>
    </div>
  );
}
