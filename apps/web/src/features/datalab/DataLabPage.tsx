import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, Brush, Check, Database, Download, FileText, FunctionSquare, LineChart,
  ScanSearch, ShieldCheck, Trash2, TriangleAlert, Upload,
} from 'lucide-react';
import { pearson } from '@risetku/sim';
import { SAMPLE_DATASETS, SAMPLE_FIELDS } from './sampleDatasets';
import { useStore } from '@/lib/store';
import { deleteUserDataset, getUserDatasets, saveUserDataset } from '@/lib/db';
import { uid, XP } from '@/lib/engine';
import { celebrate } from '@/lib/celebrate';
import { MAX_UPLOAD_BYTES, downloadCsv, parseCsv, toCsv } from '@/lib/csv';
import { detectPii, getPiiNoticeMode, PII_LABELS } from '@/lib/pii';
import { inferType, numericValues, profileRows, type ColumnProfile } from '@/lib/profile';
import { applyRecipe, applyStep, CLEAN_CATALOG, describeStep } from '@/lib/cleaning';
import { upsertBlock } from '@/lib/artifacts';
import type { CleanStep, DatasetRecord } from '@/lib/types';
import { BoxPlot, Histogram, Scatter } from '@/components/charts';
import { Button, Card, Chip, EmptyState, PageHeader } from '@/components/ui';
import StatLab, { AssumptionPanel, InstrumentPanel, SampleSizePanel } from './StatLab';

type Stage = 'upload' | 'profile' | 'clean' | 'explore' | 'analyze';
type AnalyzeTab = 'stat' | 'asumsi' | 'instrumen' | 'sampel';

const STAGES: { id: Stage; label: string; icon: typeof Upload; purpose: string }[] = [
  { id: 'upload', label: 'Unggah', icon: Upload, purpose: 'Pilih dataset contoh atau unggah CSV. Mulailah dari pertanyaan penelitian dan pastikan sumber data boleh digunakan.' },
  { id: 'profile', label: 'Profil', icon: ScanSearch, purpose: 'Kenali jumlah baris/kolom, tipe variabel, nilai kosong, duplikasi, pencilan, dan indikasi data pribadi sebelum mengolah data.' },
  { id: 'clean', label: 'Bersihkan', icon: Brush, purpose: 'Tentukan tindakan untuk masalah data yang ditemukan. Setiap tindakan dicatat agar proses pembersihan dapat ditinjau dan diulang.' },
  { id: 'explore', label: 'Jelajahi', icon: LineChart, purpose: 'Lihat distribusi, ringkasan, dan pola awal. Eksplorasi membantu memahami data, tetapi belum menggantikan analisis yang menjawab pertanyaan penelitian.' },
  { id: 'analyze', label: 'StatLab', icon: FunctionSquare, purpose: 'Jalankan metode yang sesuai dengan pertanyaan, skala, dan desain data. Periksa asumsi dan batas interpretasi sebelum membuat kesimpulan.' },
];

const ANALYZE_TABS: { id: AnalyzeTab; label: string; description: string }[] = [
  { id: 'stat', label: 'StatLab · Uji utama', description: 'Pilih metode berdasarkan tujuan, skala variabel, hubungan antarunit, dan desain sampel. Gunakan panduan bila belum yakin.' },
  { id: 'asumsi', label: 'Diagnostik & asumsi', description: 'Periksa asumsi yang relevan dengan model. Tidak semua uji diagnostik wajib untuk setiap penelitian dan hasilnya bukan sakelar otomatis pemilihan metode.' },
  { id: 'instrumen', label: 'Instrumen kuesioner', description: 'Hitung konsistensi internal dan korelasi item-total terkoreksi untuk butir dalam konstruk yang sama. Ini bukan pengganti validitas konstruk atau analisis faktor.' },
  { id: 'sampel', label: 'Perencanaan sampel', description: 'Estimasi awal ukuran sampel survei proporsi. Untuk uji beda, korelasi, atau regresi gunakan analisis power berbasis efek dan rancangan penelitian.' },
];

