import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, BookOpen, Check, Database, FileText, FlaskConical, NotebookPen, PartyPopper, PenLine, Signpost, Sparkles } from 'lucide-react';
import { clsx } from 'clsx';
import { moduleById, stageById } from '@/content';
import type { ActivityDef, ModuleStep } from '@/content/types';
import { useStore } from '@/lib/store';
import { XP, clampLessonPos } from '@/lib/engine';
import { ARTIFACT_META, upsertBlock } from '@/lib/artifacts';
import type { Block, BlockType } from '@/lib/types';
import { Button, Card, Chip, ProgressBar } from '@/components/ui';
import { JourneyNavigator } from '@/components/JourneyNavigator';
import { WritingAssist } from '@/components/WritingAssist';
import { Markdown } from '@/components/Markdown';
import { celebrate } from '@/lib/celebrate';

const STEP_META: Record<ModuleStep['kind'], { label: string; color: string }> = {
  hook: { label: 'Pemanasan', color: 'bg-phase-b/10 text-phase-b' },
  concept: { label: 'Konsep', color: 'bg-phase-a/10 text-phase-a' },
  example: { label: 'Contoh', color: 'bg-phase-c/10 text-phase-c' },
  try: { label: 'Latihan mandiri', color: 'bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300' },
  reflect: { label: 'Refleksi', color: 'bg-warn/10 text-warn' },
  summary: { label: 'Rangkuman', color: 'bg-ok/10 text-ok' },
};

type DeckCard = { kind: 'step'; step: ModuleStep } | { kind: 'activity'; activity: ActivityDef } | { kind: 'finish' };

// Kunci per modul: berpindah modul langsung (tanpa lewat Tahap) tidak boleh membawa posisi kartu lama.
export default function LessonPlayerRoute() {
  const { moduleId } = useParams();
  return <LessonPlayer key={moduleId} />;
}

