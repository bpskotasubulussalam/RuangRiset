import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowUp, Check, Lightbulb, PartyPopper, RotateCcw, X } from 'lucide-react';
import { clsx } from 'clsx';
import type { QuizItem } from '@/content/types';
import { useStore } from '@/lib/store';
import { Button, Card, ProgressBar, Slider } from '@/components/ui';
import { celebrate } from '@/lib/celebrate';

export interface QuizResult {
  id: string;
  skill: string;
  correct: boolean;
  firstTry: boolean;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const PRAISE = ['Tepat sekali.', 'Benar. Jawaban Anda tepat.', 'Tepat. Analisis Anda benar.', 'Benar. Penalaran Anda tajam.'];
const ENCOURAGE = ['Belum tepat. Kesalahan adalah bagian dari proses belajar.', 'Hampir tepat. Cermati penjelasannya, lalu coba lagi.', 'Belum tepat kali ini. Pelajari kembali penjelasannya.'];

export function QuizPlayer({
  items,
  mode = 'quiz',
  onDone,
}: {
  items: QuizItem[];
  mode?: 'quiz' | 'diagnostic' | 'review';
  onDone: (results: QuizResult[]) => void;
}) {
  const recordQuizItem = useStore((s) => s.recordQuizItem);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<'answer' | 'feedback' | 'summary'>('answer');
  const [results, setResults] = useState<QuizResult[]>([]);
  const [attempts, setAttempts] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [lastCorrect, setLastCorrect] = useState(false);

  const item = items[index];
  const [selected, setSelected] = useState<string | null>(null);
  const [order, setOrder] = useState<string[]>([]);
  const [matches, setMatches] = useState<Record<string, string>>({});
  const [numeric, setNumeric] = useState('');
  const [estimate, setEstimate] = useState<number | null>(null);

  const pool = useMemo(() => (item?.items ? shuffle(item.items) : []), [item?.id]);
  const rightPool = useMemo(() => (item?.pairs ? shuffle(item.pairs.map((p) => p.right)) : []), [item?.id]);

  if (!item && phase !== 'summary') return null;

  const resetItemState = () => {
    setSelected(null);
    setOrder([]);
    setMatches({});
    setNumeric('');
    setEstimate(null);
    setShowHint(false);
    setAttempts(0);
  };

  const checkAnswer = (): boolean => {
    switch (item.type) {
      case 'mcq':
      case 'tf':
        return !!item.options?.find((o) => o.id === selected)?.correct;
      case 'order':
        return order.length === item.items!.length && order.every((v, i) => v === item.items![i]);
      case 'match':
        return item.pairs!.every((p) => matches[p.left] === p.right);
      case 'numeric': {
        const v = Number(numeric.replace(',', '.'));
        return numeric.trim() !== '' && Number.isFinite(v) && Math.abs(v - (item.answer ?? 0)) <= (item.tolerance ?? 0);
      }
      case 'estimate':
        return estimate !== null && Math.abs(estimate - (item.answer ?? 0)) <= (item.tolerance ?? 0);
    }
  };

  const canSubmit = (): boolean => {
    switch (item.type) {
      case 'mcq':
      case 'tf':
        return selected !== null;
      case 'order':
        return order.length === (item.items?.length ?? 0);
      case 'match':
        return Object.keys(matches).length === (item.pairs?.length ?? 0);
      case 'numeric':
        return numeric.trim() !== '';
      case 'estimate':
        return estimate !== null;
    }
  };

  const submit = () => {
    const correct = checkAnswer();
    setLastCorrect(correct);
    setPhase('feedback');
    const firstTry = attempts === 0;
    if (mode !== 'diagnostic') {
      recordQuizItem(item.id, item.skill, correct, mode === 'review' ? 'review' : 'quiz');
    }
    setResults((r) => [...r.filter((x) => x.id !== item.id), { id: item.id, skill: item.skill, correct, firstTry }]);
    if (correct && firstTry) celebrate(false);
  };

  const next = () => {
    if (index + 1 >= items.length) {
      setPhase('summary');
      return;
    }
    setIndex(index + 1);
    setPhase('answer');
    resetItemState();
  };

  const retry = () => {
    setAttempts((a) => a + 1);
    setPhase('answer');
    setSelected(null);
    setNumeric('');
    setEstimate(null);
    if (item.type === 'order') setOrder([]);
    if (item.type === 'match') setMatches({});
  };

  if (phase === 'summary') {
    const correctCount = results.filter((r) => r.correct).length;
    const score = results.length ? correctCount / results.length : 0;
    return (
      <Card className="text-center">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
          <PartyPopper size={30} />
        </motion.div>
        <h3 className="font-display text-xl font-extrabold">
          {score >= 0.8 ? 'Hasil sangat baik' : score >= 0.5 ? 'Hasil baik' : 'Tetap semangat belajar'}
        </h3>
        <p className="mt-1 text-muted">
          {correctCount} dari {results.length} benar ({Math.round(score * 100)}%).
          {score < 1 && ' Soal yang belum tepat otomatis dijadwalkan untuk Tinjauan Berkala.'}
        </p>
        <div className="mx-auto mt-4 max-w-xs"><ProgressBar value={score} color={score >= 0.8 ? 'var(--color-ok)' : score >= 0.5 ? 'var(--color-brand-500)' : 'var(--color-warn)'} /></div>
        <Button className="mt-6" size="lg" onClick={() => onDone(results)}>
          {mode === 'diagnostic' ? 'Lihat profil kesiapan' : 'Selesai'}
        </Button>
      </Card>
    );
  }

  const praise = PRAISE[index % PRAISE.length];
  const encourage = ENCOURAGE[index % ENCOURAGE.length];

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <ProgressBar value={(index + (phase === 'feedback' ? 1 : 0)) / items.length} className="flex-1" />
        <span className="font-mono text-xs font-semibold text-muted">{index + 1}/{items.length}</span>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={item.id + String(attempts)} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.2 }}>
          <Card>
            <div className="mb-1 flex items-center gap-2">
              <span className="chip bg-surface2 text-muted capitalize">{item.type === 'mcq' ? 'Pilihan ganda' : item.type === 'tf' ? 'Benar / Salah' : item.type === 'order' ? 'Mengurutkan' : item.type === 'match' ? 'Mencocokkan' : item.type === 'numeric' ? 'Isian numerik' : 'Estimasi dengan slider'}</span>
              {item.hint && (
                <button onClick={() => setShowHint(!showHint)} className="chip bg-phase-b/10 text-phase-b" aria-expanded={showHint}>
                  <Lightbulb size={13} /> Petunjuk
                </button>
              )}
            </div>
            <h3 className="font-display text-lg font-bold leading-snug">{item.prompt}</h3>
            {showHint && item.hint && <p className="mt-2 rounded-xl bg-phase-b/10 px-3 py-2 text-sm text-ink/80">{item.hint}</p>}

            <div className="mt-4 space-y-2">
              {(item.type === 'mcq' || item.type === 'tf') && item.options!.map((o) => {
                const isSel = selected === o.id;
                const showState = phase === 'feedback';
                return (
                  <button
                    key={o.id}
                    disabled={phase === 'feedback'}
                    onClick={() => setSelected(o.id)}
                    className={clsx(
                      'flex w-full items-start gap-3 rounded-xl border-2 px-4 py-3 text-left transition-all duration-150',
                      !showState && (isSel ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30' : 'border-line bg-surface hover:border-brand-300'),
                      showState && o.correct && 'border-ok bg-ok/10',
                      showState && isSel && !o.correct && 'border-bad bg-bad/10',
                      showState && !isSel && !o.correct && 'border-line opacity-60',
                    )}
                    aria-pressed={isSel}
                  >
                    <span className={clsx('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 text-[0.65rem] font-bold', isSel ? 'border-brand-500 bg-brand-500 text-white' : 'border-line text-muted')}>
                      {showState && o.correct ? <Check size={12} /> : showState && isSel && !o.correct ? <X size={12} /> : o.id.toUpperCase()}
                    </span>
                    <span className="flex-1">
                      <span className="block text-[0.95rem] font-medium">{o.text}</span>
                      {showState && (isSel || o.correct) && <span className="mt-1 block text-sm text-muted">{o.explain}</span>}
                    </span>
                  </button>
                );
              })}

              {item.type === 'order' && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted">Pilihan (klik untuk menambah)</div>
                    <div className="space-y-1.5">
                      {pool.filter((p) => !order.includes(p)).map((p) => (
                        <button key={p} disabled={phase === 'feedback'} onClick={() => setOrder([...order, p])} className="w-full rounded-xl border-2 border-line bg-surface px-3 py-2 text-left text-sm font-medium transition-colors hover:border-brand-400 disabled:opacity-50">
                          {p}
                        </button>
                      ))}
                      {pool.filter((p) => !order.includes(p)).length === 0 && <div className="rounded-xl border-2 border-dashed border-line px-3 py-4 text-center text-xs text-muted">Semua pilihan sudah digunakan</div>}
                    </div>
                  </div>
                  <div>
                    <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted">Urutan Anda</div>
                    <div className="space-y-1.5">
                      {order.map((p, i) => (
                        <div key={p} className={clsx('flex items-center gap-2 rounded-xl border-2 px-3 py-2 text-sm font-medium', phase === 'feedback' ? (p === item.items![i] ? 'border-ok bg-ok/10' : 'border-bad bg-bad/10') : 'border-brand-300 bg-brand-50 dark:bg-brand-900/30')}>
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-500 text-[0.65rem] font-bold text-white">{i + 1}</span>
                          <span className="flex-1">{p}</span>
                          {phase === 'answer' && (
                            <span className="flex gap-0.5">
                              <button aria-label="Naik" disabled={i === 0} onClick={() => { const o = [...order]; [o[i - 1], o[i]] = [o[i], o[i - 1]]; setOrder(o); }} className="rounded p-1 text-muted hover:text-ink disabled:opacity-30"><ArrowUp size={13} /></button>
                              <button aria-label="Turun" disabled={i === order.length - 1} onClick={() => { const o = [...order]; [o[i + 1], o[i]] = [o[i], o[i + 1]]; setOrder(o); }} className="rounded p-1 text-muted hover:text-ink disabled:opacity-30"><ArrowDown size={13} /></button>
                              <button aria-label="Hapus" onClick={() => setOrder(order.filter((x) => x !== p))} className="rounded p-1 text-muted hover:text-bad"><X size={13} /></button>
                            </span>
                          )}
                        </div>
                      ))}
                      {order.length === 0 && <div className="rounded-xl border-2 border-dashed border-line px-3 py-4 text-center text-xs text-muted">Klik pilihan di kiri untuk menyusun urutan</div>}
                    </div>
                  </div>
                </div>
              )}

              {item.type === 'match' && (
                <div className="space-y-2">
                  {item.pairs!.map((p) => {
                    const val = matches[p.left] ?? '';
                    const ok = phase === 'feedback' && val === p.right;
                    const bad = phase === 'feedback' && val !== p.right;
                    return (
                      <div key={p.left} className={clsx('flex flex-col gap-2 rounded-xl border-2 px-3 py-2.5 sm:flex-row sm:items-center', ok ? 'border-ok bg-ok/10' : bad ? 'border-bad bg-bad/10' : 'border-line')}>
                        <span className="flex-1 text-sm font-medium">{p.left}</span>
                        <select
                          disabled={phase === 'feedback'}
                          value={val}
                          onChange={(e) => setMatches({ ...matches, [p.left]: e.target.value })}
                          className="min-h-10 rounded-lg border border-line bg-surface px-3 text-sm font-medium sm:w-56"
                          aria-label={`Pasangan untuk ${p.left}`}
                        >
                          <option value="">— pilih pasangan —</option>
                          {rightPool.map((r) => <option key={r} value={r}>{r}</option>)}
                        </select>
                        {bad && <span className="text-xs font-semibold text-bad">→ {p.right}</span>}
                      </div>
                    );
                  })}
                </div>
              )}

              {item.type === 'numeric' && (
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    inputMode="decimal"
                    disabled={phase === 'feedback'}
                    value={numeric}
                    onChange={(e) => setNumeric(e.target.value)}
                    placeholder="Jawaban Anda…"
                    className="min-h-12 w-40 rounded-xl border-2 border-line bg-surface px-4 font-mono text-lg font-semibold focus:border-brand-500"
                    aria-label="Jawaban numerik"
                  />
                  {item.unit && <span className="text-sm font-medium text-muted">{item.unit}</span>}
                  {phase === 'feedback' && !lastCorrect && <span className="text-sm font-semibold text-bad">Jawaban: {item.answer}{item.unit ? ` ${item.unit}` : ''}</span>}
                </div>
              )}

              {item.type === 'estimate' && (
                <div>
                  <Slider
                    label="Estimasi Anda"
                    value={estimate ?? Math.round(((item.min ?? 0) + (item.max ?? 100)) / 2)}
                    min={item.min ?? 0}
                    max={item.max ?? 100}
                    step={item.step ?? 1}
                    onChange={(v) => setEstimate(v)}
                    format={(v) => `${v}${item.unit ? ` ${item.unit}` : ''}`}
                  />
                  {phase === 'feedback' && (
                    <div className="mt-1 text-sm font-medium text-muted">
                      Jawaban sebenarnya: <span className="font-bold text-ink">{item.answer}{item.unit ? ` ${item.unit}` : ''}</span>
                      {' '}· estimasi Anda {estimate}{item.unit ? ` ${item.unit}` : ''} ({Math.abs((estimate ?? 0) - (item.answer ?? 0)) <= (item.tolerance ?? 0) ? 'dalam toleransi' : 'di luar toleransi'})
                    </div>
                  )}
                </div>
              )}
            </div>

            {phase === 'feedback' && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={clsx('mt-4 rounded-xl px-4 py-3', lastCorrect ? 'bg-ok/10' : 'bg-warn/10')}>
                <div className={clsx('font-display font-bold', lastCorrect ? 'text-ok' : 'text-warn')}>{lastCorrect ? praise : encourage}</div>
                <p className="mt-1 text-sm leading-relaxed text-ink/85">{item.explain}</p>
                {item.type === 'order' && !lastCorrect && (
                  <p className="mt-2 text-sm text-muted">Urutan benar: {item.items!.join(' → ')}</p>
                )}
              </motion.div>
            )}

            <div className="mt-5 flex flex-wrap gap-2">
              {phase === 'answer' && (
                <Button size="lg" disabled={!canSubmit()} onClick={submit}>Periksa jawaban</Button>
              )}
              {phase === 'feedback' && (
                <>
                  {!lastCorrect && mode !== 'diagnostic' && attempts < 2 && (
                    <Button variant="secondary" size="lg" onClick={retry}><RotateCcw size={17} /> Coba lagi</Button>
                  )}
                  <Button size="lg" onClick={next}>{index + 1 >= items.length ? 'Lihat hasil' : 'Lanjut'}</Button>
                </>
              )}
            </div>
          </Card>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}