export default function DataLabPage() {
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const fromActivity = search.get('from');
  const requestedMethod = search.get('method');
  const requestedDataset = search.get('dataset');
  const requestedTool = search.get('tool');

  const toast = useStore((s) => s.toast);
  const addEvent = useStore((s) => s.addEvent);
  const completeActivity = useStore((s) => s.completeActivity);
  const saveArtifact = useStore((s) => s.saveArtifact);
  const artifacts = useStore((s) => s.artifacts);
  const labDone = useStore((s) => s.progress['lab:datalab']?.state === 'done');

  const [stage, setStage] = useState<Stage>(() => (requestedMethod || requestedTool === 'statlab' ? 'analyze' : 'upload'));
  const [datasetId, setDatasetId] = useState<string | null>(null);
  const [datasetName, setDatasetName] = useState('');
  const [source, setSource] = useState<'contoh' | 'upload'>('contoh');
  const [originalRows, setOriginalRows] = useState<Record<string, unknown>[]>([]);
  const [originalColumns, setOriginalColumns] = useState<string[]>([]);
  const [recipe, setRecipe] = useState<CleanStep[]>([]);
  const [saved, setSaved] = useState<DatasetRecord[]>([]);
  const [finished, setFinished] = useState(false);
  const [analyzeTab, setAnalyzeTab] = useState<AnalyzeTab>('stat');
  const fileRef = useRef<HTMLInputElement>(null);
  const autoLoadedDataset = useRef<string | null>(null);
  const [sampleField, setSampleField] = useState('Semua bidang');

  const [op, setOp] = useState(CLEAN_CATALOG[0].op);
  const [opColumn, setOpColumn] = useState('');
  const [exploreCol, setExploreCol] = useState('');
  const [scatterX, setScatterX] = useState('');
  const [scatterY, setScatterY] = useState('');

  useEffect(() => {
    if (requestedMethod || requestedTool === 'statlab') {
      setStage('analyze');
      setAnalyzeTab('stat');
    }
  }, [requestedMethod, requestedTool]);

  useEffect(() => {
    void getUserDatasets().then(setSaved);
  }, []);

  const rows = useMemo(() => applyRecipe(originalRows, recipe), [originalRows, recipe]);
  const columns = useMemo(() => {
    const dropped = recipe.filter((s) => s.op === 'drop_column').map((s) => String(s.params.column));
    return originalColumns.filter((c) => !dropped.includes(c));
  }, [originalColumns, recipe]);
  const profile = useMemo(() => profileRows(rows, columns), [rows, columns]);
  const pii = useMemo(() => detectPii(originalRows, originalColumns), [originalRows, originalColumns]);
  const piiNoticeMode = useMemo(() => getPiiNoticeMode(source, pii.length), [source, pii.length]);
  const numericCols = useMemo(() => columns.filter((c) => inferType(rows.map((r) => r[c])) === 'numeric'), [rows, columns]);

  useEffect(() => {
    if (!exploreCol || !columns.includes(exploreCol)) setExploreCol(numericCols[0] ?? columns[0] ?? '');
    if (!scatterX || !numericCols.includes(scatterX)) setScatterX(numericCols[0] ?? '');
    if (!scatterY || !numericCols.includes(scatterY)) setScatterY(numericCols[1] ?? numericCols[0] ?? '');
  }, [columns, numericCols, exploreCol, scatterX, scatterY]);

  const persist = async (id: string, name: string, src: 'contoh' | 'upload', orig: Record<string, unknown>[], cols: string[], rec: CleanStep[]) => {
    const record: DatasetRecord = {
      id,
      meta: { id, name, rowCount: orig.length, columns: cols, createdAt: Date.now(), source: src, recipe: rec },
      rows: orig,
    };
    await saveUserDataset(record);
    setSaved(await getUserDatasets());
  };

  const loadCsv = (name: string, text: string, src: 'contoh' | 'upload') => {
    const parsed = parseCsv(text);
    if (parsed.errors.length > 0) {
      toast(parsed.errors[0], 'info');
      return;
    }
    const id = uid();
    setDatasetId(id);
    setDatasetName(name);
    setSource(src);
    setOriginalRows(parsed.rows);
    setOriginalColumns(parsed.columns);
    setRecipe([]);
    setFinished(false);
    setStage('profile');
    addEvent('lab_upload', { name, rows: parsed.rows.length, source: src });
    void persist(id, name, src, parsed.rows, parsed.columns, []);
    const findings = detectPii(parsed.rows, parsed.columns);
    if (getPiiNoticeMode(src, findings.length) === 'upload-warning') {
      toast(`${findings.length} indikasi data pribadi terdeteksi. Periksa daftarnya pada tahap Profil.`, 'info');
    }
  };

  useEffect(() => {
    if (!requestedDataset || autoLoadedDataset.current === requestedDataset) return;
    const selected = SAMPLE_DATASETS.find((sample) => sample.name === requestedDataset);
    if (!selected) return;
    autoLoadedDataset.current = selected.name;
    loadCsv(selected.name, selected.csv, 'contoh');
  }, [requestedDataset, loadCsv]);

  const openSaved = (rec: DatasetRecord) => {
    setDatasetId(rec.id);
    setDatasetName(rec.meta.name);
    setSource(rec.meta.source);
    setOriginalRows(rec.rows);
    setOriginalColumns(rec.meta.columns);
    setRecipe(rec.meta.recipe);
    setFinished(false);
    setStage('profile');
  };

  const deleteSaved = async (id: string) => {
    await deleteUserDataset(id);
    setSaved(await getUserDatasets());
    if (datasetId === id) {
      setDatasetId(null);
      setOriginalRows([]);
      setStage('upload');
    }
    toast('Data dihapus dari perangkat Anda.', 'info');
  };

  const onFile = async (file: File) => {
    if (file.size > MAX_UPLOAD_BYTES) {
      toast('Ukuran berkas maksimal 2 MB. Gunakan dataset yang lebih kecil.', 'info');
      return;
    }
    const text = await file.text();
    loadCsv(file.name.replace(/\.csv$/i, ''), text, 'upload');
  };

  const opDef = CLEAN_CATALOG.find((d) => d.op === op)!;
  const opColumns = opDef.columnFilter === 'numeric' ? numericCols : columns;

  const applyCleaning = () => {
    const step: CleanStep = { op, params: opDef.needsColumn ? { column: opColumn || opColumns[0] } : {}, label: opDef.label };
    if (opDef.needsColumn && !step.params.column) {
      toast('Pilih kolom terlebih dahulu.', 'info');
      return;
    }
    const { affected } = applyStep(rows, step);
    const next = [...recipe, step];
    setRecipe(next);
    if (datasetId) void persist(datasetId, datasetName, source, originalRows, originalColumns, next);
    addEvent('lab_step', { op, affected });
    toast(affected > 0 ? `${describeStep(step)} — ${affected} baris terdampak.` : `${describeStep(step)} — tidak ada data yang berubah.`, 'success');
  };

  const undo = () => {
    const next = recipe.slice(0, -1);
    setRecipe(next);
    if (datasetId) void persist(datasetId, datasetName, source, originalRows, originalColumns, next);
  };

  const saveReport = () => {
    const lines = [
      `**Laporan Olah & Analisis Data — ${datasetName}**`,
      '',
      `- Baris awal: ${originalRows.length} → setelah pembersihan: ${rows.length}`,
      `- Kolom: ${columns.join(', ')}`,
      `- Duplikat tersisa: ${profile.duplicateRows}, sel kosong: ${profile.missingCells}`,
      '',
      '**Rekonstruksi langkah pembersihan (reprodusibel):**',
      ...(recipe.length > 0 ? recipe.map((s, i) => `${i + 1}. ${describeStep(s)}`) : ['(tanpa langkah pembersihan)']),
      '',
      '**Profil kolom:**',
      ...profile.columns.map((c) =>
        c.type === 'numeric'
          ? `- ${c.name} (numerik): rata-rata ${c.mean?.toFixed(2)}, median ${c.median?.toFixed(2)}, simpangan baku ${c.sd?.toFixed(2)}, kosong ${c.missing}, pencilan ${c.outliers?.length ?? 0}`
          : `- ${c.name} (${c.type}): ${c.unique} nilai unik, kosong ${c.missing}`,
      ),
    ];
    const existing = artifacts.find((a) => a.type === 'laporan');
    const blocks = upsertBlock(existing?.blocks ?? [], { id: `lab-report:${datasetId}`, type: 'laporan', text: lines.join('\n') });
    saveArtifact('laporan', 's6', 'Laporan Praktik', blocks, 'Laporan Olah & Analisis Data');
    toast('Laporan tersimpan pada Ruang Kerja (Laporan Praktik).', 'success');
  };

  const finish = () => {
    if (!finished) {
      setFinished(true);
      completeActivity('lab:datalab', labDone ? {} : { xp: XP.cleaningFinish });
      if (fromActivity) completeActivity(fromActivity);
      addEvent('lab_done', { dataset: datasetName, steps: recipe.length });
      celebrate(false);
    }
  };

  const hasData = originalRows.length > 0;
  const activeSample = source === 'contoh' ? SAMPLE_DATASETS.find((sample) => sample.name === datasetName) : undefined;
  const activeStage = STAGES.find((item) => item.id === stage);
  const activeAnalyzeTab = ANALYZE_TABS.find((item) => item.id === analyzeTab) ?? ANALYZE_TABS[0];

  return (
    <div>
      <PageHeader
        title="DataLab · Olah & Analisis Data"
        subtitle="Latih proses mengolah data dari awal hingga analisis: muat dataset, periksa kualitasnya, bersihkan, jelajahi, lalu gunakan metode yang tersedia. Pemrosesan dilakukan di perangkat Anda."
        action={fromActivity ? (
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)}><ArrowLeft size={15} /> Kembali ke modul</Button>
        ) : (
          <Link to="/praktik" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-brand-700 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-brand-900/30"><ArrowLeft size={15} /> Pusat Praktik</Link>
        )}
      />

      {hasData && (
        <Card className="mb-4 border-brand-200 bg-brand-50/35 dark:border-brand-800 dark:bg-brand-900/10">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Chip className="bg-brand-100 text-brand-800 dark:bg-brand-900/50 dark:text-brand-200">{source === 'contoh' ? 'Dataset sintetis' : 'Dataset unggahan'}</Chip>
                {activeSample && <Chip className="bg-surface2 text-muted">{activeSample.field}</Chip>}
              </div>
              <h2 className="mt-2 font-display text-base font-bold">{activeSample?.label ?? datasetName}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">{activeSample?.question ?? 'Periksa apakah kolom dan isi data sudah sesuai dengan pertanyaan penelitian Anda.'}</p>
            </div>
            {activeSample && <span className="shrink-0 text-xs text-muted">{activeSample.rowCount} baris · {activeSample.columnCount} kolom</span>}
          </div>
          {activeSample && <p className="mt-2 text-xs leading-relaxed text-muted"><strong className="text-ink">Fokus latihan:</strong> {activeSample.analyses.join(' · ')}. <strong className="text-ink">Catatan:</strong> {activeSample.caution}</p>}
        </Card>
      )}

      <div className="mb-2 flex items-center gap-1.5 overflow-x-auto pb-1" aria-label="Tahapan olah data">
        {STAGES.map((s, i) => {
          const Icon = s.icon;
          const active = s.id === stage;
          const reachable = hasData || i === 0;
          return (
            <button
              key={s.id}
              disabled={!reachable}
              title={s.purpose}
              aria-current={active ? 'step' : undefined}
              onClick={() => setStage(s.id)}
              className={`flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition-all ${
                active ? 'bg-brand-600 text-white shadow-sm' : reachable ? 'bg-surface2 text-muted hover:text-ink' : 'bg-surface2 text-muted opacity-40'
              }`}
            >
              <Icon size={15} /> {i + 1}. {s.label}
              {i < STAGES.length - 1 && <ArrowRight size={13} className="ml-1 opacity-50" />}
            </button>
          );
        })}
      </div>
      <p className="mb-5 rounded-xl bg-surface2/70 px-3 py-2 text-xs leading-relaxed text-muted" aria-live="polite"><strong className="text-ink">Tujuan tahap {STAGES.findIndex((item) => item.id === stage) + 1} · {activeStage?.label}:</strong> {activeStage?.purpose}</p>

      {stage === 'upload' && (
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-2xl border border-ok/30 bg-ok/5 px-4 py-3">
            <ShieldCheck size={18} className="mt-0.5 shrink-0 text-ok" />
            <p className="text-sm text-muted">
              <span className="font-semibold text-ink">Privasi sebagai prioritas.</span> Berkas diproses di peramban dan dataset tersimpan di perangkat ini. Untuk belajar, mulailah dengan dataset contoh. Hasil dari dataset contoh hanya untuk latihan, bukan temuan penelitian Anda.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold">Pilih dataset latihan</h2>
              <p className="mt-0.5 text-xs text-muted">{SAMPLE_DATASETS.length} dataset sintetis dari berbagai bidang. Pilih berdasarkan pertanyaan yang ingin Anda latih.</p>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-muted">
              Bidang
              <select value={sampleField} onChange={(event) => setSampleField(event.target.value)} className="min-h-9 rounded-lg border border-line bg-surface px-2.5 text-sm text-ink">
                {SAMPLE_FIELDS.map((field) => <option key={field} value={field}>{field}</option>)}
              </select>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {SAMPLE_DATASETS.filter((sample) => sampleField === 'Semua bidang' || sample.field === sampleField).map((sample) => (
              <Card key={sample.name} className="flex h-full flex-col gap-2 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <Database size={18} className="shrink-0 text-brand-600" />
                    <h2 className="font-display text-sm font-bold leading-snug">{sample.label}</h2>
                  </div>
                  <Chip className="shrink-0">{sample.field}</Chip>
                </div>
                <div className="text-[0.7rem] text-muted">{sample.rowCount} baris · {sample.columnCount} kolom · data sintetis</div>
                <p className="text-xs leading-relaxed text-muted">{sample.desc}</p>
                <div className="rounded-lg bg-surface2 px-3 py-2">
                  <p className="text-[0.64rem] font-bold uppercase tracking-wide text-muted">Pertanyaan latihan</p>
                  <p className="mt-1 text-xs font-semibold leading-relaxed">{sample.question}</p>
                </div>
                <div>
                  <p className="text-[0.66rem] font-bold text-ink">Metode yang dapat dicoba</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">{sample.analyses.join(' · ')}</p>
                </div>
                <p className="text-[0.68rem] leading-relaxed text-muted"><strong className="text-ink">Catatan:</strong> {sample.caution}</p>
                <div className="mt-auto flex flex-wrap gap-2 pt-2">
                  <Button variant="secondary" size="sm" className="flex-1" onClick={() => loadCsv(sample.name, sample.csv, 'contoh')}>
                    Gunakan dataset
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => downloadCsv(`${sample.name}.csv`, sample.csv)}>
                    <Download size={14} /> Unduh CSV
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          <Card className="flex flex-col items-center gap-3 border-dashed py-8 text-center">
            <Upload size={26} className="text-muted" />
            <div>
              <p className="text-sm font-semibold">Menggunakan berkas CSV sendiri</p>
              <p className="text-xs text-muted">Maksimal 2 MB; baris pertama menjadi header. Data tetap berada di perangkat Anda.</p>
            </div>
            <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void onFile(f); e.target.value = ''; }} />
            <Button onClick={() => fileRef.current?.click()}><Upload size={16} /> Pilih berkas CSV</Button>
          </Card>

          {saved.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-bold text-muted">Data tersimpan di perangkat</h3>
              <div className="space-y-2">
                {saved.map((d) => (
                  <div key={d.id} className="card flex flex-wrap items-center gap-3 px-4 py-3">
                    <Database size={16} className="text-brand-600" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">{d.meta.name}</div>
                      <div className="text-xs text-muted">{d.meta.rowCount} baris · {d.meta.recipe.length} langkah pembersihan · {d.meta.source === 'contoh' ? 'dataset contoh' : 'unggahan pengguna'}</div>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => openSaved(d)}>Buka</Button>
                    <Button size="sm" variant="ghost" aria-label={`Hapus ${d.meta.name}`} onClick={() => void deleteSaved(d.id)}><Trash2 size={15} /></Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {stage === 'profile' && hasData && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <SummaryStat label="Baris" value={String(profile.rowCount)} />
            <SummaryStat label="Kolom" value={String(columns.length)} />
            <SummaryStat label="Baris duplikat" value={String(profile.duplicateRows)} warn={profile.duplicateRows > 0} />
            <SummaryStat label="Sel kosong" value={String(profile.missingCells)} warn={profile.missingCells > 0} />
          </div>

          {piiNoticeMode === 'upload-warning' && (
            <Card className="border-warn/40 bg-warn/5">
              <div className="flex items-center gap-2 text-sm font-bold text-warn"><TriangleAlert size={17} /> Indikasi data pribadi (PII) terdeteksi</div>
              <p className="mt-1 text-xs text-muted">Berkas ini merupakan unggahan Anda. Tinjau kolom berikut dan hapus atau samarkan identitas yang tidak diperlukan sebelum membagikan hasil analisis.</p>
              <div className="mt-3 space-y-1.5">
                {pii.map((f) => (
                  <div key={`${f.column}-${f.kind}`} className="flex flex-wrap items-center gap-2 rounded-xl bg-surface px-3 py-2 text-xs">
                    <span className="font-mono font-bold">{f.column}</span>
                    <span className="text-muted">{PII_LABELS[f.kind]} · {f.count} nilai</span>
                    <span className="ml-auto font-mono text-muted">{f.examples.join(', ')}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {piiNoticeMode === 'sample-info' && (
            <Card className="border-line bg-surface2">
              <div className="flex items-center gap-2 text-sm font-bold"><ShieldCheck size={17} className="text-ok" /> Dataset latihan sintetis</div>
              <p className="mt-1 text-xs text-muted">Kolom yang terdeteksi merupakan bagian dari skenario latihan dan berisi data buatan, bukan identitas responden nyata. Anda dapat melanjutkan tanpa menghapus kolom ini. Untuk data penelitian nyata, tetap lindungi identitas sebelum hasil dibagikan.</p>
            </Card>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {profile.columns.map((c) => <ColumnCard key={c.name} col={c} />)}
          </div>

          <div className="flex justify-end">
            <Button onClick={() => setStage('clean')}>Lanjut: Bersihkan <ArrowRight size={16} /></Button>
          </div>
        </div>
      )}

      {stage === 'clean' && hasData && (
        <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
          <Card className="h-fit">
            <h2 className="font-display text-base font-bold">Katalog langkah pembersihan</h2>
            <p className="mt-1 text-xs text-muted">Setiap langkah dicatat sebagai urutan yang bisa dijalankan ulang, sehingga pembersihan data Anda bersifat reprodusibel.</p>
            <div className="mt-3 space-y-3">
              <div>
                <label className="mb-0.5 block text-sm font-medium" htmlFor="clean-op">Langkah</label>
                <select id="clean-op" value={op} onChange={(e) => { setOp(e.target.value); setOpColumn(''); }} className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm font-medium">
                  {CLEAN_CATALOG.map((d) => <option key={d.op} value={d.op}>{d.label}</option>)}
                </select>
                <p className="mt-1 text-xs text-muted">{opDef.desc}</p>
              </div>
              {opDef.needsColumn && (
                <div>
                  <label className="mb-0.5 block text-sm font-medium" htmlFor="clean-col">Kolom</label>
                  <select id="clean-col" value={opColumn || opColumns[0] || ''} onChange={(e) => setOpColumn(e.target.value)} className="min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm font-medium">
                    {opColumns.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  {opColumns.length === 0 && <p className="mt-1 text-xs text-warn">Tidak ada kolom yang cocok untuk langkah ini.</p>}
                </div>
              )}
              <Button className="w-full" disabled={opDef.needsColumn && opColumns.length === 0} onClick={applyCleaning}>
                <Brush size={15} /> Terapkan langkah
              </Button>
            </div>
          </Card>

          <div className="space-y-5">
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold">Urutan langkah ({recipe.length} langkah)</h3>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" disabled={recipe.length === 0} onClick={undo}>Urungkan langkah terakhir</Button>
                  <Button size="sm" variant="ghost" disabled={recipe.length === 0} onClick={() => { setRecipe([]); if (datasetId) void persist(datasetId, datasetName, source, originalRows, originalColumns, []); }}>Reset</Button>
                </div>
              </div>
              {recipe.length === 0 ? (
                <p className="mt-2 text-sm text-muted">Belum ada langkah yang diterapkan. Data masih pada kondisi awal — {profile.duplicateRows > 0 ? `terdapat ${profile.duplicateRows} baris duplikat.` : 'profil menunjukkan data yang relatif bersih.'}</p>
              ) : (
                <ol className="mt-3 space-y-1.5">
                  {recipe.map((s, i) => (
                    <li key={i} className="flex items-center gap-2 rounded-xl bg-surface2 px-3 py-2 text-sm">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-600 text-[0.65rem] font-bold text-white">{i + 1}</span>
                      {describeStep(s)}
                    </li>
                  ))}
                </ol>
              )}
              <div className="mt-3 flex items-center gap-3 text-xs text-muted">
                <span>{originalRows.length} baris awal</span>
                <ArrowRight size={13} />
                <span className="font-bold text-brand-600">{rows.length} baris sekarang</span>
                <span>· {columns.length} kolom</span>
              </div>
            </Card>

            <Card>
              <h3 className="mb-2 font-display text-base font-bold">Pratinjau data (10 baris pertama)</h3>
              <div className="overflow-x-auto rounded-xl border border-line">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface2">
                    <tr>{columns.map((c) => <th key={c} className="whitespace-nowrap px-3 py-2 font-bold">{c}</th>)}</tr>
                  </thead>
                  <tbody>
                    {rows.slice(0, 10).map((r, i) => (
                      <tr key={i} className="border-t border-line">
                        {columns.map((c) => <td key={c} className="whitespace-nowrap px-3 py-1.5 font-mono">{String(r[c] ?? '')}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <div className="flex justify-end">
              <Button onClick={() => setStage('explore')}>Lanjut: Jelajahi <ArrowRight size={16} /></Button>
            </div>
          </div>
        </div>
      )}

      {stage === 'explore' && hasData && (
        <div className="space-y-5">
          {finished && (
            <Card className="border-ok/40 bg-ok/5">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ok/15 text-ok"><Check size={20} /></div>
                <div className="flex-1">
                  <h3 className="font-display text-base font-bold">Tahap persiapan selesai — data siap dianalisis</h3>
                  <p className="text-xs text-muted">Langkah berikutnya: jalankan uji statistik pada tab StatLab, atau tinjau metode yang sesuai melalui menu Pilih Metode Analisis.</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => setStage('analyze')}>Ke StatLab <ArrowRight size={14} /></Button>
                  <Link to="/navigator"><Button size="sm" variant="secondary">Pilih metode analisis</Button></Link>
                  {fromActivity && <Button size="sm" onClick={() => navigate(-1)}><ArrowLeft size={14} /> Kembali ke modul</Button>}
                </div>
              </div>
            </Card>
          )}

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold">Distribusi kolom</h3>
                <select value={exploreCol} onChange={(e) => setExploreCol(e.target.value)} className="min-h-9 rounded-xl border border-line bg-surface px-2.5 text-sm font-medium" aria-label="Pilih kolom">
                  {columns.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <ExploreColumn col={profile.columns.find((c) => c.name === exploreCol)} rows={rows} />
            </Card>

            <Card>
              <h3 className="font-display text-base font-bold">Hubungan dua kolom numerik</h3>
              {numericCols.length >= 2 ? (
                <ScatterExplore rows={rows} x={scatterX} y={scatterY} numericCols={numericCols} onX={setScatterX} onY={setScatterY} />
              ) : (
                <p className="mt-2 text-sm text-muted">Visualisasi sebaran membutuhkan minimal dua kolom numerik. Gunakan dataset contoh Nilai Siswa.</p>
              )}
            </Card>
          </div>

          <Card>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" onClick={() => downloadCsv(`${datasetName}-bersih.csv`, toCsv(rows, columns))}>
                <Download size={16} /> Unduh CSV bersih
              </Button>
              <Button variant="secondary" onClick={saveReport}>
                <FileText size={16} /> Simpan laporan ke Ruang Kerja
              </Button>
              <Button className="ml-auto" onClick={finish} disabled={finished}>
                <Check size={16} /> {finished ? 'Persiapan selesai' : 'Selesaikan persiapan'}
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted">Ekspor CSV aman dari celah formula injection (sel berawalan =, +, -, @ dinetralkan). Laporan merekam seluruh langkah pembersihan agar hasilnya bisa direproduksi.</p>
          </Card>

          <div className="flex justify-end">
            <Button onClick={() => setStage('analyze')}>Lanjut: StatLab <ArrowRight size={16} /></Button>
          </div>
        </div>
      )}

      {stage === 'analyze' && hasData && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-line bg-surface p-3">
            <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold">Ruang analisis</h3>
                <p className="mt-0.5 text-xs text-muted">Empat panel ini memiliki fungsi berbeda. Anda tidak harus menjalankan semuanya.</p>
              </div>
              <Chip className="bg-surface2 text-muted">Dataset aktif · {rows.length} baris · {columns.length} kolom</Chip>
            </div>
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Panel analisis data">
              {ANALYZE_TABS.map((tab, index) => (
                <button
                  key={tab.id}
                  id={`analyze-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  tabIndex={analyzeTab === tab.id ? 0 : -1}
                  aria-selected={analyzeTab === tab.id}
                  aria-controls={`analyze-panel-${tab.id}`}
                  onClick={() => setAnalyzeTab(tab.id)}
                  onKeyDown={(event) => {
                    let nextIndex = index;
                    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (index + 1) % ANALYZE_TABS.length;
                    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (index - 1 + ANALYZE_TABS.length) % ANALYZE_TABS.length;
                    else if (event.key === 'Home') nextIndex = 0;
                    else if (event.key === 'End') nextIndex = ANALYZE_TABS.length - 1;
                    else return;
                    event.preventDefault();
                    setAnalyzeTab(ANALYZE_TABS[nextIndex].id);
                    const tabButtons = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
                    tabButtons?.[nextIndex]?.focus();
                  }}
                  className={`min-h-10 rounded-xl px-3.5 text-sm font-semibold transition-colors ${analyzeTab === tab.id ? 'bg-brand-600 text-white' : 'bg-surface2 text-muted hover:text-ink'}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted" role="status">{activeAnalyzeTab.description}</p>
          </div>

          {/* Keep each panel mounted so changing tabs does not erase a user's selections or answers. */}
          <div id="analyze-panel-stat" role="tabpanel" aria-labelledby="analyze-tab-stat" hidden={analyzeTab !== 'stat'} className="space-y-4">
            <StatLab rows={rows} numericCols={numericCols} allCols={columns} />
          </div>
          <div id="analyze-panel-asumsi" role="tabpanel" aria-labelledby="analyze-tab-asumsi" hidden={analyzeTab !== 'asumsi'} className="space-y-4">
            <AssumptionPanel rows={rows} numericCols={numericCols} allCols={columns} />
          </div>
          <div id="analyze-panel-instrumen" role="tabpanel" aria-labelledby="analyze-tab-instrumen" hidden={analyzeTab !== 'instrumen'} className="space-y-4">
            <InstrumentPanel rows={rows} numericCols={numericCols} />
          </div>
          <div id="analyze-panel-sampel" role="tabpanel" aria-labelledby="analyze-tab-sampel" hidden={analyzeTab !== 'sampel'} className="space-y-4">
            <SampleSizePanel />
          </div>

          {piiNoticeMode === 'upload-warning' && (
            <Card className="border-warn/40 bg-warn/5">
              <p className="flex items-start gap-2 text-xs text-muted">
                <TriangleAlert size={14} className="mt-0.5 shrink-0 text-warn" />
                Berkas unggahan masih memuat {pii.length} indikasi kolom data pribadi. Tinjau dan samarkan identitas yang tidak diperlukan sebelum hasil analisis dibagikan.
              </p>
            </Card>
          )}

          <Card>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" onClick={saveReport}>
                <FileText size={16} /> Simpan laporan ke Ruang Kerja
              </Button>
              <Button className="ml-auto" onClick={finish} disabled={finished}>
                <Check size={16} /> {finished ? 'Persiapan selesai' : 'Selesaikan persiapan'}
              </Button>
            </div>
            <p className="mt-2 text-xs text-muted">Seluruh perhitungan StatLab berjalan di perangkat Anda dan memakai data hasil pembersihan (urutan langkah menjadi dasar reprodusibilitas).</p>
          </Card>
        </div>
      )}

      {!hasData && stage !== 'upload' && (
        <EmptyState icon={<Database size={26} />} title="Belum ada data dimuat" desc="Mulai dari tahap Unggah: pilih dataset contoh, buka dataset tersimpan, atau unggah berkas CSV Anda." action={<Button onClick={() => setStage('upload')}>Ke tahap Unggah</Button>} />
      )}
    </div>
  );
}

function SummaryStat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className={`rounded-xl px-3 py-2 ${warn ? 'bg-warn/10' : 'bg-surface2'}`}>
      <div className="text-[0.7rem] font-medium uppercase tracking-wide text-muted">{label}</div>
      <div className={`font-mono text-lg font-bold ${warn ? 'text-warn' : ''}`}>{value}</div>
    </div>
  );
}

function ColumnCard({ col }: { col: ColumnProfile }) {
  const maxTop = Math.max(1, ...(col.top?.map((t) => t.count) ?? [1]));
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-mono text-sm font-bold">{col.name}</h3>
        <Chip>{col.type === 'numeric' ? 'numerik' : col.type === 'categorical' ? 'kategorik' : col.type === 'text' ? 'teks' : 'kosong'}</Chip>
        {col.missing > 0 && <Chip className="bg-warn/10 text-warn">{col.missing} kosong</Chip>}
        {(col.outliers?.length ?? 0) > 0 && <Chip className="bg-bad/10 text-bad">{col.outliers!.length} pencilan</Chip>}
      </div>
      {col.type === 'numeric' && col.bins && (
        <div className="mt-2">
          <Histogram bins={col.bins} xd={[col.min ?? 0, col.max ?? 1]} yd={[0, Math.max(1, ...col.bins.map((b) => b.count)) * 1.15]} xLabel={col.name} />
          <div className="mt-1 grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-lg bg-surface2 py-1.5"><span className="text-muted">rata-rata</span><div className="font-mono font-bold">{col.mean?.toFixed(2)}</div></div>
            <div className="rounded-lg bg-surface2 py-1.5"><span className="text-muted">median</span><div className="font-mono font-bold">{col.median?.toFixed(2)}</div></div>
            <div className="rounded-lg bg-surface2 py-1.5"><span className="text-muted">simpangan baku</span><div className="font-mono font-bold">{col.sd?.toFixed(2)}</div></div>
          </div>
        </div>
      )}
      {col.type === 'categorical' && col.top && (
        <div className="mt-2 space-y-1">
          {col.top.map((t) => (
            <div key={t.value} className="flex items-center gap-2 text-xs">
              <span className="w-24 truncate font-medium">{t.value}</span>
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-surface2">
                <div className="h-full rounded-full bg-brand-500" style={{ width: `${(t.count / maxTop) * 100}%` }} />
              </div>
              <span className="w-8 text-right font-mono text-muted">{t.count}</span>
            </div>
          ))}
        </div>
      )}
      {col.type === 'text' && <p className="mt-2 text-xs text-muted">{col.unique} nilai unik. Kolom teks bebas umumnya tidak dipakai dalam analisis statistik.</p>}
      {col.type === 'empty' && <p className="mt-2 text-xs text-warn">Kolom ini kosong sepenuhnya. Pertimbangkan menghapusnya.</p>}
    </Card>
  );
}

function ExploreColumn({ col, rows }: { col?: ColumnProfile; rows: Record<string, unknown>[] }) {
  if (!col) return <p className="text-sm text-muted">Pilih kolom pada menu di atas.</p>;
  if (col.type === 'numeric' && col.bins) {
    return (
      <div>
        <Histogram bins={col.bins} xd={[col.min ?? 0, col.max ?? 1]} yd={[0, Math.max(1, ...col.bins.map((b) => b.count)) * 1.15]} meanLine={col.mean} xLabel={col.name} />
        <div className="mt-2">
          <BoxPlot stats={{ min: col.min ?? 0, q1: col.q1 ?? 0, median: col.median ?? 0, q3: col.q3 ?? 0, max: col.max ?? 1, outliers: col.outliers, whiskerLo: col.whiskerLo, whiskerHi: col.whiskerHi }} xd={[col.min ?? 0, col.max ?? 1]} label="box plot (pencilan = titik merah)" />
        </div>
      </div>
    );
  }
  if (col.type === 'categorical' && col.top) {
    const max = Math.max(1, ...col.top.map((t) => t.count));
    return (
      <div className="space-y-1.5">
        {col.top.map((t) => (
          <div key={t.value} className="flex items-center gap-2 text-sm">
            <span className="w-28 truncate font-medium">{t.value}</span>
            <div className="h-4 flex-1 overflow-hidden rounded-full bg-surface2">
              <div className="h-full rounded-full bg-brand-500" style={{ width: `${(t.count / max) * 100}%` }} />
            </div>
            <span className="w-10 text-right font-mono text-xs text-muted">{t.count}</span>
          </div>
        ))}
      </div>
    );
  }
  const present = rows.filter((r) => r[col.name] !== '' && r[col.name] != null).length;
  return <p className="text-sm text-muted">{col.unique} nilai unik dari {present} baris terisi. Kolom teks/kosong tidak divisualisasikan.</p>;
}

function ScatterExplore({ rows, x, y, numericCols, onX, onY }: { rows: Record<string, unknown>[]; x: string; y: string; numericCols: string[]; onX: (v: string) => void; onY: (v: string) => void }) {
  const points = useMemo(() => {
    const out: { x: number; y: number }[] = [];
    for (const r of rows) {
      const xv = Number(String(r[x]).replace(',', '.'));
      const yv = Number(String(r[y]).replace(',', '.'));
      if (Number.isFinite(xv) && Number.isFinite(yv) && String(r[x]).trim() !== '' && String(r[y]).trim() !== '') out.push({ x: xv, y: yv });
    }
    return out;
  }, [rows, x, y]);
  const r = pearson(points.map((p) => p.x), points.map((p) => p.y));
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const pad = (lo: number, hi: number) => { const d = (hi - lo) * 0.08 || 1; return [lo - d, hi + d] as [number, number]; };
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
        <select value={x} onChange={(e) => onX(e.target.value)} className="min-h-9 rounded-xl border border-line bg-surface px-2.5 font-medium" aria-label="Sumbu x">
          {numericCols.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <span className="text-muted">vs</span>
        <select value={y} onChange={(e) => onY(e.target.value)} className="min-h-9 rounded-xl border border-line bg-surface px-2.5 font-medium" aria-label="Sumbu y">
          {numericCols.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <Chip className="ml-auto bg-brand-50 font-mono text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">r = {r.toFixed(3)}</Chip>
      </div>
      {points.length > 1 ? (
        <Scatter points={points} xd={pad(Math.min(...xs), Math.max(...xs))} yd={pad(Math.min(...ys), Math.max(...ys))} xLabel={x} yLabel={y} />
      ) : (
        <p className="text-sm text-muted">Pasangan nilai numerik belum cukup untuk menampilkan sebaran.</p>
      )}
    </div>
  );
}