import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Activity, AlertTriangle, ArrowLeft, ArrowRight, BookOpen, Calculator, CheckCircle2, ClipboardCheck, FlaskConical, RotateCcw, ShieldCheck } from 'lucide-react';
import { Button, Card, Chip } from '@/components/ui';
import { useStore } from '@/lib/store';
import { evaluate, graph, visibleQuestions, type MethodDef } from '@risetku/navigator-rules';
import { formatAudit, hasNonNumericValues, parseNumericCell, prepareAnalysisData, preparePairs, samplingDesignBlockReason, type MeasurementScale, type SamplingDesign } from './analysis-preflight';
import { calculateCochranSampleSize, calculateSlovinSampleSize } from './sample-size';
import { detectPairedColumns, isLikelyIdentifierColumn, suggestMeasurementScale } from './statlab-guidance';
import {
  anova,
  mannWhitneyU,
  wilcoxonSignedRank,
  kruskalWallis,
  chiSquareIndependence,
  chiSquareGoodnessOfFit,
  fisherExact,
  normalQQPoints,
  breuschPagan,
  cronbachAlpha,
  criticalR,
  itemValidity,
  levene,
  linearRegression,
  multipleRegression,
  normalityTest,
  pearson,
  spearman,
  tIndependent,
  tPaired,
  tWelch,
  type TestResult,
} from '@/lib/stats';

type Rows = Record<string, unknown>[];

const METHODS = Object.values(graph.methods)
  .filter((method): method is MethodDef & { statLabMethod: string } => Boolean(method.statLabMethod))
  .map((method) => ({
    id: method.statLabMethod,
    label: method.name,
    icon: method.family === 'asosiasi' ? Activity : method.family === 'prediksi' ? Calculator : method.family === 'deskriptif' ? BookOpen : method.id.includes('chi') || method.id === 'fisher' ? ClipboardCheck : FlaskConical,
    desc: method.why,
    registryId: method.id,
  }));

type MethodId = string;

const SCALE_OPTIONS: { value: MeasurementScale; label: string }[] = [
  { value: 'unknown', label: 'Pilih skala pengukuran' },
  { value: 'nominal', label: 'Nominal / kategorik' },
  { value: 'ordinal', label: 'Ordinal' },
  { value: 'numeric_discrete', label: 'Numerik diskret' },
  { value: 'numeric_continuous', label: 'Numerik kontinu / interval-rasio' },
];

function methodDescription(methodId: string): string {
  return METHODS.find((method) => method.id === methodId)?.desc ?? '';
}

function groupBy(rows: Rows, groupCol: string, valueCol: string): { name: string; values: number[] }[] {
  const map = new Map<string, number[]>();
  for (const r of rows) {
    const group = String(r[groupCol] ?? '').trim();
    // Number('') menghasilkan 0; kosong harus dibuang, bukan dihitung sebagai observasi nol.
    if (group === '') continue;
    const value = parseNumericCell(r[valueCol]);
    if (value === null) continue;
    if (!map.has(group)) map.set(group, []);
    map.get(group)!.push(value);
  }
  return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([name, values]) => ({ name, values }));
}

