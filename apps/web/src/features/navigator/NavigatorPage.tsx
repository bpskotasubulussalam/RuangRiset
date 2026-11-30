import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ChevronDown, Compass, FlaskConical, History, Lightbulb, Save, ShieldAlert, Signpost } from 'lucide-react';
import { evaluate, graph, visibleQuestions, type MethodDef } from '@risetku/navigator-rules';
import { useStore } from '@/lib/store';
import { listAnalysisPlans } from '@/lib/artifacts';
import { celebrate } from '@/lib/celebrate';
import { Button, Card, Chip, PageHeader, ProgressBar } from '@/components/ui';
import TemplatePanel, { hasTemplate } from './TemplatePanel';

const FAMILY_LABEL: Record<string, string> = { komparasi: 'Perbandingan', asosiasi: 'Asosiasi', prediksi: 'Prediksi', deskriptif: 'Deskriptif' };

type Phase = 'intro' | 'wizard' | 'result' | 'saved';

export default function NavigatorPage() {
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const fromActivity = search.get('from');

  const saveAnalysisPlan = useStore((s) => s.saveAnalysisPlan);
  const completeActivity = useStore((s) => s.completeActivity);
  const artifacts = useStore((s) => s.artifacts);
  const versions = useStore((s) => s.versions);
  // Riwayat berasal dari artefak `analysis_plan` (satu sumber kebenaran), bukan koleksi terpisah.
  const plans = useMemo(() => listAnalysisPlans(artifacts, versions), [artifacts, versions]);

  const [phase, setPhase] = useState<Phase>('intro');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [step, setStep] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [savedName, setSavedName] = useState('');

  const visible = useMemo(() => visibleQuestions(graph, answers), [answers]);
  const current = visible[Math.min(step, visible.length - 1)];
  const result = useMemo(() => evaluate(graph, answers), [answers]);

  const pick = (value: string) => {
    const proposed = { ...answers, [current.id]: value };
    const nextVisible = visibleQuestions(graph, proposed);
    const visibleIds = new Set(nextVisible.map((question) => question.id));
    const next = Object.fromEntries(Object.entries(proposed).filter(([key]) => visibleIds.has(key)));
    setAnswers(next);
    if (step < nextVisible.length - 1) setStep(step + 1);
    else {
      setChosen(null);
      setReason('');
      setPhase('result');
    }
  };

  const back = () => {
    if (step > 0) setStep(step - 1);
    else setPhase('intro');
  };

  const restart = () => {
    setAnswers({});
    setStep(0);
    setChosen(null);
    setReason('');
    setPhase('intro');
  };

  const save = () => {
    const method = result.methods.find((m) => m.id === chosen);
    if (!method || reason.trim().length < 20) return;
    saveAnalysisPlan({ methodId: method.id, methodName: method.name, answers, reason: reason.trim() });
    if (fromActivity) completeActivity(fromActivity);
    setSavedName(method.name);
    celebrate(false);
    setPhase('saved');
  };

  return (
    <div>
      <PageHeader
        title="Navigator Metode Analisis"
        subtitle="Gunakan pertanyaan panduan untuk menyaring metode yang mungkin sesuai dengan tujuan, jenis data, dan rancangan pengamatan. Pelajari asumsi dan keterbatasannya sebelum menetapkan pilihan."
        action={fromActivity ? (
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)}><ArrowLeft size={15} /> Kembali ke modul</Button>
        ) : (
          <Link to="/praktik" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-brand-700 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-brand-900/30"><ArrowLeft size={15} /> Pusat Praktik</Link>
        )}
      />

      {phase === 'intro' && (
        <Card className="mx-auto max-w-2xl">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
              <Signpost size={24} />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold">Bagaimana cara memilih metode?</h2>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-muted">
                <li>Jawab pertanyaan tentang tujuan, skala pengukuran, struktur pengamatan, dan desain sampel secara berurutan.</li>
                <li>Telaah kandidat metode beserta <span className="font-semibold text-ink">dasar pemilihan dan asumsi</span>-nya.</li>
                <li>Buka <span className="font-semibold text-ink">Contoh praktik</span> pada tiap metode: data contoh siap jalankan, hasil dihitung langsung, lengkap dengan cara membaca dan memeriksa asumsinya.</li>
                <li>Tuliskan justifikasi atas pilihan Anda. Pilihan dan alasan Anda tersimpan sebagai Rencana Analisis di Ruang Kerja.</li>
              </ol>
              <div className="mt-3 flex items-start gap-2 rounded-xl bg-surface2 px-3 py-2 text-xs text-muted">
                <ShieldAlert size={15} className="mt-0.5 shrink-0 text-phase-b" />
                Alat ini membantu menalar pilihan statistik, bukan menggantikan penilaian metodologis. Untuk keputusan yang berdampak besar pada rancangan, konsultasikan dengan pembimbing akademik Anda.
              </div>
              <Button className="mt-4" onClick={() => setPhase('wizard')}>Mulai <ArrowRight size={16} /></Button>
            </div>
          </div>
        </Card>
      )}

      {phase === 'wizard' && current && (
        <Card className="mx-auto max-w-2xl">
          <div className="mb-4">
            <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-muted">
              <span>Pertanyaan {Math.min(step, visible.length - 1) + 1} dari {visible.length}</span>
              <button onClick={back} className="inline-flex items-center gap-1 hover:text-ink"><ArrowLeft size={13} /> Kembali</button>
            </div>
            <ProgressBar value={(Math.min(step, visible.length - 1)) / visible.length} />
          </div>
          <h2 className="font-display text-xl font-bold">{current.prompt}</h2>
          {current.help && <p className="mt-1.5 text-sm text-muted">{current.help}</p>}
          <div className="mt-4 space-y-2">
            {current.options.map((o) => (
              <button
                key={o.value}
                onClick={() => pick(o.value)}
                aria-pressed={answers[current.id] === o.value}
                className={`w-full rounded-xl border px-4 py-3 text-left transition-all hover:border-brand-400 hover:bg-surface2 active:scale-[0.99] ${answers[current.id] === o.value ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20' : 'border-line'}`}
              >
                <span className="block text-sm font-semibold">{o.label}</span>
                {o.hint && <span className="mt-0.5 block text-xs text-muted">{o.hint}</span>}
              </button>
            ))}
          </div>
        </Card>
      )}

      {phase === 'result' && (
        <div className="mx-auto max-w-3xl space-y-5">
          <Card>
            <div className="flex flex-wrap items-center gap-2">
              <Compass size={18} className="text-brand-600" />
              <h2 className="font-display text-base font-bold">Kandidat metode berdasarkan jawaban Anda</h2>
              <Button variant="ghost" size="sm" className="ml-auto" onClick={() => { setPhase('wizard'); setStep(0); }}>
                <ArrowLeft size={14} /> Ubah jawaban
              </Button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {visible.map((q) => {
                const opt = q.options.find((o) => o.value === answers[q.id]);
                return opt ? <Chip key={q.id}>{opt.label}</Chip> : null;
              })}
            </div>
          </Card>

          {result.message && (result.status === 'blocked' || result.status === 'no_match') && (
            <Card className="border-warn/40 bg-warn/5">
              <p className="flex items-start gap-2 text-sm font-semibold text-warn"><ShieldAlert size={16} className="mt-0.5 shrink-0" />{result.message}</p>
              {result.status === 'blocked' && <p className="mt-2 text-xs text-muted">Jangan memilih uji pengganti hanya agar perhitungan dapat dijalankan. Pastikan desain pengumpulan data atau gunakan perangkat yang mendukung desain tersebut.</p>}
            </Card>
          )}

          {result.recommended && (
            <MethodCard method={result.recommended} primary selected={chosen === result.recommended.id} onSelect={() => setChosen(result.recommended!.id)} />
          )}

          {result.alternatives.length > 0 && (
            <details className="card p-4">
              <summary className="cursor-pointer text-sm font-semibold">Lihat {result.alternatives.length} alternatif (dengan estimand/asumsi berbeda)</summary>
              <div className="mt-3 space-y-3">
                {result.alternatives.map((method) => (
                  <MethodCard key={method.id} method={method} primary={false} selected={chosen === method.id} onSelect={() => setChosen(method.id)} />
                ))}
              </div>
            </details>
          )}

          {result.methods.length === 0 && result.status !== 'blocked' && !result.message && (
            <Card>
              <p className="text-sm text-muted">Belum ada rekomendasi yang dapat diberikan. Tinjau kembali pertanyaan penelitian dan karakteristik variabel; jangan memaksakan metode yang hanya tampak mirip.</p>
            </Card>
          )}

          {result.cautions.length > 0 && (
            <Card>
              <div className="flex items-center gap-2 text-sm font-bold"><Lightbulb size={16} className="text-phase-b" /> Catatan penting</div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
                {result.cautions.map((c) => <li key={c}>{c}</li>)}
              </ul>
            </Card>
          )}

          {result.methods.length > 0 && (
            <Card>
              <h3 className="font-display text-base font-bold">Keputusan akhir</h3>
              <p className="mt-1 text-sm text-muted">
                Pilih satu metode di atas, lalu tuliskan justifikasi dengan bahasa Anda sendiri (minimal 20 karakter). Kemampuan menuliskan dasar pemilihan metode adalah kompetensi inti yang akan Anda pertanggungjawabkan di hadapan pembimbing.
              </p>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={4}
                placeholder="Contoh: Saya memilih uji t Welch karena membandingkan dua kelas independen dengan skor numerik. Sebaran skor mendekati normal dan varians kedua kelas tidak sama besar…"
                className="mt-3 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-muted">{reason.trim().length}/20 karakter minimum {chosen ? '' : '· pilih metode terlebih dahulu'}</span>
                <Button disabled={!chosen || reason.trim().length < 20} onClick={save}>
                  <Save size={16} /> Simpan ke Rencana Analisis
                </Button>
              </div>
            </Card>
          )}
        </div>
      )}

      {phase === 'saved' && (
        <Card className="mx-auto max-w-2xl">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-ok/10 text-ok"><Check size={24} /></div>
            <div>
              <h2 className="font-display text-lg font-bold">Rencana analisis tersimpan</h2>
              <p className="mt-1 text-sm text-muted">
                <span className="font-semibold text-ink">{savedName}</span> beserta justifikasi Anda telah tersimpan pada Ruang Kerja dan siap ditinjau oleh pembimbing.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link to="/workspace"><Button variant="secondary">Buka Ruang Kerja</Button></Link>
                {fromActivity && <Button onClick={() => navigate(-1)}><ArrowLeft size={15} /> Kembali ke modul</Button>}
                <Button variant="ghost" onClick={restart}>Susun rencana lain</Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      {plans.length > 0 && phase !== 'wizard' && (
        <div className="mx-auto mt-6 max-w-3xl">
          <div className="mb-2 flex items-center gap-2 text-sm font-bold text-muted"><History size={15} /> Riwayat rencana analisis</div>
          <div className="space-y-2">
            {[...plans].reverse().slice(0, 5).map((p) => (
              <div key={p.id} className="card px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{p.methodName}</span>
                  <span className="text-xs text-muted">{new Date(p.ts).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-muted">{p.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function MethodCard({ method, primary, selected, onSelect }: { method: MethodDef; primary: boolean; selected: boolean; onSelect: () => void }) {
  const [practice, setPractice] = useState(false);
  const template = hasTemplate(method.id);
  return (
    <div className={`card w-full p-4 transition-all ${selected ? 'ring-2 ring-brand-500' : ''}`}>
      <button onClick={onSelect} className="w-full text-left" aria-pressed={selected}>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${selected ? 'border-brand-500 bg-brand-500 text-white' : 'border-line'}`}>
            {selected && <Check size={12} />}
          </span>
          <h3 className="font-display text-base font-bold">{method.name}</h3>
          <Chip className={primary ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300' : ''}>{primary ? 'Kandidat utama' : 'Alternatif'}</Chip>
          <Chip>{FAMILY_LABEL[method.family] ?? method.family}</Chip>
        </div>
        <p className="mt-2 text-sm text-muted">{method.why}</p>
        {method.whenToPrefer && (
          <p className="mt-1.5 text-sm"><span className="font-semibold text-brand-600">Lebih disukai saat:</span> <span className="text-muted">{method.whenToPrefer}</span></p>
        )}
        <div className="mt-3 rounded-xl bg-surface2 px-3 py-2.5">
          <div className="text-xs font-bold uppercase tracking-wide text-muted">Asumsi dan kondisi desain yang perlu ditelaah</div>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-muted">
            {method.assumptions.map((a) => <li key={a}>{a}</li>)}
          </ul>
        </div>
        {method.cautions && method.cautions.length > 0 && (
          <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-warn">
            {method.cautions.map((c) => <li key={c}>{c}</li>)}
          </ul>
        )}
      </button>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <span className={`text-xs font-semibold ${method.runnable ? 'text-ok' : 'text-muted'}`}>{method.runnable ? 'Tersedia di StatLab' : 'Belum dapat dijalankan langsung di StatLab'}</span>
        <div className="flex flex-wrap items-center gap-2">
          {template && (
            <button
              onClick={() => setPractice((v) => !v)}
              aria-expanded={practice}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-brand-300 bg-brand-50 px-3 text-xs font-semibold text-brand-700 hover:bg-brand-100 dark:border-brand-700 dark:bg-brand-900/30 dark:text-brand-300"
            >
              <FlaskConical size={14} /> {practice ? 'Tutup contoh praktik' : 'Coba contoh praktik'} <ChevronDown size={14} className={practice ? 'rotate-180' : ''} />
            </button>
          )}
          {method.runnable && method.statLabMethod && (
            <Link to={`/datalab?method=${encodeURIComponent(method.statLabMethod)}`} className="inline-flex min-h-9 items-center rounded-lg bg-brand-600 px-3 text-xs font-semibold text-white hover:bg-brand-700">
              Jalankan di Lab Data <ArrowRight size={14} className="ml-1" />
            </Link>
          )}
        </div>
      </div>
      {template && practice && <TemplatePanel methodId={method.id} />}
    </div>
  );
}