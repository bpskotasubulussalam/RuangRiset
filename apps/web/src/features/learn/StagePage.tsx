import { Link, useNavigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, AlertTriangle, BadgeCheck, BookOpen, Check, CheckCircle2, Clock, FileText, FlaskConical, Database, ListChecks, ShieldCheck, Signpost, PenLine, Target } from 'lucide-react';
import { PHASES, skippableStageIds, stageById, stageModules, stageProgress, stageRefleksiId, stages } from '@/content';
import { useStore } from '@/lib/store';
import { XP } from '@/lib/engine';
import { ARTIFACT_META, upsertBlock } from '@/lib/artifacts';
import { Button, Card, Chip, PageHeader, ProgressBar } from '@/components/ui';
import { JourneyNavigator } from '@/components/JourneyNavigator';
import type { ActivityDef, StageDef } from '@/content/types';
import type { Block } from '@/lib/types';
import {
  REFLECTION_OTHER_ID,
  REFLECTION_UNDECIDED_ID,
  STAGE_REFLEKSI,
  buildReflectionSummary,
  readStructuredReflection,
  refleksiBlockId,
  type ReflectionAnswer,
  type StructuredReflection,
} from './refleksi';
import { celebrate } from '@/lib/celebrate';

const ACT_ICON: Record<ActivityDef['type'], typeof BookOpen> = {
  read: BookOpen,
  sim: FlaskConical,
  lab: Database,
  navigator: Signpost,
  reflect: PenLine,
  deliverable: FileText,
};