function LessonPlayer() {
  const { moduleId } = useParams();
  const mod = moduleById.get(moduleId ?? '');
  const navigate = useNavigate();
  const progress = useStore((s) => s.progress);
  const completeActivity = useStore((s) => s.completeActivity);
  const startActivity = useStore((s) => s.startActivity);
  const awardXp = useStore((s) => s.awardXp);
  const toast = useStore((s) => s.toast);
  const lessonPos = useStore((s) => s.lessonPos);
  const setLessonPos = useStore((s) => s.setLessonPos);
  const recordModuleView = useStore((s) => s.recordModuleView);
  const recordedView = useRef<string | null>(null);
  const totalCards = mod ? mod.steps.length + mod.activities.length + 1 : 0;
  const wasDone = progress[`module:${moduleId}`]?.state === 'done';
  // Pelajaran yang belum tuntas dilanjutkan dari kartu terakhir (mis. setelah kembali dari simulasi atau lab).
  const [resumedFrom] = useState(() => (mod && !wasDone ? clampLessonPos(lessonPos[mod.id], totalCards) : 0));
  const [idx, setIdx] = useState(resumedFrom);
  const [resumeBannerOpen, setResumeBannerOpen] = useState(resumedFrom > 0);
  const [notesOpen, setNotesOpen] = useState(false);

  useEffect(() => {
    if (mod && recordedView.current !== mod.id) {
      recordedView.current = mod.id;
      recordModuleView(mod.id);
    }
  }, [mod?.id, recordModuleView]);

  useEffect(() => {
    if (mod && !wasDone) setLessonPos(mod.id, idx);
  }, [idx, mod?.id, wasDone, setLessonPos]);

  const deck: DeckCard[] = useMemo(() => {
    if (!mod) return [];
    return [
      ...mod.steps.map((step) => ({ kind: 'step', step }) as DeckCard),
      ...mod.activities.map((activity) => ({ kind: 'activity', activity }) as DeckCard),
      { kind: 'finish' },
    ];
  }, [mod?.id]);

  if (!mod) return <Card>Modul tidak ditemukan. <Link to="/peta" className="font-semibold text-brand-600">Kembali ke Peta Kurikulum</Link></Card>;

  const stage = stageById.get(mod.stageId)!;
  const card = deck[idx];
  const moduleDone = progress[`module:${mod.id}`]?.state === 'done';
  const actsPending = mod.activities.filter((a) => progress[a.id]?.state !== 'done').length;

  const finishModule = () => {
    if (actsPending > 0) {
      toast(`Masih ada ${actsPending} aktivitas yang belum diselesaikan pada modul ini.`, 'info');
      const firstPending = deck.findIndex((c) => c.kind === 'activity' && progress[c.activity.id]?.state !== 'done');
      if (firstPending >= 0) setIdx(firstPending);
      return;
    }
    if (!moduleDone) {
      completeActivity(`module:${mod.id}`, { xp: XP.lessonFinish });
      celebrate(true);
      toast(`Modul "${mod.title}" selesai. +${XP.lessonFinish} poin`, 'success');
    }
    setLessonPos(mod.id, 0);
    navigate(`/tahap/${mod.stageId}`);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center justify-between gap-3">
        <Link to={`/tahap/${mod.stageId}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={15} /> {stage.short}</Link>
        <button onClick={() => setNotesOpen(!notesOpen)} className={clsx('chip transition-colors', notesOpen ? 'bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300' : 'bg-surface2 text-muted hover:text-ink')} aria-expanded={notesOpen}>
          <NotebookPen size={13} /> Catatan
        </button>
      </div>

      <JourneyNavigator activeStageId={mod.stageId} compact />
      <div className="mb-1 text-xs font-semibold text-muted">Tahap {stage.order} · {stage.short}</div>
      <h1 className="mb-2 font-display text-lg font-extrabold leading-snug">{mod.title}</h1>
      <ProgressBar value={(idx + 1) / deck.length} className="mb-5" />

      {resumeBannerOpen && resumedFrom > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-50 px-4 py-2.5 text-sm dark:bg-brand-900/30">
          <span>Anda melanjutkan dari bagian {resumedFrom + 1} dari {deck.length}.</span>
          <span className="flex gap-3">
            <button className="font-semibold text-brand-700 hover:underline dark:text-brand-300" onClick={() => { setIdx(0); setResumeBannerOpen(false); }}>Mulai dari awal</button>
            <button className="text-muted hover:text-ink" onClick={() => setResumeBannerOpen(false)} aria-label="Tutup">Tutup</button>
          </span>
        </div>
      )}

      {notesOpen && <NotesPanel moduleId={mod.id} stageId={mod.stageId} />}

      <AnimatePresence mode="wait">
        <motion.div key={idx} initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -28 }} transition={{ duration: 0.2 }}>
          {card.kind === 'step' && (
            <Card>
              <Chip className={STEP_META[card.step.kind].color}>{STEP_META[card.step.kind].label}</Chip>
              <h2 className="mt-3 font-display text-xl font-extrabold leading-snug">{card.step.title}</h2>
              <div className="mt-4"><Markdown text={card.step.body} /></div>
              {card.step.keyTerms && card.step.keyTerms.length > 0 && (
                <div className="lesson-keyterms mt-5 rounded-xl bg-surface2/60 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted">Kata kunci</p>
                  <dl className="mt-2 space-y-1.5">
                    {card.step.keyTerms.map((k) => (
                      <div key={k.term} className="text-sm">
                        <dt className="inline font-semibold text-ink">{k.term}</dt>
                        <dd className="inline text-muted"> — {k.def}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
              {card.step.sources && card.step.sources.length > 0 && (
                <div className="lesson-sources mt-4 border-t border-line pt-3">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted">Rujukan</p>
                  <ul className="mt-2 space-y-1 text-xs leading-relaxed text-muted">
                    {card.step.sources.map((s, i) => (
                      <li key={i}>
                        <span>{s.author}{s.year ? ` (${s.year}). ` : '. '}<em className="text-ink/80">{s.title}</em>{s.note ? ` — ${s.note}` : ''}</span>
                        {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="ml-1.5 inline-flex font-semibold text-brand-700 underline decoration-brand-300 underline-offset-2 hover:text-brand-900 dark:text-brand-300">Lihat sumber ↗</a>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          )}

          {card.kind === 'activity' && (
            <ActivityCard activity={card.activity} stageId={mod.stageId} />
          )}

          {card.kind === 'finish' && (
            <Card className="text-center">
              <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200 }} className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-ok/10 text-ok">
                <PartyPopper size={30} />
              </motion.div>
              <h2 className="mt-4 font-display text-xl font-extrabold">{moduleDone ? 'Modul ini telah Anda selesaikan' : 'Anda berada di akhir modul'}</h2>
              <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
                {moduleDone
                  ? 'Anda dapat meninjau ulang modul ini kapan saja. Mengulang materi adalah bagian dari proses belajar.'
                  : actsPending > 0
                    ? `Masih ada ${actsPending} aktivitas yang belum dikumpulkan, termasuk refleksi. Kerjakan hingga tuntas sebelum menyelesaikan modul.`
                    : `Anda telah mempelajari ${mod.steps.length} langkah${mod.activities.length > 0 ? ' dan menuntaskan seluruh aktivitasnya' : ''}. Tekan "Selesaikan modul" untuk menyimpan pencapaian ini, lalu lanjutkan ke tahap berikutnya.`}
              </p>
              <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
                {!moduleDone && <Button size="lg" onClick={finishModule}><Sparkles size={17} /> Selesaikan modul (+{XP.lessonFinish} poin)</Button>}
                {moduleDone && <Button size="lg" onClick={() => navigate(`/tahap/${mod.stageId}`)}>Kembali ke tahap <ArrowRight size={17} /></Button>}
              </div>
            </Card>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="mt-5 flex items-center justify-between">
        <Button variant="ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}><ArrowLeft size={16} /> Sebelumnya</Button>
        <div className="flex gap-1.5" aria-hidden>
          {deck.map((_, i) => (
            <button key={i} disabled={i > idx + 1} onClick={() => setIdx(i)} className={clsx('h-2 rounded-full transition-all disabled:cursor-not-allowed disabled:opacity-40', i === idx ? 'w-6 bg-brand-500' : i < idx ? 'w-2 bg-brand-300' : 'w-2 bg-line')} aria-label={`Kartu ${i + 1}`} aria-current={i === idx ? 'step' : undefined} />
          ))}
        </div>
        {card.kind !== 'finish' ? (
          <Button variant="secondary" onClick={() => setIdx(Math.min(idx + 1, deck.length - 1))}>Berikutnya <ArrowRight size={16} /></Button>
        ) : <span className="w-24" />}
      </div>
    </div>
  );
}

function NotesPanel({ moduleId, stageId }: { moduleId: string; stageId: string }) {
  const artifacts = useStore((s) => s.artifacts);
  const projects = useStore((s) => s.projects);
  const saveArtifact = useStore((s) => s.saveArtifact);
  const toast = useStore((s) => s.toast);
  const artifact = artifacts.find((a) => a.projectId === projects[0]?.id && a.type === 'catatan');
  const blockId = `notes:${moduleId}`;
  const existing = artifact?.blocks.find((b) => b.id === blockId);
  const [text, setText] = useState(existing?.text ?? '');

  return (
    <Card className="mb-4 border-brand-200 dark:border-brand-800">
      <div className="mb-2 flex items-center gap-2 text-sm font-bold"><NotebookPen size={15} className="text-brand-500" /> Catatan modul ini</div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        placeholder="Catat poin penting dengan kata-kata Anda sendiri — menulis ulang membantu memperkuat pemahaman konsep."
        className="w-full rounded-xl border-2 border-line bg-surface px-3 py-2 text-sm focus:border-brand-500"
      />
      <Button
        size="sm"
        variant="secondary"
        className="mt-2"
        onClick={() => {
          const block: Block = { id: blockId, type: 'catatan', text };
          saveArtifact('catatan', stageId, ARTIFACT_META.catatan.title, upsertBlock(artifact?.blocks ?? [], block), 'Catatan modul');
          toast('Catatan tersimpan di Ruang Kerja', 'success');
        }}
      >
        <Check size={14} /> Simpan catatan
      </Button>
    </Card>
  );
}

function ActivityCard({ activity, stageId }: { activity: ActivityDef; stageId: string }) {
  const progress = useStore((s) => s.progress);
  const completeActivity = useStore((s) => s.completeActivity);
  const startActivity = useStore((s) => s.startActivity);
  const saveArtifact = useStore((s) => s.saveArtifact);
  const artifacts = useStore((s) => s.artifacts);
  const projects = useStore((s) => s.projects);
  const toast = useStore((s) => s.toast);
  const navigate = useNavigate();
  const done = progress[activity.id]?.state === 'done';

  const artifactType: BlockType = activity.type === 'reflect' ? 'refleksi' : ((activity.ref as BlockType) ?? 'catatan');
  const artifact = artifacts.find((a) => a.projectId === projects[0]?.id && a.type === artifactType);
  const existing = artifact?.blocks.find((b) => b.id === activity.id);
  const [text, setText] = useState(existing?.text ?? '');

  if (activity.type === 'sim' || activity.type === 'lab' || activity.type === 'navigator') {
    const target = activity.type === 'sim' ? `/playground/${activity.ref}` : activity.type === 'lab' ? '/datalab' : '/navigator';
    const Icon = activity.type === 'sim' ? FlaskConical : activity.type === 'lab' ? Database : Signpost;
    const desc = activity.type === 'sim'
      ? 'Simulasi interaktif: buat prediksi, amati hasilnya, lalu jelaskan. Tuntaskan seluruh checkpoint agar aktivitas ini tercatat selesai.'
      : activity.type === 'lab'
        ? 'Olah & Analisis Data: muat dataset, periksa profilnya, bersihkan, lalu lakukan eksplorasi. Selesaikan tahap pembersihan untuk menuntaskan aktivitas ini.'
        : 'Panduan pemilihan uji statistik. Simpan rencana analisis untuk menuntaskan aktivitas ini.';
    return (
      <Card>
        <Chip className="bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300"><Icon size={13} /> {activity.title}</Chip>
        <p className="mt-3 text-sm leading-relaxed text-muted">{desc}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={() => { startActivity(activity.id); navigate(`${target}?from=${activity.id}`); }}>
            <Icon size={16} /> {done ? 'Buka lagi' : 'Mulai sekarang'}
          </Button>
          {done && <Chip className="bg-ok/10 text-ok"><Check size={13} /> Sudah selesai</Chip>}
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <Chip className="bg-phase-c/10 text-phase-c">{activity.type === 'reflect' ? <PenLine size={13} /> : <FileText size={13} />} {activity.title}</Chip>
      <p className="mt-3 text-sm leading-relaxed text-muted">{activity.prompt}</p>
      <WritingAssist
        activityId={activity.id}
        hasDraft={Boolean(existing?.text?.trim())}
        onUseExample={(example) => setText((current) => current.trim() ? `${current.trim()}\n\n${example}` : example)}
      />
      <label htmlFor={`activity-answer-${activity.id}`} className="mt-4 block text-xs font-bold text-ink">Jawaban / draf penelitian Anda</label>
      <textarea
        id={`activity-answer-${activity.id}`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={7}
        aria-describedby={`activity-help-${activity.id}`}
        placeholder="Mulailah dengan kondisi yang Anda amati. Anda boleh menulis draf sederhana terlebih dahulu, lalu memperjelasnya."
        className="mt-1.5 w-full rounded-xl border-2 border-line bg-surface px-4 py-3 text-sm leading-relaxed focus:border-brand-500"
      />
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span id={`activity-help-${activity.id}`}>Tuliskan dengan kata-kata sendiri; draf boleh diperbaiki sebelum disimpan.</span>
        <span className="shrink-0 tabular-nums">{text.trim() ? text.trim().split(/\s+/).length : 0} kata</span>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          disabled={text.trim().length < 10}
          onClick={() => {
            const block: Block = { id: activity.id, type: artifactType, text: text.trim() };
            saveArtifact(artifactType, stageId, ARTIFACT_META[artifactType].title, upsertBlock(artifact?.blocks ?? [], block), activity.title);
            if (!done) {
              completeActivity(activity.id, { xp: activity.type === 'reflect' ? XP.reflect : XP.deliverable });
              celebrate(false);
              toast(`Artefak tersimpan. +${activity.type === 'reflect' ? XP.reflect : XP.deliverable} poin`, 'success');
            } else {
              toast('Perubahan tersimpan sebagai versi baru', 'success');
            }
          }}
        >
          <Check size={16} /> {done ? 'Simpan versi baru' : 'Simpan hasil kerja'}
        </Button>
      </div>
      {text.trim().length > 0 && text.trim().length < 10 && <p className="mt-2 text-xs text-warn">Jawaban belum mencapai 10 kata. Kembangkan lagi agar lebih konkret.</p>}
    </Card>
  );
}