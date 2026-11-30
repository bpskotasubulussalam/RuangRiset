import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Award, Check, Lightbulb, RotateCcw, Send, X } from 'lucide-react';
import { clsx } from 'clsx';
import { PHASES, stageProgress, stages, phaseQuizByPhase, skillById } from '@/content';
import type { QuizItem } from '@/content/types';
import { useStore } from '@/lib/store';
import { XP } from '@/lib/engine';
import { Button, Card, Chip, PageHeader, ProgressBar, Slider } from '@/components/ui';
import { celebrate } from '@/lib/celebrate';

type Answer =
  | { kind: 'choice'; selected: string | null }
  | { kind: 'order'; order: string[] }
  | { kind: 'match'; pairs: Record<string, string> }
  | { kind: 'numeric'; value: string }
  | { kind: 'estimate'; value: number | null };

function emptyAnswer(item: QuizItem): Answer {
  switch (item.type) {
    case 'mcq':
    case 'tf':
      return { kind: 'choice', selected: null };
    case 'order':
      return { kind: 'order', order: [] };
    case 'match':
      return { kind: 'match', pairs: {} };
    case 'numeric':
      return { kind: 'numeric', value: '' };
    case 'estimate':
      return { kind: 'estimate', value: null };
  }
}

function isAnswered(item: QuizItem, a: Answer): boolean {
  switch (a.kind) {
    case 'choice':
      return a.selected !== null;
    case 'order':
      return a.order.length === (item.items?.length ?? 0);
    case 'match':
      return Object.keys(a.pairs).length === (item.pairs?.length ?? 0);
    case 'numeric':
      return a.value.trim() !== '';
    case 'estimate':
      return a.value !== null;
  }
}

function isCorrect(item: QuizItem, a: Answer): boolean {
  switch (item.type) {
    case 'mcq':
    case 'tf':
      return a.kind === 'choice' && !!item.options?.find((o) => o.id === a.selected)?.correct;
    case 'order':
      return a.kind === 'order' && a.order.length === item.items!.length && a.order.every((v, i) => v === item.items![i]);
    case 'match':
      return a.kind === 'match' && item.pairs!.every((p) => a.pairs[p.left] === p.right);
    case 'numeric': {
      if (a.kind !== 'numeric' || a.value.trim() === '') return false;
      const v = Number(a.value.replace(',', '.'));
      return Number.isFinite(v) && Math.abs(v - (item.answer ?? 0)) <= (item.tolerance ?? 0);
    }
    case 'estimate':
      return a.kind === 'estimate' && a.value !== null && Math.abs(a.value - (item.answer ?? 0)) <= (item.tolerance ?? 0);
  }
}

const TYPE_LABEL: Record<QuizItem['type'], string> = {
  mcq: 'Pilihan ganda',
  tf: 'Benar / Salah',
  order: 'Mengurutkan',
  match: 'Mencocokkan',
  numeric: 'Isian numerik',
  estimate: 'Estimasi',
};

