import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardCopy, Download, FlaskConical, Info, RotateCcw, Play } from 'lucide-react';
import { Button } from '@/components/ui';
import { hasRunner, runTemplate, type Check, type TemplateOutput, type Viz } from './templateRunners';
import { TEMPLATES } from './templates';

/** Panel "Contoh praktik": data contoh yang dapat diedit, satu klik jalankan, dan penjelasan hasil. Berdiri sendiri di menu Pilih Metode. */
export function hasTemplate(methodId: string): boolean {
  return methodId in TEMPLATES;
}

export default function TemplatePanel({ methodId }: { methodId: string }) {
  const tpl = TEMPLATES[methodId];
  const [csv, setCsv] = useState(tpl.csv);
  const [params, setParams] = useState<Record<string, string>>(() => Object.fromEntries(tpl.params.map((p) => [p.id, p.value])));
  const [tab, setTab] = useState<'python' | 'r'>('python');
  const [copied, setCopied] = useState('');
  const computable = tpl.computable && hasRunner(methodId);

  const outcome = useMemo<{ out: TemplateOutput } | { error: string } | null>(() => {
    if (!computable) return null;
    try { return { out: runTemplate(methodId, csv, params) }; } catch (e) { return { error: e instanceof Error ? e.message : 'Terjadi kesalahan saat menghitung.' }; }
  }, [computable, methodId, csv, params]);

  // Hasil dihitung ulang otomatis setiap data/parameter berubah: pengguna langsung melihat dampak mengubah angka.
  useEffect(() => { setCopied(''); }, [csv, params]);

  const copy = async (key: string, text: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(key); } catch { setCopied(''); }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = `contoh-${methodId}.csv`; a.click();
    URL.revokeObjectURL(url);
  };
  const edited = csv !== tpl.csv || tpl.params.some((p) => params[p.id] !== p.value);

  return (
    <div className="mt-3 space-y-4 rounded-2xl border border-brand-200 bg-brand-50/40 p-4 dark:border-brand-800 dark:bg-brand-900/10">
      <div>
        <div className="flex items-center gap-2 font-display text-sm font-bold"><FlaskConical size={16} className="text-brand-600" /> {tpl.title}</div>
        <p className="mt-1 text-sm text-muted">{tpl.scenario}</p>
        <p className="mt-1 text-sm"><span className="font-semibold">Pertanyaan:</span> <span className="text-muted">{tpl.question}</span></p>
        <p className="mt-1 text-xs text-muted">Data contoh bersifat sintetis untuk belajar, bukan data nyata.</p>
      </div>

      <div>
        <div className="text-xs font-bold uppercase tracking-wide text-muted">Peran tiap kolom</div>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {tpl.columns.map((c, i) => (
            <span key={c.name} className="chip">{i + 1}. <span className="font-semibold">{c.name}</span> · {c.role}</span>
          ))}
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={`csv-${methodId}`} className="text-xs font-bold uppercase tracking-wide text-muted">Data (dapat diedit; pemisah koma)</label>
          <div className="flex gap-1.5">
            <Button variant="ghost" size="sm" onClick={() => { setCsv(tpl.csv); setParams(Object.fromEntries(tpl.params.map((p) => [p.id, p.value]))); }} disabled={!edited}><RotateCcw size={14} /> Kembalikan contoh</Button>
            <Button variant="ghost" size="sm" onClick={download}><Download size={14} /> Unduh CSV</Button>
          </div>
        </div>
        <textarea
          id={`csv-${methodId}`}
          value={csv}
          onChange={(e) => setCsv(e.target.value)}
          rows={Math.min(10, Math.max(5, csv.split('\n').length))}
          spellCheck={false}
          className="mt-1 w-full rounded-xl border border-line bg-surface px-3 py-2 font-mono text-xs leading-relaxed focus:border-brand-400 focus:outline-none"
        />
        {tpl.params.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-3">
            {tpl.params.map((p) => (
              <label key={p.id} className="text-xs">
                <span className="font-semibold">{p.label}</span>
                <input
                  value={params[p.id] ?? ''}
                  onChange={(e) => setParams({ ...params, [p.id]: e.target.value })}
                  inputMode={p.kind === 'number' ? 'decimal' : 'text'}
                  className="ml-2 w-28 rounded-lg border border-line bg-surface px-2 py-1 text-sm focus:border-brand-400 focus:outline-none"
                />
                <span className="ml-2 text-muted">{p.hint}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {computable && outcome && 'error' in outcome && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-bad/30 bg-bad/5 px-3 py-2.5 text-sm text-bad">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" /> <span><span className="font-semibold">Data belum dapat dihitung.</span> {outcome.error}</span>
        </div>
      )}

      {computable && outcome && 'out' in outcome && <ResultView out={outcome.out} onCopy={() => copy('report', outcome.out.report)} copied={copied === 'report'} />}

      {!computable && (
        <div className="flex items-start gap-2 rounded-xl border border-warn/40 bg-warn/5 px-3 py-2.5 text-sm text-warn">
          <Info size={16} className="mt-0.5 shrink-0" />
          <span>Metode ini belum dapat dihitung di dalam aplikasi. Unduh data di atas lalu jalankan kode di bawah pada Python atau R; ikuti langkah belajarnya agar tetap dapat memahami alurnya.</span>
        </div>
      )}

      <div>
        <div className="text-xs font-bold uppercase tracking-wide text-muted">Langkah belajar</div>
        <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-sm text-muted">
          {tpl.steps.map((s) => <li key={s}>{s}</li>)}
        </ol>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold uppercase tracking-wide text-muted">Ulangi di luar aplikasi (simpan data sebagai data.csv)</div>
          <div className="flex gap-1">
            {(['python', 'r'] as const).map((k) => (
              <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k} className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${tab === k ? 'bg-brand-600 text-white' : 'bg-surface2 text-muted hover:text-ink'}`}>{k === 'python' ? 'Python' : 'R'}</button>
            ))}
            <Button variant="ghost" size="sm" onClick={() => copy('code', tab === 'python' ? tpl.python : tpl.r)}><ClipboardCopy size={14} /> {copied === 'code' ? 'Tersalin' : 'Salin'}</Button>
          </div>
        </div>
        <pre className="mt-1 overflow-x-auto rounded-xl bg-surface2 p-3 text-xs leading-relaxed"><code>{tab === 'python' ? tpl.python : tpl.r}</code></pre>
      </div>
    </div>
  );
}

function ToneIcon({ tone }: { tone: Check['tone'] }) {
  if (tone === 'ok') return <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-ok" />;
  if (tone === 'warn') return <AlertTriangle size={15} className="mt-0.5 shrink-0 text-warn" />;
  return <Info size={15} className="mt-0.5 shrink-0 text-muted" />;
}

function ResultView({ out, onCopy, copied }: { out: TemplateOutput; onCopy: () => void; copied: boolean }) {
  return (
    <div className="space-y-3 rounded-xl border border-line bg-surface p-3">
      <div>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted"><Play size={13} /> Hasil</div>
        <p className="mt-1 font-display text-base font-bold">{out.headline}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {out.stats.map((s) => (
            <div key={s.label} className="rounded-lg bg-surface2 px-2.5 py-1.5">
              <div className="text-[0.65rem] font-semibold uppercase tracking-wide text-muted">{s.label}</div>
              <div className="text-sm font-bold tabular-nums">{s.value}</div>
            </div>
          ))}
        </div>
      </div>

      {out.viz && <VizView viz={out.viz} />}

      {out.tables.map((t) => (
        <div key={t.caption} className="overflow-x-auto">
          <div className="mb-1 text-xs font-semibold text-muted">{t.caption}</div>
          <table className="w-full min-w-max border-collapse text-xs">
            <thead><tr>{t.headers.map((h) => <th key={h} className="border-b border-line px-2 py-1 text-left font-semibold">{h}</th>)}</tr></thead>
            <tbody>{t.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="border-b border-line/60 px-2 py-1 tabular-nums">{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ))}

      <div>
        <div className="text-xs font-bold uppercase tracking-wide text-muted">Periksa asumsi dan kualitas data</div>
        <ul className="mt-1 space-y-1.5">
          {out.checks.map((c, i) => (
            <li key={i} className="flex gap-2 text-sm">
              <ToneIcon tone={c.tone} />
              <span><span className="font-semibold">{c.title}.</span> <span className="text-muted">{c.detail}</span></span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <div className="text-xs font-bold uppercase tracking-wide text-muted">Cara membaca hasil</div>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted">{out.reading.map((r) => <li key={r}>{r}</li>)}</ul>
      </div>

      <div className="rounded-xl bg-surface2 px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-bold uppercase tracking-wide text-muted">Contoh kalimat pelaporan</div>
          <Button variant="ghost" size="sm" onClick={onCopy}><ClipboardCopy size={14} /> {copied ? 'Tersalin' : 'Salin'}</Button>
        </div>
        <p className="mt-1 text-sm">{out.report}</p>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ grafik mini (SVG)
const W = 320; const H = 190; const PAD = { l: 38, r: 10, t: 10, b: 28 };
function scale(min: number, max: number, a: number, b: number) {
  const span = max - min || 1;
  return (v: number) => a + ((v - min) / span) * (b - a);
}
const tick = (v: number) => (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(0) : v.toFixed(1)).replace('.', ',');

function VizView({ viz }: { viz: Viz }) {
  if (viz.kind === 'scatter') {
    const xmin = Math.min(...viz.x); const xmax = Math.max(...viz.x); const ymin = Math.min(...viz.y); const ymax = Math.max(...viz.y);
    const sx = scale(xmin, xmax, PAD.l, W - PAD.r); const sy = scale(ymin, ymax, H - PAD.b, PAD.t);
    return (
      <Chart label={`Diagram pencar ${viz.xLabel} dan ${viz.yLabel}`} xLabel={viz.xLabel} yLabel={viz.yLabel} ticks={{ x: [xmin, xmax], y: [ymin, ymax] }} sx={sx} sy={sy}>
        {viz.line && <line x1={sx(xmin)} x2={sx(xmax)} y1={sy(viz.line.intercept + viz.line.slope * xmin)} y2={sy(viz.line.intercept + viz.line.slope * xmax)} stroke="currentColor" strokeWidth={1.5} className="text-warn" />}
        {viz.x.map((x, i) => <circle key={i} cx={sx(x)} cy={sy(viz.y[i])} r={3.2} className="fill-brand-600" fillOpacity={0.7} />)}
      </Chart>
    );
  }
  if (viz.kind === 'groups') {
    const all = viz.groups.flatMap((g) => g.values); const ymin = Math.min(...all); const ymax = Math.max(...all);
    const sy = scale(ymin, ymax, H - PAD.b, PAD.t);
    const band = (W - PAD.l - PAD.r) / viz.groups.length;
    return (
      <Chart label={`Sebaran ${viz.yLabel} per kelompok`} xLabel="" yLabel={viz.yLabel} ticks={{ x: [], y: [ymin, ymax] }} sx={(v) => v} sy={sy}>
        {viz.groups.map((g, gi) => {
          const cx = PAD.l + band * (gi + 0.5);
          const m = g.values.reduce((a, b) => a + b, 0) / g.values.length;
          return (
            <g key={g.label}>
              {g.values.map((v, i) => <circle key={i} cx={cx + (((i * 37) % 21) - 10) * (band / 60)} cy={sy(v)} r={3} className="fill-brand-600" fillOpacity={0.6} />)}
              <line x1={cx - band * 0.3} x2={cx + band * 0.3} y1={sy(m)} y2={sy(m)} stroke="currentColor" strokeWidth={2} className="text-warn" />
              <text x={cx} y={H - 10} textAnchor="middle" className="fill-current text-[9px] text-muted">{g.label.length > 14 ? `${g.label.slice(0, 13)}…` : g.label}</text>
            </g>
          );
        })}
      </Chart>
    );
  }
  const all = [...viz.before, ...viz.after]; const ymin = Math.min(...all); const ymax = Math.max(...all);
  const sy = scale(ymin, ymax, H - PAD.b, PAD.t);
  const x1 = PAD.l + (W - PAD.l - PAD.r) * 0.25; const x2 = PAD.l + (W - PAD.l - PAD.r) * 0.75;
  return (
    <Chart label={`Perubahan per subjek dari ${viz.labels[0]} ke ${viz.labels[1]}`} xLabel="" yLabel="Nilai" ticks={{ x: [], y: [ymin, ymax] }} sx={(v) => v} sy={sy}>
      {viz.before.map((b, i) => <line key={i} x1={x1} x2={x2} y1={sy(b)} y2={sy(viz.after[i])} stroke="currentColor" strokeWidth={1} className="text-brand-400" strokeOpacity={0.7} />)}
      {viz.before.map((b, i) => <circle key={`b${i}`} cx={x1} cy={sy(b)} r={2.8} className="fill-brand-600" />)}
      {viz.after.map((a, i) => <circle key={`a${i}`} cx={x2} cy={sy(a)} r={2.8} className="fill-brand-600" />)}
      <text x={x1} y={H - 10} textAnchor="middle" className="fill-current text-[9px] text-muted">{viz.labels[0]}</text>
      <text x={x2} y={H - 10} textAnchor="middle" className="fill-current text-[9px] text-muted">{viz.labels[1]}</text>
    </Chart>
  );
}

function Chart({ label, xLabel, yLabel, ticks, sx, sy, children }: { label: string; xLabel: string; yLabel: string; ticks: { x: number[]; y: number[] }; sx: (v: number) => number; sy: (v: number) => number; children: React.ReactNode }) {
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} className="w-full max-w-md text-line">
      <line x1={PAD.l} x2={PAD.l} y1={PAD.t} y2={H - PAD.b} stroke="currentColor" />
      <line x1={PAD.l} x2={W - PAD.r} y1={H - PAD.b} y2={H - PAD.b} stroke="currentColor" />
      {ticks.y.map((v) => <text key={`y${v}`} x={PAD.l - 4} y={sy(v) + 3} textAnchor="end" className="fill-current text-[9px] text-muted">{tick(v)}</text>)}
      {ticks.x.map((v) => <text key={`x${v}`} x={sx(v)} y={H - PAD.b + 11} textAnchor="middle" className="fill-current text-[9px] text-muted">{tick(v)}</text>)}
      {xLabel && <text x={(PAD.l + W - PAD.r) / 2} y={H - 3} textAnchor="middle" className="fill-current text-[9px] text-muted">{xLabel}</text>}
      <text x={10} y={(PAD.t + H - PAD.b) / 2} textAnchor="middle" transform={`rotate(-90 10 ${(PAD.t + H - PAD.b) / 2})`} className="fill-current text-[9px] text-muted">{yLabel.length > 26 ? `${yLabel.slice(0, 25)}…` : yLabel}</text>
      {children}
    </svg>
  );
}
