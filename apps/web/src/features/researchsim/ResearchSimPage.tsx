import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle, ArrowLeft, ArrowRight, Check, Circle, ClipboardCheck, Database,
  Calculator, FileText, FlaskConical, GraduationCap, Lightbulb, ListChecks, Lock, PencilLine, RotateCcw, Save, ShieldCheck, Trash2,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useStore } from '@/lib/store';
import { loadState, saveState } from '@/lib/db';
import { XP } from '@/lib/engine';
import { celebrate } from '@/lib/celebrate';
import { upsertBlock } from '@/lib/artifacts';
import { Button, Card, Chip, PageHeader } from '@/components/ui';
import {
  DESIGNS, PARADIGMS, SAMPLINGS, SCENARIOS, TEST_DECISIONS,
  type Scenario,
} from './data';

import {
  ANALYSIS_GOALS_REQUIRING_X, FIELD_STAGE, QUALITATIVE_INSTRUMENTS, QUANTITATIVE_INSTRUMENTS, SCENARIOS_BY_ID, STEPS,
  buildScenarioPatch, buildStagePatch, freshSession, getDraft, getGate, getPredictorNames, getScaleCompatibilityError,
  getDataStructureError, getSoftWarnings, isQualitative, isQuantitative, migrateSession, qualityChecks,
  type Paradigm, type RsSession, type TemplateMode,
} from './model';
import { GENERIC_LEARN, SCENARIO_EXAMPLES } from './templates';
import {
  EFFECT_BENCHMARKS, clusterDesignEffect, inflateSample, planKindForTest, requiredSampleSize, validatePlanInput,
  type PlanKind,
} from './planning';