function contingencyFromRows(rows: Rows, columnA: string, columnB: string): { table: number[][]; rowLabels: string[]; colLabels: string[] } {
  const rowLabels = [...new Set(rows.map((row) => String(row[columnA] ?? '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const colLabels = [...new Set(rows.map((row) => String(row[columnB] ?? '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const rowIndex = new Map(rowLabels.map((label, index) => [label, index]));
  const colIndex = new Map(colLabels.map((label, index) => [label, index]));
  const table = rowLabels.map(() => colLabels.map(() => 0));
  for (const row of rows) {
    const a = String(row[columnA] ?? '').trim();
    const b = String(row[columnB] ?? '').trim();
    const i = rowIndex.get(a);
    const j = colIndex.get(b);
    if (i !== undefined && j !== undefined) table[i][j] += 1;
  }
  return { table, rowLabels, colLabels };
}

function valueCounts(rows: Rows, column: string): { labels: string[]; counts: number[] } {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const value = String(row[column] ?? '').trim();
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  const entries = [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  return { labels: entries.map(([label]) => label), counts: entries.map(([, count]) => count) };
}

function fmt(v: number, d = 3): string {
  if (v === Infinity) return '∞';
  if (v === -Infinity) return '−∞';
  if (!Number.isFinite(v)) return '—';
  if (v !== 0 && Math.abs(v) < 10 ** -d) return v.toExponential(2).replace('.', ',');
  const rounded = Number(v.toFixed(d));
  return (Object.is(rounded, -0) ? 0 : rounded).toFixed(d).replace('.', ',');
}

function fmtP(p: number): string {
  if (!Number.isFinite(p)) return '—';
  return p < 0.001 ? '< 0,001' : `= ${fmt(p)}`;
}

function VerdictChip({ p }: { p: number }) {
  if (!Number.isFinite(p)) return null;
  return p < 0.05 ? (
    <Chip className="bg-brand-50 font-mono text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">p {fmtP(p)} → signifikan secara statistik (α 0,05)</Chip>
  ) : (
    <Chip className="bg-surface2 font-mono text-muted">p {fmtP(p)} → belum signifikan (α 0,05)</Chip>
  );
}

function ResultCard({ res, extra }: { res: TestResult; extra?: string }) {
  const showEffect = Boolean(res.effect && res.effect.label !== res.statisticLabel);
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-base font-bold">{res.name}</h3>
        <VerdictChip p={res.p} />
      </div>
      <div className={`mt-3 grid grid-cols-2 gap-2 text-center text-sm ${showEffect ? 'sm:grid-cols-4' : 'sm:grid-cols-3'}`}>
        <div className="rounded-lg bg-surface2 py-2"><span className="text-xs text-muted">{res.statisticLabel ?? 'Statistik'}</span><div className="font-mono font-bold">{fmt(res.statistic)}</div></div>
        <div className="rounded-lg bg-surface2 py-2"><span className="text-xs text-muted">{res.dfLabel ?? 'df'}</span><div className="font-mono font-bold">{res.df}</div></div>
        <div className="rounded-lg bg-surface2 py-2"><span className="text-xs text-muted">Nilai-p</span><div className="font-mono font-bold">{Number.isFinite(res.p) ? fmtP(res.p) : '—'}</div></div>
        {showEffect && res.effect && <div className="rounded-lg bg-surface2 py-2"><span className="text-xs text-muted">{res.effect.label}</span><div className="font-mono font-bold">{fmt(res.effect.value)}</div></div>}
      </div>
      {showEffect && res.effect?.guide && <p className="mt-2 text-xs text-muted">Ukuran efek {fmt(res.effect.value)} — {res.effect.guide}.</p>}
      {res.confidenceInterval && <p className="mt-2 text-xs font-medium">{res.confidenceInterval.label}: [{fmt(res.confidenceInterval.lower)}, {fmt(res.confidenceInterval.upper)}]</p>}
      <p className="mt-2 rounded-xl bg-brand-50/60 px-3 py-2 text-sm dark:bg-brand-900/20">{res.note}</p>
      <p className="mt-2 text-[11px] leading-relaxed text-muted">Nilai-p mengukur kompatibilitas data dengan hipotesis nol dan asumsi model; bukan ukuran besar efek atau probabilitas hipotesis nol benar. Baca bersama ukuran efek, interval kepercayaan, desain, dan kualitas data.</p>
      {extra && <p className="mt-2 text-xs text-muted">{extra}</p>}
      <p className="mt-2 text-xs">
        <span className="font-bold text-ink">Kalimat laporan:</span> <em className="text-muted">{reportSentence(res)}</em>
      </p>
    </Card>
  );
}

function QQPlot({ points, title }: { points: { theoretical: number; observed: number }[]; title: string }) {
  if (points.length < 3) return null;
  const values = points.flatMap((point) => [point.theoretical, point.observed]);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const span = Math.max(high - low, 1);
  const pad = span * 0.06;
  const min = low - pad;
  const max = high + pad;
  const x = (value: number) => 18 + ((value - min) / (max - min)) * 284;
  const y = (value: number) => 164 - ((value - min) / (max - min)) * 142;
  return (
    <div className="rounded-xl border border-line bg-surface2/40 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold">Plot Q–Q normal — {title}</span>
        <span className="text-[11px] text-muted">Titik mendekati garis = lebih sesuai normal</span>
      </div>
      <svg viewBox="0 0 320 184" role="img" aria-label={`Plot Q–Q normal ${title}`} className="mt-2 h-44 w-full">
        <line x1={x(min)} y1={y(min)} x2={x(max)} y2={y(max)} stroke="currentColor" strokeOpacity="0.35" strokeDasharray="5 4" />
        <line x1="18" y1="164" x2="302" y2="164" stroke="currentColor" strokeOpacity="0.2" />
        <line x1="18" y1="22" x2="18" y2="164" stroke="currentColor" strokeOpacity="0.2" />
        {points.map((point, index) => <circle key={`${index}-${point.theoretical}`} cx={x(point.theoretical)} cy={y(point.observed)} r="2.4" fill="currentColor" fillOpacity="0.72" />)}
      </svg>
      <div className="flex justify-between text-[10px] text-muted"><span>Kuantil teoritis rendah</span><span>Kuantil teoritis tinggi</span></div>
    </div>
  );
}

function reportSentence(res: TestResult): string {
  const hasP = Number.isFinite(res.p);
  const pPart = hasP ? `p ${fmtP(res.p)}` : '';
  const significant = hasP && res.p < 0.05;
  const status = significant ? 'menunjukkan bukti statistik' : 'belum menunjukkan bukti statistik yang cukup';
  const name = res.name.toLowerCase();
  let statisticPart: string;
  if (name.includes('fisher')) {
    statisticPart = `OR = ${fmt(res.statistic)}`;
  } else if (name.includes('chi-kuadrat')) {
    statisticPart = `χ²(${res.df}) = ${fmt(res.statistic)}`;
  } else if (name.includes('pearson')) {
    statisticPart = `r(${res.df}) = ${fmt(res.statistic)}`;
  } else if (name.includes('spearman')) {
    statisticPart = `ρ(${res.df}) = ${fmt(res.statistic)}`;
  } else if (name.includes('mann–whitney')) {
    statisticPart = `U = ${fmt(res.statistic)} (n₁, n₂ = ${res.df})`;
  } else if (name.includes('wilcoxon')) {
    statisticPart = `T = ${fmt(res.statistic)} (n selisih nonnol = ${res.df})`;
  } else if (name.includes('kruskal')) {
    statisticPart = `H(${res.df}) = ${fmt(res.statistic)}`;
  } else if (name.includes('anova') || name.includes('levene')) {
    statisticPart = `F(${res.df}) = ${fmt(res.statistic)}`;
  } else if (name.includes('durbin-watson')) {
    statisticPart = `DW = ${fmt(res.statistic)}`;
  } else if (name.includes('jarque')) {
    statisticPart = `JB = ${fmt(res.statistic)} (df = ${res.df})`;
  } else if (name.includes('shapiro')) {
    statisticPart = `W = ${fmt(res.statistic)} (n = ${res.df})`;
  } else if (name.includes('regresi berganda')) {
    statisticPart = `F(${res.df}) = ${fmt(res.statistic)}`;
  } else if (name.includes('regresi')) {
    statisticPart = `t(${res.df}) = ${fmt(res.statistic)}`;
  } else if (name.includes('uji t')) {
    statisticPart = `t(${res.df}) = ${fmt(res.statistic)}`;
  } else if (name.includes('breusch-pagan')) {
    statisticPart = `LM(${res.df}) = ${fmt(res.statistic)}`;
  } else {
    statisticPart = `${res.statisticLabel ?? 'Statistik'} = ${fmt(res.statistic)}`;
  }
  const effectPart = res.effect && res.effect.label !== res.statisticLabel ? `, ${res.effect.label} = ${fmt(res.effect.value)}` : '';
  if (name.includes('fisher')) {
    return `Uji eksak Fisher: ${statisticPart}${pPart ? `, ${pPart}` : ''} (${status}).`;
  }
  if (!hasP) return `${statisticPart}${effectPart}. ${res.note}`;
  return `${statisticPart}${effectPart}, ${pPart}; hasil ${status} pada α = 0,05.`;
}

export default function StatLab({ rows, numericCols, allCols }: { rows: Rows; numericCols: string[]; allCols: string[] }) {
  const [search] = useSearchParams();
  const requestedMethod = search.get('method');
  const initialRequested = METHODS.find((item) => item.id === requestedMethod)?.id ?? null;
  const [mode, setMode] = useState<'guided' | 'manual'>(initialRequested ? 'manual' : 'guided');
  const [method, setMethod] = useState<MethodId | null>(initialRequested);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [questionStep, setQuestionStep] = useState(0);
  const [xa, setXa] = useState('');
  const [xb, setXb] = useState('');
  const [groupCol, setGroupCol] = useState('');
  const [catColA, setCatColA] = useState('');
  const [catColB, setCatColB] = useState('');
  const [idCol, setIdCol] = useState('');
  const [predCols, setPredCols] = useState<string[]>([]);
  const [scaleByColumn, setScaleByColumn] = useState<Record<string, MeasurementScale>>({});
  const [manualSamplingDesign, setManualSamplingDesign] = useState<SamplingDesign>('unknown');
  const [hasRun, setHasRun] = useState(false);
  const [executionError, setExecutionError] = useState<string | null>(null);
  const addEvent = useStore((state) => state.addEvent);
  const completeEnrichment = useStore((state) => state.completeEnrichment);

  useEffect(() => {
    if (!requestedMethod) return;
    const exists = METHODS.some((item) => item.id === requestedMethod);
    if (exists) {
      setMode('manual');
      setMethod(requestedMethod);
      setHasRun(false);
      setExecutionError(null);
    }
  }, [requestedMethod]);

  const visible = useMemo(() => visibleQuestions(graph, answers), [answers]);
  const currentQuestion = visible[Math.min(questionStep, Math.max(visible.length - 1, 0))];
  const decision = useMemo(() => evaluate(graph, answers), [answers]);
  const isGuidanceComplete = decision.status !== 'incomplete';
  const activeSamplingDesign = mode === 'guided'
    ? (answers.sampling_design as SamplingDesign | undefined) ?? 'unknown'
    : manualSamplingDesign;

  const selectedMethodDefinition = METHODS.find((item) => item.id === method);
  const defX = xa;
  const defY = xb;
  const pairedSuggestion = useMemo(() => detectPairedColumns(allCols), [allCols]);
  const independentGroupMethods = ['ttest', 'anova', 'mann_whitney', 'kruskal_wallis'];
  const groupOptions = allCols.filter((column) => column !== defX && !isLikelyIdentifierColumn(column));
  const selectedGroupIsId = Boolean(groupCol && isLikelyIdentifierColumn(groupCol));
  const scaleForColumn = (column: string): MeasurementScale => scaleByColumn[column] ?? suggestMeasurementScale(column, rows);

  const usePairedSuggestion = (nextMethod: 'paired' | 'wilcoxon' = 'paired') => {
    if (!pairedSuggestion) return;
    setMode('manual');
    setMethod(nextMethod);
    setXa(pairedSuggestion.before);
    setXb(pairedSuggestion.after);
    setIdCol(pairedSuggestion.id);
    setScaleByColumn((previous) => ({
      ...previous,
      [pairedSuggestion.before]: suggestMeasurementScale(pairedSuggestion.before, rows),
      [pairedSuggestion.after]: suggestMeasurementScale(pairedSuggestion.after, rows),
    }));
    setHasRun(false);
    setExecutionError(null);
  };

  const selectMethod = (nextMethod: string) => {
    setMethod(nextMethod);
    setHasRun(false);
    setExecutionError(null);
  };

  const answerQuestion = (value: string) => {
    if (!currentQuestion) return;
    const proposed = { ...answers, [currentQuestion.id]: value };
    const nextVisible = visibleQuestions(graph, proposed);
    const visibleIds = new Set(nextVisible.map((question) => question.id));
    const pruned = Object.fromEntries(Object.entries(proposed).filter(([key]) => visibleIds.has(key)));
    setAnswers(pruned);
    setQuestionStep(Math.min(questionStep + 1, Math.max(nextVisible.length - 1, 0)));
  };

  const resetGuidance = () => {
    setAnswers({});
    setQuestionStep(0);
    setExecutionError(null);
    setHasRun(false);
  };

  const useRecommendation = (recommended: MethodDef) => {
    if (!recommended.runnable || !recommended.statLabMethod) return;
    selectMethod(recommended.statLabMethod);
    setManualSamplingDesign(activeSamplingDesign);
    setMode('manual');
  };

  const updateColumn = (column: string, value: string) => {
    setHasRun(false);
    setExecutionError(null);
    if (column === 'x') setXa(value);
    if (column === 'y') setXb(value);
    if (column === 'group') setGroupCol(value);
    if (column === 'catA') setCatColA(value);
    if (column === 'catB') setCatColB(value);
    if (column === 'id') setIdCol(value);
  };

  const setColumnScale = (column: string, scale: MeasurementScale) => {
    setHasRun(false);
    setExecutionError(null);
    setScaleByColumn((previous) => ({ ...previous, [column]: scale }));
  };

  const activeColumns = useMemo(() => {
    if (!method) return [];
    const values: { column: string; role: string; accepted: MeasurementScale[]; numericInput: boolean }[] = [];
    const numeric: MeasurementScale[] = ['numeric_discrete', 'numeric_continuous'];
    const ordinalOrNumeric: MeasurementScale[] = ['ordinal', 'numeric_discrete', 'numeric_continuous'];
    const categorical: MeasurementScale[] = ['nominal', 'ordinal'];
    if (method === 'pearson' || method === 'spearman') {
      values.push({ column: defX, role: 'Variabel pertama', accepted: method === 'pearson' ? numeric : ordinalOrNumeric, numericInput: true });
      values.push({ column: defY, role: 'Variabel kedua', accepted: method === 'pearson' ? numeric : ordinalOrNumeric, numericInput: true });
    } else if (['ttest', 'anova', 'mann_whitney', 'kruskal_wallis'].includes(method)) {
      values.push({ column: defX, role: 'Outcome', accepted: ['mann_whitney', 'kruskal_wallis'].includes(method) ? ordinalOrNumeric : numeric, numericInput: true });
      values.push({ column: groupCol, role: 'Kelompok', accepted: categorical, numericInput: false });
    } else if (method === 'paired' || method === 'wilcoxon') {
      values.push({ column: defX, role: 'Pengukuran sebelum', accepted: method === 'wilcoxon' ? ordinalOrNumeric : numeric, numericInput: true });
      values.push({ column: defY, role: 'Pengukuran sesudah', accepted: method === 'wilcoxon' ? ordinalOrNumeric : numeric, numericInput: true });
    } else if (method === 'chi2_independence' || method === 'fisher') {
      values.push({ column: catColA, role: 'Variabel kategorik A', accepted: categorical, numericInput: false });
      values.push({ column: catColB, role: 'Variabel kategorik B', accepted: categorical, numericInput: false });
    } else if (method === 'chi2_gof') {
      values.push({ column: catColA, role: 'Variabel kategori', accepted: categorical, numericInput: false });
    } else if (method === 'reg1') {
      values.push({ column: defX, role: 'Prediktor X', accepted: numeric, numericInput: true });
      values.push({ column: defY, role: 'Outcome Y', accepted: numeric, numericInput: true });
    } else if (method === 'regk') {
      values.push({ column: defY, role: 'Outcome Y', accepted: numeric, numericInput: true });
      for (const predictor of predCols) values.push({ column: predictor, role: 'Prediktor', accepted: numeric, numericInput: true });
    }
    return values.filter((entry) => entry.column);
  }, [method, defX, defY, groupCol, catColA, catColB, predCols]);

  const scaleErrors = useMemo(() => {
    if (!method) return [];
    const errors: string[] = [];
    for (const entry of activeColumns) {
      const scale = scaleForColumn(entry.column);
      if (scale === 'unknown') errors.push(`Tetapkan skala pengukuran untuk kolom "${entry.column}" (${entry.role}).`);
      else if (!entry.accepted.includes(scale)) errors.push(`Skala kolom "${entry.column}" tidak sesuai untuk ${entry.role} pada metode yang dipilih.`);
    }
    return errors;
  }, [method, activeColumns, scaleByColumn, rows]);

  const ordinalEncodingErrors = activeColumns
    .filter((entry) => entry.numericInput && scaleForColumn(entry.column) === 'ordinal')
    .filter((entry) => hasNonNumericValues(rows, entry.column))
    .map((entry) => `Kolom ordinal "${entry.column}" berisi label teks. Runner saat ini membutuhkan kode angka yang urutannya telah ditentukan (misalnya 1=Rendah, 2=Sedang, 3=Tinggi). StatLab tidak akan menebak urutan kategori.`);

  const handleRun = () => {
    if (!method) {
      setExecutionError('Pilih metode melalui rekomendasi atau katalog manual terlebih dahulu.');
      return;
    }
    if (independentGroupMethods.includes(method) && selectedGroupIsId) {
      setExecutionError(`Kolom "${groupCol}" tampaknya merupakan ID responden, bukan penanda kelompok. ID hanya mengenali orang yang sama; pilih kolom kelompok seperti kelas/perlakuan, atau gunakan uji berpasangan bila datanya pretest–posttest.`);
      setHasRun(false);
      return;
    }
    if (independentGroupMethods.includes(method) && (!defX || !groupCol)) {
      setExecutionError('Lengkapi dua pilihan: kolom nilai/outcome dan kolom penanda kelompok. Variabel kelompok harus menunjukkan kategori yang dibandingkan.');
      setHasRun(false);
      return;
    }
    if ((method === 'paired' || method === 'wilcoxon') && (!defX || !defY || !idCol)) {
      setExecutionError('Lengkapi pengukuran sebelum, pengukuran sesudah, dan ID responden yang sama agar pasangan tidak tertukar.');
      setHasRun(false);
      return;
    }
    const blockReason = samplingDesignBlockReason(activeSamplingDesign);
    if (blockReason) {
      setExecutionError(blockReason);
      setHasRun(false);
      return;
    }
    if (scaleErrors.length > 0) {
      setExecutionError(scaleErrors[0]);
      setHasRun(false);
      return;
    }
    if (ordinalEncodingErrors.length > 0) {
      setExecutionError(ordinalEncodingErrors[0]);
      setHasRun(false);
      return;
    }
    if ((method === 'paired' || method === 'wilcoxon') && !idCol) {
      setExecutionError('Analisis berpasangan memerlukan kolom ID subjek/pasangan yang unik. Jangan memasangkan data hanya berdasarkan urutan baris.');
      setHasRun(false);
      return;
    }
    if (activeColumns.length === 0) {
      setExecutionError('Pilih semua kolom yang diperlukan untuk metode ini.');
      setHasRun(false);
      return;
    }
    setExecutionError(null);
    setHasRun(true);
    addEvent('statlab_run', { method, mode, samplingDesign: activeSamplingDesign });
  };

  const result = useMemo<{ res?: TestResult; res2?: TestResult; error?: string; extra?: string } | null>(() => {
    if (!hasRun || !method) return null;
    try {
      switch (method) {
        case 'pearson':
        case 'spearman': {
          if (!defX || !defY || defX === defY) return { error: 'Pilih dua kolom numerik yang berbeda.' };
          const prepared = prepareAnalysisData(rows, [defX, defY], [defX, defY]);
          const xv = prepared.rows.map((row) => parseNumericCell(row[defX]) as number);
          const yv = prepared.rows.map((row) => parseNumericCell(row[defY]) as number);
          if (xv.length < 5) return { error: `Kedua kolom membutuhkan minimal 5 pasangan data valid. ${formatAudit(prepared.audit)}` };
          const audit = formatAudit(prepared.audit);
          if (method === 'pearson') {
            const correlation = pearson(xv, yv);
            const { r, p, n, confidenceInterval: ci } = correlation;
            return { res: { name: 'Korelasi Pearson', statistic: r, statisticLabel: 'r', df: String(n - 2), p, effect: { label: 'r', value: r, guide: rGuide(Math.abs(r)) }, confidenceInterval: ci ? { label: 'Korelasi r (95% CI)', ...ci } : undefined, note: `n = ${n}; ${rGuide(Math.abs(r))}. Arah ${r >= 0 ? 'positif' : 'negatif'}.` }, extra: audit };
          }
          const correlation = spearman(xv, yv);
          const { rho, p, n, confidenceInterval: ci } = correlation;
          return { res: { name: 'Korelasi Spearman', statistic: rho, statisticLabel: 'ρ', df: String(n - 2), p, effect: { label: 'ρ', value: rho, guide: rGuide(Math.abs(rho)) }, confidenceInterval: ci ? { label: 'Korelasi ρ (95% CI; aproksimasi Fisher)', ...ci } : undefined, note: `Berdasarkan peringkat (n = ${n}); interpretasikan sebagai asosiasi monoton. CI menggunakan aproksimasi transformasi Fisher.` }, extra: audit };
        }
        case 'ttest': {
          if (!defX || !groupCol) return { error: 'Pilih outcome numerik dan kolom kelompok.' };
          const prepared = prepareAnalysisData(rows, [groupCol, defX], [defX]);
          const groups = groupBy(prepared.rows, groupCol, defX);
          if (groups.length !== 2) return { error: `Kolom kelompok berisi ${groups.length} nilai valid; uji ini membutuhkan tepat dua kelompok. ${formatAudit(prepared.audit)}` };
          if (groups.some((group) => group.values.length < 3)) return { error: 'Setiap kelompok membutuhkan minimal 3 observasi untuk perhitungan yang stabil; nilai ini bukan jaminan kecukupan power.' };
          const welch = tWelch(groups[0].values, groups[1].values);
          const student = tIndependent(groups[0].values, groups[1].values);
          const lev = levene([groups[0].values, groups[1].values]);
          return {
            res: { ...welch, name: 'Uji t Welch (hasil utama)' },
            res2: { ...student, name: 'Uji t Student pooled-variance (pembanding)' },
            extra: `${groups[0].name}: n=${groups[0].values.length}, rata-rata=${fmt(avg(groups[0].values), 2)} · ${groups[1].name}: n=${groups[1].values.length}, rata-rata=${fmt(avg(groups[1].values), 2)}. Levene/Brown–Forsythe hanya diagnostik tambahan (p${fmtP(lev.p)}), bukan sakelar pemilihan Student/Welch. ${formatAudit(prepared.audit)}`,
          };
        }
        case 'paired':
        case 'wilcoxon': {
          const paired = preparePairs(rows, idCol, defX, defY);
          if (!paired.ok) return { error: paired.error + (paired.audit ? ` Audit: ${paired.audit.totalRows} baris; ${paired.audit.incompletePairs} pasangan tidak lengkap; ${paired.audit.missingIdRows} baris tanpa ID.` : '') };
          const before = paired.value.map((pair) => pair.before);
          const after = paired.value.map((pair) => pair.after);
          const extra = `n pasangan valid = ${paired.value.length}; ${paired.audit.incompletePairs} pasangan tidak lengkap; ID unik. Urutan baris tidak digunakan untuk memasangkan. ${formatAudit(paired.audit)}`;
          if (method === 'paired') return { res: tPaired(before, after), extra };
          return { res: wilcoxonSignedRank(before, after), extra: `${extra} Pasangan dengan selisih nol dikeluarkan dari peringkat sesuai prosedur Wilcoxon.` };
        }
        case 'anova':
        case 'mann_whitney':
        case 'kruskal_wallis': {
          if (!defX || !groupCol) return { error: 'Pilih outcome dan kolom kelompok.' };
          const prepared = prepareAnalysisData(rows, [groupCol, defX], [defX]);
          const groups = groupBy(prepared.rows, groupCol, defX);
          if (method === 'mann_whitney' && groups.length !== 2) return { error: `Mann–Whitney membutuhkan tepat dua kelompok; ditemukan ${groups.length}. ${formatAudit(prepared.audit)}` };
          if (method === 'anova' && groups.length < 2) return { error: `ANOVA membutuhkan minimal dua kelompok; ditemukan ${groups.length}.` };
          if (method === 'kruskal_wallis' && groups.length < 3) return { error: `Dalam panduan StatLab, Kruskal–Wallis digunakan untuk tiga kelompok independen atau lebih. Untuk dua kelompok gunakan Mann–Whitney.` };
          if (groups.length < 2 || groups.some((group) => group.values.length < 2)) return { error: 'Setiap kelompok harus memiliki sedikitnya dua observasi valid; ukuran sampel akhir tetap harus dinilai secara substantif.' };
          const summary = groups.map((group) => `${group.name} (n=${group.values.length}, median=${fmt(medianValue(group.values), 2)}, mean=${fmt(avg(group.values), 2)})`).join(' · ');
          if (method === 'anova') {
            const lv = levene(groups.map((group) => group.values));
            return { res: anova(groups.map((group) => group.values)), res2: lv, extra: `${summary}. Levene merupakan diagnostik varians, bukan bukti lengkap atas semua asumsi. Welch ANOVA belum tersedia pada versi ini. Untuk tepat dua kelompok, uji t Welch biasanya lebih langsung; ANOVA dua kelompok memberikan kesimpulan uji omnibus yang ekuivalen dengan uji t pooled melalui F = t². ${formatAudit(prepared.audit)}` };
          }
          if (method === 'mann_whitney') return { res: mannWhitneyU(groups[0].values, groups[1].values), extra: `${summary}. Mann–Whitney membandingkan distribusi peringkat; interpretasi median memerlukan bentuk distribusi yang sebanding. ${formatAudit(prepared.audit)}` };
          return { res: kruskalWallis(groups.map((group) => group.values)), extra: `${summary}. Uji omnibus ini tidak menunjukkan pasangan mana yang berbeda; post-hoc belum tersedia. ${formatAudit(prepared.audit)}` };
        }
        case 'chi2_independence':
        case 'fisher': {
          if (!catColA || !catColB || catColA === catColB) return { error: 'Pilih dua kolom kategorik yang berbeda.' };
          const prepared = prepareAnalysisData(rows, [catColA, catColB]);
          const { table, rowLabels, colLabels } = contingencyFromRows(prepared.rows, catColA, catColB);
          if (rowLabels.length < 2 || colLabels.length < 2) return { error: 'Setiap variabel harus memiliki minimal dua kategori yang teramati.' };
          if (method === 'fisher' && (rowLabels.length !== 2 || colLabels.length !== 2)) return { error: `Fisher Exact hanya mendukung tabel 2×2; tabel Anda ${rowLabels.length}×${colLabels.length}.` };
          const res = method === 'fisher' ? fisherExact(table) : chiSquareIndependence(table);
          const matrix = table.map((row, index) => `${rowLabels[index]}: ${row.join(' / ')}`).join(' · ');
          return { res, extra: `Baris = ${catColA}; kolom = ${catColB}. Frekuensi: ${matrix}. ${formatAudit(prepared.audit)}` };
        }
        case 'chi2_gof': {
          if (!catColA) return { error: 'Pilih satu kolom kategori.' };
          const prepared = prepareAnalysisData(rows, [catColA]);
          const counts = valueCounts(prepared.rows, catColA);
          if (counts.labels.length < 2) return { error: 'Goodness-of-fit membutuhkan minimal dua kategori teramati.' };
          const res = chiSquareGoodnessOfFit(counts.counts);
          return { res, extra: `Frekuensi observasi: ${counts.labels.map((label, index) => `${label}=${counts.counts[index]}`).join(' · ')}. Proporsi harapan diasumsikan sama; proporsi teoretis khusus belum dapat dimasukkan. ${formatAudit(prepared.audit)}` };
        }
        case 'reg1': {
          if (!defX || !defY || defX === defY) return { error: 'Pilih satu prediktor X dan satu outcome Y yang berbeda.' };
          const prepared = prepareAnalysisData(rows, [defX, defY], [defX, defY]);
          const xv = prepared.rows.map((row) => parseNumericCell(row[defX]) as number);
          const yv = prepared.rows.map((row) => parseNumericCell(row[defY]) as number);
          if (xv.length < 5) return { error: `Perlu minimal 5 baris lengkap. ${formatAudit(prepared.audit)}` };
          const reg = linearRegression(xv, yv);
          return { res: { name: 'Regresi sederhana (OLS)', statistic: reg.t, statisticLabel: 't', df: String(xv.length - 2), p: reg.p, effect: { label: 'R²', value: reg.r2, guide: 'Proporsi variasi sampel yang dijelaskan model' }, confidenceInterval: { label: 'Koefisien slope (95% CI)', ...reg.confidenceInterval }, note: `ŷ = ${fmt(reg.intercept, 3)} + ${fmt(reg.slope, 3)}·x. ${Number.isFinite(reg.p) ? 'Uji t menguji slope.' : 'Model memiliki residual nol atau nyaris nol; koefisien dapat dihitung, tetapi standard error, uji t, nilai-p, dan interval kepercayaan inferensial tidak tersedia.'} R² bukan bukti kausalitas atau kemampuan prediksi di luar sampel.` }, extra: formatAudit(prepared.audit) };
        }
        case 'regk': {
          if (!defY || predCols.length < 1) return { error: 'Pilih outcome Y dan minimal satu prediktor numerik.' };
          if (predCols.includes(defY)) return { error: 'Outcome tidak boleh dipilih kembali sebagai prediktor.' };
          const required = [defY, ...predCols];
          const prepared = prepareAnalysisData(rows, required, required);
          const used = prepared.rows.map((row) => ({ y: parseNumericCell(row[defY]) as number, x: predCols.map((column) => parseNumericCell(row[column]) as number) }));
          if (used.length < predCols.length + 3) return { error: `Baris lengkap ${used.length}; runner memerlukan minimal k+3 baris sebagai batas komputasi, bukan jaminan power. ${formatAudit(prepared.audit)}` };
          const reg = multipleRegression(used.map((observation) => observation.x), used.map((observation) => observation.y));
          const names = ['(konstanta)', ...predCols];
          return {
            res: { name: 'Regresi berganda — uji F model', statistic: reg.f, statisticLabel: 'F', df: `${reg.df[0]}, ${reg.df[1]}`, p: reg.p, effect: { label: 'R² terkoreksi', value: reg.adjR2, guide: `R² = ${fmt(reg.r2, 3)}` }, note: `Model: ŷ = ${reg.coefficients.map((coefficient, index) => (index === 0 ? fmt(coefficient.coef, 3) : `${fmt(coefficient.coef, 3)}·${names[index + 1]}`)).join(' + ').replace(/\+ -/g, '− ')}. ${Number.isFinite(reg.p) ? `F(${reg.df[0]},${reg.df[1]}) = ${fmt(reg.f)}, p ${fmtP(reg.p)}.` : 'Model memiliki residual nol atau nyaris nol; uji F, standard error, nilai-p, dan interval kepercayaan inferensial tidak tersedia.'}` },
            extra: `Koefisien per prediktor: ${predCols.map((column, index) => `${column}: b = ${fmt(reg.coefficients[index + 1].coef, 3)} (95% CI ${fmt(reg.coefficients[index + 1].confidenceInterval.lower)}–${fmt(reg.coefficients[index + 1].confidenceInterval.upper)}, t = ${fmt(reg.coefficients[index + 1].t, 2)}, p ${fmtP(reg.coefficients[index + 1].p)}), VIF = ${fmt(reg.vif[index], 2)}`).join(' · ')}. ${formatAudit(prepared.audit)}`,
          };
        }
        default:
          return { error: 'Metode ini belum tersedia untuk dijalankan.' };
      }
    } catch (error) {
      return { error: error instanceof Error ? error.message : 'Komputasi gagal.' };
    }
  }, [hasRun, method, rows, defX, defY, groupCol, catColA, catColB, idCol, predCols]);

  // Bonus diberikan hanya setelah runner menghasilkan hasil statistik yang valid, bukan saat metode dipilih.
  useEffect(() => {
    if (hasRun && result?.res && !result.error) completeEnrichment('statlab-analysis');
  }, [hasRun, result, completeEnrichment]);

  const scalePicker = (column: string, role: string) => {
    const suggested = suggestMeasurementScale(column, rows);
    const selected = scaleByColumn[column] ?? suggested;
    const suggestionMismatch = Boolean(scaleByColumn[column] && suggested !== 'unknown' && scaleByColumn[column] !== suggested);
    return (
      <label key={`${column}-${role}`} className="min-w-44 flex-1">
        <span className="mb-0.5 block text-xs font-semibold text-muted">Skala {role}: {column}</span>
        <select value={selected} onChange={(event) => setColumnScale(column, event.target.value as MeasurementScale)} className="min-h-10 w-full rounded-xl border border-line bg-surface px-2.5 text-sm">
          {SCALE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        {suggested !== 'unknown' && !scaleByColumn[column] && <span className="mt-1 block text-[11px] text-muted">Saran awal dari nama/isi kolom. Pastikan sesuai definisi operasional.</span>}
        {suggestionMismatch && <button type="button" className="mt-1 text-left text-[11px] font-semibold text-brand-600 hover:underline" onClick={() => setColumnScale(column, suggested)}>Gunakan saran: {SCALE_OPTIONS.find((option) => option.value === suggested)?.label}</button>}
      </label>
    );
  };

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-base font-bold">StatLab — Asisten Analisis Statistik</h3>
          <Chip className="ml-auto bg-ok/10 text-ok"><ShieldCheck size={13} /> dihitung di perangkat Anda</Chip>
        </div>
        <p className="mt-1 text-sm text-muted">Mulai dari pertanyaan penelitian. StatLab akan menyaring metode berdasarkan skala pengukuran, struktur pengamatan, dan desain sampel sebelum analisis dijalankan.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-4" aria-label="Alur kerja StatLab">
          {[['1', 'Tentukan tujuan', 'Apa yang ingin dijawab?'], ['2', 'Petakan data', 'Pilih kolom dan skala'], ['3', 'Jalankan uji', 'Periksa kelayakan data'], ['4', 'Interpretasikan', 'Baca efek dan ketidakpastian']].map(([number, title, description]) => (
            <div key={number} className="rounded-xl border border-line bg-surface2/50 px-3 py-2">
              <span className="text-[10px] font-bold uppercase tracking-wide text-brand-600">Langkah {number}</span>
              <p className="mt-0.5 text-xs font-bold">{title}</p>
              <p className="mt-0.5 text-[11px] text-muted">{description}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 rounded-xl bg-surface2/60 px-3 py-2 text-xs text-muted">
          <strong className="text-ink">Pilih cara kerja:</strong> Panduan pemilihan metode cocok bila Anda belum yakin uji apa yang digunakan. Mode manual / lanjutan cocok bila metode sudah ditentukan dan Anda ingin memetakan variabel secara langsung.
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant={mode === 'guided' ? 'primary' : 'secondary'} onClick={() => { setMode('guided'); setMethod(null); setHasRun(false); setExecutionError(null); }}>Panduan pemilihan metode</Button>
          <Button size="sm" variant={mode === 'manual' ? 'primary' : 'secondary'} onClick={() => { setMode('manual'); setHasRun(false); setExecutionError(null); }}>Mode manual / lanjutan</Button>
        </div>
      </Card>

      {mode === 'guided' && (
        <div className="space-y-4">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-display text-base font-bold">1. Tentukan tujuan penelitian</h4>
                <p className="text-xs text-muted">Jawab pertanyaan berikut. Tidak ada uji yang dijalankan pada tahap ini.</p>
              </div>
              <Button size="sm" variant="ghost" onClick={resetGuidance}><RotateCcw size={14} /> Ulangi</Button>
            </div>
            {currentQuestion && (
              <div className="mt-4">
                <div className="mb-2 flex items-center justify-between text-xs text-muted">
                  <span>Pertanyaan {Math.min(questionStep + 1, visible.length)} dari {visible.length}</span>
                  <span>{Math.min(visible.length, Object.keys(answers).length)} jawaban tersimpan</span>
                </div>
                <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-surface2"><div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.min(100, (Object.keys(answers).length / Math.max(visible.length, 1)) * 100)}%` }} /></div>
                <h5 className="font-semibold">{currentQuestion.prompt}</h5>
                {currentQuestion.help && <p className="mt-1 text-xs text-muted">{currentQuestion.help}</p>}
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {currentQuestion.options.map((option) => (
                    <button key={option.value} onClick={() => answerQuestion(option.value)} className={`rounded-xl border px-3 py-3 text-left transition-colors ${answers[currentQuestion.id] === option.value ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/25' : 'border-line hover:border-brand-300 hover:bg-surface2'}`}>
                      <span className="block text-sm font-semibold">{option.label}</span>
                      {option.hint && <span className="mt-1 block text-xs text-muted">{option.hint}</span>}
                    </button>
                  ))}
                </div>
                <div className="mt-3 flex justify-between">
                  <Button size="sm" variant="ghost" disabled={questionStep === 0} onClick={() => setQuestionStep((step) => Math.max(0, step - 1))}><ArrowLeft size={14} /> Kembali</Button>
                  <span className="self-center text-xs text-muted">Jawaban dapat diubah kapan saja.</span>
                </div>
              </div>
            )}
          </Card>

          {isGuidanceComplete && (
            <Card>
              <div className="flex items-center gap-2"><CheckCircle2 className="text-ok" size={18} /><h4 className="font-display text-base font-bold">2. Hasil penyaringan metode</h4></div>
              <p className="mt-1 text-sm text-muted">{decision.message}</p>
              {decision.status === 'ready' && decision.recommended && (
                <div className="mt-3 rounded-xl border-2 border-ok/40 bg-ok/5 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Chip className="bg-ok/10 text-ok">Rekomendasi utama</Chip>
                    <span className="text-xs text-muted">{decision.recommended.runnable ? 'Tersedia untuk dihitung' : 'Belum tersedia di mesin hitung'}</span>
                  </div>
                  <h5 className="mt-2 font-display text-lg font-bold">{decision.recommended.name}</h5>
                  <p className="mt-1 text-sm text-muted">{decision.recommended.why}</p>
                  {decision.recommended.whenToPrefer && <p className="mt-2 text-xs"><strong>Dipilih karena:</strong> {decision.recommended.whenToPrefer}</p>}
                  <div className="mt-3 rounded-lg bg-surface2 px-3 py-2">
                    <p className="text-xs font-bold">Asumsi/rancangan yang perlu ditelaah</p>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-muted">{decision.recommended.assumptions.map((assumption) => <li key={assumption}>{assumption}</li>)}</ul>
                  </div>
                  {decision.recommended.cautions?.map((caution) => <p key={caution} className="mt-2 text-xs text-warn">{caution}</p>)}
                  {decision.recommended.runnable && decision.recommended.statLabMethod ? (
                    <Button className="mt-3" onClick={() => useRecommendation(decision.recommended!)}>Gunakan metode ini <ArrowRight size={15} /></Button>
                  ) : <p className="mt-3 text-xs font-semibold text-muted">Metode ditampilkan untuk edukasi, tetapi perhitungan langsung belum tersedia. Jangan menggantinya dengan metode lain tanpa menilai perubahan estimand dan asumsi.</p>}
                </div>
              )}
              {decision.alternatives.length > 0 && (
                <details className="mt-3 rounded-xl border border-line p-3">
                  <summary className="cursor-pointer text-sm font-semibold">Lihat {decision.alternatives.length} alternatif dan perbedaannya</summary>
                  <div className="mt-3 space-y-3">
                    {decision.alternatives.map((alternative) => (
                      <div key={alternative.id} className="border-t border-line pt-3 first:border-0 first:pt-0">
                        <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">{alternative.name}</strong><span className="text-xs text-muted">{alternative.runnable ? 'Tersedia' : 'Belum tersedia'}</span></div>
                        <p className="mt-1 text-xs text-muted">{alternative.why}</p>
                        {alternative.cautions?.map((caution) => <p key={caution} className="mt-1 text-xs text-warn">{caution}</p>)}
                        {alternative.runnable && alternative.statLabMethod && <Button size="sm" variant="secondary" className="mt-2" onClick={() => useRecommendation(alternative)}>Pilih alternatif ini</Button>}
                      </div>
                    ))}
                  </div>
                </details>
              )}
              {decision.status === 'blocked' && <div className="mt-3 rounded-xl border border-warn/40 bg-warn/5 p-3"><p className="flex items-start gap-2 text-sm font-semibold text-warn"><AlertTriangle size={16} className="mt-0.5 shrink-0" /> {decision.message}</p></div>}
              {decision.status === 'no_match' && <div className="mt-3 rounded-xl border border-warn/40 bg-warn/5 p-3 text-sm text-muted">{decision.message}</div>}
              {decision.cautions.length > 0 && <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-muted">{decision.cautions.map((caution) => <li key={caution}>{caution}</li>)}</ul>}
            </Card>
          )}
        </div>
      )}

      {mode === 'manual' && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><h4 className="font-display text-base font-bold">Mode lanjutan: pilih metode</h4><p className="text-xs text-muted">Gunakan bila Anda sudah menentukan analisis dari proposal atau arahan pembimbing. Pilihan manual tidak melewati pemeriksaan desain, skala, maupun kelengkapan data.</p></div>
            <Chip>{method ? `Metode: ${selectedMethodDefinition?.label ?? method}` : 'Belum memilih metode'}</Chip>
          </div>
          <details className="mt-3">
            <summary className="cursor-pointer text-sm font-semibold">Tampilkan metode yang tersedia ({METHODS.length})</summary>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {METHODS.map((item) => {
                const Icon = item.icon;
                return <button key={item.id} onClick={() => selectMethod(item.id)} className={`rounded-xl border px-3 py-2.5 text-left ${method === item.id ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/25' : 'border-line hover:border-brand-300'}`}>
                  <span className="flex items-center gap-1.5 text-sm font-semibold"><Icon size={14} /> {item.label}</span>
                  <span className="mt-1 block text-xs text-muted">{item.desc}</span>
                </button>;
              })}
            </div>
          </details>
        </Card>
      )}

      {mode === 'manual' && method && (
        <Card>
          <div className="flex items-start justify-between gap-3">
            <div><h4 className="font-display text-base font-bold">3. Jalankan analisis</h4><p className="mt-1 text-xs text-muted">{methodDescription(method)}</p></div>
            <button onClick={() => { setMethod(null); setHasRun(false); setExecutionError(null); }} className="text-xs font-semibold text-muted hover:text-ink">Hapus pilihan</button>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="min-w-44 flex-1"><span className="mb-0.5 block text-sm font-medium">Desain pengambilan sampel</span>
              <select value={manualSamplingDesign} onChange={(event) => { setManualSamplingDesign(event.target.value as SamplingDesign); setHasRun(false); setExecutionError(null); }} className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm">
                <option value="unknown">Belum diketahui — jangan jalankan inferensi</option>
                <option value="independent_units">Unit analisis independen; tanpa desain kompleks</option>
                <option value="complex_design">Survei kompleks / berstrata / berklaster / berbobot</option>
                <option value="census">Sensus seluruh populasi terbatas</option>
              </select>
              <span className="mt-1 block text-[11px] text-muted">Pilih unit independen bila setiap responden merupakan unit sampel dan tidak ada klaster, strata, atau bobot survei. Pada pretest–posttest, orang tetap unit independen, tetapi kedua pengukuran dianalisis berpasangan.</span>
            </label>
            {(method === 'pearson' || method === 'spearman' || method === 'reg1') && <><ColPicker label="Kolom pertama / prediktor X" value={defX} onChange={(value) => updateColumn('x', value)} options={allCols} /><ColPicker label="Kolom kedua / outcome Y" value={defY} onChange={(value) => updateColumn('y', value)} options={allCols.filter((column) => column !== defX)} /></>}
            {independentGroupMethods.includes(method) && <><ColPicker label="Nilai yang dibandingkan (outcome)" hint="Pilih skor/hasil yang ingin dibandingkan, misalnya skor_pretest." value={defX} onChange={(value) => updateColumn('x', value)} options={allCols} /><ColPicker label="Penanda kelompok" hint="Harus menunjukkan kelompok yang berbeda, misalnya eksperimen vs kontrol atau kelas A vs B. Bukan ID peserta." value={groupCol} onChange={(value) => updateColumn('group', value)} options={groupOptions} />{selectedGroupIsId && <p className="sm:col-span-2 rounded-lg border border-warn/40 bg-warn/5 p-2 text-xs text-warn">Kolom {groupCol} tampak seperti ID responden. Kolom ID tidak dapat dipakai sebagai penanda kelompok.</p>}</>}
            {(method === 'paired' || method === 'wilcoxon') && <><ColPicker label="Pengukuran sebelum" hint="Contoh: skor_pretest atau nilai sebelum perlakuan." value={defX} onChange={(value) => updateColumn('x', value)} options={allCols} /><ColPicker label="Pengukuran sesudah" hint="Contoh: skor_posttest dari peserta yang sama." value={defY} onChange={(value) => updateColumn('y', value)} options={allCols.filter((column) => column !== defX)} /><ColPicker label="ID responden yang sama" hint="Kolom ini hanya untuk memasangkan baris orang yang sama, bukan variabel kelompok." value={idCol} onChange={(value) => updateColumn('id', value)} options={allCols.filter((column) => column !== defX && column !== defY)} /></>}
            {(method === 'chi2_independence' || method === 'fisher') && <><ColPicker label="Variabel kategorik A" value={catColA} onChange={(value) => updateColumn('catA', value)} options={allCols} /><ColPicker label="Variabel kategorik B" value={catColB} onChange={(value) => updateColumn('catB', value)} options={allCols.filter((column) => column !== catColA)} /></>}
            {method === 'chi2_gof' && <ColPicker label="Kolom kategori" value={catColA} onChange={(value) => updateColumn('catA', value)} options={allCols} />}
            {method === 'regk' && <><ColPicker label="Variabel terikat (Y)" value={defY} onChange={(value) => updateColumn('y', value)} options={allCols} /><div className="min-w-44 flex-1"><span className="mb-1 block text-sm font-medium">Prediktor numerik (pilih satu atau lebih)</span><div className="flex flex-wrap gap-1.5">{allCols.filter((column) => column !== defY).map((column) => <button key={column} onClick={() => { setHasRun(false); setPredCols((previous) => previous.includes(column) ? previous.filter((item) => item !== column) : [...previous, column]); }} className={`chip ${predCols.includes(column) ? 'bg-brand-500 text-white' : 'bg-surface2 text-muted'}`}>{column}</button>)}</div></div></>}
          </div>

          {mode === 'manual' && pairedSuggestion && independentGroupMethods.includes(method) && (
            <div className="mt-4 rounded-xl border border-brand-500/40 bg-brand-50/60 p-3 dark:bg-brand-900/15">
              <div className="flex items-start gap-2"><AlertTriangle size={17} className="mt-0.5 shrink-0 text-brand-600" /><div><h5 className="text-sm font-bold">Pola data tampak berpasangan (pretest–posttest)</h5>
                <p className="mt-1 text-xs text-muted">Ditemukan kolom <strong>{pairedSuggestion.before}</strong> dan <strong>{pairedSuggestion.after}</strong> serta ID <strong>{pairedSuggestion.id}</strong>. Jika dua skor berasal dari orang yang sama, jangan gunakan uji Welch/dua kelompok independen. ID berfungsi memasangkan pengukuran, bukan membentuk kelompok.</p>
                <p className="mt-2 text-xs text-muted"><strong>Memilih uji:</strong> gunakan uji t berpasangan bila selisih skor (sesudah − sebelum) cukup mendekati normal dan tidak memiliki pencilan ekstrem. Gunakan Wilcoxon bila skala ordinal atau selisih sangat tidak normal. Yang diperiksa normalitasnya adalah <em>selisih pasangan</em>, bukan pretest dan posttest secara terpisah.</p>
                <div className="mt-2 flex flex-wrap gap-2"><Button size="sm" onClick={() => usePairedSuggestion('paired')}>Atur uji t berpasangan</Button><Button size="sm" variant="secondary" onClick={() => usePairedSuggestion('wilcoxon')}>Atur Wilcoxon</Button></div>
              </div></div>
            </div>
          )}

          {activeColumns.length > 0 && (
            <div className="mt-4 rounded-xl bg-surface2/60 p-3">
              <h5 className="text-sm font-bold">Langkah 2 — Periksa skala variabel</h5>
              <p className="mt-1 text-xs text-muted">StatLab memberi saran awal dari nama dan isi kolom untuk membantu pemula. Konfirmasi berdasarkan definisi operasional: kode 1 = laki-laki dan 2 = perempuan tetap nominal, sedangkan skor tes biasanya numerik diskret. Teks kategori berurutan tidak otomatis dapat dihitung sebagai peringkat.</p>
              <div className="mt-2 flex flex-wrap gap-2">{activeColumns.map((entry) => scalePicker(entry.column, entry.role))}</div>
              {scaleErrors.length > 0 && <p className="mt-2 text-xs text-warn">{scaleErrors.join(' ')}</p>}
              {selectedGroupIsId && <p className="mt-2 text-xs text-warn">Kolom ID tidak sah sebagai kelompok. Pilih variabel yang benar-benar membedakan kondisi/perlakuan.</p>}
              {ordinalEncodingErrors.length > 0 && <p className="mt-2 text-xs text-warn">{ordinalEncodingErrors[0]}</p>}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button onClick={handleRun} disabled={!method}><Activity size={15} /> Jalankan analisis</Button>
            <span className="text-xs text-muted">Sebelum dihitung, StatLab memeriksa desain sampel, skala variabel, pasangan subjek, dan nilai yang dapat dibaca.</span>
          </div>
          {executionError && <div className="mt-3 rounded-xl border border-warn/40 bg-warn/5 p-3 text-sm text-warn"><p className="flex items-start gap-2"><AlertTriangle size={16} className="mt-0.5 shrink-0" />{executionError}</p></div>}
          {result?.error && <div className="mt-3 rounded-xl border border-warn/40 bg-warn/5 p-3 text-sm font-semibold text-warn">{result.error}</div>}
          {result?.res && <div className="mt-4 space-y-3"><ResultCard res={result.res} extra={result.extra} />{result.res2 && <ResultCard res={result.res2} extra={method === 'anova' ? 'Diagnostik homogenitas varians. Bukan hasil uji utama.' : 'Analisis pembanding; hasil utama untuk perbedaan rata-rata adalah Welch.'} />}</div>}
        </Card>
      )}

      {mode === 'manual' && !method && (
        <Card><p className="text-sm text-muted">Pilih metode pada katalog di atas. Belum ada variabel yang dipilih dan belum ada perhitungan yang dijalankan.</p></Card>
      )}
    </div>
  );
}

function medianValue(xs: number[]): number {
  const values = [...xs].sort((a, b) => a - b);
  const middle = Math.floor(values.length / 2);
  return values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2;
}

function avg(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

function rGuide(r: number): string {
  return r < 0.2 ? 'sangat lemah' : r < 0.4 ? 'lemah' : r < 0.6 ? 'sedang' : r < 0.8 ? 'kuat' : 'sangat kuat';
}

function ColPicker({ label, hint, value, onChange, options }: { label: string; hint?: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <label className="min-w-40 flex-1">
      <span className="mb-0.5 block text-sm font-medium">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm font-medium">
        <option value="">— pilih kolom —</option>
        {value && !options.includes(value) && <option value={value}>{value} — tidak disarankan</option>}
        {options.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      {hint && <span className="mt-1 block text-[11px] leading-relaxed text-muted">{hint}</span>}
    </label>
  );
}

type NormalityItem = {
  title: string;
  res: TestResult;
  qq?: { theoretical: number; observed: number }[];
  kind: 'group' | 'paired' | 'residual';
};

type AssumptionItem = NormalityItem | { title: string; res: TestResult; kind: 'other' | 'notice' };

function NormalitySummary({
  heading,
  description,
  items,
}: {
  heading: string;
  description: string;
  items: NormalityItem[];
}) {
  const valid = items.filter((item) => Number.isFinite(item.res.p));
  const deviating = valid.filter((item) => item.res.p < 0.05);
  const unavailable = items.length - valid.length;

  let conclusion = 'Belum ada hasil uji yang dapat dinilai. Periksa ukuran sampel dan catatan pada detail hasil.';
  if (valid.length > 0 && deviating.length > 0) {
    conclusion = `${deviating.length} dari ${valid.length} pemeriksaan menunjukkan bukti statistik penyimpangan dari normalitas. Periksa grafik Q–Q dan pencilan sebelum menentukan metode analisis.`;
  } else if (valid.length > 0) {
    conclusion = `Belum ditemukan bukti statistik yang cukup untuk menolak normalitas pada ${valid.length} pemeriksaan. Ini bukan bukti bahwa data pasti normal.`;
  }

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="font-display text-base font-bold">{heading}</h4>
          <p className="mt-1 text-xs leading-relaxed text-muted">{description}</p>
        </div>
        <Chip className="bg-surface2 text-muted">Shapiro–Wilk · α = 0,05</Chip>
      </div>

      <div className="mt-3 rounded-xl border border-line bg-surface2/60 p-3">
        <p className="text-sm font-semibold">Kesimpulan utama</p>
        <p className="mt-1 text-sm leading-relaxed">{conclusion}</p>
        <p className="mt-2 text-[11px] leading-relaxed text-muted">
          Cara membaca: p &lt; 0,05 menunjukkan bukti penyimpangan; p ≥ 0,05 berarti bukti penyimpangan belum cukup. Jangan menyimpulkan normal hanya dari nilai-p.
        </p>
      </div>

      <div className="mt-3 space-y-2">
        {items.map((item) => {
          const p = item.res.p;
          const available = Number.isFinite(p);
          const deviates = available && p < 0.05;
          return (
            <div key={`${item.kind}-${item.title}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line px-3 py-2.5">
              <div className="min-w-0">
                <p className="break-words text-sm font-semibold">{item.title}</p>
                <p className="text-xs text-muted">Jumlah observasi: n = {item.res.df}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs">{available ? `p ${fmtP(p)}` : 'p tidak tersedia'}</span>
                <Chip className={
                  !available
                    ? 'bg-warn/10 text-warn'
                    : deviates
                      ? 'bg-warn/10 text-warn'
                      : 'bg-surface2 text-muted'
                }>
                  {!available ? 'Belum dapat dinilai' : deviates ? 'Ada indikasi penyimpangan' : 'Bukti belum cukup'}
                </Chip>
              </div>
              {!available && <p className="w-full text-xs leading-relaxed text-warn">{item.res.note}</p>}
            </div>
          );
        })}
      </div>

      <details className="mt-3 rounded-xl border border-line">
        <summary className="cursor-pointer list-none px-3 py-3 text-sm font-semibold">
          Lihat detail teknis dan grafik Q–Q
          <span className="ml-2 text-xs font-normal text-muted">({items.length} pemeriksaan{unavailable ? ` · ${unavailable} belum dapat dinilai` : ''})</span>
        </summary>
        <div className="space-y-3 border-t border-line p-3">
          {items.map((item) => (
            <div key={`detail-${item.kind}-${item.title}`} className="space-y-2 rounded-xl bg-surface2/50 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">{item.title}</p>
                <span className="font-mono text-xs text-muted">W = {fmt(item.res.statistic)} · n = {item.res.df}</span>
              </div>
              <p className="text-xs leading-relaxed text-muted">{item.res.note}</p>
              {item.qq && item.qq.length >= 3 && <QQPlot title={item.title} points={item.qq} />}
            </div>
          ))}
        </div>
      </details>
    </Card>
  );
}

export function AssumptionPanel({ rows, numericCols, allCols }: { rows: Rows; numericCols: string[]; allCols: string[] }) {
  const [yCol, setYCol] = useState('');
  const [groupCol, setGroupCol] = useState('');
  const [preds, setPreds] = useState<string[]>([]);
  const [hasRun, setHasRun] = useState(false);
  const [pairedMode, setPairedMode] = useState(false);
  const pairedSuggestion = useMemo(() => detectPairedColumns(allCols), [allCols]);

  const outcome = useMemo(() => {
    if (!hasRun) return null;
    const results: AssumptionItem[] = [];

    // For repeated measures, normality is assessed on within-subject differences,
    // not on the pretest and posttest columns independently.
    if (pairedMode && pairedSuggestion) {
      const prepared = preparePairs(rows, pairedSuggestion.id, pairedSuggestion.before, pairedSuggestion.after);
      if (!prepared.ok) {
        results.push({
          kind: 'paired',
          title: `Selisih ${pairedSuggestion.after} − ${pairedSuggestion.before}`,
          res: {
            name: 'Shapiro–Wilk (normalitas selisih)', statistic: NaN, statisticLabel: 'W',
            df: '—', dfLabel: 'n', p: NaN, effect: null,
            note: prepared.error,
          },
        });
      } else {
        const differences = prepared.value.map((pair) => pair.after - pair.before);
        const normality = normalityTest(differences);
        results.push({
          kind: 'paired',
          title: `Selisih ${pairedSuggestion.after} − ${pairedSuggestion.before}`,
          res: {
            ...normality,
            name: 'Shapiro–Wilk (normalitas selisih)',
            note: `${normality.note} ${prepared.value.length} pasangan lengkap dianalisis dari ${prepared.audit.totalRows} baris; ${prepared.audit.excludedRows} baris tidak masuk perhitungan.`,
          },
          qq: differences.length >= 3 ? normalQQPoints(differences) : [],
        });
      }
      return results;
    }

    if (yCol && groupCol) {
      const groups = groupBy(rows, groupCol, yCol);
      if (groups.length < 2) {
        results.push({
          kind: 'notice', title: 'Kelompok tidak mencukupi',
          res: { name: 'Pemeriksaan kelompok', statistic: groups.length, statisticLabel: 'Jumlah kelompok', df: '2', dfLabel: 'Minimal', p: NaN, effect: null, note: 'Diperlukan setidaknya dua kelompok yang berisi data numerik valid.' },
        });
      } else if (groups.length > 20) {
        results.push({
          kind: 'notice', title: 'Terlalu banyak kategori kelompok',
          res: { name: 'Pemeriksaan kelompok', statistic: groups.length, statisticLabel: 'Jumlah kategori', df: '20', dfLabel: 'Batas tampilan', p: NaN, effect: null, note: 'Kolom ini memiliki lebih dari 20 kategori unik. Pastikan bukan ID responden atau kolom identitas. Pilih variabel kelompok yang benar-benar mewakili kategori penelitian.' },
        });
      } else {
        for (const group of groups) {
          const normality = normalityTest(group.values);
          results.push({
            kind: 'group',
            title: group.name,
            res: { ...normality, name: 'Shapiro–Wilk (normalitas kelompok)' },
            qq: group.values.length >= 3 ? normalQQPoints(group.values) : [],
          });
        }
        const lvGroups = groups.filter((group) => group.values.length >= 2).map((group) => group.values);
        if (lvGroups.length >= 2) results.push({ kind: 'other', title: 'Homogenitas varians', res: levene(lvGroups) });
      }
    }

    const activePreds = preds.filter((predictor) => predictor !== yCol);
    if (yCol && activePreds.length >= 1) {
      const prepared = prepareAnalysisData(rows, [yCol, ...activePreds], [yCol, ...activePreds]);
      const used = prepared.rows.map((row) => ({
        y: parseNumericCell(row[yCol]) as number,
        x: activePreds.map((column) => parseNumericCell(row[column]) as number),
      }));
      if (used.length >= activePreds.length + 5) {
        const X = used.map((observation) => observation.x);
        const yv = used.map((observation) => observation.y);
        try {
          const reg = multipleRegression(X, yv);
          const normality = normalityTest(reg.residuals);
          results.push({
            kind: 'residual', title: 'Residual model regresi',
            res: { ...normality, name: 'Shapiro–Wilk (normalitas residual)' },
            qq: normalQQPoints(reg.residuals),
          });
          results.push({ kind: 'other', title: 'Heteroskedastisitas', res: breuschPagan(X, yv) });
          results.push({
            kind: 'other', title: 'Multikolinearitas (VIF)',
            res: {
              name: 'VIF prediktor', statistic: Math.max(...reg.vif), statisticLabel: 'VIF maksimum',
              df: String(activePreds.length), dfLabel: 'Jumlah prediktor', p: NaN, effect: null,
              note: `VIF: ${activePreds.map((column, index) => `${column} = ${fmt(reg.vif[index], 2)}`).join(' · ')}. Nilai 5 atau 10 kadang dipakai sebagai sinyal pemeriksaan, bukan batas universal.`,
            },
          });
          results.push({
            kind: 'other', title: 'Audit data model',
            res: { name: 'Baris model lengkap', statistic: used.length, statisticLabel: 'n dianalisis', df: String(prepared.audit.totalRows), dfLabel: 'Baris awal', p: NaN, effect: null, note: formatAudit(prepared.audit) },
          });
        } catch (error) {
          results.push({
            kind: 'notice', title: 'Diagnostik regresi tidak dapat dihitung',
            res: { name: 'Pemeriksaan model regresi', statistic: NaN, df: '—', p: NaN, effect: null, note: error instanceof Error ? error.message : 'Data tidak memenuhi syarat komputasi model.' },
          });
        }
      } else {
        results.push({
          kind: 'notice', title: 'Diagnostik regresi belum dapat dihitung',
          res: { name: 'Jumlah observasi tidak mencukupi', statistic: used.length, statisticLabel: 'n lengkap', df: `minimal ${activePreds.length + 5}`, dfLabel: 'Batas komputasi awal', p: NaN, effect: null, note: `Setelah menghapus baris kosong/tidak valid, diperlukan lebih banyak observasi. ${formatAudit(prepared.audit)}` },
        });
      }
    }
    return results;
  }, [rows, yCol, groupCol, preds, hasRun, pairedMode, pairedSuggestion]);

  const normalityGroups = (outcome ?? []).filter((item): item is NormalityItem => item.kind === 'group');
  const pairedNormality = (outcome ?? []).filter((item): item is NormalityItem => item.kind === 'paired');
  const residualNormality = (outcome ?? []).filter((item): item is NormalityItem => item.kind === 'residual');
  const otherResults = (outcome ?? []).filter((item) => item.kind === 'other');
  const notices = (outcome ?? []).filter((item) => item.kind === 'notice');
  const groupOptions = allCols.filter((column) => column !== yCol && !isLikelyIdentifierColumn(column));

  return (
    <Card>
      <h3 className="font-display text-base font-bold">Pemeriksaan asumsi dan diagnostik</h3>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        Anda tidak perlu menjalankan semua pemeriksaan. Pilih pemeriksaan yang sesuai dengan desain penelitian. StatLab akan menampilkan kesimpulan utama terlebih dahulu; angka teknis dan grafik tersedia saat dibutuhkan.
      </p>

      {pairedSuggestion && (
        <div className="mt-3 rounded-xl border border-brand-500/30 bg-brand-500/5 p-3">
          <p className="text-sm font-semibold">Terdeteksi pola kolom sebelum–sesudah</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Kolom yang terdeteksi: <strong>{pairedSuggestion.before}</strong> dan <strong>{pairedSuggestion.after}</strong>, dengan ID <strong>{pairedSuggestion.id}</strong>. Gunakan pilihan ini hanya jika setiap ID benar-benar mewakili subjek yang sama pada kedua pengukuran. Untuk uji-t berpasangan, normalitas diperiksa pada selisih sesudah − sebelum.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" variant={pairedMode ? 'primary' : 'secondary'} onClick={() => { setPairedMode(true); setHasRun(false); }}>
              Periksa normalitas selisih
            </Button>
            {pairedMode && <Button size="sm" variant="ghost" onClick={() => { setPairedMode(false); setHasRun(false); }}>Kembali ke pemeriksaan umum</Button>}
          </div>
        </div>
      )}

      {!pairedMode && (
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <ColPicker label="Variabel numerik (Y)" hint="Pilih skor atau hasil numerik yang akan diperiksa." value={yCol} onChange={(value) => { setYCol(value); setHasRun(false); }} options={numericCols} />
          <ColPicker label="Kelompok (opsional)" hint="Pilih kategori seperti kelas atau kelompok perlakuan. Kolom ID responden disembunyikan." value={groupCol} onChange={(value) => { setGroupCol(value); setHasRun(false); }} options={groupOptions} />
          <div className="min-w-52 flex-1">
            <span className="mb-0.5 block text-sm font-medium">Prediktor regresi (opsional)</span>
            <p className="mb-1 text-[11px] text-muted">Pilih satu atau lebih variabel X untuk memeriksa residual regresi.</p>
            <div className="flex flex-wrap gap-1.5">
              {numericCols.filter((column) => column !== yCol).map((column) => {
                const on = preds.includes(column);
                return (
                  <button key={column} type="button" onClick={() => { setHasRun(false); setPreds((previous) => on ? previous.filter((value) => value !== column) : [...previous, column]); }} className={`chip ${on ? 'bg-brand-500 text-white' : 'bg-surface2 text-muted'}`}>
                    {column}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {!pairedMode && !groupCol && preds.length === 0 && <p className="mt-3 text-sm text-muted">Pilih kelompok untuk pemeriksaan per kelompok, atau pilih prediktor untuk memeriksa residual regresi.</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => setHasRun(true)} disabled={pairedMode ? !pairedSuggestion : !yCol || (!groupCol && preds.length === 0)}>Jalankan pemeriksaan</Button>
        <span className="text-xs text-muted">Durbin–Watson tidak dijalankan otomatis karena hanya relevan bila urutan observasi bermakna.</span>
      </div>

      {hasRun && outcome && (
        <div className="mt-4 space-y-3">
          {notices.map((item) => (
            <div key={item.title} className="rounded-xl border border-warn/40 bg-warn/5 p-3">
              <p className="text-sm font-semibold">{item.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">{item.res.note}</p>
            </div>
          ))}
          {pairedNormality.length > 0 && (
            <NormalitySummary heading="Normalitas selisih pasangan" description="Normalitas diperiksa pada selisih skor setiap responden (sesudah − sebelum), bukan pada dua kolom pengukuran secara terpisah. Pemeriksaan ini relevan untuk uji-t berpasangan." items={pairedNormality} />
          )}
          {normalityGroups.length > 0 && (
            <NormalitySummary heading="Normalitas per kelompok" description="StatLab memeriksa outcome numerik di setiap kelompok. Baca hasil bersama desain penelitian dan grafik Q–Q; jangan memilih metode hanya berdasarkan satu nilai-p." items={normalityGroups} />
          )}
          {residualNormality.length > 0 && (
            <NormalitySummary heading="Normalitas residual regresi" description="Yang diperiksa adalah residual model regresi, bukan keharusan agar setiap prediktor dan outcome mentah berdistribusi normal." items={residualNormality} />
          )}
          {otherResults.length > 0 && (
            <details className="rounded-xl border border-line">
              <summary className="cursor-pointer list-none px-3 py-3 text-sm font-semibold">
                Pemeriksaan tambahan
                <span className="ml-2 text-xs font-normal text-muted">({otherResults.length} hasil · homogenitas, heteroskedastisitas, VIF, atau audit data)</span>
              </summary>
              <div className="space-y-3 border-t border-line p-3">
                {otherResults.map((item) => <ResultCard key={item.title} res={item.res} />)}
              </div>
            </details>
          )}
          {outcome.length === 0 && <p className="text-sm text-muted">Tidak ada pemeriksaan yang dapat dijalankan dengan pilihan ini. Periksa kembali variabel yang dipilih.</p>}
        </div>
      )}
    </Card>
  );
}

type InstrumentOutcome =
  | { kind: 'error'; error: string }
  | { kind: 'ok'; ca: ReturnType<typeof cronbachAlpha>; validity: ReturnType<typeof itemValidity>; rc: number; n: number; excluded: number; totalRows: number };

export function InstrumentPanel({ rows, numericCols }: { rows: Rows; numericCols: string[] }) {
  const [itemCols, setItemCols] = useState<string[]>([]);
  // ID numerik bukan butir pengukuran; sembunyikan yang dapat dikenali dari namanya.
  const instrumentCandidates = useMemo(() => numericCols.filter((column) => !isLikelyIdentifierColumn(column)), [numericCols]);
  const selectedItemCols = useMemo(() => itemCols.filter((column) => instrumentCandidates.includes(column)), [itemCols, instrumentCandidates]);

  const analysis = useMemo<InstrumentOutcome | null>(() => {
    if (selectedItemCols.length < 2) return null;
    // Gunakan baris lengkap yang sama untuk semua butir. Jangan menghapus nilai kosong
    // per kolom lalu menggeser posisi responden karena itu merusak pasangan antar-item.
    const prepared = prepareAnalysisData(rows, selectedItemCols, selectedItemCols);
    const n = prepared.rows.length;
    if (n < 3) return { kind: 'error', error: `Hanya ${n} responden yang memiliki jawaban lengkap pada seluruh butir. Panel ini juga menghitung korelasi butir-total yang memerlukan minimal 3 pasangan; alpha dengan sampel sekecil ini tetap tidak layak ditafsirkan sebagai bukti reliabilitas.` };
    try {
      const alignedItems = selectedItemCols.map((column) => prepared.rows.map((row) => parseNumericCell(row[column]) as number));
      const ca = cronbachAlpha(alignedItems);
      const validity = itemValidity(alignedItems);
      const rc = criticalR(n);
      return { kind: 'ok', ca, validity, rc, n, excluded: prepared.audit.excludedRows, totalRows: prepared.audit.totalRows };
    } catch (error) {
      return { kind: 'error', error: error instanceof Error ? error.message : 'Perhitungan instrumen gagal.' };
    }
  }, [rows, selectedItemCols]);

  return (
    <Card>
      <h3 className="font-display text-base font-bold">Konsistensi internal &amp; pemeriksaan butir</h3>
      <p className="mt-1 text-xs text-muted">Pilih butir dari satu konstruk/subskala yang secara teori mengukur dimensi yang sama (mis. p1–p5). Kolom ID yang dikenali dari namanya disembunyikan otomatis. Kode kategori angka (mis. 1 = Ya, 2 = Tidak), nomor urut, atau variabel numerik lain tetap harus dikeluarkan secara manual karena bukan otomatis skor instrumen. Pastikan butir negatif sudah di-reverse-code dan struktur dimensi diperiksa terlebih dahulu. StatLab memakai responden dengan jawaban lengkap pada seluruh butir terpilih.</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {instrumentCandidates.map((c) => {
          const on = selectedItemCols.includes(c);
          return (
            <button key={c} onClick={() => setItemCols((previous) => (on ? previous.filter((x) => x !== c) : [...selectedItemCols, c]))} className={`chip ${on ? 'bg-brand-500 text-white' : 'bg-surface2 text-muted'}`}>
              {c}
            </button>
          );
        })}
      </div>
      {!analysis && <p className="mt-3 text-sm text-muted">Pilih minimal dua butir numerik dari konstruk yang sama. Untuk skala multi-dimensi, hitung setiap konstruk secara terpisah.</p>}
      {analysis?.kind === 'error' && <p className="mt-3 text-sm font-semibold text-warn">{analysis.error}</p>}
      {analysis?.kind === 'ok' && (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Chip className="bg-brand-50 font-mono text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">α = {fmt(analysis.ca.alpha, 3)}</Chip>
            <Chip className="bg-surface2 font-mono text-muted">n = {analysis.n} · k = {analysis.ca.k} butir</Chip>
            <Chip className="bg-surface2 font-mono text-muted">r kritis (α = 0,05) ≈ {fmt(analysis.rc, 3)}</Chip>
            <span className="text-xs text-muted">Interpretasikan α sesuai tujuan, konstruk, dan konteks; tidak ada ambang lulus universal.</span>
          </div>
          <p className="text-xs text-muted">Audit responden: {analysis.n} dari {analysis.totalRows} baris dianalisis; {analysis.excluded} baris dikeluarkan karena ada jawaban kosong atau tidak numerik pada butir terpilih.</p>
          <p className="rounded-lg bg-surface2 px-3 py-2 text-xs text-muted">Korelasi butir–total memakai <strong>corrected item-total correlation</strong> (skor total pembanding tidak memasukkan butir yang sedang diuji). Korelasi negatif merupakan tanda untuk meninjau arah penskoran dan kesesuaian butir; periksa apakah pernyataan negatif perlu di-reverse-code sebelum menghitung ulang. Ini hanya pemeriksaan korelasi butir-total, bukan bukti tunggal validitas konstruk. Periksa struktur faktor/unidimensionalitas, cakupan isi, proses respons, dan konteks penggunaan. StatLab menghitung alpha konvensional berbasis varians skor numerik (raw-score alpha), bukan ordinal alpha berbasis korelasi polikorik; untuk butir ordinal dengan sedikit kategori, interpretasikan hati-hati dan pertimbangkan koefisien ordinal yang sesuai di perangkat lain. Kecukupan sampel harus dinilai sesuai tujuan dan model, bukan dari ambang n tunggal. Alpha tidak memiliki ambang lulus universal; jangan menghapus butir hanya untuk menaikkan alpha.</p>
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface2 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-3 py-2">Butir</th>
                  <th className="px-3 py-2">r item-total terkoreksi</th>
                  <th className="px-3 py-2">p-value</th>
                  <th className="px-3 py-2">Screening r/p (α = 0,05)</th>
                  <th className="px-3 py-2">α jika dibuang</th>
                </tr>
              </thead>
              <tbody>
                {selectedItemCols.map((c, i) => {
                  const v = analysis.validity[i];
                  const a = analysis.ca.perItem[i];
                  return (
                    <tr key={c} className="border-t border-line">
                      <td className="px-3 py-1.5 font-mono font-semibold">{c}</td>
                      <td className="px-3 py-1.5 font-mono">{fmt(v.r)}</td>
                      <td className="px-3 py-1.5 font-mono">{fmtP(v.p)}</td>
                      <td className="px-3 py-1.5">
                        {v.valid ? <span className="font-semibold text-ok">Korelasi positif signifikan</span> : <span className="font-semibold text-warn">Belum terdukung / perlu ditinjau</span>}
                      </td>
                      <td className="px-3 py-1.5 font-mono text-muted">{fmt(a.alphaIfDeleted)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="flex items-start gap-2 text-xs text-muted">
            <ClipboardCheck size={14} className="mt-0.5 shrink-0" />
            Butir dengan korelasi butir-total rendah atau pola jawaban yang tidak sesuai perlu ditinjau. Jangan menghapus butir hanya karena satu angka statistik; periksa kembali isi pertanyaan, konstruk yang diukur, dan hasil uji coba.
          </p>
        </div>
      )}
    </Card>
  );
}

export function SampleSizePanel() {
  const [pop, setPop] = useState('400');
  const [slovinErr, setSlovinErr] = useState('5');
  const [cochranErr, setCochranErr] = useState('5');
  const [conf, setConf] = useState('95');
  const [prop, setProp] = useState('50');
  const [cochranPopulation, setCochranPopulation] = useState('');

  const n1 = useMemo(() => calculateSlovinSampleSize(Number(pop), Number(slovinErr)), [pop, slovinErr]);

  const cochran = useMemo(() => calculateCochranSampleSize(
    Number(conf),
    Number(prop),
    Number(cochranErr),
    cochranPopulation.trim() === '' ? null : Number(cochranPopulation),
  ), [conf, prop, cochranErr, cochranPopulation]);

  return (
    <Card>
      <h3 className="font-display text-base font-bold">Perencana ukuran sampel</h3>
      <p className="mt-1 text-xs text-muted">Gunakan kalkulator ini sebagai estimasi awal untuk survei proporsi, bukan sebagai pengganti perhitungan power berdasarkan hipotesis, besar efek, dan model analisis. Sesuaikan pula dengan desain sampel, design effect, dan nonrespons.</p>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <div className="rounded-xl border border-line p-3">
          <h4 className="text-sm font-bold">Pendekatan sederhana (sering disebut Slovin/Yamane)</h4>
          <p className="mt-1 text-xs text-muted">n = N / (1 + N·e²). Gunakan hanya sebagai pendekatan awal ketika asumsi dan sumber rumus dapat dipertanggungjawabkan; bukan dasar tunggal ukuran sampel.</p>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <label className="w-28"><span className="text-sm font-medium">Populasi (N)</span><input type="number" min="1" step="1" inputMode="numeric" value={pop} onChange={(event) => setPop(event.target.value)} className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 font-mono" /></label>
            <label className="w-24"><span className="text-sm font-medium">Galat e (%)</span><input type="number" min="0.01" max="99.99" step="0.1" inputMode="decimal" value={slovinErr} onChange={(event) => setSlovinErr(event.target.value)} className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 font-mono" /></label>
          </div>
          <p className="mt-3 text-sm">
            {n1 !== null ? <>Perkiraan awal: <strong className="font-mono text-brand-700 dark:text-brand-300">{n1} unit</strong> (dibulatkan ke atas).</> : <span className="text-warn">N harus bilangan bulat positif dan galat harus lebih dari 0% serta kurang dari 100%.</span>}
          </p>
          <p className="mt-2 text-[11px] text-muted">Rumus ini tidak secara eksplisit memasukkan tingkat kepercayaan, variasi/proporsi, besar efek, power statistik, struktur klaster, atau nonrespons. Hasilnya dapat berbeda dari Cochran karena asumsi dan masukan rumusnya berbeda; jangan memilih angka yang lebih kecil hanya karena praktis. Jangan gunakan sebagai dasar tunggal proposal atau publikasi. Untuk estimasi proporsi, pertimbangkan Cochran; untuk uji beda, korelasi, atau regresi, rencanakan ukuran sampel berbasis power dan efek minimum yang relevan.</p>
        </div>
        <div className="rounded-xl border border-line p-3">
          <h4 className="text-sm font-bold">Cochran — estimasi proporsi</h4>
          <p className="mt-1 text-xs text-muted">n₀ = z²·p(1−p) / d²; dapat disesuaikan dengan koreksi populasi terbatas.</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label><span className="text-sm font-medium">Kepercayaan</span>
              <select value={conf} onChange={(event) => setConf(event.target.value)} className="min-h-11 w-full rounded-xl border border-line bg-surface px-2 text-sm font-medium">
                <option value="90">90%</option><option value="95">95%</option><option value="99">99%</option>
              </select>
            </label>
            <label><span className="text-sm font-medium">Proporsi p (%)</span><input type="number" min="0.01" max="99.99" step="1" inputMode="decimal" value={prop} onChange={(event) => setProp(event.target.value)} className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 font-mono" /></label>
            <label><span className="text-sm font-medium">Galat d (%)</span><input type="number" min="0.01" max="99.99" step="0.1" inputMode="decimal" value={cochranErr} onChange={(event) => setCochranErr(event.target.value)} className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 font-mono" /></label>
            <label><span className="text-sm font-medium">Populasi (opsional)</span><input type="number" min="1" step="1" inputMode="numeric" value={cochranPopulation} onChange={(event) => setCochranPopulation(event.target.value)} placeholder="Kosong = besar/tak diketahui" className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 font-mono" /></label>
          </div>
          <p className="mt-3 text-sm">
            {cochran ? <>{cochran.population === null ? 'Perkiraan awal: ' : 'Setelah koreksi populasi terbatas: '}<strong className="font-mono text-brand-700 dark:text-brand-300">{cochran.adjusted} unit</strong>{cochran.population === null ? ` (n₀ = ${cochran.infinite})` : ` dari populasi ${cochran.population.toLocaleString('id-ID')} (n₀ = ${cochran.infinite})`}.</> : <span className="text-warn">Periksa p, d, dan N opsional. p/d harus antara 0 dan 100%; N harus bilangan bulat positif.</span>}
          </p>
          <p className="mt-2 text-[11px] text-muted">Bila proporsi belum diketahui, p = 50% menghasilkan kebutuhan terbesar. Koreksi populasi terbatas mengasumsikan sampling acak sederhana tanpa pengembalian dari N yang diketahui; design effect dan nonrespons belum dihitung. Rumus ini ditujukan untuk estimasi proporsi, bukan power uji regresi atau perbandingan rerata.</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="ghost" onClick={() => { setPop('400'); setSlovinErr('5'); setCochranErr('5'); setConf('95'); setProp('50'); setCochranPopulation(''); }}>
          <Calculator size={13} /> Pulihkan nilai awal (Slovin N=400; Cochran 95%, p=50%, d=5%; N Cochran kosong)
        </Button>
      </div>
    </Card>
  );
}