export default function PhaseQuizPage() {
  const { phaseId = '' } = useParams();
  const quiz = phaseQuizByPhase.get(phaseId as 'A' | 'B' | 'C');
  const navigate = useNavigate();
  const progress = useStore((s) => s.progress);
  const completeActivity = useStore((s) => s.completeActivity);
  const recordQuizItem = useStore((s) => s.recordQuizItem);
  const toast = useStore((s) => s.toast);

  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Answer>>(() => Object.fromEntries((quiz?.items ?? []).map((q) => [q.id, emptyAnswer(q)])));
  const [orderPool, setOrderPool] = useState<Record<string, string[]>>(() => Object.fromEntries((quiz?.items ?? []).filter((q) => q.items).map((q) => [q.id, [...q.items!].reverse()])));
  const [matchPool, setMatchPool] = useState<Record<string, string[]>>(() => Object.fromEntries((quiz?.items ?? []).filter((q) => q.pairs).map((q) => [q.id, q.pairs!.map((p) => p.right).reverse()])));
  const [submitted, setSubmitted] = useState(false);
  const [showExplain, setShowExplain] = useState<string | null>(null);

  const phaseStages = useMemo(() => stages.filter((s) => s.phase === phaseId).sort((a, b) => a.order - b.order), [phaseId]);
  const materialsDone = phaseStages.length > 0 && phaseStages.every((s) => stageProgress(s.id, progress) >= 1);
  const prior = progress[`phase-quiz:${phaseId}`];

  if (!quiz) {
    return (
      <div className="space-y-4">
        <PageHeader title="Kuis fase tidak ditemukan" subtitle="Fase yang Anda buka tidak tersedia dalam kurikulum." />
        <Button onClick={() => navigate('/peta')}>Kembali ke Peta Kurikulum</Button>
      </div>
    );
  }

  if (!materialsDone) {
    const incompleteStages = phaseStages.filter((stage) => stageProgress(stage.id, progress) < 1);
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <PageHeader title={`Kuis Akhir Fase ${phaseId}`} subtitle="Kuis sumatif dibuka setelah seluruh modul, aktivitas, dan refleksi pada fase ini selesai." />
        <Card className="border-warn/40 p-5">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-warn/10 p-2 text-warn"><Lightbulb size={20} /></div>
            <div>
              <h2 className="font-display font-bold">Kuis masih terkunci</h2>
              <p className="mt-1 text-sm text-muted">Tuntaskan semua modul (termasuk aktivitas di dalamnya) dan refleksi pada setiap tahap. Diagnostik awal hanya memberi rekomendasi titik mulai; tidak menghapus syarat sertifikat.</p>
            </div>
          </div>
          <div className="mt-4 space-y-2">
            {incompleteStages.map((stage) => (
              <Link key={stage.id} to={`/tahap/${stage.id}`} className="flex items-center justify-between rounded-xl bg-surface2 px-3 py-2.5 text-sm hover:bg-line">
                <span><strong>Tahap {stage.order}.</strong> {stage.short}</span>
                <span className="font-mono text-xs text-muted">{Math.round(stageProgress(stage.id, progress) * 100)}%</span>
              </Link>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/peta"><Button variant="secondary">Buka jalur sertifikasi</Button></Link>
            <Link to="/"><Button variant="ghost">Kembali ke Beranda</Button></Link>
          </div>
        </Card>
      </div>
    );
  }

  const phase = PHASES[phaseId];
  const items = quiz.items;
  const item = items[idx];
  const answer = answers[item.id];
  const answeredCount = items.filter((q) => isAnswered(q, answers[q.id])).length;

  const setAnswer = (patch: Answer) => setAnswers((s) => ({ ...s, [item.id]: patch }));

  const grade = () => items.map((q) => ({ item: q, answered: isAnswered(q, answers[q.id]), correct: isCorrect(q, answers[q.id]) }));
  const results = submitted ? grade() : [];
  const correctCount = results.filter((r) => r.correct).length;
  const score = items.length ? correctCount / items.length : 0;
  const passed = score >= quiz.passingScore;

  const submit = () => {
    const g = grade();
    for (const r of g) recordQuizItem(r.item.id, r.item.skill, r.correct, 'quiz');
    setSubmitted(true);
    if (passed) {
      completeActivity(`phase-quiz:${phaseId}`, { score, xp: XP.quizFinish });
      celebrate(true);
      toast(`Kuis ${phase.name} tuntas dengan nilai ${Math.round(score * 100)}. Sertifikat tersedia.`, 'success');
    } else {
      toast(`Nilai Anda ${Math.round(score * 100)}. Ambang kelulusan ${Math.round(quiz.passingScore * 100)} — pelajari pembahasan, lalu ulangi.`, 'info');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const restart = () => {
    setAnswers(Object.fromEntries(items.map((q) => [q.id, emptyAnswer(q)])));
    setSubmitted(false);
    setIdx(0);
    setShowExplain(null);
  };

  if (submitted) {
    return (
      <div className="space-y-4">
        <PageHeader title={`Hasil Kuis — ${phase.name}`} subtitle="Setiap butir dilengkapi pembahasan. Butir yang belum tepat otomatis masuk jadwal Tinjauan Berkala." />
        <Card className={clsx('p-5 text-center', passed ? 'border-ok/40' : 'border-warn/40')}>
          <div className={clsx('mx-auto flex h-14 w-14 items-center justify-center rounded-full', passed ? 'bg-ok/10 text-ok' : 'bg-warn/10 text-warn')}>
            <Award size={26} />
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold">{Math.round(score * 100)}</p>
          <p className="mt-1 text-sm text-muted">
            {correctCount} dari {items.length} butir dijawab tepat. Ambang kelulusan: {Math.round(quiz.passingScore * 100)}%.
          </p>
          <div className="mx-auto mt-4 max-w-xs">
            <ProgressBar value={score} color={passed ? 'var(--color-ok)' : 'var(--color-warn)'} />
          </div>
          <p className={clsx('mt-3 text-sm font-semibold', passed ? 'text-ok' : 'text-warn')}>
            {passed ? 'Fase dinyatakan tuntas — sertifikat dapat diterbitkan.' : prior?.state === 'done' ? `Percobaan ini belum mencapai ambang kelulusan. Nilai terbaik ${Math.round((prior.score ?? 0) * 100)} tetap tersimpan untuk sertifikat.` : 'Kuis belum mencapai ambang kelulusan. Ulangi setelah mempelajari pembahasan.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {passed && (
              <Link to={`/sertifikat/${phaseId}`}>
                <Button>
                  <Award size={16} /> Lihat Sertifikat
                </Button>
              </Link>
            )}
            <Button variant="secondary" onClick={restart}>
              <RotateCcw size={16} /> Kerjakan Ulang
            </Button>
            <Link to="/tinjauan">
              <Button variant="ghost">Tinjauan Berkala</Button>
            </Link>
            <Link to="/peta">
              <Button variant="ghost">Peta Kurikulum</Button>
            </Link>
          </div>
        </Card>

        <div className="space-y-3">
          {results.map((r, i) => (
            <Card key={r.item.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-3">
                  <span className={clsx('mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white', r.correct ? 'bg-ok' : 'bg-bad')}>
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-semibold leading-snug">{r.item.prompt}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span className="chip bg-surface2">{TYPE_LABEL[r.item.type]}</span>
                      <span className="chip bg-surface2">{skillById.get(r.item.skill)?.name ?? r.item.skill}</span>
                      {!r.answered && <span className="font-semibold text-warn">Tidak dijawab</span>}
                    </div>
                  </div>
                </div>
                <button onClick={() => setShowExplain(showExplain === r.item.id ? null : r.item.id)} className="chip bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300" aria-expanded={showExplain === r.item.id}>
                  <Lightbulb size={13} /> {showExplain === r.item.id ? 'Tutup' : 'Pembahasan'}
                </button>
              </div>
              {showExplain === r.item.id && <ExplainBlock item={r.item} answer={answers[r.item.id]} correct={r.correct} />}
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/peta" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft size={15} /> Peta Kurikulum
      </Link>
      <PageHeader
        title={quiz.title}
        subtitle={quiz.intro}
        action={
          <Chip className="text-white">
            <span style={{ color: phase.color }}>●</span> {items.length} butir · tanpa batas waktu · ambang {Math.round(quiz.passingScore * 100)}
          </Chip>
        }
      />

      {prior?.state === 'done' && (
        <Card className="mb-4 border-ok/40 p-4 text-sm text-ink/80">
          Anda telah lulus kuis fase ini. Nilai terbaik yang dipakai untuk sertifikat: {Math.round((prior.score ?? 0) * 100)}. Percobaan berikutnya tidak akan menurunkan nilai tersebut.
        </Card>
      )}

      <Card className="mb-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ProgressBar value={(idx + 1) / items.length} className="w-40" color={phase.color} />
            <span className="font-mono text-sm font-semibold">
              {idx + 1}/{items.length}
            </span>
          </div>
          <span className="text-sm text-muted">
            Terjawab: <strong className="text-ink">{answeredCount}</strong> dari {items.length}
          </span>
        </div>
        <div className="mt-3 grid grid-cols-10 gap-1.5" role="navigation" aria-label="Navigasi butir soal">
          {items.map((q, i) => {
            const done = isAnswered(q, answers[q.id]);
            return (
              <button
                key={q.id}
                onClick={() => setIdx(i)}
                aria-label={`Butir ${i + 1}${done ? ' (telah dijawab)' : ''}`}
                className={clsx(
                  'flex h-9 items-center justify-center rounded-lg border-2 text-xs font-bold transition-colors',
                  i === idx ? 'border-brand-500 bg-brand-500 text-white' : done ? 'border-brand-300 bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300' : 'border-line bg-surface text-muted hover:border-brand-300',
                )}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </Card>

      <motion.div key={item.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.18 }}>
        <Card>
          <div className="mb-1 flex items-center gap-2">
            <span className="chip bg-surface2 text-muted">{TYPE_LABEL[item.type]}</span>
            <span className="chip bg-surface2 text-muted">Tingkat {item.difficulty}</span>
            {item.hint && <HintChip text={item.hint} />}
          </div>
          <h3 className="font-display text-lg font-bold leading-snug">{item.prompt}</h3>
          <div className="mt-4">
            <AnswerEditor
              item={item}
              answer={answer}
              onChange={setAnswer}
              orderPool={orderPool[item.id] ?? []}
              onPoolReset={() => setOrderPool((p) => ({ ...p, [item.id]: [...(item.items ?? [])].reverse() }))}
              matchPool={matchPool[item.id] ?? []}
            />
          </div>
        </Card>
      </motion.div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <Button variant="ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>
          <ArrowLeft size={16} /> Sebelumnya
        </Button>
        {idx + 1 < items.length ? (
          <Button variant="secondary" onClick={() => setIdx(idx + 1)}>
            Berikutnya <ArrowRight size={16} />
          </Button>
        ) : (
          <Button size="lg" disabled={answeredCount < items.length} onClick={submit}>
            <Send size={16} /> Kumpulkan Jawaban
          </Button>
        )}
      </div>
      {idx + 1 === items.length && answeredCount < items.length && (
        <p className="mt-2 text-right text-xs text-warn">Jawab seluruh butir sebelum mengumpulkan. Sisa: {items.length - answeredCount}.</p>
      )}
    </div>
  );
}

function HintChip({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span>
      <button onClick={() => setOpen(!open)} className="chip bg-phase-b/10 text-phase-b" aria-expanded={open}>
        <Lightbulb size={13} /> Petunjuk
      </button>
      {open && <span className="sr-only">{text}</span>}
      {open && <span className="mt-2 block rounded-xl bg-phase-b/10 px-3 py-2 text-sm text-ink/80">{text}</span>}
    </span>
  );
}

function AnswerEditor({
  item,
  answer,
  onChange,
  orderPool,
  onPoolReset,
  matchPool,
}: {
  item: QuizItem;
  answer: Answer;
  onChange: (a: Answer) => void;
  orderPool: string[];
  onPoolReset: () => void;
  matchPool: string[];
}) {
  if ((item.type === 'mcq' || item.type === 'tf') && answer.kind === 'choice') {
    return (
      <div className="space-y-2">
        {item.options!.map((o) => {
          const sel = answer.selected === o.id;
          return (
            <button
              key={o.id}
              onClick={() => onChange({ kind: 'choice', selected: o.id })}
              className={clsx('flex w-full items-start gap-3 rounded-xl border-2 px-4 py-3 text-left transition-all', sel ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30' : 'border-line bg-surface hover:border-brand-300')}
              aria-pressed={sel}
            >
              <span className={clsx('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 text-[0.65rem] font-bold', sel ? 'border-brand-500 bg-brand-500 text-white' : 'border-line text-muted')}>
                {sel ? <Check size={12} /> : o.id.toUpperCase()}
              </span>
              <span className="text-[0.95rem] font-medium">{o.text}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (item.type === 'order' && answer.kind === 'order') {
    const available = orderPool.filter((p) => !answer.order.includes(p));
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted">Pilihan (klik untuk menambahkan)</div>
          <div className="space-y-1.5">
            {available.map((p) => (
              <button key={p} onClick={() => onChange({ kind: 'order', order: [...answer.order, p] })} className="w-full rounded-xl border-2 border-line bg-surface px-3 py-2 text-left text-sm font-medium hover:border-brand-400">
                {p}
              </button>
            ))}
            {available.length === 0 && <div className="rounded-xl border-2 border-dashed border-line px-3 py-4 text-center text-xs text-muted">Semua pilihan sudah digunakan</div>}
          </div>
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-muted">Urutan Anda</span>
            {answer.order.length > 0 && (
              <button onClick={onPoolReset} className="text-xs font-semibold text-muted hover:text-ink">
                <RotateCcw size={11} className="mr-1 inline" /> Reset
              </button>
            )}
          </div>
          <div className="space-y-1.5">
            {answer.order.map((p, i) => (
              <div key={p} className="flex items-center gap-2 rounded-xl border-2 border-brand-300 bg-brand-50 px-3 py-2 text-sm font-medium dark:bg-brand-900/30">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-500 text-[0.65rem] font-bold text-white">{i + 1}</span>
                <span className="flex-1">{p}</span>
                <span className="flex gap-0.5">
                  <button
                    aria-label="Naik"
                    disabled={i === 0}
                    onClick={() => {
                      const o = [...answer.order];
                      [o[i - 1], o[i]] = [o[i], o[i - 1]];
                      onChange({ kind: 'order', order: o });
                    }}
                    className="rounded p-1 text-muted hover:text-ink disabled:opacity-30"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    aria-label="Turun"
                    disabled={i === answer.order.length - 1}
                    onClick={() => {
                      const o = [...answer.order];
                      [o[i + 1], o[i]] = [o[i], o[i + 1]];
                      onChange({ kind: 'order', order: o });
                    }}
                    className="rounded p-1 text-muted hover:text-ink disabled:opacity-30"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button aria-label="Hapus" onClick={() => onChange({ kind: 'order', order: answer.order.filter((x) => x !== p) })} className="rounded p-1 text-muted hover:text-bad">
                    <X size={13} />
                  </button>
                </span>
              </div>
            ))}
            {answer.order.length === 0 && <div className="rounded-xl border-2 border-dashed border-line px-3 py-4 text-center text-xs text-muted">Klik pilihan di kiri untuk menyusun urutan</div>}
          </div>
        </div>
      </div>
    );
  }

  if (item.type === 'match' && answer.kind === 'match') {
    return (
      <div className="space-y-2">
        {item.pairs!.map((p) => (
          <div key={p.left} className="flex flex-col gap-2 rounded-xl border-2 border-line px-3 py-2.5 sm:flex-row sm:items-center">
            <span className="flex-1 text-sm font-medium">{p.left}</span>
            <select
              value={answer.pairs[p.left] ?? ''}
              onChange={(e) => onChange({ kind: 'match', pairs: { ...answer.pairs, [p.left]: e.target.value } })}
              className="min-h-10 rounded-lg border border-line bg-surface px-3 text-sm font-medium sm:w-64"
              aria-label={`Pasangan untuk ${p.left}`}
            >
              <option value="">— pilih pasangan —</option>
              {matchPool.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
    );
  }

  if (item.type === 'numeric' && answer.kind === 'numeric') {
    return (
      <div className="flex items-center gap-3">
        <input
          type="text"
          inputMode="decimal"
          value={answer.value}
          onChange={(e) => onChange({ kind: 'numeric', value: e.target.value })}
          placeholder="Jawaban Anda…"
          className="min-h-12 w-44 rounded-xl border-2 border-line bg-surface px-4 font-mono text-lg font-semibold focus:border-brand-500"
          aria-label="Jawaban numerik"
        />
        {item.unit && <span className="text-sm font-medium text-muted">{item.unit}</span>}
      </div>
    );
  }

  if (item.type === 'estimate' && answer.kind === 'estimate') {
    return (
      <Slider
        label="Estimasi Anda"
        value={answer.value ?? Math.round(((item.min ?? 0) + (item.max ?? 100)) / 2)}
        min={item.min ?? 0}
        max={item.max ?? 100}
        step={item.step ?? 1}
        onChange={(v) => onChange({ kind: 'estimate', value: v })}
        format={(v) => `${v}${item.unit ? ` ${item.unit}` : ''}`}
      />
    );
  }

  return null;
}

function ExplainBlock({ item, answer, correct }: { item: QuizItem; answer: Answer; correct: boolean }) {
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={clsx('mt-3 rounded-xl px-4 py-3', correct ? 'bg-ok/10' : 'bg-warn/10')}>
      <div className={clsx('font-display text-sm font-bold', correct ? 'text-ok' : 'text-warn')}>{correct ? 'Jawaban Anda tepat.' : 'Jawaban Anda belum tepat.'}</div>
      <div className="mt-1 space-y-1 text-sm text-ink/85">
        {(item.type === 'mcq' || item.type === 'tf') && answer.kind === 'choice' && (
          <>
            {item.options!.filter((o) => o.correct || o.id === answer.selected).map((o) => (
              <p key={o.id}>
                {o.correct ? 'Benar' : 'Pilihan Anda'}: <strong>{o.text}</strong> — {o.explain}
              </p>
            ))}
          </>
        )}
        {item.type === 'order' && <p>Urutan yang benar: {item.items!.join(' → ')}</p>}
        {item.type === 'match' && <p>{item.pairs!.map((p) => `${p.left} → ${p.right}`).join(' · ')}</p>}
        {item.type === 'numeric' && (
          <p>
            Jawaban: {item.answer}
            {item.unit ? ` ${item.unit}` : ''}
          </p>
        )}
        {item.type === 'estimate' && (
          <p>
            Kisaran jawaban: {item.answer}
            {item.unit ? ` ${item.unit}` : ''} (toleransi ±{item.tolerance ?? 0})
          </p>
        )}
        <p className="pt-1 italic text-muted">{item.explain}</p>
      </div>
    </motion.div>
  );
}