export default function ResearchSimPage() {
  const navigate = useNavigate();
  const toast = useStore((state) => state.toast);
  const addEvent = useStore((state) => state.addEvent);
  const completeActivity = useStore((state) => state.completeActivity);
  const completeEnrichment = useStore((state) => state.completeEnrichment);
  const artifacts = useStore((state) => state.artifacts);
  const saveArtifact = useStore((state) => state.saveArtifact);
  const [loaded, setLoaded] = useState(false);
  const [s, setS] = useState<RsSession>(freshSession);

  useEffect(() => {
    void loadState<Partial<RsSession>>('researchsim:session').then((saved) => {
      if (saved && typeof saved.stepDone === 'number') setS(migrateSession(saved));
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (loaded) void saveState('researchsim:session', s);
  }, [s, loaded]);

  useEffect(() => {
    const reportExists = artifacts.some((artifact) =>
      artifact.type === 'laporan' && artifact.blocks.some((block) => block.id === `researchsim:${s.id}`),
    );
    if (loaded && s.stepDone >= STEPS.length && s.saved && reportExists) completeEnrichment('research-sim');
  }, [loaded, s.id, s.stepDone, s.saved, artifacts, completeEnrichment]);

  const patch = (changes: Partial<RsSession>) => {
    const changedKeys = Object.keys(changes) as Array<keyof RsSession>;
    const stages = changedKeys.map((key) => FIELD_STAGE[key]).filter((stage): stage is number => stage !== undefined);
    const earliestStage = stages.length ? Math.min(...stages) : null;
    const rewindTo = earliestStage !== null && earliestStage < 7 ? earliestStage + 1 : null;
    setS((previous) => ({
      ...previous,
      ...changes,
      ...(rewindTo !== null ? {
        stepDone: Math.min(previous.stepDone, rewindTo),
        saved: false,
        draftStale: Boolean(previous.methodText || previous.resultText),
      } : {}),
      ...(earliestStage === 7 && changes.saved !== true ? { saved: false } : {}),
    }));
  };

  const scenario = SCENARIOS_BY_ID.get(s.scenarioId);
  const gate = (index: number): string | null => getGate(s, index);

  const persistReport = (session: RsSession) => {
    const draft = getDraft(session);
    const method = session.draftStale ? draft.method : (session.methodText || draft.method);
    const result = session.draftStale ? draft.result : (session.resultText || draft.result);
    const checks = qualityChecks({ ...session, methodText: method, resultText: result, draftStale: false });
    const fulfilled = checks.filter((check) => check.ok).length;
    const text = [
      `**Rancangan Penelitian — ${session.title || '(tanpa judul)'}**`,
      '',
      `**Konteks dan celah penelitian**`, '', session.problemContext, '', session.researchGap, '',
      `**Pertanyaan dan tujuan**`, '', session.question, '', `Tujuan: ${session.objective}`, '', `Batasan: ${session.scope}`, '',
      `**Pendekatan dan desain**`, '', `${session.paradigm} — ${session.rationale}`, '',
      `**Metode penelitian**`, '', method, '',
      `**Rencana penyajian dan interpretasi (belum merupakan hasil empiris)**`, '', result, '',
      `**Etika dan mutu penelitian**`, '',
      `Penelaahan/izin etik: ${session.ethicsReview}${session.reviewReason ? ` — ${session.reviewReason}` : ''}.`,
      `Persetujuan/dasar penggunaan data: ${session.consentPlan}`,
      `Perlindungan data: ${session.privacyPlan}`,
      `Risiko dan mitigasi: ${session.riskPlan}`,
      `Strategi mutu: ${session.qualityPlan}`,
      '', `**Cek kesiapan rancangan: ${fulfilled}/${checks.length} unsur**`,
      ...checks.map((check) => `${check.ok ? '[x]' : '[ ]'} ${check.label}`),
      ...(getSoftWarnings(session).length ? ['', '**Catatan kehati-hatian metodologis**', ...getSoftWarnings(session).map((note) => `- ${note}`)] : []),
      '', `Catatan: dokumen ini merupakan draf pembelajaran. Sesuaikan dengan pedoman institusi, bukti lapangan, dan masukan pembimbing.`,
    ].join('\n');
    const existing = artifacts.find((artifact) => artifact.type === 'laporan');
    const blocks = upsertBlock(existing?.blocks ?? [], { id: `researchsim:${session.id}`, type: 'laporan', text });
    saveArtifact('laporan', 's6', 'Laporan Praktik', blocks, 'Rancangan Penelitian');
    patch({ methodText: method, resultText: result, saved: true, draftStale: false });
  };

  const finishStep = () => {
    const error = gate(s.view);
    if (error) {
      toast(error, 'info');
      return;
    }
    if (s.view + 1 > s.stepDone) {
      patch({ stepDone: s.view + 1, view: Math.min(s.view + 1, STEPS.length - 1) });
      addEvent('rs_step', { step: s.view + 1 });
      completeActivity(`rs:step${s.view + 1}`, { xp: XP.simCheckpoint });
      if (s.view === STEPS.length - 1) {
        persistReport(s);
        completeActivity('rs:finish', { xp: XP.deliverable });
        completeEnrichment('research-sim');
        celebrate(true);
        toast('Rancangan penelitian selesai. Draf tersimpan pada Ruang Kerja.', 'success');
      } else {
        celebrate(false);
      }
    } else {
      patch({ view: Math.min(s.view + 1, STEPS.length - 1) });
    }
  };

  if (!loaded) {
    return <div className="flex min-h-[40vh] items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-3 border-line border-t-brand-500" /></div>;
  }

  const currentStep = STEPS[s.view];
  const remaining = STEPS.length - s.stepDone;

  return (
    <div>
      <PageHeader
        title="Rancang Penelitian"
        subtitle="Susun rencana penelitian dari masalah hingga rancangan metode. Ikuti tahap satu per satu; setiap tahap menjelaskan keputusan yang perlu dibuat dan hasil yang akan digunakan berikutnya."
        action={
          <div className="flex flex-wrap items-center gap-1.5">
            <Link to="/praktik" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-brand-700 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-brand-900/30"><ArrowLeft size={15} /> Pusat Praktik</Link>
            <Button variant="ghost" size="sm" onClick={() => {
              if (!window.confirm('Mulai sesi baru? Isian sesi saat ini akan diganti. Draf yang sudah tersimpan di Ruang Kerja tetap ada.')) return;
              setS(freshSession());
              toast('Sesi baru dimulai.', 'info');
            }}>
              <PencilLine size={14} /> Sesi baru
            </Button>
          </div>
        }
      />

      <Card className="mb-5 border-brand-200 bg-brand-50/40 dark:border-brand-800 dark:bg-brand-900/10">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white"><ListChecks size={19} /></div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-bold">Ikuti alur berpikir penelitian</h2>
            <p className="mt-1 text-sm text-muted">Mulai dari masalah, tentukan pendekatan dan desain, rencanakan data serta analisis, lalu periksa etika dan mutu. Isian tersimpan otomatis di perangkat ini.</p>
            <p className="mt-2 text-xs text-muted">Ini adalah jalur latihan yang disarankan, bukan pengganti materi sertifikasi, konsultasi pembimbing, atau pedoman penelitian institusi.</p>
          </div>
        </div>
      </Card>

      <div className="mb-4 flex items-center gap-1.5 overflow-x-auto pb-1" aria-label="Tahapan simulasi penelitian">
        {STEPS.map((step, index) => {
          const done = index < s.stepDone;
          const current = index === s.view;
          const locked = index > s.stepDone;
          return (
            <button
              key={step.label}
              disabled={locked}
              onClick={() => patch({ view: index })}
              aria-current={current ? 'step' : undefined}
              className={clsx(
                'flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-all sm:text-sm',
                current ? 'bg-brand-600 text-white shadow-sm' : done ? 'bg-ok/10 text-ok' : locked ? 'bg-surface2 text-muted opacity-40' : 'bg-surface2 text-muted hover:text-ink',
              )}
            >
              {locked ? <Lock size={12} /> : done ? <Check size={13} /> : <Circle size={12} />}
              {index + 1}. {step.label}
            </button>
          );
        })}
      </div>

      <div className="mb-5 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface2">
          <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${(s.stepDone / STEPS.length) * 100}%` }} />
        </div>
        <span className="whitespace-nowrap font-mono text-xs text-muted">{s.stepDone}/{STEPS.length} selesai</span>
      </div>

      <Card className="mb-4 space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-brand-700 dark:text-brand-300">Tahap {s.view + 1} dari {STEPS.length}</span>
          {s.saved && !s.draftStale && <Chip className="bg-ok/10 text-ok">Draf tersimpan</Chip>}
          {!s.saved && s.stepDone > 0 && <span className="text-xs text-muted">Perubahan tersimpan otomatis sebagai sesi</span>}
        </div>
        <h2 className="font-display text-lg font-bold">{currentStep.title}</h2>
        <p className="text-sm text-muted">{currentStep.purpose}</p>
        <p className="text-xs text-muted"><span className="font-semibold text-ink">Keluaran tahap:</span> {currentStep.output}</p>
      </Card>

      <TemplateGuide s={s} patch={patch} />
      {s.view === 0 && <StepProblem s={s} patch={patch} />}
      {s.view === 1 && <StepParadigm s={s} patch={patch} />}
      {s.view === 2 && <StepDesign s={s} patch={patch} />}
      {s.view === 3 && <StepSampling s={s} patch={patch} />}
      {s.view === 4 && <StepInstrument s={s} patch={patch} scenario={scenario} />}
      {s.view === 5 && <StepAnalysis s={s} patch={patch} />}
      {s.view === 6 && <StepEthics s={s} patch={patch} />}
      {s.view === 7 && <StepReport s={s} patch={patch} persist={persistReport} />}

      <div className="mt-5 flex items-center justify-between gap-3">
        <Button variant="ghost" disabled={s.view === 0} onClick={() => patch({ view: s.view - 1 })}>
          <ArrowLeft size={16} /> Sebelumnya
        </Button>
        {s.view < STEPS.length - 1 || s.stepDone < STEPS.length ? (
          <Button onClick={finishStep}>
            {s.view + 1 <= s.stepDone ? 'Lanjut ke tahap berikutnya' : 'Selesaikan tahap ini'} <ArrowRight size={16} />
          </Button>
        ) : (
          <Button variant="secondary" onClick={() => navigate('/workspace')}><Save size={16} /> Buka Ruang Kerja</Button>
        )}
      </div>
      {remaining > 0 && <p className="mt-2 text-right text-xs text-muted">Masih ada {remaining} tahap yang belum diselesaikan.</p>}
    </div>
  );
}

function StepShell({ no, title, goal, children, note }: { no: number; title: string; goal: string; children: ReactNode; note?: string }) {
  return (
    <div className="space-y-4">
      <Card className="border-brand-200 bg-brand-50/40 dark:border-brand-800 dark:bg-brand-900/10">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-brand-600 font-display text-sm font-bold text-white">{no}</div>
          <div>
            <h3 className="font-display text-lg font-bold">{title}</h3>
            <p className="mt-0.5 text-sm text-muted">{goal}</p>
            {note && <p className="mt-2 text-xs text-muted">{note}</p>}
          </div>
        </div>
      </Card>
      {children}
    </div>
  );
}

function Field({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: ReactNode }) {
  return (
    <div className="block">
      <span className="mb-0.5 block text-sm font-semibold">{label}{required && <span className="ml-1 text-danger" aria-label="wajib diisi">*</span>}</span>
      {children}
      {hint && <span className="mt-1 block text-xs leading-relaxed text-muted">{hint}</span>}
    </div>
  );
}

const inputCls = 'min-h-11 w-full rounded-xl border-2 border-line bg-surface px-3 text-sm focus:border-brand-500';
const textAreaCls = clsx(inputCls, 'min-h-0 py-2 leading-relaxed');
const scales = [
  { value: 'nominal', label: 'Nominal', hint: 'Kategori tanpa urutan, misalnya jenis kelamin atau wilayah.' },
  { value: 'ordinal', label: 'Ordinal', hint: 'Kategori berurutan, misalnya tingkat kepuasan.' },
  { value: 'interval', label: 'Interval', hint: 'Jarak nilai bermakna, tetapi nol tidak menyatakan ketiadaan mutlak.' },
  { value: 'rasio', label: 'Rasio', hint: 'Memiliki nol bermakna, misalnya durasi atau jumlah.' },
];

function StepProblem({ s, patch }: { s: RsSession; patch: (p: Partial<RsSession>) => void }) {
  const scenario = SCENARIOS_BY_ID.get(s.scenarioId);
  const [pending, setPending] = useState<Scenario | null>(null);
  const applyScenario = (selected: Scenario, mode: Exclude<TemplateMode, ''>) => {
    const hasProgress = s.stepDone > 0 || s.view > 0 || Boolean(
      s.researchGap || s.objective || s.scope || s.populationN || s.sampleN || s.sampleRationale || s.sampleAdequacy
      || s.instrumentType || s.qualInstrument || s.dataSource || s.goal || s.testId || s.qualAnalysis
      || s.integrationStrategy || s.ethicsReview || s.methodText || s.resultText,
    );
    const differsFromCurrentScenario = scenario
      ? s.title !== scenario.title || s.problemContext !== scenario.context || s.question !== scenario.summary
      : Boolean(s.title.trim() || s.problemContext.trim() || s.question.trim());
    if (differsFromCurrentScenario || hasProgress || (s.scenarioId && s.scenarioId !== selected.id)) {
      if (!window.confirm('Menerapkan skenario akan mengganti isian pada sesi ini. Pekerjaan yang belum disimpan dapat tertimpa. Lanjutkan?')) return;
    }
    patch(buildScenarioPatch(selected, mode));
    setPending(null);
  };
  const example = scenario ? SCENARIO_EXAMPLES[scenario.id] : undefined;

  return (
    <StepShell no={1} title="Masalah, celah, dan tujuan" goal="Mulai dari fenomena yang ingin dipahami. Pertanyaan penelitian harus spesifik, dapat dijawab dengan bukti, serta memiliki batas yang realistis." note="Pilih skenario sebagai contoh, atau isi semua bagian berdasarkan topik penelitian Anda sendiri.">
      <Card>
        <h3 className="mb-1 font-display text-base font-bold">1. Pilih contoh kasus (opsional)</h3>
        <p className="mb-3 text-xs text-muted">Untuk belajar, muat <strong>contoh lengkap</strong>: seluruh tahap sudah terisi dan konsisten secara metodologis, lengkap dengan catatan belajar dan ukuran sampel yang dihitung. Tinggal baca, pahami alasannya, lalu tekan "Selesaikan tahap ini". Semua isian tetap dapat Anda ubah. Untuk latihan menulis sendiri, pilih "hanya kerangka".</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {SCENARIOS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPending(item)}
              aria-pressed={s.scenarioId === item.id || pending?.id === item.id}
              className={clsx('rounded-xl border-2 px-3 py-2.5 text-left text-sm transition-colors', (s.scenarioId === item.id || pending?.id === item.id) ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30' : 'border-line hover:border-brand-300')}
            >
              <span className="block font-semibold">{item.title}</span>
              <span className="mt-0.5 block text-xs text-muted">{item.field} · {item.paradigm}</span>
            </button>
          ))}
        </div>
        {pending && (
          <div className="mt-3 space-y-2 rounded-xl border border-brand-300 bg-brand-50/60 p-3 dark:border-brand-700 dark:bg-brand-900/20">
            <p className="text-sm font-semibold">{pending.title}</p>
            <p className="text-xs leading-relaxed text-muted">{pending.context}</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => applyScenario(pending, 'lengkap')}><GraduationCap size={14} /> Muat contoh lengkap (disarankan)</Button>
              <Button size="sm" variant="secondary" onClick={() => applyScenario(pending, 'kerangka')}>Hanya kerangka, saya isi sendiri</Button>
              <Button size="sm" variant="ghost" onClick={() => setPending(null)}>Batal</Button>
            </div>
          </div>
        )}
        {scenario && !pending && <p className="mt-3 rounded-xl bg-surface2 px-3 py-2 text-xs text-muted"><span className="font-semibold text-ink">Konteks kasus:</span> {scenario.context}</p>}
      </Card>
      {scenario && example && s.templateMode === 'lengkap' && (
        <Card className="border-warn/40 bg-warn/5">
          <h3 className="flex items-center gap-2 font-display text-base font-bold"><ShieldCheck size={16} className="text-warn" /> Catatan kritis ahli statistik untuk kasus ini</h3>
          <p className="mt-1 text-xs text-muted">Hal-hal yang sering keliru atau membatasi klaim. Baca sebelum meniru contoh ini untuk penelitian Anda sendiri.</p>
          <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-muted">{example.critique.map((item) => <li key={item}>{item}</li>)}</ul>
        </Card>
      )}

      <Card className="space-y-3">
        <h3 className="font-display text-base font-bold">2. Rumuskan masalah penelitian</h3>
        <Field label="Fenomena atau masalah yang diamati" required hint="Jelaskan kondisi nyata, siapa yang terdampak, konteks lokasi/waktu, dan bukti awal yang Anda miliki. Hindari klaim yang belum didukung sumber.">
          <textarea value={s.problemContext} onChange={(event) => patch({ problemContext: event.target.value })} rows={3} className={textAreaCls} placeholder="Contoh: Data awal sekolah menunjukkan peningkatan keterlambatan siswa, sementara penyebab dominannya belum diketahui…" />
        </Field>
        <Field label="Celah atau alasan penelitian perlu dilakukan" required hint="Apa yang belum diketahui, belum konsisten, belum dievaluasi, atau belum dijelaskan oleh bukti yang tersedia? Celah perlu diperiksa melalui literatur/data awal.">
          <textarea value={s.researchGap} onChange={(event) => patch({ researchGap: event.target.value })} rows={3} className={textAreaCls} placeholder="Penelitian terdahulu belum menjelaskan… / hasil sebelumnya belum konsisten pada konteks…" />
        </Field>
        <Field label="Judul sementara" required hint="Judul boleh berubah ketika rancangan semakin jelas. Pastikan mencerminkan fokus, populasi/kasus, dan konteks.">
          <input value={s.title} onChange={(event) => patch({ title: event.target.value })} className={inputCls} placeholder="Contoh: Hubungan Durasi Penggunaan Gawai dengan Kualitas Tidur Siswa" />
        </Field>
        <Field label="Pertanyaan penelitian" required hint="Tulis sebagai pertanyaan yang dapat dijawab dari data. Jangan gunakan kata 'pengaruh' atau 'dampak' jika desain tidak mendukung klaim kausal.">
          <textarea value={s.question} onChange={(event) => patch({ question: event.target.value })} rows={2} className={textAreaCls} placeholder="Apakah terdapat hubungan antara … dan … pada …?" />
        </Field>
        <Field label="Tujuan penelitian" required hint="Tujuan harus menjawab pertanyaan yang sama. Awali dengan kata seperti mengidentifikasi, mendeskripsikan, mengestimasi, membandingkan, atau memahami.">
          <textarea value={s.objective} onChange={(event) => patch({ objective: event.target.value })} rows={2} className={textAreaCls} placeholder="Penelitian ini bertujuan untuk…" />
        </Field>
        <Field label="Batasan penelitian" required hint="Tentukan siapa/apa yang termasuk, lokasi atau periode, serta hal yang tidak dicakup.">
          <textarea value={s.scope} onChange={(event) => patch({ scope: event.target.value })} rows={2} className={textAreaCls} placeholder="Penelitian dibatasi pada…" />
        </Field>
      </Card>
      <Card className="border-phase-b/30 bg-phase-b/5">
        <p className="flex items-start gap-2 text-xs leading-relaxed text-muted"><Lightbulb size={15} className="mt-0.5 shrink-0 text-phase-b" />Periksa konsistensi awal: fenomena memberi alasan, celah menunjukkan apa yang belum diketahui, pertanyaan membatasi hal yang ingin dijawab, dan tujuan menjelaskan hasil yang hendak dicapai.</p>
      </Card>
    </StepShell>
  );
}

function StepParadigm({ s, patch }: { s: RsSession; patch: (p: Partial<RsSession>) => void }) {
  const selected = PARADIGMS.find((item) => item.id === s.paradigm);
  return (
    <StepShell no={2} title="Pilih pendekatan penelitian" goal="Pendekatan ditentukan oleh jenis pertanyaan dan bukti yang dibutuhkan, bukan karena metode tertentu lebih mudah atau lebih populer.">
      <div className="grid gap-3 sm:grid-cols-3">
        {PARADIGMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => patch({ paradigm: item.id, rationale: s.paradigm === item.id ? s.rationale : '', h0: s.paradigm === item.id ? s.h0 : '', h1: s.paradigm === item.id ? s.h1 : '' })}
            aria-pressed={s.paradigm === item.id}
            className={clsx('card flex flex-col gap-1.5 p-4 text-left transition-all hover:-translate-y-0.5', s.paradigm === item.id && 'border-brand-500 ring-1 ring-brand-500')}
          >
            <span className="font-display font-bold">{item.name}</span>
            <span className="text-xs text-muted">{item.tagline}</span>
          </button>
        ))}
      </div>
      {selected && (
        <Card className="space-y-3">
          <p className="text-sm leading-relaxed">{selected.desc}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-ok/5 p-3 text-sm">
              <div className="mb-1 font-bold text-ok">Kekuatan</div>
              <ul className="list-inside list-disc space-y-0.5 text-muted">{selected.strengths.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
            <div className="rounded-xl bg-warn/5 p-3 text-sm">
              <div className="mb-1 font-bold text-warn">Hal yang perlu dijaga</div>
              <ul className="list-inside list-disc space-y-0.5 text-muted">{selected.limits.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
          </div>
          <p className="text-xs text-muted"><Lightbulb size={12} className="mr-1 inline text-warn" />Contoh pertanyaan: {selected.questions.join(' · ')}</p>
          <Field label="Mengapa pendekatan ini paling sesuai?" required hint="Hubungkan pilihan dengan pertanyaan, jenis data yang dibutuhkan, dan kemampuan Anda mengakses data/partisipan.">
            <textarea value={s.rationale} onChange={(event) => patch({ rationale: event.target.value })} rows={3} className={textAreaCls} placeholder="Saya memilih pendekatan ini karena pertanyaan penelitian membutuhkan…" />
          </Field>
        </Card>
      )}
      {s.paradigm && <p className="rounded-xl bg-surface2 px-3 py-2 text-xs leading-relaxed text-muted">Catatan: perubahan pendekatan akan membuat tahap desain hingga analisis perlu ditinjau ulang. Isian sebelumnya tetap tersimpan sebagai bahan rujukan, tetapi pilihan turunannya harus diperiksa kembali.</p>}
    </StepShell>
  );
}

function StepDesign({ s, patch }: { s: RsSession; patch: (p: Partial<RsSession>) => void }) {
  const options = DESIGNS.filter((design) => design.paradigm === s.paradigm);
  const selected = DESIGNS.find((design) => design.id === s.designId && design.paradigm === s.paradigm);
  const hasOutdatedDesign = !!s.designId && !selected;
  return (
    <StepShell no={3} title="Tentukan desain penelitian" goal="Desain menjelaskan strategi untuk memperoleh bukti. Pilih berdasarkan tujuan, kemampuan mengendalikan kondisi, urutan waktu, dan konteks penelitian.">
      {!s.paradigm ? (
        <Card><p className="text-sm text-muted">Pilih pendekatan terlebih dahulu pada tahap sebelumnya agar pilihan desain yang ditampilkan sesuai.</p></Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {options.map((design) => (
            <button
              key={design.id}
              type="button"
              onClick={() => patch({ designId: design.id })}
              aria-pressed={s.designId === design.id}
              className={clsx('card p-4 text-left transition-all hover:-translate-y-0.5', s.designId === design.id && 'border-brand-500 ring-1 ring-brand-500')}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-bold">{design.name}</span>
                <Chip className="bg-surface2 text-muted">Estimasi {design.weeks} minggu</Chip>
              </div>
              <p className="mt-1 text-sm text-muted">{design.desc}</p>
            </button>
          ))}
        </div>
      )}
      {hasOutdatedDesign && <Card className="border-warn/40 bg-warn/5"><p className="flex items-start gap-2 text-xs leading-relaxed text-muted"><AlertTriangle size={14} className="mt-0.5 shrink-0 text-warn" />Desain yang tersimpan berasal dari pendekatan sebelumnya dan tidak lagi cocok. Pilih salah satu desain yang tersedia untuk pendekatan saat ini.</p></Card>}
      {selected && (
        <Card className="space-y-2 text-sm">
          <div><span className="font-bold text-ok">Kekuatan: </span><span className="text-muted">{selected.strengths}</span></div>
          <div><span className="font-bold text-warn">Keterbatasan: </span><span className="text-muted">{selected.limits}</span></div>
          <div className="rounded-xl bg-surface2 px-3 py-2 text-xs text-muted"><ShieldCheck size={13} className="mr-1 inline text-brand-600" />Hal yang perlu diperiksa — {selected.threat}</div>
          {s.paradigm === 'campuran' && <p className="text-xs text-muted">Pastikan fase kuantitatif dan kualitatif benar-benar saling terhubung. Hubungan antarfase akan dirinci pada rencana analisis dan integrasi.</p>}
        </Card>
      )}
    </StepShell>
  );
}

function SamplingChoice({
  items, value, onChange, label,
}: { items: typeof SAMPLINGS; value: string; onChange: (value: string) => void; label: string }) {
  const selected = items.find((item) => item.id === value);
  return (
    <div>
      <h4 className="mb-2 text-sm font-bold">{label}</h4>
      <div className="grid gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            aria-pressed={value === item.id}
            className={clsx('rounded-xl border-2 px-3 py-2.5 text-left text-sm transition-colors', value === item.id ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30' : 'border-line hover:border-brand-300')}
          >
            <span className="flex flex-wrap items-center gap-2 font-semibold">
              {item.name}
              <Chip className={item.probability ? 'bg-ok/10 text-ok' : 'bg-surface2 text-muted'}>{item.probability ? 'probabilitas' : 'non-probabilitas'}</Chip>
            </span>
            <span className="mt-1 block text-xs text-muted">{item.desc}</span>
          </button>
        ))}
      </div>
      {selected && (
        <div className="mt-3 rounded-xl bg-surface2 px-3 py-2 text-xs text-muted">
          <span className="font-semibold text-ink">Cocok ketika:</span> {selected.best}
          <span className="mt-1 block"><span className="font-semibold text-ink">Keterbatasan:</span> {selected.weakness}</span>
          {!selected.probability && <span className="mt-1 block text-warn">Karena pemilihan tidak acak, jangan mengklaim margin of error atau generalisasi probabilitas tanpa dasar desain yang sesuai.</span>}
        </div>
      )}
    </div>
  );
}

function StepSampling({ s, patch }: { s: RsSession; patch: (p: Partial<RsSession>) => void }) {
  const quantitativeOptions = SAMPLINGS.filter((item) => item.approaches.includes('kuantitatif'));
  const qualitativeOptions = SAMPLINGS.filter((item) => item.approaches.includes('kualitatif'));
  const isMixed = s.paradigm === 'campuran';
  return (
    <StepShell no={4} title="Tentukan unit dan cara pemilihan" goal="Jelaskan unit yang diteliti, kerangka/jangkauan unit, serta cara memilih sampel atau informan. Istilah dan dasar jumlah berbeda menurut pendekatan.">
      <Card className="space-y-3">
        <Field label="Siapa atau apa yang menjadi target penelitian?" required hint="Tuliskan unit analisis dan ciri targetnya. Contoh: seluruh siswa kelas XI di sekolah X; atau guru yang memiliki pengalaman minimal dua tahun di sekolah inklusif.">
          <textarea value={s.populationDesc} onChange={(event) => patch({ populationDesc: event.target.value })} rows={2} className={textAreaCls} placeholder="Target/unit penelitian…" />
        </Field>
        {isQuantitative(s) && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Jumlah populasi (N), bila diketahui" hint="Kosongkan jika kerangka populasi belum diketahui atau ukuran populasi tidak terbatas secara praktis.">
              <input type="number" min="1" step="1" inputMode="numeric" value={s.populationN} onChange={(event) => patch({ populationN: event.target.value })} className={inputCls} placeholder="Contoh: 900" />
            </Field>
            <Field label="Rencana jumlah sampel kuantitatif (n)" required hint="Tentukan berdasarkan tujuan estimasi/uji, desain, presisi atau power—bukan hanya mengikuti satu rumus praktis.">
              <input type="number" min="1" step="1" inputMode="numeric" value={s.sampleN} onChange={(event) => patch({ sampleN: event.target.value })} className={inputCls} placeholder="Contoh: 150" />
            </Field>
          </div>
        )}
        {isQuantitative(s) && <Field label="Dasar penentuan jumlah sampel" required hint="Sebutkan pendekatan yang digunakan: perhitungan power, presisi estimasi, total sampling, keterbatasan kerangka, atau dasar metodologis lain.">
          <textarea value={s.sampleRationale} onChange={(event) => patch({ sampleRationale: event.target.value })} rows={2} className={textAreaCls} placeholder="Jumlah sampel direncanakan berdasarkan…" />
        </Field>}
        {isQualitative(s) && <Field label="Dasar kecukupan informan/data kualitatif" required hint="Jelaskan bagaimana kedalaman informasi, relevansi pengalaman, variasi perspektif, atau kecukupan teoretis akan dinilai. Jangan menetapkan jumlah informan hanya dari rumus sampel kuantitatif.">
          <textarea value={s.sampleAdequacy} onChange={(event) => patch({ sampleAdequacy: event.target.value })} rows={3} className={textAreaCls} placeholder="Pengumpulan data akan dilanjutkan sampai… / pemilihan informan mempertimbangkan…" />
        </Field>}
      </Card>
      {isQuantitative(s) && <SampleCalculator s={s} patch={patch} />}
      {isQuantitative(s) && <Card>
        <SamplingChoice
          items={quantitativeOptions}
          value={s.samplingId}
          onChange={(samplingId) => patch({ samplingId })}
          label={isMixed ? 'Teknik pemilihan komponen kuantitatif' : 'Teknik sampling kuantitatif'}
        />
        {s.samplingId && !quantitativeOptions.some((item) => item.id === s.samplingId) && <p className="mt-2 text-xs text-warn">Pilihan sebelumnya tidak lagi sesuai dengan pendekatan yang aktif. Pilih ulang teknik sampling.</p>}
      </Card>}
      {isQualitative(s) && <Card>
        <SamplingChoice
          items={qualitativeOptions}
          value={s.qualSamplingId}
          onChange={(qualSamplingId) => patch({ qualSamplingId })}
          label={isMixed ? 'Strategi pemilihan komponen kualitatif' : 'Strategi pemilihan informan/kasus'}
        />
        {s.qualSamplingId && !qualitativeOptions.some((item) => item.id === s.qualSamplingId) && <p className="mt-2 text-xs text-warn">Pilihan sebelumnya tidak sesuai untuk komponen kualitatif. Pilih ulang strategi informan.</p>}
      </Card>}
      {isMixed && <Card className="border-phase-b/30 bg-phase-b/5">
        <p className="flex items-start gap-2 text-sm text-muted"><Lightbulb size={15} className="mt-0.5 shrink-0 text-phase-b" />Metode campuran dapat menggunakan kerangka sampel dan informan yang berbeda. Jelaskan apakah fase kualitatif menggunakan sebagian responden kuantitatif, dipilih dari hasil survei, atau berasal dari kelompok tersendiri.</p>
      </Card>}
      {s.paradigm === 'kuantitatif' && s.samplingId && !quantitativeOptions.find((item) => item.id === s.samplingId)?.probability && <Card className="border-warn/30 bg-warn/5">
        <p className="flex items-start gap-2 text-sm text-muted"><AlertTriangle size={15} className="mt-0.5 shrink-0 text-warn" />Teknik nonprobabilitas dapat berguna untuk tujuan tertentu, tetapi hasilnya tidak otomatis mewakili populasi secara statistik. Sesuaikan cakupan klaim dengan strategi pemilihan sampel.</p>
      </Card>}
    </StepShell>
  );
}

function ScaleChoice({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  return (
    <Field label={label} required hint="Pilih berdasarkan sifat pengukuran, bukan sekadar jenis angka yang tampil di lembar data.">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {scales.map((item) => (
          <button key={item.value} type="button" onClick={() => onChange(item.value)} aria-pressed={value === item.value} className={clsx('rounded-xl border-2 px-2.5 py-2 text-left text-sm', value === item.value ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30' : 'border-line hover:border-brand-300')}>
            <span className="block font-semibold">{item.label}</span>
            <span className="mt-0.5 block text-[0.68rem] leading-snug text-muted">{item.hint}</span>
          </button>
        ))}
      </div>
    </Field>
  );
}

function StepInstrument({ s, patch, scenario }: { s: RsSession; patch: (p: Partial<RsSession>) => void; scenario?: Scenario }) {
  const quantitativeTypes = QUANTITATIVE_INSTRUMENTS;
  const qualitativeTypes = QUALITATIVE_INSTRUMENTS;
  return (
    <StepShell no={5} title="Operasionalkan konsep dan rencanakan instrumen" goal="Konsep abstrak perlu dijelaskan menjadi indikator dan bukti yang dapat diamati. Skala pengukuran ditetapkan untuk setiap variabel, bukan satu skala untuk seluruh penelitian.">
      {isQuantitative(s) && <Card className="space-y-3">
        <h3 className="font-display text-base font-bold">Komponen kuantitatif: variabel dan pengukuran</h3>
        <Field label="Variabel hasil / outcome (Y)" required hint="Hasil utama yang ingin dideskripsikan, dibandingkan, atau dijelaskan.">
          <input value={s.varDep} onChange={(event) => patch({ varDep: event.target.value })} className={inputCls} placeholder="Contoh: Skor kualitas tidur" />
        </Field>
        <Field label="Definisi operasional Y" required hint="Jelaskan secara konkret bagaimana variabel diukur, termasuk satuan atau cara membentuk skor.">
          <textarea value={s.yDefinition} onChange={(event) => patch({ yDefinition: event.target.value })} rows={2} className={textAreaCls} placeholder="Kualitas tidur diukur menggunakan… dengan rentang skor…" />
        </Field>
        <Field label="Indikator Y" required hint="Tuliskan dimensi/indikator yang mewakili variabel hasil.">
          <input value={s.yIndicator} onChange={(event) => patch({ yIndicator: event.target.value })} className={inputCls} placeholder="Contoh: durasi, latensi, gangguan tidur, kualitas subjektif" />
        </Field>
        <ScaleChoice value={s.scaleY} onChange={(scaleY) => patch({ scaleY, scale: scaleY })} label="Skala pengukuran Y" />
        <div className="border-t border-line pt-3">
          <Field label="Variabel penjelas / pembanding / kelompok (X), bila ada" hint="Isi bila pertanyaan menilai hubungan, perbedaan antarkelompok, pasangan pengukuran, atau prediksi. Untuk deskripsi satu variabel, bagian ini boleh dikosongkan. X tidak otomatis berarti penyebab. Untuk regresi berganda, tulis setiap prediktor terpisah dengan titik koma (;).">
            <textarea value={s.varIndep} onChange={(event) => patch({ varIndep: event.target.value })} rows={2} className={textAreaCls} placeholder="Contoh: Durasi penggunaan gawai
Untuk beberapa prediktor, pisahkan tiap nama dengan titik koma" />
          </Field>
          {!!s.varIndep.trim() && <div className="mt-3 space-y-3">
            <Field label="Definisi operasional X" required>
              <textarea value={s.xDefinition} onChange={(event) => patch({ xDefinition: event.target.value })} rows={2} className={textAreaCls} placeholder="Jelaskan bagaimana variabel X dihitung atau dikategorikan…" />
            </Field>
            <Field label="Indikator X" required>
              <input value={s.xIndicator} onChange={(event) => patch({ xIndicator: event.target.value })} className={inputCls} placeholder="Contoh: rata-rata jam penggunaan sebelum tidur" />
            </Field>
            <ScaleChoice value={s.scaleX} onChange={(scaleX) => patch({ scaleX })} label="Skala pengukuran X" />
          </div>}
        </div>
        <Field label="Jenis instrumen/sumber pengukuran" required hint="Pilih alat yang benar-benar menghasilkan data bagi variabel di atas.">
          {s.instrumentType && !quantitativeTypes.includes(s.instrumentType) && <span className="mb-2 block text-xs text-warn">Pilihan instrumen sebelumnya tidak sesuai untuk komponen kuantitatif. Pilih ulang.</span>}
          <div className="mt-1 flex flex-wrap gap-1.5">
            {quantitativeTypes.map((type) => <button key={type} type="button" onClick={() => patch({ instrumentType: type })} aria-pressed={s.instrumentType === type} className={clsx('chip min-h-9', s.instrumentType === type ? 'bg-brand-500 text-white' : 'bg-surface2 text-muted')}>{type}</button>)}
          </div>
        </Field>
        <Field label="Sumber data" required>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {['Primer', 'Sekunder', 'Gabungan primer dan sekunder'].map((value) => <button key={value} type="button" onClick={() => patch({ dataSource: value })} aria-pressed={s.dataSource === value} className={clsx('chip min-h-9', s.dataSource === value ? 'bg-brand-500 text-white' : 'bg-surface2 text-muted')}>{value}</button>)}
          </div>
        </Field>
        {s.instrumentType === 'Kuesioner' && <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="text-sm font-semibold">Contoh butir kuesioner (minimal satu)</span>
            <Button size="sm" variant="ghost" onClick={() => patch({ items: [...s.items, ''] })}>+ Tambah butir</Button>
          </div>
          {scenario?.scale && <p className="mb-2 text-xs text-muted">Contoh kasus menyebut skala {scenario.scale}; pastikan sumber instrumen dan cara skoring diperiksa kembali.</p>}
          <div className="space-y-2">
            {s.items.map((item, index) => (
              <div key={index} className="flex items-center gap-2">
                <span className="w-6 shrink-0 text-right font-mono text-xs text-muted">{index + 1}.</span>
                <input value={item} onChange={(event) => patch({ items: s.items.map((old, itemIndex) => itemIndex === index ? event.target.value : old) })} className={inputCls} placeholder="Tulis satu pernyataan/pertanyaan yang mengukur indikator…" />
                {s.items.length > 1 && <Button size="sm" variant="ghost" aria-label={`Hapus butir ${index + 1}`} onClick={() => patch({ items: s.items.filter((_, itemIndex) => itemIndex !== index) })}><Trash2 size={14} /></Button>}
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">Butir di sini hanya contoh awal. Satu atau beberapa butir yang ditulis tidak membuktikan validitas atau reliabilitas instrumen.</p>
        </div>}
      </Card>}

      {isQualitative(s) && <Card className="space-y-3">
        <h3 className="font-display text-base font-bold">Komponen kualitatif: panduan penggalian data</h3>
        <Field label="Fokus pengalaman/proses/makna" required hint="Fokus menjelaskan fenomena yang ingin dipahami, bukan variabel bebas dan terikat.">
          <textarea value={s.focus} onChange={(event) => patch({ focus: event.target.value })} rows={2} className={textAreaCls} placeholder="Contoh: Pengalaman guru menyesuaikan strategi belajar di kelas inklusif…" />
        </Field>
        <Field label="Teknik pengumpulan data kualitatif" required>
          {s.qualInstrument && !qualitativeTypes.includes(s.qualInstrument) && <span className="mb-2 block text-xs text-warn">Pilihan sebelumnya tidak sesuai untuk komponen kualitatif. Pilih ulang.</span>}
          <div className="mt-1 flex flex-wrap gap-1.5">
            {qualitativeTypes.map((type) => <button key={type} type="button" onClick={() => patch({ qualInstrument: type })} aria-pressed={s.qualInstrument === type} className={clsx('chip min-h-9', s.qualInstrument === type ? 'bg-brand-500 text-white' : 'bg-surface2 text-muted')}>{type}</button>)}
          </div>
        </Field>
        <Field label="Pokok panduan wawancara/observasi/dokumen" required hint="Tuliskan tema atau contoh pertanyaan terbuka. Hindari pertanyaan yang mengarahkan jawaban partisipan.">
          <textarea value={s.qualGuide} onChange={(event) => patch({ qualGuide: event.target.value })} rows={4} className={textAreaCls} placeholder="1. Ceritakan pengalaman Anda ketika…\n2. Apa tantangan yang muncul…\n3. Bagaimana Anda mengatasinya…" />
        </Field>
      </Card>}
      {s.paradigm === 'campuran' && <Card className="border-phase-b/30 bg-phase-b/5">
        <p className="flex items-start gap-2 text-sm text-muted"><Lightbulb size={15} className="mt-0.5 shrink-0 text-phase-b" />Untuk metode campuran, kedua komponen harus memiliki instrumen/pengumpulan data yang jelas. Rencana integrasi akan ditentukan pada tahap analisis.</p>
      </Card>}
    </StepShell>
  );
}

const ANALYSIS_GOALS = [
  { id: 'deskriptif', label: 'Mendeskripsikan kondisi atau distribusi', detail: 'Frekuensi, proporsi, rerata, median, variasi, atau visualisasi.' },
  { id: 'hubungan', label: 'Menilai hubungan dua variabel', detail: 'Asosiasi linear atau monoton sesuai skala dan bentuk hubungan.' },
  { id: 'perbedaan2', label: 'Membandingkan dua kelompok independen', detail: 'Dua kelompok terdiri dari unit yang berbeda.' },
  { id: 'perbedaan3', label: 'Membandingkan tiga kelompok atau lebih', detail: 'Kelompok saling independen.' },
  { id: 'berpasangan', label: 'Membandingkan dua pengukuran berpasangan', detail: 'Subjek/unit yang sama diukur dua kali atau dipasangkan secara sah.' },
  { id: 'prediksi', label: 'Memodelkan atau memprediksi outcome numerik', detail: 'Menggunakan satu atau beberapa prediktor.' },
  { id: 'kategori', label: 'Menguji asosiasi dua variabel kategorik', detail: 'Contoh: status vaksinasi menurut kelompok umur.' },
];

function StepAnalysis({ s, patch }: { s: RsSession; patch: (p: Partial<RsSession>) => void }) {
  const quantitativeMethods = TEST_DECISIONS.filter((item) => item.approaches.includes(s.paradigm as Paradigm) && item.goals.includes(s.goal));
  const qualitativeMethods = TEST_DECISIONS.filter((item) => item.goals.includes('tematik') && item.approaches.includes(s.paradigm as Paradigm));
  const chosen = TEST_DECISIONS.find((item) => item.id === s.testId && item.goals.includes(s.goal) && item.approaches.includes(s.paradigm as Paradigm));
  const qualitativeChosen = TEST_DECISIONS.find((item) => item.id === s.qualAnalysis && item.goals.includes('tematik') && item.approaches.includes(s.paradigm as Paradigm));
  const hasOutdatedQuantMethod = !!s.testId && !chosen;
  const hasOutdatedQualMethod = !!s.qualAnalysis && !qualitativeChosen;
  const chosenScaleError = chosen ? getScaleCompatibilityError(chosen.id, s) : null;
  return (
    <StepShell no={6} title="Susun rencana analisis" goal="Metode analisis harus menjawab tujuan penelitian dan sesuai struktur data. Pilih tujuan terlebih dahulu, kemudian telaah kandidat serta asumsi/keterbatasannya.">
      {isQuantitative(s) && <Card className="space-y-3">
        <h3 className="font-display text-base font-bold">Analisis kuantitatif</h3>
        <Field label="Apa yang ingin dilakukan terhadap data?" required>
          <div className="grid gap-2 sm:grid-cols-2">
            {ANALYSIS_GOALS.map((goal) => <button key={goal.id} type="button" onClick={() => patch({ goal: goal.id, testId: '', h0: s.goal && s.goal !== goal.id ? '' : s.h0, h1: s.goal && s.goal !== goal.id ? '' : s.h1 })} aria-pressed={s.goal === goal.id} className={clsx('rounded-xl border-2 px-3 py-2.5 text-left transition-colors', s.goal === goal.id ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30' : 'border-line hover:border-brand-300')}>
              <span className="block text-sm font-semibold">{goal.label}</span><span className="mt-0.5 block text-xs text-muted">{goal.detail}</span>
            </button>)}
          </div>
        </Field>
        {s.goal && ANALYSIS_GOALS_REQUIRING_X.includes(s.goal) && !s.varIndep.trim() && <div className="rounded-xl border border-warn/40 bg-warn/5 px-3 py-3 text-xs text-muted"><p className="font-semibold text-ink">Variabel X belum diisi</p><p className="mt-1">Tujuan ini memerlukan variabel pembanding, kelompok, pasangan, atau prediktor. Lengkapi definisi dan indikatornya pada tahap sebelumnya.</p><Button className="mt-2" size="sm" variant="secondary" onClick={() => patch({ view: 4 })}>Kembali ke Operasionalisasi</Button></div>}
        {hasOutdatedQuantMethod && <p className="rounded-xl bg-warn/5 px-3 py-2 text-xs text-warn">Metode yang tersimpan berasal dari pilihan tujuan/pendekatan sebelumnya. Pilih ulang metode dari kandidat di bawah.</p>}
        {!!s.scenarioId && !!s.goal && <p className="rounded-xl bg-brand-50/70 px-3 py-2 text-xs text-muted dark:bg-brand-900/15">Skenario telah mengisi tujuan dan metode awal sebagai titik berangkat. Tinjau kembali kesesuaiannya dengan skala, struktur pengamatan, desain sampling, dan asumsi data Anda.</p>}
        {!!s.goal && <div>
          <span className="mb-2 block text-sm font-semibold">Kandidat metode yang dapat dipertimbangkan</span>
          <div className="space-y-2">
            {quantitativeMethods.map((method) => <button key={method.id} type="button" onClick={() => patch({ testId: method.id })} aria-pressed={s.testId === method.id} className={clsx('w-full rounded-xl border-2 px-3 py-3 text-left transition-colors', s.testId === method.id ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30' : 'border-line hover:border-brand-300')}>
              <span className="flex items-start gap-2"><Check size={15} className={clsx('mt-0.5 shrink-0', s.testId === method.id ? 'text-ok' : 'text-transparent')} /><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{method.name}</span><span className="mt-0.5 block text-xs text-muted">{method.when}</span><span className="mt-1 block text-xs text-warn">Perhatikan: {method.caution}</span><span className="mt-1 block text-[0.68rem] text-muted">{method.statLab ? 'Dapat dijalankan di StatLab' : method.id === 'descriptive' ? 'Gunakan ringkasan dan eksplorasi data; bukan uji inferensial' : 'Dilakukan melalui coding dan interpretasi kualitatif di luar StatLab'}</span></span></span>
            </button>)}
          </div>
        </div>}
        {s.goal && s.goal !== 'deskriptif' && <>
          <Field label="Hipotesis nol (H0), bila relevan" hint="Rumusan kondisi tidak ada hubungan/perbedaan/asosiasi sesuai parameter yang diuji. Boleh dikosongkan bila penelitian tidak menggunakan hipotesis formal.">
            <textarea value={s.h0} onChange={(event) => patch({ h0: event.target.value })} rows={2} className={textAreaCls} placeholder="Contoh: Tidak terdapat hubungan antara X dan Y…" />
          </Field>
          <Field label="Hipotesis alternatif (H1), bila relevan" hint="Harus konsisten dengan pertanyaan, tujuan, arah hipotesis bila ditetapkan, dan metode analisis.">
            <textarea value={s.h1} onChange={(event) => patch({ h1: event.target.value })} rows={2} className={textAreaCls} placeholder="Contoh: Terdapat hubungan antara X dan Y…" />
          </Field>
          <Field label="Taraf signifikansi (ditetapkan sebelum analisis)" required hint="Nilai ini bukan hasil uji. Jangan memilih aturan berdasarkan nilai-p yang sudah terlihat.">
            <select value={s.alpha} onChange={(event) => patch({ alpha: event.target.value })} className={inputCls}>
              <option value="0.01">α = 0,01</option><option value="0.05">α = 0,05</option><option value="0.10">α = 0,10</option>
            </select>
          </Field>
        </>}
        {['perbedaan2', 'perbedaan3', 'berpasangan', 'kategori'].includes(s.goal) && <div className="grid gap-3 rounded-xl bg-surface2 p-3 sm:grid-cols-2">
          <Field label={s.goal === 'perbedaan2' ? 'Banyak kelompok pada X (harus 2)' : s.goal === 'perbedaan3' ? 'Banyak kelompok pada X (minimal 3)' : s.goal === 'berpasangan' ? 'Banyak pengukuran pada unit yang sama (harus 2)' : 'Banyak kategori pada X'} required hint="Struktur data menentukan uji yang sah: uji t untuk 2 kelompok, ANOVA untuk 3 atau lebih, uji berpasangan untuk 2 pengukuran pada unit yang sama.">
            <input type="number" min="2" step="1" inputMode="numeric" value={s.levelsX} onChange={(event) => patch({ levelsX: event.target.value })} className={inputCls} placeholder="Contoh: 2" />
          </Field>
          {s.goal === 'kategori' && <Field label="Banyak kategori pada Y" required hint="Ukuran tabel kontingensi = kategori X × kategori Y. Fisher exact di StatLab hanya untuk 2×2.">
            <input type="number" min="2" step="1" inputMode="numeric" value={s.levelsY} onChange={(event) => patch({ levelsY: event.target.value })} className={inputCls} placeholder="Contoh: 3" />
          </Field>}
        </div>}
        {!!s.goal && !!getDataStructureError(s) && <div className="rounded-xl border border-warn/40 bg-warn/5 px-3 py-2 text-xs text-muted"><strong className="text-ink">Periksa struktur data:</strong> {getDataStructureError(s)}</div>}
        {chosenScaleError && <div className="rounded-xl border border-warn/40 bg-warn/5 px-3 py-2 text-xs text-muted"><strong className="text-ink">Periksa kesesuaian skala:</strong> {chosenScaleError}</div>}
        <SoftWarningList s={s} />
        {chosen && <div className="rounded-xl bg-surface2 px-3 py-3 text-sm">
          <div className="font-semibold">Mengapa kandidat ini dipilih?</div>
          <p className="mt-1 text-xs leading-relaxed text-muted">{chosen.caution}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/navigator"><Button size="sm" variant="secondary">Tinjau pilihan metode</Button></Link>
            <Link to={chosen.statLab ? `/datalab?method=${encodeURIComponent(chosen.statLab)}` : '/datalab'}><Button size="sm" variant="ghost">Buka Olah & Analisis Data</Button></Link>
          </div>
          <PracticeLink s={s} />
        </div>}
      </Card>}

      {s.paradigm === 'kualitatif' && <Card className="space-y-3">
        <h3 className="font-display text-base font-bold">Analisis kualitatif</h3>
        {hasOutdatedQualMethod && <p className="rounded-xl bg-warn/5 px-3 py-2 text-xs text-warn">Strategi analisis sebelumnya tidak sesuai dengan pendekatan aktif. Pilih ulang strategi analisis.</p>}
        <Field label="Pilih strategi analisis" required hint="Pilih sesuai jenis data, pertanyaan, tradisi metodologis, dan bentuk hasil yang ingin dibangun.">
          <div className="space-y-2">
            {qualitativeMethods.map((method) => <button key={method.id} type="button" onClick={() => patch({ qualAnalysis: method.id })} aria-pressed={s.qualAnalysis === method.id} className={clsx('w-full rounded-xl border-2 px-3 py-3 text-left', s.qualAnalysis === method.id ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30' : 'border-line hover:border-brand-300')}>
              <span className="block text-sm font-semibold">{method.name}</span><span className="mt-0.5 block text-xs text-muted">{method.when}</span><span className="mt-1 block text-xs text-warn">Perhatikan: {method.caution}</span>
            </button>)}
          </div>
        </Field>
      </Card>}

      {s.paradigm === 'campuran' && <Card className="space-y-3">
        <h3 className="font-display text-base font-bold">Hubungkan kedua komponen</h3>
        {hasOutdatedQualMethod && <p className="rounded-xl bg-warn/5 px-3 py-2 text-xs text-warn">Strategi analisis kualitatif sebelumnya tidak sesuai. Pilih ulang strategi untuk komponen ini.</p>}
        <Field label="Strategi analisis kualitatif" required>
          <div className="space-y-2">
            {qualitativeMethods.map((method) => <button key={method.id} type="button" onClick={() => patch({ qualAnalysis: method.id })} aria-pressed={s.qualAnalysis === method.id} className={clsx('w-full rounded-xl border-2 px-3 py-2.5 text-left', s.qualAnalysis === method.id ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30' : 'border-line hover:border-brand-300')}>
              <span className="block text-sm font-semibold">{method.name}</span><span className="block text-xs text-muted">{method.when}</span>
            </button>)}
          </div>
        </Field>
        {qualitativeChosen && <p className="rounded-xl bg-surface2 px-3 py-2 text-xs text-muted">{qualitativeChosen.caution}</p>}
        <Field label="Bagaimana hasil kedua komponen diintegrasikan?" required hint="Jelaskan kapan kedua hasil dibandingkan/digabungkan dan bagaimana menangani temuan yang saling menguatkan atau bertentangan.">
          <textarea value={s.integrationStrategy} onChange={(event) => patch({ integrationStrategy: event.target.value })} rows={4} className={textAreaCls} placeholder="Hasil survei akan digunakan untuk memilih informan wawancara; tema wawancara kemudian digunakan untuk menjelaskan pola…" />
        </Field>
      </Card>}

      <Card className="border-phase-b/30 bg-phase-b/5">
        <p className="flex items-start gap-2 text-sm text-muted"><Lightbulb size={15} className="mt-0.5 shrink-0 text-phase-b" />Jangan memilih uji hanya berdasarkan label normal/tidak normal. Periksa tujuan, skala dan distribusi data, independensi atau pasangan pengamatan, pencilan, desain sampel, serta asumsi metode. Panduan Pilih Metode Analisis membantu memperinci keputusan statistik.</p>
        <p className="mt-2 text-xs leading-relaxed text-muted">Batas cakupan: bila outcome kategorik ingin diprediksi (misalnya model logistik biner/multinomial), jangan mengganti kebutuhan itu dengan uji chi-square secara otomatis. Model tersebut memerlukan perumusan dan perangkat analisis lanjutan di luar kandidat StatLab yang tersedia saat ini.</p>
      </Card>
    </StepShell>
  );
}

function StepEthics({ s, patch }: { s: RsSession; patch: (p: Partial<RsSession>) => void }) {
  const isQuant = isQuantitative(s);
  const isQual = isQualitative(s);
  return (
    <StepShell no={7} title="Periksa etika dan mutu penelitian" goal="Rencana yang baik tidak hanya menjawab pertanyaan, tetapi juga melindungi partisipan, menjaga data, dan menjelaskan cara menjaga kualitas bukti.">
      <Card className="space-y-3">
        <Field label="Status penelaahan/izin etik" required hint="Kebutuhan persetujuan etik mengikuti jenis penelitian, populasi, risiko, dan ketentuan institusi/otoritas terkait. Jangan menganggap semua penelitian otomatis bebas penelaahan.">
          <select value={s.ethicsReview} onChange={(event) => patch({ ethicsReview: event.target.value })} className={inputCls}>
            <option value="">— pilih status —</option>
            <option value="planned">Akan diajukan / direncanakan</option>
            <option value="approved">Sudah memperoleh persetujuan yang diperlukan</option>
            <option value="not-required">Penelaahan formal dinilai tidak diperlukan</option>
            <option value="not-decided">Belum dipastikan; perlu konsultasi dengan institusi</option>
          </select>
        </Field>
        {s.ethicsReview === 'not-required' && <Field label="Alasan penelaahan formal tidak diperlukan" required>
          <textarea value={s.reviewReason} onChange={(event) => patch({ reviewReason: event.target.value })} rows={2} className={textAreaCls} placeholder="Berdasarkan ketentuan institusi…" />
        </Field>}
        <Field label="Persetujuan partisipan atau dasar penggunaan data" required hint="Untuk data primer, jelaskan informasi dan persetujuan sukarela. Untuk data sekunder, jelaskan izin, dasar akses/penggunaan, dan ketentuan sumber data.">
          <textarea value={s.consentPlan} onChange={(event) => patch({ consentPlan: event.target.value })} rows={2} className={textAreaCls} placeholder="Partisipan akan menerima penjelasan tentang tujuan, prosedur, risiko, dan hak untuk menolak…" />
        </Field>
        <Field label="Kerahasiaan dan keamanan data" required hint="Jelaskan pembatasan akses, anonimisasi/pseudonimisasi, penyimpanan, masa retensi, dan penghapusan bila relevan.">
          <textarea value={s.privacyPlan} onChange={(event) => patch({ privacyPlan: event.target.value })} rows={2} className={textAreaCls} placeholder="Identitas akan dipisahkan dari data analisis; berkas disimpan…" />
        </Field>
        <Field label="Risiko dan upaya meminimalkan dampak" required hint="Perhatikan risiko psikologis, sosial, reputasi, ekonomi, keamanan, atau risiko lain yang sesuai konteks.">
          <textarea value={s.riskPlan} onChange={(event) => patch({ riskPlan: event.target.value })} rows={2} className={textAreaCls} placeholder="Risiko yang mungkin muncul adalah… dan akan dikurangi dengan…" />
        </Field>
      </Card>
      <Card className="space-y-3">
        <h3 className="font-display text-base font-bold">Strategi menjaga mutu data/temuan</h3>
        <p className="text-xs text-muted">Jelaskan langkah yang relevan dengan pendekatan. Tidak semua penelitian memerlukan prosedur yang sama.</p>
        <Field label={isQuant && isQual ? 'Mutu kedua komponen' : isQuant ? 'Mutu pengukuran dan data kuantitatif' : 'Kredibilitas dan refleksivitas kualitatif'} required hint={isQuant && isQual ? 'Contoh: pemeriksaan instrumen/data kuantitatif serta triangulasi, jejak audit, refleksivitas, atau strategi kredibilitas kualitatif.' : isQuant ? 'Contoh: sumber instrumen, uji coba/pemeriksaan validitas yang relevan, reliabilitas bila sesuai, prosedur entri, data hilang, pencilan, dan diagnostik model.' : 'Contoh: triangulasi sumber/metode, member reflection bila sesuai, jejak audit, refleksivitas, thick description, dan kecukupan informasi.'}>
          <textarea value={s.qualityPlan} onChange={(event) => patch({ qualityPlan: event.target.value })} rows={4} className={textAreaCls} placeholder="Mutu penelitian akan dijaga dengan cara…" />
        </Field>
      </Card>
      <Card className="border-warn/30 bg-warn/5">
        <p className="flex items-start gap-2 text-xs leading-relaxed text-muted"><ShieldCheck size={15} className="mt-0.5 shrink-0 text-warn" />Untuk penelitian yang melibatkan manusia atau data sensitif, ikuti prosedur etik dan perlindungan data yang berlaku. Isian simulasi ini bukan persetujuan etik resmi.</p>
      </Card>
    </StepShell>
  );
}

function StepReport({ s, patch, persist }: { s: RsSession; patch: (p: Partial<RsSession>) => void; persist: (session: RsSession) => void }) {
  const toast = useStore((state) => state.toast);
  const draft = getDraft(s);
  const checks = qualityChecks(s);
  const fulfilled = checks.filter((check) => check.ok).length;
  const save = () => {
    const error = s.draftStale ? 'Draf otomatis perlu diperbarui sebelum laporan disimpan.' : null;
    if (error) {
      toast(error, 'info');
      return;
    }
    persist(s);
    toast('Rancangan tersimpan pada Ruang Kerja sebagai Laporan Praktik.', 'success');
  };
  return (
    <StepShell no={8} title="Tinjau draf rancangan penelitian" goal="Draf ini merangkum keputusan pada tahap sebelumnya. Periksa kembali istilah, konsistensi, dan kesesuaian dengan pedoman kampus sebelum digunakan.">
      {s.draftStale && <Card className="border-warn/40 bg-warn/5">
        <div className="flex items-start gap-2"><AlertTriangle size={16} className="mt-0.5 shrink-0 text-warn" /><div><p className="text-sm font-semibold">Draf perlu diperbarui</p><p className="mt-1 text-xs text-muted">Ada keputusan pada tahap sebelumnya yang berubah. Perbarui draf otomatis agar tidak menyimpan rincian yang sudah tidak sesuai.</p><Button className="mt-3" size="sm" variant="secondary" onClick={() => patch({ methodText: draft.method, resultText: draft.result, draftStale: false })}>Perbarui kedua draf otomatis</Button></div></div>
      </Card>}
      <Card className="space-y-3">
        <Field label="Draf metode penelitian">
          <textarea rows={9} value={s.methodText || draft.method} onChange={(event) => patch({ methodText: event.target.value })} className={textAreaCls} />
        </Field>
        <Field label="Rencana penyajian dan interpretasi (bukan hasil empiris)">
          <textarea rows={5} value={s.resultText || draft.result} onChange={(event) => patch({ resultText: event.target.value })} className={textAreaCls} />
        </Field>
        <p className="text-xs text-muted">Draf otomatis menyusun keputusan yang Anda masukkan. Draf ini tidak melakukan analisis data dan tidak boleh dianggap sebagai hasil penelitian.</p>
      </Card>
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-display text-base font-bold"><ClipboardCheck size={16} className="text-brand-600" /> Pemeriksaan kesiapan rancangan</h3>
          <Chip className={fulfilled === checks.length ? 'bg-ok/10 text-ok' : 'bg-surface2 text-muted'}>{fulfilled}/{checks.length} unsur terpenuhi</Chip>
        </div>
        <div className="mt-3 space-y-1.5">
          {checks.map((check) => <div key={check.label} className={clsx('flex items-start gap-2 rounded-xl px-3 py-2 text-sm', check.ok ? 'bg-ok/5 text-ink' : 'bg-surface2 text-muted')}>
            {check.ok ? <Check size={15} className="mt-0.5 shrink-0 text-ok" /> : <Circle size={13} className="mt-0.5 shrink-0 text-muted" />}{check.label}
          </div>)}
        </div>
        <p className="mt-2 text-xs text-muted">Daftar ini adalah pengingat kelengkapan, bukan skor kualitas ilmiah atau keputusan otomatis bahwa rancangan sudah benar.</p>
        <Button className="mt-3" variant="secondary" onClick={save} disabled={s.draftStale}><FileText size={15} /> {s.saved ? 'Simpan ulang rancangan' : 'Simpan rancangan ke Ruang Kerja'}</Button>
        {s.saved && !s.draftStale && <p className="mt-2 text-xs text-ok">Draf terakhir sudah tersimpan.</p>}
      </Card>
      <SoftWarningList s={s} title="Catatan kehati-hatian sebelum menyimpan" />
      <PracticeLink s={s} card />
      <Card className="border-phase-b/30 bg-phase-b/5">
        <h3 className="flex items-center gap-2 font-display text-base font-bold"><Database size={16} className="text-phase-b" /> Langkah lanjutan dalam alur praktik</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <Link to="/workspace?tab=keselarasan" className="rounded-xl border border-line bg-surface px-3 py-3 text-sm hover:border-brand-400"><strong className="block">Cek Konsistensi Rancangan</strong><span className="mt-1 block text-xs text-muted">Periksa apakah bagian-bagian penelitian saling mendukung.</span></Link>
          <Link to="/navigator" className="rounded-xl border border-line bg-surface px-3 py-3 text-sm hover:border-brand-400"><strong className="block">Pilih Metode Analisis</strong><span className="mt-1 block text-xs text-muted">Saring metode berdasarkan tujuan, jenis data, dan rancangan pengamatan.</span></Link>
          <Link to="/datalab" className="rounded-xl border border-line bg-surface px-3 py-3 text-sm hover:border-brand-400"><strong className="block">Olah & Analisis Data</strong><span className="mt-1 block text-xs text-muted">Gunakan dataset latihan atau data sendiri untuk praktik pengolahan dan analisis.</span></Link>
        </div>
      </Card>
    </StepShell>
  );
}

function TemplateGuide({ s, patch }: { s: RsSession; patch: (p: Partial<RsSession>) => void }) {
  const scenario = SCENARIOS_BY_ID.get(s.scenarioId);
  const example = scenario ? SCENARIO_EXAMPLES[scenario.id] : undefined;
  if (!scenario || !example || s.templateMode !== 'lengkap') return null;
  const stage = s.view;
  const note = example.learn[stage] ?? GENERIC_LEARN[scenario.paradigm][stage];
  return (
    <Card className="mb-4 border-phase-b/30 bg-phase-b/5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-2 font-display text-sm font-bold"><GraduationCap size={16} className="text-phase-b" /> Catatan belajar · {scenario.title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted">{note}</p>
          <p className="mt-2 text-xs text-muted">Isian pada tahap ini adalah contoh yang sudah konsisten. Baca, pahami alasannya, ubah bila perlu, lalu tekan "Selesaikan tahap ini".</p>
        </div>
        {stage <= 6 && (
          <Button size="sm" variant="ghost" onClick={() => {
            if (!window.confirm('Kembalikan isian tahap ini ke contoh awal? Perubahan Anda pada tahap ini akan diganti.')) return;
            patch(buildStagePatch(scenario, stage));
          }}><RotateCcw size={13} /> Pulihkan contoh tahap ini</Button>
        )}
      </div>
    </Card>
  );
}

function SoftWarningList({ s, title = 'Pengingat metodologis' }: { s: RsSession; title?: string }) {
  const notes = getSoftWarnings(s);
  if (!notes.length) return null;
  return (
    <div className="rounded-xl border border-warn/40 bg-warn/5 px-3 py-3 text-xs text-muted">
      <p className="mb-1 flex items-center gap-1.5 font-semibold text-ink"><AlertTriangle size={13} className="text-warn" /> {title}</p>
      <ul className="list-inside list-disc space-y-1">{notes.map((note) => <li key={note}>{note}</li>)}</ul>
    </div>
  );
}

function PracticeLink({ s, card }: { s: RsSession; card?: boolean }) {
  const example = SCENARIO_EXAMPLES[s.scenarioId];
  const practice = example?.practice;
  if (!practice || !isQuantitative(s) || s.testId === '' || s.templateMode !== 'lengkap') return null;
  const body = (
    <div className="text-xs text-muted">
      <p className="flex items-center gap-1.5 text-sm font-semibold text-ink"><FlaskConical size={14} className="text-brand-600" /> Latihan menjalankan analisis ini</p>
      <p className="mt-1 leading-relaxed">{practice.note} Dataset contoh bersifat sintetis dan hanya untuk berlatih cara menjalankan metode yang sama, bukan data penelitian ini.</p>
      <Link to={`/datalab?dataset=${encodeURIComponent(practice.dataset)}&method=${encodeURIComponent(practice.method)}`} className="mt-2 inline-block"><Button size="sm" variant="secondary">Buka dataset latihan di StatLab</Button></Link>
    </div>
  );
  return card ? <Card>{body}</Card> : <div className="mt-3 border-t border-line pt-3">{body}</div>;
}

const KIND_LABEL: Record<PlanKind, string> = {
  proportion: 'Estimasi proporsi (survei deskriptif)',
  correlation: 'Korelasi Pearson',
  spearman: 'Korelasi Spearman',
  'two-means': 'Perbandingan dua kelompok (uji t)',
  paired: 'Dua pengukuran berpasangan',
  anova: 'ANOVA satu arah',
  regression: 'Regresi linear',
  'chi-square': 'Chi-square independensi',
};

function SampleCalculator({ s, patch }: { s: RsSession; patch: (p: Partial<RsSession>) => void }) {
  const suggested = (planKindForTest(s.testId) ?? 'proportion') as PlanKind;
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<PlanKind>(suggested);
  const defaultEffect = (k: PlanKind) => (k === 'proportion' ? '0.05' : String(EFFECT_BENCHMARKS[k].medium));
  const [effect, setEffect] = useState(defaultEffect(suggested));
  const [power, setPower] = useState('0.8');
  const [nonresponse, setNonresponse] = useState('10');
  const [deff, setDeff] = useState('1');
  const [clusterSize, setClusterSize] = useState('');
  const [icc, setIcc] = useState('');
  const predictorCount = Math.max(1, getPredictorNames(s.varIndep).length);
  const [k, setK] = useState(String(kind === 'anova' ? Math.max(3, Number(s.levelsX) || 3) : predictorCount));
  const [df, setDf] = useState(String(Math.max(1, ((Number(s.levelsX) || 2) - 1) * ((Number(s.levelsY) || 2) - 1))));
  const [proportion, setProportion] = useState('0.5');
  const alpha = s.alpha === '0.01' ? 0.01 : s.alpha === '0.10' ? 0.1 : 0.05;
  const populationN = Number(s.populationN);

  const changeKind = (next: PlanKind) => {
    setKind(next);
    setEffect(defaultEffect(next));
    if (next === 'anova') setK(String(Math.max(3, Number(s.levelsX) || 3)));
    if (next === 'regression') setK(String(predictorCount));
  };

  const input = {
    kind, effect: Number(effect), alpha, power: Number(power), k: Number(k), df: Number(df),
    proportion: Number(proportion), population: Number.isInteger(populationN) && populationN > 0 ? populationN : null,
  };
  const problem = validatePlanInput(input);
  const result = problem ? null : requiredSampleSize(input);
  const deffValue = clusterSize && icc ? clusterDesignEffect(Number(clusterSize), Number(icc)) : Number(deff);
  const recruit = result && Number.isFinite(deffValue) ? inflateSample(result.n, { nonresponse: Number(nonresponse) / 100, deff: deffValue }) : null;
  const currentN = Number(s.sampleN);
  const rankBased = ['mann_whitney', 'kruskal_wallis', 'wilcoxon'].includes(s.testId);
  const benchmark = kind === 'proportion' ? null : EFFECT_BENCHMARKS[kind];

  const apply = () => {
    if (!result || recruit === null) return;
    const capped = input.population && recruit > input.population ? input.population : recruit;
    const text = `${result.basis} Hasil: ${result.n} ${result.unit}. Disesuaikan nonrespons ${nonresponse}%${Number(deffValue) > 1 ? ` dan efek desain ${Number(deffValue).toFixed(2)}` : ''} → ${recruit}${capped !== recruit ? `; dibatasi sebesar populasi (${capped}), pertimbangkan sensus` : ''}.`;
    patch({ sampleN: String(capped), sampleRationale: text });
  };

  return (
    <Card className="space-y-3">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center justify-between gap-2 text-left">
        <span className="flex items-center gap-2 font-display text-base font-bold"><Calculator size={16} className="text-brand-600" /> Kalkulator ukuran sampel (power)</span>
        <span className="text-xs font-semibold text-brand-700 dark:text-brand-300">{open ? 'Sembunyikan' : 'Bantu saya menghitung n'}</span>
      </button>
      {!open && <p className="text-xs text-muted">Ukuran sampel sebaiknya dihitung dari ukuran efek yang dianggap bermakna, taraf signifikansi, dan power, lalu dinaikkan untuk nonrespons dan efek desain.</p>}
      {open && <div className="space-y-3">
        <Field label="Jenis perhitungan" hint={s.testId && planKindForTest(s.testId) ? 'Dipilih otomatis dari metode analisis pada rancangan Anda; ubah bila perlu.' : 'Metode analisis belum dipilih. Pilih jenis perhitungan yang paling mendekati rencana Anda.'}>
          <select value={kind} onChange={(event) => changeKind(event.target.value as PlanKind)} className={inputCls}>
            {(Object.keys(KIND_LABEL) as PlanKind[]).map((key) => <option key={key} value={key}>{KIND_LABEL[key]}</option>)}
          </select>
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={kind === 'proportion' ? 'Margin galat (e), mis. 0,05 = ±5 poin persen' : `Ukuran efek (${benchmark?.symbol})`} hint={benchmark ? `Pedoman kasar Cohen: kecil ${benchmark.small}, sedang ${benchmark.medium}, besar ${benchmark.large}. Gunakan nilai dari literatur atau studi pendahuluan bila ada.` : 'Semakin kecil margin, semakin besar sampel.'}>
            <input type="number" step="0.01" value={effect} onChange={(event) => setEffect(event.target.value)} className={inputCls} />
          </Field>
          {kind === 'proportion'
            ? <Field label="Proporsi dugaan (p)" hint="0,5 adalah pilihan paling konservatif bila belum ada informasi."><input type="number" step="0.05" value={proportion} onChange={(event) => setProportion(event.target.value)} className={inputCls} /></Field>
            : <Field label="Power (1 − β)" hint="Peluang mendeteksi efek bila memang ada. Umumnya 0,80."><input type="number" step="0.05" value={power} onChange={(event) => setPower(event.target.value)} className={inputCls} /></Field>}
          {(kind === 'anova' || kind === 'regression') && <Field label={kind === 'anova' ? 'Banyak kelompok' : 'Banyak prediktor'}><input type="number" min="1" step="1" value={k} onChange={(event) => setK(event.target.value)} className={inputCls} /></Field>}
          {kind === 'chi-square' && <Field label="Derajat bebas = (baris − 1) × (kolom − 1)"><input type="number" min="1" step="1" value={df} onChange={(event) => setDf(event.target.value)} className={inputCls} /></Field>}
          <Field label="Antisipasi nonrespons / data tidak lengkap (%)"><input type="number" min="0" max="80" step="1" value={nonresponse} onChange={(event) => setNonresponse(event.target.value)} className={inputCls} /></Field>
          <Field label="Efek desain (deff)" hint="1 untuk acak sederhana/berstrata proporsional. Untuk klaster, isi ukuran klaster dan ICC di bawah, atau isi deff langsung."><input type="number" min="1" step="0.1" value={deff} onChange={(event) => setDeff(event.target.value)} className={inputCls} disabled={!!(clusterSize && icc)} /></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Ukuran klaster (m)"><input type="number" min="1" value={clusterSize} onChange={(event) => setClusterSize(event.target.value)} className={inputCls} placeholder="opsional" /></Field>
            <Field label="ICC"><input type="number" min="0" max="1" step="0.01" value={icc} onChange={(event) => setIcc(event.target.value)} className={inputCls} placeholder="opsional" /></Field>
          </div>
        </div>
        {problem && <p className="rounded-xl bg-warn/5 px-3 py-2 text-xs text-warn">{problem}</p>}
        {result && recruit !== null && <div className="rounded-xl bg-surface2 p-3 text-sm">
          <p><span className="font-semibold">Sampel analitik:</span> {result.n} {result.unit}{result.perGroup ? ` (${result.perGroup} per kelompok)` : ''}</p>
          <p><span className="font-semibold">Sampel yang perlu direkrut:</span> {recruit}{Number(deffValue) > 1 ? ` (deff ${Number(deffValue).toFixed(2)})` : ''}</p>
          <p className="mt-1 text-xs text-muted">{result.basis}</p>
          {rankBased && <p className="mt-1 text-xs text-muted">Uji berbasis peringkat memerlukan sekitar 5–15% lebih banyak sampel daripada padanan parametriknya.</p>}
          {input.population && recruit > input.population && <p className="mt-1 text-xs text-warn">Kebutuhan melebihi jumlah populasi ({input.population}). Pertimbangkan sensus atau efek yang lebih besar.</p>}
          {Number.isInteger(currentN) && currentN > 0 && <p className={clsx('mt-1 text-xs', currentN >= recruit ? 'text-ok' : 'text-warn')}>{currentN >= recruit ? `Rencana n = ${currentN} mencukupi.` : `Rencana n = ${currentN} lebih kecil daripada kebutuhan (${recruit}); power dapat kurang dari target.`}</p>}
          <Button className="mt-2" size="sm" variant="secondary" onClick={apply}>Pakai angka ini dan isi dasar penentuan</Button>
        </div>}
        <p className="text-xs text-muted">Perhitungan memakai uji dua arah dan mengandaikan sampel acak. Pada sampel nonprobabilitas, hasilnya hanya patokan kasar. Ukuran efek harus mencerminkan apa yang bermakna secara substantif, bukan angka yang dipilih agar sampel kecil.</p>
      </div>}
    </Card>
  );
}
