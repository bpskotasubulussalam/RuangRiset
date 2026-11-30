import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  Calculator,
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  Dices,
  EyeOff,
  FlaskConical,
  Gauge,
  Grid3X3,
  Layers,
  Lightbulb,
  RotateCcw,
  ScatterChart,
  Sparkles,
  Target,
  TrendingUp,
  WifiOff,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  type AnySim,
  type Checkpoint,
  type CiState,
  type CltState,
  type CorrPoint,
  type CorrState,
  type DescState,
  type PowerState,
  type NormalState,
  type PValueState,
  type RegState,
  type SamplingMethodsState,
} from '@risetku/sim';
import { SIM_META } from '@/content';
import { XP } from '@/lib/engine';
import { useStore } from '@/lib/store';
import { celebrate } from '@/lib/celebrate';
import { Button, Card, Chip, Slider } from '@/components/ui';
import { CiView, CltView, CorrView, DescriptiveView, NormalView, PowerView, PValueView, RegView } from './renderers';
import { SIM_GUIDES, type SimExperiment } from './guides';
import './playground.css';
import { SamplingMethodsView } from './SamplingMethodsView';

type Phase = 'predict' | 'observe' | 'explain' | 'done';

const randomSeed = () => Math.floor(Math.random() * 1_000_000_000);
const SIM_ICONS: Record<string, LucideIcon> = {
  'normal-distribution': Bell,
  'sampling-clt': Layers,
  'correlation-guess': ScatterChart,
  'regression-play': TrendingUp,
  'pvalue-lab': Gauge,
  'ci-capture': Target,
  'sampling-methods': Grid3X3,
  'descriptive-stats': Calculator,
  'power-lab': FlaskConical,
};
/** Simulasi yang hasilnya dihitung langsung dari parameter, tanpa unsur acak. */
const DETERMINISTIC = new Set(['normal-distribution', 'pvalue-lab']);
const PHASES: { id: Phase; label: string; short: string }[] = [
  { id: 'predict', label: 'Prediksi', short: '01' },
  { id: 'observe', label: 'Observasi', short: '02' },
  { id: 'explain', label: 'Jelaskan', short: '03' },
  { id: 'done', label: 'Selesai', short: '✓' },
];