export default function StagePage() {
  const { stageId } = useParams();
  const stage = stageById.get(stageId ?? '');
  const progress = useStore((s) => s.progress);
  const recommendedStart = useStore((s) => s.profile.diagnostic?.recommendedStart);
  const navigate = useNavigate();

  if (!stage) return <PageHeader title="Tahap tidak ditemukan" subtitle="Kembali ke Peta Kurikulum." />;

  const mods = stageModules(stage.id);
  const phase = PHASES[stage.phase];
  const idx = stages.findIndex((s) => s.id === stage.id);
  const next = stages[idx + 1];
  const prog = stageProgress(stage.id, progress);
  const doneModules = mods.filter((mod) => progress[`module:${mod.id}`]?.state === 'done').length;
  const requiredActivities = mods.flatMap((mod) => mod.activities);
  const doneActivities = requiredActivities.filter((activity) => progress[activity.id]?.state === 'done').length;
  const reflectionDone = progress[stageRefleksiId(stage.id)]?.state === 'done';
  const nextIncompleteModule = mods.find((module) => progress[`module:${module.id}`]?.state !== 'done');
  const continueLabel = nextIncompleteModule
    ? `Lanjutkan ${nextIncompleteModule.title}`
    : !reflectionDone
      ? 'Isi refleksi keputusan'
      : next
        ? `Lanjut ke Tahap ${next.order}`
        : 'Buka draf proposal';
  const continueStage = () => {
    if (nextIncompleteModule) {
      navigate(`/modul/${nextIncompleteModule.id}`);
      return;
    }
    if (!reflectionDone) {
      document.getElementById('stage-reflection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    navigate(next ? `/tahap/${next.id}` : '/proposal');
  };

  return (
    <div>
      <Link to="/peta" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={15} /> Kembali ke ringkasan jalur</Link>
      <JourneyNavigator activeStageId={stage.id} />
      <PageHeader
        title={`Tahap ${stage.order}: ${stage.short}`}
        subtitle={stage.description}
        action={
          <Chip className="text-white" >
            <span style={{ color: phase.color }}>●</span> Fase {stage.phase} · {phase.name}
          </Chip>
        }
      />

      <Card className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ProgressBar value={prog} className="w-44" color={phase.color} />
            <span className="font-mono text-sm font-semibold">{Math.round(prog * 100)}%</span>
          </div>
          <div className="text-sm text-muted">Hasil tahap ini: <strong className="text-ink">{stage.outcome}</strong></div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-surface2 px-3 py-2">
            <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-muted">Modul selesai</p>
            <p className="mt-0.5 font-display text-lg font-extrabold">{doneModules}/{mods.length}</p>
          </div>
          <div className="rounded-xl bg-surface2 px-3 py-2">
            <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-muted">Aktivitas selesai</p>
            <p className="mt-0.5 font-display text-lg font-extrabold">{doneActivities}/{requiredActivities.length}</p>
          </div>
          <div className="rounded-xl bg-surface2 px-3 py-2">
            <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-muted">Refleksi</p>
            <p className={`mt-0.5 font-display text-lg font-extrabold ${reflectionDone ? 'text-ok' : 'text-warn'}`}>{reflectionDone ? 'Selesai' : 'Wajib'}</p>
          </div>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted">Tahap mencapai 100% setelah seluruh modul dan aktivitas wajib dituntaskan serta refleksi keputusan disimpan. Status ini mengukur penyelesaian aktivitas belajar, bukan validasi otomatis atas mutu ilmiah rancangan atau proposal Anda.</p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50/70 p-3 dark:border-brand-800 dark:bg-brand-900/20">
          <div className="min-w-0">
            <div className="text-[0.65rem] font-extrabold uppercase tracking-wide text-brand-700 dark:text-brand-300">Langkah berikutnya yang disarankan</div>
            <p className="mt-1 text-sm font-bold">{continueLabel}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">{nextIncompleteModule ? 'Lanjutkan materi dan selesaikan aktivitas di dalam modul ini.' : !reflectionDone ? 'Rangkum keputusan penelitian Anda agar dapat dibawa ke draf proposal.' : next ? 'Keputusan tahap ini sudah tersimpan. Lanjutkan ke tahap berikutnya.' : 'Tahap terakhir selesai. Periksa kelengkapan dan hubungan antarbagian proposal.'}</p>
          </div>
          <Button onClick={continueStage} size="sm"><ArrowRight size={15} /> {continueLabel}</Button>
        </div>
        {prog < 1 && skippableStageIds(recommendedStart).includes(stage.id) && (
          <p className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-xs text-ink/80 dark:bg-brand-900/30">
            Asesmen awal merekomendasikan titik mulai yang lebih lanjut. Anda boleh mempelajari tahap lain terlebih dahulu, tetapi tahap ini tetap wajib dituntaskan untuk memperoleh sertifikat fase terkait.
          </p>
        )}
        {prog < 1 && idx > 0 && stageProgress(stages[idx - 1].id, progress) < 1 && !skippableStageIds(recommendedStart).includes(stages[idx - 1].id) && (
          <p className="mt-3 rounded-xl bg-phase-b/10 px-3 py-2 text-xs text-ink/80">
            Tahap sebelumnya belum Anda selesaikan. Semua tahap terbuka, tetapi mengerjakan sesuai urutan menjaga konsistensi hasil penelitian Anda.
          </p>
        )}
      </Card>

      <StageDecisionGuide stage={stage} />

      <div className="space-y-4">
        {mods.map((m, moduleIndex) => {
          const doneActs = m.activities.filter((a) => progress[a.id]?.state === 'done').length;
          const moduleDone = progress[`module:${m.id}`]?.state === 'done';
          const mProg = moduleDone ? 1 : m.activities.length ? (doneActs / m.activities.length) * 0.85 : 0;
          return (
            <Card key={m.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="mb-1 text-[0.65rem] font-extrabold uppercase tracking-wide text-brand-700 dark:text-brand-300">Materi {moduleIndex + 1} dari {mods.length}</div>
                  <h3 className="font-display text-lg font-bold">{m.title}</h3>
                  <div className="mt-1 flex items-center gap-3 text-xs text-muted">
                    <span className="flex items-center gap-1"><Clock size={12} /> ±{m.estMinutes} menit</span>
                    <span>{m.steps.length} bagian materi</span>
                    <span>{m.activities.length} aktivitas</span>
                  </div>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[0.65rem] font-bold ${moduleDone ? 'bg-ok/10 text-ok' : nextIncompleteModule?.id === m.id ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300' : 'bg-surface2 text-muted'}`}>
                  {moduleDone ? 'Selesai' : nextIncompleteModule?.id === m.id ? 'Langkah aktif' : 'Menunggu urutan'}
                </span>
              </div>
              <ProgressBar value={mProg} className="mt-3" color={phase.color} />
              <p className="mt-1.5 text-xs text-muted">{moduleDone ? 'Materi dan aktivitas modul telah dituntaskan.' : m.activities.length > 0 && doneActs === m.activities.length ? 'Seluruh aktivitas sudah dikerjakan; modul masih perlu ditandai selesai melalui langkah berikutnya di atas.' : nextIncompleteModule?.id === m.id ? 'Modul ini akan dibuka melalui tombol langkah berikutnya di bagian atas.' : 'Modul ini dikerjakan setelah modul sebelumnya dituntaskan.'}</p>
              {moduleDone && <Link to={`/modul/${m.id}`} className="mt-2 inline-flex text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300">Tinjau ulang materi <ArrowRight size={12} className="ml-1" /></Link>}
              <div className="mt-3 flex flex-wrap gap-2">
                {m.activities.map((a) => {
                  const Icon = ACT_ICON[a.type];
                  const done = progress[a.id]?.state === 'done';
                  return (
                    <Chip key={a.id} className={done ? 'bg-ok/10 text-ok' : 'bg-surface2 text-muted'}>
                      <Icon size={13} /> {a.title} {done && <CheckCircle2 size={12} />}
                    </Chip>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>

      <StageReflection stageId={stage.id} />

      {stage.artifactType && (
        <Card className="mt-5 border-dashed">
          <div className="font-display text-sm font-bold">Hasil kerja tahap ini</div>
          <div className="mt-1 text-xs text-muted">{ARTIFACT_META[stage.artifactType].title} — {ARTIFACT_META[stage.artifactType].desc}</div>
          <p className="mt-2 text-xs leading-relaxed text-muted">Hasil yang Anda simpan akan masuk ke Ruang Kerja dan digunakan sebagai bahan penyusunan draf proposal.</p>
        </Card>
      )}
    </div>
  );
}

function StageDecisionGuide({ stage }: { stage: StageDef }) {
  return (
    <Card className="mb-5 overflow-hidden p-0">
      <div className="border-b border-line bg-surface2/70 px-4 py-4 md:px-5">
        <div className="flex items-center gap-2 text-[0.68rem] font-bold uppercase tracking-[0.13em] text-brand-700 dark:text-brand-300">
          <Target size={14} /> Panduan singkat tahap {stage.order}
        </div>
        <h2 className="mt-2 max-w-4xl font-display text-lg font-extrabold leading-snug">{stage.researchQuestion}</h2>
        <p className="mt-1.5 max-w-4xl text-xs leading-relaxed text-muted">Gunakan pertanyaan ini untuk menjaga fokus. Anda akan memahami konsep, mencoba contoh, lalu menyimpan hasil kerja penelitian Anda sendiri.</p>
      </div>
      <div className="grid gap-3 p-4 md:grid-cols-2 md:p-5">
        <div className="rounded-xl border border-line p-3.5">
          <div className="flex items-center gap-2 text-xs font-bold"><FileText size={15} className="text-brand-600" /> Hasil yang perlu disiapkan</div>
          <p className="mt-1.5 text-sm font-semibold">{stage.outcome}</p>
        </div>
        <div className="rounded-xl border border-ok/20 bg-ok/5 p-3.5">
          <div className="flex items-center gap-2 text-xs font-bold text-ok"><ShieldCheck size={15} /> Pemeriksaan mutu mandiri</div>
          <p className="mt-1.5 text-xs leading-relaxed">{stage.qualityGate}</p><p className="mt-2 text-[0.66rem] leading-relaxed text-muted">Gunakan sebagai pertanyaan telaah. Aplikasi tidak menilai kebenaran keputusan ini secara otomatis.</p>
        </div>
      </div>
      <details className="border-t border-line bg-surface">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-sm font-bold hover:bg-surface2/60 md:px-5">
          <span className="flex items-center gap-2"><ListChecks size={16} className="text-brand-600" /> Buka panduan lengkap tahap ini</span>
          <span className="text-xs font-semibold text-brand-700 dark:text-brand-300">Keputusan, bukti, contoh, dan kesalahan umum</span>
        </summary>
        <div className="grid gap-0 border-t border-line md:grid-cols-2">
          <div className="p-4 md:p-5">
            <div className="flex items-center gap-2 text-sm font-bold"><ListChecks size={16} className="text-brand-600" /> Yang perlu diputuskan</div>
            <ol className="mt-3 space-y-2.5">
              {stage.keyDecisions.map((item, index) => (
                <li key={item} className="flex items-start gap-2.5 text-xs leading-relaxed">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-50 text-[0.65rem] font-bold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">{index + 1}</span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="border-t border-line p-4 md:border-l md:border-t-0 md:p-5">
            <div className="flex items-center gap-2 text-sm font-bold"><BadgeCheck size={16} className="text-ok" /> Bukti kerja yang diharapkan</div>
            <ul className="mt-3 space-y-2.5">
              {stage.qualityEvidence.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-xs leading-relaxed text-muted"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-ok" /> <span>{item}</span></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="border-t border-line bg-brand-50/60 p-4 dark:bg-brand-900/10 md:px-5">
          <div className="flex items-center gap-2 text-xs font-bold text-brand-700 dark:text-brand-300"><FlaskConical size={14} /> Contoh penelitian berkelanjutan</div>
          <p className="mt-2 text-xs leading-relaxed text-ink/90 dark:text-slate-200">{stage.workedExample}</p>
          <p className="mt-2 text-[0.66rem] text-muted">Contoh ini bersifat ilustratif untuk belajar, bukan temuan empiris atau resep yang cocok untuk semua topik.</p>
        </div>
        <div className="border-t border-line bg-surface2/50 p-4 md:px-5">
          <div className="flex items-center gap-2 text-xs font-bold text-warn"><AlertTriangle size={14} /> Kesalahan yang perlu dihindari</div>
          <ul className="mt-2 grid gap-1.5 md:grid-cols-2">
            {stage.commonPitfalls.map((item) => <li key={item} className="text-xs leading-relaxed text-muted">• {item}</li>)}
          </ul>
        </div>
        {stage.advancedGuidance && stage.advancedGuidance.length > 0 && (
          <details className="border-t border-line bg-surface">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-sm font-bold hover:bg-surface2/60 md:px-5">
              <span className="flex items-center gap-2"><BookOpen size={16} className="text-brand-600" /> Pendalaman metodologis · {stage.advancedGuidance.length} topik</span>
              <span className="text-xs font-semibold text-brand-700 dark:text-brand-300">Buka materi lanjutan</span>
            </summary>
            <div className="grid gap-3 border-t border-line bg-surface2/30 p-4 md:grid-cols-3 md:p-5">
              {stage.advancedGuidance.map((item, index) => (
                <article key={item.title} className="rounded-xl border border-line bg-surface p-3.5">
                  <div className="text-[0.63rem] font-extrabold uppercase tracking-wide text-brand-700 dark:text-brand-300">Pendalaman {index + 1}</div>
                  <h3 className="mt-1.5 text-sm font-bold leading-snug">{item.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted">{item.body}</p>
                </article>
              ))}
            </div>
          </details>
        )}
      </details>
    </Card>
  );
}

function StageReflection({ stageId }: { stageId: string }) {
  const progress = useStore((s) => s.progress);
  const artifacts = useStore((s) => s.artifacts);
  const projects = useStore((s) => s.projects);
  const saveArtifact = useStore((s) => s.saveArtifact);
  const completeActivity = useStore((s) => s.completeActivity);
  const toast = useStore((s) => s.toast);

  const guide = STAGE_REFLEKSI[stageId];
  const done = progress[stageRefleksiId(stageId)]?.state === 'done';
  const artifact = artifacts.find((a) => a.projectId === projects[0]?.id && a.type === 'refleksi');
  const savedBlock = artifact?.blocks.find((b) => b.id === refleksiBlockId(stageId));
  const saved = savedBlock?.text ?? '';
  const savedStructured = readStructuredReflection(savedBlock?.meta);
  const [answers, setAnswers] = useState<Record<string, ReflectionAnswer>>(() => savedStructured?.answers ?? {});
  // Teks refleksi lama dipertahankan sebagai catatan tambahan saat pengguna memperbarui format lama.
  const [additionalNote, setAdditionalNote] = useState(() => savedStructured?.additionalNote ?? (savedStructured ? '' : saved));
  const [editing, setEditing] = useState(!done);

  if (!guide) return null;

  const updateAnswer = (questionId: string, patch: Partial<ReflectionAnswer>) => {
    setAnswers((current) => ({
      ...current,
      [questionId]: {
        selected: current[questionId]?.selected ?? [],
        otherText: current[questionId]?.otherText ?? '',
        rationale: current[questionId]?.rationale ?? '',
        ...patch,
      },
    }));
  };

  const toggleChoice = (questionId: string, optionId: string, type: 'single' | 'multiple') => {
    const current = answers[questionId] ?? { selected: [], otherText: '', rationale: '' };
    let selected: string[];
    if (type === 'single') {
      selected = current.selected.includes(optionId) ? [] : [optionId];
    } else if (optionId === REFLECTION_UNDECIDED_ID) {
      selected = current.selected.includes(optionId) ? [] : [optionId];
    } else {
      const withoutUndecided = current.selected.filter((id) => id !== REFLECTION_UNDECIDED_ID);
      selected = withoutUndecided.includes(optionId)
        ? withoutUndecided.filter((id) => id !== optionId)
        : [...withoutUndecided, optionId];
    }
    updateAnswer(questionId, { selected });
  };

  const isAnswered = (questionId: string) => {
    const answer = answers[questionId];
    if (!answer?.selected.length) return false;
    return !answer.selected.includes(REFLECTION_OTHER_ID) || !!answer.otherText?.trim();
  };
  const answeredCount = guide.questions.filter((q) => isAnswered(q.id)).length;
  const missing = guide.questions.filter((q) => q.required && !isAnswered(q.id));
  const canSave = missing.length === 0;
  const selectedApproach = answers.s4_approach?.selected[0];

  const simpan = () => {
    if (!canSave) {
      toast(`Lengkapi ${missing.length} pertanyaan yang belum dijawab. Anda boleh memilih “Belum diputuskan” bila memang belum memiliki dasar.`, 'info');
      return;
    }
    const data: StructuredReflection = { version: 1, answers, additionalNote: additionalNote.trim() };
    const summary = buildReflectionSummary(stageId, data);
    const block: Block = {
      id: refleksiBlockId(stageId),
      type: 'refleksi',
      text: summary,
      meta: { reflectionV1: data },
    };
    saveArtifact('refleksi', stageId, ARTIFACT_META.refleksi.title, upsertBlock(artifact?.blocks ?? [], block), `Refleksi terstruktur tahap ${stageId}`);
    if (!done) completeActivity(stageRefleksiId(stageId), { xp: XP.reflect });
    setEditing(false);
    celebrate(true);
    toast(done ? 'Refleksi terstruktur diperbarui. Pilihan tersimpan dan dirangkai ke proposal.' : `Refleksi tersimpan. +${XP.reflect} poin`, 'success');
  };

  return (
    <Card id="stage-reflection" className="mt-5 scroll-mt-24 border-warn/40">
      <div className="flex flex-wrap items-center gap-2">
        <PenLine size={17} className="text-warn" />
        <h3 className="font-display text-lg font-bold">Refleksi & Keputusan Penelitian</h3>
        {done
          ? <Chip className="bg-ok/10 text-ok"><CheckCircle2 size={13} /> Sudah disimpan</Chip>
          : <Chip className="bg-warn/10 text-warn">Wajib diisi</Chip>}
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted">{guide.intro}</p>
      {stageId === 's4' && (selectedApproach === 'qualitative' || selectedApproach === 'mixed') && (
        <p className="mt-3 rounded-xl border border-warn/30 bg-warn/10 px-3 py-2 text-xs leading-relaxed text-warn">
          Catatan jalur belajar: kurikulum yang tersedia saat ini terutama membahas penelitian kuantitatif. Pilihan pendekatan Anda tetap disimpan, tetapi materi tambahan tentang desain, sampling, analisis, dan validitas kualitatif/metode campuran perlu disediakan sebelum aplikasi dapat membimbing jalur ini secara lengkap.
        </p>
      )}

      {editing ? (
        <>
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-surface2 px-3 py-2">
            <div>
              <p className="text-sm font-semibold">Jawaban terisi</p>
              <p className="text-xs text-muted">Pilih satu atau beberapa opsi sesuai petunjuk. Setiap pertanyaan juga menyediakan isian manual.</p>
            </div>
            <span className="shrink-0 font-mono text-sm font-bold">{answeredCount}/{guide.questions.length}</span>
          </div>
          <div className="mt-4 space-y-4">
            {guide.questions.map((q, index) => {
              const answer = answers[q.id] ?? { selected: [], otherText: '', rationale: '' };
              const isSingle = q.type === 'single';
              const manualSelected = answer.selected.includes(REFLECTION_OTHER_ID);
              const undecidedSelected = answer.selected.includes(REFLECTION_UNDECIDED_ID);
              const choices = [
                ...q.options,
                { id: REFLECTION_UNDECIDED_ID, label: 'Belum dapat ditentukan', description: 'Simpan sebagai keputusan terbuka. Sistem akan menandainya sebagai hal yang perlu ditinjau, bukan keputusan final.' },
              ];
              return (
                <section key={q.id} className="rounded-2xl border border-line bg-surface p-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">{index + 1}</span>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm font-bold leading-relaxed">{q.prompt}</h4>
                      <p className="mt-1 text-xs leading-relaxed text-muted">{q.help}</p>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {choices.map((item) => {
                          const selected = answer.selected.includes(item.id);
                          return (
                            <label key={item.id} className={`flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 transition-colors ${selected ? 'border-brand-400 bg-brand-50/70 dark:border-brand-700 dark:bg-brand-900/20' : 'border-line hover:border-brand-300'}`}>
                              <input
                                type={isSingle ? 'radio' : 'checkbox'}
                                name={`reflection-${stageId}-${q.id}`}
                                checked={selected}
                                onChange={() => toggleChoice(q.id, item.id, q.type)}
                                className="mt-0.5 accent-brand-600"
                              />
                              <span className="min-w-0">
                                <span className="block text-sm font-semibold">{item.label}</span>
                                <span className="mt-0.5 block text-xs leading-relaxed text-muted">{item.description}</span>
                              </span>
                            </label>
                          );
                        })}
                        <label className={`flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 transition-colors ${manualSelected ? 'border-brand-400 bg-brand-50/70 dark:border-brand-700 dark:bg-brand-900/20' : 'border-line hover:border-brand-300'}`}>
                          <input
                            type={isSingle ? 'radio' : 'checkbox'}
                            name={`reflection-${stageId}-${q.id}`}
                            checked={manualSelected}
                            onChange={() => toggleChoice(q.id, REFLECTION_OTHER_ID, q.type)}
                            className="mt-0.5 accent-brand-600"
                          />
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold">Pilihan saya tidak tercantum</span>
                            <span className="mt-0.5 block text-xs leading-relaxed text-muted">Tulis jawaban sendiri bila opsi yang tersedia belum sesuai.</span>
                          </span>
                        </label>
                      </div>
                      {manualSelected && (
                        <textarea
                          value={answer.otherText ?? ''}
                          onChange={(e) => updateAnswer(q.id, { otherText: e.target.value })}
                          rows={2}
                          placeholder="Tuliskan pilihan atau keputusan Anda..."
                          className="mt-2 w-full rounded-xl border border-brand-300 bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
                        />
                      )}
                      {!undecidedSelected && (
                        <label className="mt-3 block">
                          <span className="text-xs font-semibold text-muted">Alasan atau konteks pilihan (opsional)</span>
                          <textarea
                            value={answer.rationale ?? ''}
                            onChange={(e) => updateAnswer(q.id, { rationale: e.target.value })}
                            rows={2}
                            placeholder="Mengapa pilihan ini paling sesuai dengan penelitian Anda? Adakah bukti atau pertimbangan awal?"
                            className="mt-1 w-full rounded-xl border border-line bg-surface2/50 px-3 py-2 text-sm focus:border-brand-400 focus:outline-none"
                          />
                        </label>
                      )}
                      {undecidedSelected && (
                        <p className="mt-2 rounded-lg bg-warn/10 px-3 py-2 text-xs leading-relaxed text-warn">Pilihan ini akan masuk ke draf sebagai keputusan yang belum ditetapkan. Anda dapat melengkapinya setelah mempelajari materi atau berdiskusi dengan pembimbing.</p>
                      )}
                    </div>
                  </div>
                </section>
              );
            })}
          </div>

          <label className="mt-4 block">
            <span className="text-sm font-semibold">Catatan tambahan (opsional)</span>
            <span className="mt-0.5 block text-xs text-muted">Gunakan untuk konteks atau pemikiran yang belum terwakili oleh pilihan. Catatan refleksi lama Anda tetap dipertahankan di sini.</span>
            <textarea
              value={additionalNote}
              onChange={(e) => setAdditionalNote(e.target.value)}
              rows={3}
              placeholder="Tambahkan catatan, pertanyaan, atau hal yang masih ingin Anda diskusikan..."
              className="mt-2 w-full rounded-xl border-2 border-line bg-surface px-4 py-3 text-sm leading-relaxed focus:border-brand-500"
            />
          </label>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <span className={`text-xs ${canSave ? 'text-muted' : 'text-warn'}`}>
              {canSave ? 'Semua pertanyaan sudah memiliki jawaban.' : `${missing.length} pertanyaan belum dijawab; pilih opsi atau “Belum dapat ditentukan”.`}
            </span>
            <div className="flex gap-2">
              {done && <Button variant="ghost" onClick={() => setEditing(false)}>Batal</Button>}
              <Button disabled={!canSave} onClick={simpan}><Check size={16} /> {done ? 'Simpan perubahan' : 'Simpan refleksi'}</Button>
            </div>
          </div>
        </>
      ) : (
        <div className="mt-4">
          <div className="rounded-xl bg-surface2/60 px-4 py-3">
            <p className="text-xs font-bold uppercase tracking-wide text-muted">Ringkasan yang tersimpan</p>
            {savedStructured ? (
              <div className="mt-3 space-y-3">
                {guide.questions.map((q) => {
                  const answer = savedStructured.answers[q.id];
                  if (!answer?.selected.length) return null;
                  const labels = answer.selected.map((id) => id === REFLECTION_OTHER_ID
                    ? `Pilihan manual: ${answer.otherText ?? ''}`
                    : id === REFLECTION_UNDECIDED_ID
                      ? 'Belum diputuskan'
                      : q.options.find((item) => item.id === id)?.label ?? id);
                  return (
                    <div key={q.id}>
                      <p className="text-xs font-semibold text-muted">{q.prompt}</p>
                      <p className="mt-1 text-sm leading-relaxed">{labels.join('; ')}</p>
                      {answer.rationale?.trim() && <p className="mt-1 text-xs text-muted">Alasan: {answer.rationale}</p>}
                    </div>
                  );
                })}
                {savedStructured.additionalNote?.trim() && <p className="whitespace-pre-wrap border-t border-line pt-3 text-sm leading-relaxed">{savedStructured.additionalNote}</p>}
              </div>
            ) : (
              <>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{saved || 'Belum ada jawaban tersimpan.'}</p>
                {saved && <p className="mt-2 text-xs text-muted">Ini merupakan refleksi versi sebelumnya. Saat diperbarui, teks lama akan tetap dibawa sebagai catatan tambahan.</p>}
              </>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => setEditing(true)}><PenLine size={14} /> {savedStructured ? 'Ubah pilihan' : 'Perbarui ke refleksi terstruktur'}</Button>
          </div>
        </div>
      )}
    </Card>
  );
}