export function SimShell({ sim, fromActivity }: { sim: AnySim; fromActivity?: string | null }) {
  const navigate = useNavigate();
  const awardXp = useStore((s) => s.awardXp);
  const addEvent = useStore((s) => s.addEvent);
  const completeActivity = useStore((s) => s.completeActivity);
  const completeEnrichment = useStore((s) => s.completeEnrichment);
  const alreadyDone = useStore((s) => s.progress[`sim:${sim.id}`]?.state === 'done');

  const [params, setParams] = useState<Record<string, number | string>>({ ...sim.defaults });
  const [seed, setSeed] = useState(randomSeed);
  const [phase, setPhase] = useState<Phase>('predict');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [dragPoints, setDragPoints] = useState<CorrPoint[] | null>(null);
  const [finishXp, setFinishXp] = useState(false);
  const awarded = useRef(new Set<string>());
  const finished = useRef(false);
  const [experiment, setExperiment] = useState<SimExperiment | null>(null);
  const stepRef = useRef<HTMLDivElement>(null);
  const guide = SIM_GUIDES[sim.id];

  // Setelah berpindah tahap, bawa kartu langkah berikutnya ke dalam layar.
  useEffect(() => {
    if (phase === 'explain' || phase === 'done') stepRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [phase]);

  const state = useMemo(() => sim.simulate(params, seed), [sim, params, seed]);
  const meta = SIM_META[sim.id];
  const SimIcon = SIM_ICONS[sim.id] ?? FlaskConical;
  const phaseIndex = PHASES.findIndex((item) => item.id === phase);

  // Peserta yang telah menuntaskan simulasi sebelum sistem bonus diperkenalkan tetap diakui.
  useEffect(() => {
    if (sim.id === 'sampling-methods' && alreadyDone) completeEnrichment('sampling-lab');
  }, [sim.id, alreadyDone, completeEnrichment]);

  const predictCp = sim.checkpoints.find((c) => c.phase === 'predict');
  const explainCp = sim.checkpoints.find((c) => c.phase === 'explain');

  const setParam = (key: string, value: number | string) => {
    setParams((p) => ({ ...p, [key]: value }));
    setDragPoints(null);
    setExperiment(null);
  };

  const reseed = () => {
    setSeed(randomSeed());
    setDragPoints(null);
  };

  const answerCheckpoint = (cp: Checkpoint, optionId: string) => {
    if (answers[cp.id]) return;
    const opt = cp.options.find((o) => o.id === optionId);
    setAnswers((a) => ({ ...a, [cp.id]: optionId }));
    addEvent('sim_checkpoint', { sim: sim.id, checkpoint: cp.id, correct: !!opt?.correct });
    if (!awarded.current.has(cp.id)) {
      awarded.current.add(cp.id);
      awardXp(XP.simCheckpoint, `sim:${sim.id}:${cp.id}`);
    }
    if (opt?.correct) celebrate(false);
  };

  const finish = () => {
    if (!finished.current) {
      finished.current = true;
      setFinishXp(!alreadyDone);
      completeActivity(`sim:${sim.id}`, alreadyDone ? {} : { xp: XP.simFinish });
      if (sim.id === 'sampling-methods') completeEnrichment('sampling-lab');
      if (fromActivity) completeActivity(fromActivity);
      addEvent('sim_done', { sim: sim.id });
      celebrate(false);
    }
    setPhase('done');
  };

  const applyExperiment = (next: SimExperiment) => {
    setParams({ ...sim.defaults, ...next.params });
    setDragPoints(null);
    setExperiment(next);
  };

  const resetParams = () => {
    setParams({ ...sim.defaults });
    setDragPoints(null);
    setExperiment(null);
  };

  const restart = () => {
    resetParams();
    setAnswers({});
    setDragPoints(null);
    setSeed(randomSeed());
    setPhase('predict');
  };

  const onDrag = (id: string, x: number, y: number) => {
    const base: CorrPoint[] = dragPoints ?? (state as CorrState).points;
    setDragPoints(base.map((p) => (p.id === id ? { ...p, x, y } : p)));
  };

  const correctCount = sim.checkpoints.filter((c) => {
    const chosen = answers[c.id];
    return chosen && c.options.find((o) => o.id === chosen)?.correct;
  }).length;

  const chart = (() => {
    switch (sim.id) {
      case 'normal-distribution':
        return <NormalView state={state as NormalState} />;
      case 'sampling-clt':
        return <CltView state={state as CltState} />;
      case 'descriptive-stats':
        return <DescriptiveView state={state as DescState} />;
      case 'power-lab':
        return <PowerView state={state as PowerState} effect={Number(params.effect)} n={Number(params.n)} alpha={Number(params.alpha)} />;
      case 'correlation-guess':
        return <CorrView points={dragPoints ?? (state as CorrState).points} onDrag={onDrag} />;
      case 'regression-play':
        return <RegView points={dragPoints ?? (state as RegState).points} yd={(state as RegState).yd} onDrag={onDrag} />;
      case 'pvalue-lab':
        return <PValueView state={state as PValueState} z={Number(params.z)} alpha={Number(params.alpha)} tails={Number(params.tails) as 1 | 2 | -1} />;
      case 'ci-capture':
        return <CiView state={state as CiState} />;
      case 'sampling-methods':
        return <SamplingMethodsView state={state as SamplingMethodsState} />;
      default:
        return null;
    }
  })();

  return (
    <div className={`sim-page sim-page--${sim.id}`}>
      <header className="sim-hero">
        <div className="sim-hero__topline">
          <Link to="/playground" className="sim-back-link"><ArrowLeft size={15} /> Semua simulasi</Link>
          {alreadyDone && <span className="sim-completed-pill"><Check size={13} /> Pernah diselesaikan</span>}
        </div>
        <div className="sim-hero__main">
          <div className="sim-hero__icon"><SimIcon size={29} strokeWidth={1.8} /></div>
          <div className="sim-hero__copy">
            <div className="sim-hero__eyebrow"><span>LABORATORIUM STATISTIK</span><i /> <span>EKSPERIMEN INTERAKTIF</span></div>
            <h1>{meta?.title ?? sim.title}</h1>
            <p>{meta?.desc ?? sim.description}</p>
          </div>
        </div>
        <nav className="sim-stepper" aria-label="Tahapan simulasi">
          {PHASES.map((item, index) => {
            const isDone = phase === 'done' || index < phaseIndex;
            const isCurrent = phase !== 'done' && index === phaseIndex;
            return (
              <div key={item.id} className={`sim-stepper__step${isDone ? ' is-done' : ''}${isCurrent ? ' is-current' : ''}`} aria-current={isCurrent ? 'step' : undefined}>
                <span className="sim-stepper__marker">{isDone ? <Check size={13} /> : item.short}</span>
                <span className="sim-stepper__label">{item.label}</span>
                {index < PHASES.length - 1 && <span className="sim-stepper__connector" />}
              </div>
            );
          })}
        </nav>
      </header>

      <div className={`sim-workspace${phase === 'predict' ? ' is-predicting' : ''}`}>
        <aside className="sim-controls-wrap">
          <Card className="sim-panel">
            <div className="sim-panel__heading">
              <div className="sim-panel__heading-icon"><Activity size={17} /></div>
              <div>
                <span className="sim-panel__eyebrow">ATUR EKSPERIMEN</span>
                <h2>Panel kontrol</h2>
              </div>
              <Chip className="sim-seed-chip">#{seed.toString().slice(-5)}</Chip>
            </div>
            <div className="sim-panel__body">
              <fieldset disabled={phase === 'predict'} className="sim-control-fields disabled:opacity-55">
                {sim.params.filter((spec) => !spec.hiddenWhen?.values.includes(params[spec.hiddenWhen.key])).map((spec) =>
                  spec.type === 'range' ? (
                    <div key={spec.key} className="sim-control-field">
                      <Slider
                        label={spec.label}
                        value={Number(params[spec.key])}
                        min={spec.min ?? 0}
                        max={spec.max ?? 1}
                        step={spec.step ?? 1}
                        onChange={(v) => setParam(spec.key, v)}
                        format={(v) => formatParam(v, spec.step ?? 1)}
                      />
                      <p>{spec.explain}</p>
                    </div>
                  ) : (
                    <div key={spec.key} className="sim-control-field">
                      <label htmlFor={`param-${spec.key}`}>{spec.label}</label>
                      <select
                        id={`param-${spec.key}`}
                        className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm font-medium"
                        value={String(params[spec.key])}
                        onChange={(e) => setParam(spec.key, typeof sim.defaults[spec.key] === 'number' ? Number(e.target.value) : e.target.value)}
                      >
                        {spec.options?.map((o) => (
                          <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                      </select>
                      <p>{spec.explain}</p>
                    </div>
                  ),
                )}
              </fieldset>
              {phase === 'predict' && (
                <div className="sim-lock-note"><EyeOff size={15} /><span>Kontrol terbuka setelah Anda menyelesaikan prediksi pertama.</span></div>
              )}
              <div className="sim-panel__actions">
                {!DETERMINISTIC.has(sim.id) && (
                  <Button size="sm" variant="secondary" onClick={reseed} disabled={phase === 'predict'}>
                    <Dices size={15} /> Acak ulang
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={resetParams} disabled={phase === 'predict'}>
                  <RotateCcw size={15} /> Reset
                </Button>
              </div>
            </div>
            <div className="sim-panel__footnote">
              <span className="sim-panel__footnote-icon"><WifiOff size={14} /></span>
              <p>Perhitungan berjalan di perangkat Anda. Seed yang sama menghasilkan simulasi yang reprodusibel.</p>
            </div>
          </Card>
        </aside>

        <section className="sim-content">
          {phase === 'predict' && predictCp && (
            <CheckpointCard
              cp={predictCp}
              chosen={answers[predictCp.id]}
              onAnswer={(id) => answerCheckpoint(predictCp, id)}
              stepLabel="01 · Buat prediksi"
              next={answers[predictCp.id] ? { label: 'Buka visualisasi', onClick: () => setPhase('observe') } : undefined}
            />
          )}

          {guide && <GuideCard guide={guide} open={phase === 'predict'} />}

          {phase !== 'predict' && guide && (
            <Card className="pg-experiments">
              <h3>Coba eksperimen ini</h3>
              <p>Satu klik mengatur parameter. Baca apa yang perlu diamati, lalu buktikan pada grafik.</p>
              <div className="pg-experiments__list">
                {guide.experiments.map((item) => (
                  <button key={item.label} type="button" aria-pressed={experiment?.label === item.label} onClick={() => applyExperiment(item)}>{item.label}</button>
                ))}
              </div>
              {experiment && <div className="pg-experiments__observe" aria-live="polite"><strong>Amati: </strong>{experiment.observe}</div>}
            </Card>
          )}

          <section className="sim-visual-card card ui-card">
            <div className="sim-visual-card__heading">
              <div>
                <span className="sim-visual-card__eyebrow">{phase === 'predict' ? 'AREA HASIL' : 'VISUALISASI EKSPERIMEN'}</span>
                <h2>{phase === 'predict' ? 'Grafik menunggu prediksi Anda' : phase === 'done' ? 'Hasil simulasi' : 'Amati perubahan data'}</h2>
                <p>{phase === 'predict' ? 'Selesaikan pertanyaan awal untuk membuka grafik dan mulai bereksperimen.' : 'Visualisasi diperbarui mengikuti parameter dan tindakan yang Anda lakukan.'}</p>
              </div>
              <span className={`sim-visual-state${phase === 'predict' ? ' is-locked' : ' is-live'}`}>
                {phase === 'predict' ? <><EyeOff size={13} /> Terkunci</> : <><Activity size={13} /> Live</>}
              </span>
            </div>
            <div className={`sim-visual-card__body${phase === 'predict' ? ' is-placeholder' : ''}`}>
              {phase === 'predict' ? (
                <div className="sim-chart-placeholder">
                  <div className="sim-chart-placeholder__art"><div /><div /><div /><div /><div /><div /><div /><div /><div /></div>
                  <span className="sim-chart-placeholder__icon"><EyeOff size={23} /></span>
                  <strong>Kurva dan data akan muncul di sini</strong>
                  <p>Gunakan pertanyaan prediksi di bawah untuk mengaktifkan laboratorium.</p>
                </div>
              ) : (
                <div className="sim-chart-area">{chart}</div>
              )}
            </div>
          </section>

          <div ref={stepRef} />

          {phase === 'observe' && (
            <Card className="sim-observe-card">
              <div className="sim-observe-card__icon"><Sparkles size={20} /></div>
              <div className="sim-observe-card__copy">
                <span className="sim-observe-card__eyebrow">LANGKAH 02</span>
                <h3>Eksplorasi hasil eksperimen</h3>
                <p>Geser slider, acak ulang, atau seret titik data bila tersedia. Perhatikan parameter yang berubah dan yang tetap.</p>
              </div>
              <Button onClick={() => setPhase('explain')}>Lanjut: jelaskan <ArrowRight size={16} /></Button>
            </Card>
          )}

          {phase === 'explain' && explainCp && (
            <CheckpointCard
              cp={explainCp}
              chosen={answers[explainCp.id]}
              onAnswer={(id) => answerCheckpoint(explainCp, id)}
              stepLabel="03 · Uji pemahaman"
              next={answers[explainCp.id] ? { label: 'Selesaikan simulasi', onClick: finish } : undefined}
            />
          )}

          {phase === 'done' && (
            <Card className="sim-finish-card">
              <div className="sim-finish-card__header">
                <div className="sim-finish-card__icon"><Check size={23} /></div>
                <div>
                  <span className="sim-finish-card__eyebrow">EKSPERIMEN TUNTAS</span>
                  <h3>Simulasi selesai</h3>
                  <p>{correctCount} dari {sim.checkpoints.length} checkpoint dijawab dengan tepat.</p>
                </div>
                <span className="sim-finish-card__score">{Math.round((correctCount / Math.max(1, sim.checkpoints.length)) * 100)}%</span>
              </div>
              <div className="sim-finish-card__message">
                {finishXp ? `+${XP.simFinish} poin telah dicatat.` : 'Anda pernah menyelesaikan simulasi ini — mengulang tetap memperkuat pemahaman.'}
                {' '}Prediksi yang keliru justru bagian bernilai dari proses belajar.
              </div>
              <div className="sim-misconceptions">
                <div className="sim-misconceptions__heading"><Lightbulb size={16} /> Miskonsepsi yang perlu dihindari</div>
                {sim.misconceptions.map((m) => (
                  <div key={m.trigger} className="sim-misconception">{m.text}</div>
                ))}
              </div>
              <div className="sim-finish-card__actions">
                <Button variant="secondary" onClick={restart}><RotateCcw size={15} /> Ulangi simulasi</Button>
                {fromActivity ? (
                  <Button onClick={() => navigate(-1)}><ArrowLeft size={15} /> Kembali ke pelajaran</Button>
                ) : (
                  <Link to="/playground"><Button>Jelajahi simulasi lain <ArrowRight size={15} /></Button></Link>
                )}
              </div>
            </Card>
          )}
        </section>
      </div>
    </div>
  );
}

function formatParam(value: number, step: number): string {
  const digits = String(step).split('.')[1]?.length ?? 0;
  return value.toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function GuideCard({ guide, open }: { guide: (typeof SIM_GUIDES)[string]; open: boolean }) {
  return (
    <Card className="pg-guide">
      <span className="pg-guide__eyebrow">PERTANYAAN YANG DIJAWAB</span>
      <h2>{guide.question}</h2>
      <p><strong>Dipakai dalam penelitian: </strong>{guide.useInResearch}</p>
      <details key={String(open)} open={open}>
        <summary>Cara membaca grafik</summary>
        <ul>{guide.howToRead.map((item) => <li key={item}>{item}</li>)}</ul>
      </details>
      <details>
        <summary>Rumus yang dipakai</summary>
        <dl>{guide.formulas.map((item) => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl>
      </details>
    </Card>
  );
}

function CheckpointCard({
  cp,
  chosen,
  onAnswer,
  stepLabel,
  next,
}: {
  cp: Checkpoint;
  chosen?: string;
  onAnswer: (optionId: string) => void;
  stepLabel: string;
  next?: { label: string; onClick: () => void };
}) {
  const chosenOpt = cp.options.find((o) => o.id === chosen);
  return (
    <Card className="sim-checkpoint-card">
      <div className="sim-checkpoint-card__heading">
        <span className="sim-checkpoint-card__step"><span>{stepLabel.slice(0, 2)}</span>{stepLabel.slice(2)}</span>
        <span className="sim-checkpoint-card__question-count">Pertanyaan reflektif</span>
      </div>
      <h3>{cp.prompt}</h3>
      <p className="sim-checkpoint-card__instruction">Pilih jawaban yang paling sesuai dengan pemahaman Anda saat ini.</p>
      <div className="sim-checkpoint-options">
        {cp.options.map((o, index) => {
          const isChosen = chosen === o.id;
          const revealed = !!chosen;
          const correct = revealed && o.correct;
          const incorrectChosen = revealed && isChosen && !o.correct;
          return (
            <button
              key={o.id}
              type="button"
              disabled={revealed}
              onClick={() => onAnswer(o.id)}
              className={`sim-checkpoint-option${correct ? ' is-correct' : ''}${incorrectChosen ? ' is-incorrect' : ''}${revealed && !isChosen && !o.correct ? ' is-muted' : ''}`}
            >
              <span className="sim-checkpoint-option__letter">{String.fromCharCode(65 + index)}</span>
              <span className="sim-checkpoint-option__content">
                <span className="sim-checkpoint-option__text">{o.text}</span>
                {revealed && (isChosen || o.correct) && <span className="sim-checkpoint-option__explain">{o.explain}</span>}
              </span>
              {correct && <Check size={18} className="sim-checkpoint-option__result" />}
              {incorrectChosen && <X size={18} className="sim-checkpoint-option__result" />}
              {!revealed && <ArrowRight size={15} className="sim-checkpoint-option__arrow" />}
            </button>
          );
        })}
      </div>
      {chosenOpt && (
        <div className={`sim-checkpoint-feedback${chosenOpt.correct ? ' is-correct' : ' is-incorrect'}`}>
          <span>{chosenOpt.correct ? 'Jawaban tepat.' : 'Belum tepat. Pelajari penjelasan, lalu periksa pada grafik.'}</span>
          {next && <Button onClick={next.onClick}>{next.label} <ArrowRight size={16} /></Button>}
        </div>
      )}
    </Card>
  );
}
