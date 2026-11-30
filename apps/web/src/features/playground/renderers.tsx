import { useMemo, useState } from 'react';
import { Check, Dices, X } from 'lucide-react';
import {
  corrFromPoints,
  correlationInference,
  fitOLS,
  generateCorrelated,
  histogram,
  regressionDetail,
  spearman,
  sumSquaredError,
  type CiState,
  type CltState,
  type CorrPoint,
  type DescState,
  type NormalState,
  type PowerState,
  type PValueState,
} from '@risetku/sim';
import { Curve, H, Histogram, Scatter, W, niceTicks, sx, sy, type Domain } from '@/components/charts';
import { Button, Chip, Slider } from '@/components/ui';
import { Legend, Meaning, Plot, Stat, VLine, num, pText, pct } from './kit';

const AMBER = 'var(--color-phase-b)';
const GREEN = 'var(--color-phase-c)';
const BLUE = '#327ba5';
const RED = '#d64545';
const YELLOW = '#d9a21b';

/* ---------- Pemusatan & penyebaran ---------- */
function CompactBoxPlot({ state }: { state: DescState }) {
  const x = (v: number) => sx(v, state.xd);
  return (
    <div className="pg-chart">
      <div className="text-sm font-semibold text-muted">Box plot data yang sama</div>
      <svg viewBox={`0 0 ${W} 100`} className="pg-svg w-full" role="img" aria-label="Box plot data">
        {niceTicks(state.xd[0], state.xd[1], 6).map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={6} y2={72} stroke="var(--line)" />
            <text x={x(t)} y={92} textAnchor="middle" fontSize={11} fill="var(--muted)">{t}</text>
          </g>
        ))}
        <line x1={x(state.whiskerLo)} x2={x(state.q1)} y1={40} y2={40} stroke={BLUE} strokeWidth={2} />
        <line x1={x(state.q3)} x2={x(state.whiskerHi)} y1={40} y2={40} stroke={BLUE} strokeWidth={2} />
        {[state.whiskerLo, state.whiskerHi].map((v, i) => <line key={i} x1={x(v)} x2={x(v)} y1={28} y2={52} stroke={BLUE} strokeWidth={2} />)}
        <rect x={x(state.q1)} y={18} width={Math.max(2, x(state.q3) - x(state.q1))} height={44} rx={5} fill={BLUE} fillOpacity={0.22} stroke={BLUE} strokeWidth={2} />
        <line x1={x(state.median)} x2={x(state.median)} y1={18} y2={62} stroke={GREEN} strokeWidth={3} />
        {state.flagged.map((v, i) => <circle key={i} cx={x(v)} cy={40} r={5} fill={RED} opacity={0.7} />)}
      </svg>
    </div>
  );
}

export function DescriptiveView({ state }: { state: DescState }) {
  const gap = state.mean - state.median;
  const noticeable = Math.abs(gap) > 0.15 * state.sd;
  return (
    <div className="space-y-3">
      <Plot xd={state.xd} yd={state.yd} xLabel="pengeluaran harian (ribu rupiah)" yLabel="frekuensi" label="Histogram data dengan garis rata-rata dan median">
        {state.bins.map((b) => (
          <rect key={b.x0} x={sx(b.x0, state.xd) + 0.5} width={Math.max(1, sx(b.x1, state.xd) - sx(b.x0, state.xd) - 1)} y={sy(b.count, state.yd)} height={sy(0, state.yd) - sy(b.count, state.yd)} fill={BLUE} opacity={0.7} />
        ))}
        <VLine x={state.mean} xd={state.xd} color={AMBER} dashed={false} />
        <VLine x={state.median} xd={state.xd} color={GREEN} />
      </Plot>
      <Legend items={[{ color: AMBER, label: `Rata-rata ${num(state.mean, 1)}` }, { color: GREEN, label: `Median ${num(state.median, 1)}`, dashed: true }]} />
      <CompactBoxPlot state={state} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Rata-rata" value={num(state.mean, 1)} accent={AMBER} />
        <Stat label="Median" value={num(state.median, 1)} accent={GREEN} />
        <Stat label="Simpangan baku" value={num(state.sd, 1)} />
        <Stat label="IQR (Q3 − Q1)" value={num(state.iqr, 1)} hint={`${num(state.q1, 1)} s.d. ${num(state.q3, 1)}`} />
        <Stat label="Minimum" value={num(state.min, 1)} />
        <Stat label="Maksimum" value={num(state.max, 1)} />
        <Stat label="Jangkauan" value={num(state.max - state.min, 1)} />
        <Stat label="Terindikasi pencilan" value={String(state.flagged.length)} hint="di luar 1,5 × IQR" />
      </div>
      <Meaning>
        {noticeable
          ? `Rata-rata ${gap > 0 ? 'lebih besar' : 'lebih kecil'} ${num(Math.abs(gap), 1)} daripada median, tanda sebaran tidak seimbang. Median (${num(state.median, 1)}) dan IQR lebih mewakili kondisi tipikal.`
          : `Rata-rata dan median berdekatan.${state.flagged.length ? ' Tetap periksa titik merah pada box plot.' : ' Rata-rata ± simpangan baku cukup menggambarkan data ini.'}`}
      </Meaning>
    </div>
  );
}

/* ---------- Distribusi normal ---------- */
export function NormalView({ state }: { state: NormalState }) {
  const markers = [
    ...(state.region !== 'below' ? [{ x: state.a, label: 'a' }] : []),
    ...(state.region !== 'above' ? [{ x: state.b, label: 'b' }] : []),
  ];
  const range = state.region === 'below' ? `di bawah ${num(state.b, 1)}` : state.region === 'above' ? `di atas ${num(state.a, 1)}` : `antara ${num(state.a, 1)} dan ${num(state.b, 1)}`;
  return (
    <div className="space-y-3">
      <div className="pg-chart"><Curve points={state.curve} xd={state.xd} yd={state.yd} shade={state.shade} markers={markers} xLabel="nilai" yLabel="kepadatan" /></div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Luas diarsir" value={pct(state.area, 2)} accent="var(--color-brand-600)" />
        <Stat label="Di luar arsiran" value={pct(1 - state.area, 2)} />
        {state.region !== 'below' && <Stat label="Skor z batas a" value={num(state.za, 2)} />}
        {state.region !== 'above' && <Stat label="Skor z batas b" value={num(state.zb, 2)} />}
      </div>
      <Meaning>Dari 1.000 nilai yang mengikuti sebaran ini, kira-kira <b>{Math.round(state.area * 1000).toLocaleString('id-ID')}</b> berada {range}.</Meaning>
    </div>
  );
}

/* ---------- Teorema Limit Pusat ---------- */
export function CltView({ state }: { state: CltState }) {
  const popBins = histogram(state.populationSample, 70, state.popXd);
  const popMax = Math.max(1, ...popBins.map((b) => b.count));
  const skew = Math.abs(state.theoreticalSkew);
  return (
    <div className="space-y-4">
      <div className="pg-chart">
        <div className="mb-1 text-sm font-semibold text-muted">1. Populasi: frekuensi 4.000 nilai individu</div>
        <Histogram bins={popBins} xd={state.popXd} yd={[0, popMax * 1.15]} color="var(--color-phase-a)" meanLine={state.popMean} xLabel="nilai individu" yLabel="" />
      </div>
      <div className="pg-chart">
        <div className="mb-1 text-sm font-semibold text-muted">2. Rata-rata dari {state.means.length.toLocaleString('id-ID')} sampel</div>
        <Histogram bins={state.bins} xd={state.xd} yd={state.yd} overlay={state.overlay} meanLine={state.popMean} xLabel="rata-rata sampel" yLabel="" />
        <Legend items={[{ color: AMBER, label: 'Kurva normal teoretis' }, { color: GREEN, label: 'Rata-rata populasi', dashed: true }]} />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Stat label="Rata-rata populasi" value={num(state.popMean, 2)} />
        <Stat label="Rata-rata dari rata-rata" value={num(state.meanOfMeans, 2)} />
        <Stat label="σ populasi" value={num(state.popSd, 2)} />
        <Stat label="SD rata-rata (hasil)" value={num(state.sdOfMeans, 2)} accent="var(--color-brand-600)" />
        <Stat label="Teoretis σ/√n" value={num(state.theoreticalSd, 2)} accent={AMBER} />
        <Stat label="Kemiringan (skewness)" value={num(state.meanSkew, 2)} hint={`populasi ${num(state.popSkew, 2)} · 0 = simetris`} />
      </div>
      <Meaning>
        Rata-rata sampel menyebar sekitar {num(state.sdOfMeans, 2)}, dibanding data individu {num(state.popSd, 2)}.{' '}
        {skew > 0.3 ? 'Kemiringannya masih terasa; naikkan n.' : 'Kemiringan teoretisnya sudah kecil. Bandingkan histogram dengan kurva oranye untuk menilai bentuknya.'}
      </Meaning>
    </div>
  );
}

/* ---------- Selang kepercayaan ---------- */
export function CiView({ state }: { state: CiState }) {
  const n = state.intervals.length;
  const yd: Domain = [0, n * 1.09];
  const captured = state.intervals.filter((i) => i.captured).length;
  const clamp = (v: number) => Math.min(state.xd[1], Math.max(state.xd[0], v));
  const clipped = state.intervals.some((i) => i.lo < state.xd[0] || i.hi > state.xd[1]);
  const off = state.longRunRate < state.expected - 0.015;
  return (
    <div className="space-y-3">
      <Plot xd={state.xd} yd={yd} xLabel="nilai estimasi" label="Selang kepercayaan dari sampel berulang" hideY>
        {state.intervals.map((iv, i) => {
          const y = sy(i + 0.5, yd);
          const color = iv.captured ? BLUE : RED;
          return (
            <g key={i}>
              <line x1={sx(clamp(iv.lo), state.xd)} x2={sx(clamp(iv.hi), state.xd)} y1={y} y2={y} stroke={color} strokeWidth={iv.captured ? 1.6 : 2.6} />
              <circle cx={sx(clamp(iv.mean), state.xd)} cy={y} r={1.7} fill={color} />
            </g>
          );
        })}
        <VLine x={state.mu} xd={state.xd} color={GREEN} label={`μ = ${state.mu}`} labelY={22} />
      </Plot>
      <Legend items={[{ color: BLUE, label: 'Memuat μ' }, { color: RED, label: 'Tidak memuat μ' }]} />
      {clipped && <p className="text-xs text-muted">Sebagian selang terpotong di tepi grafik karena sangat lebar.</p>}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Di grafik ini" value={`${captured}/${n}`} hint={`${pct(state.captureRate)} memuat μ`} accent="var(--color-brand-600)" />
        <Stat label={`Jangka panjang (${state.longRunDraws.toLocaleString('id-ID')})`} value={pct(state.longRunRate)} hint="cakupan nyata prosedur" />
        <Stat label="Tingkat yang diklaim" value={pct(state.expected)} accent={GREEN} />
        <Stat label="Rata-rata margin" value={`± ${num(state.halfWidth, 2)}`} hint={`${state.method === 't' ? 't' : 'z'} = ${num(state.critical, 3)}`} />
      </div>
      <Meaning>
        {off
          ? `Prosedur ini hanya memuat μ pada sekitar ${pct(state.longRunRate)} kejadian, di bawah klaim ${pct(state.expected)}. Memakai s dengan z membuat selang terlalu sempit, terutama saat n kecil.`
          : `Dalam jangka panjang sekitar ${pct(state.longRunRate)} selang memuat μ. Angka itu menggambarkan keandalan prosedur, bukan peluang untuk satu selang tertentu.`}
      </Meaning>
    </div>
  );
}

/* ---------- Nilai-p ---------- */
export function PValueView({ state, z, alpha, tails }: { state: PValueState; z: number; alpha: number; tails: 1 | 2 | -1 }) {
  const tailText = tails === 2 ? `sejauh |z| ≥ ${num(Math.abs(z), 2)} ke salah satu arah` : tails === 1 ? `z ≥ ${num(z, 2)}` : `z ≤ ${num(z, 2)}`;
  return (
    <div className="space-y-3">
      <div className="pg-chart">
        <Curve
          points={state.curve}
          xd={state.xd}
          yd={state.yd}
          shades={state.shades.map((s) => ({ ...s, color: state.reject ? RED : BLUE }))}
          markers={[
            ...state.critical.map((c) => ({ x: c, label: 'batas', color: YELLOW })),
          ]}
          xLabel="statistik uji z (bila H0 benar)"
          yLabel="kepadatan"
        />
      </div>
      <Legend items={[{ color: state.reject ? RED : BLUE, label: 'Arsiran = nilai-p' }, { color: YELLOW, label: `Batas penolakan: z = ${state.critical.map((c) => num(c, 2)).join(' dan ')}`, dashed: true }]} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Statistik z Anda" value={num(z, 2)} />
        <Stat label="Nilai-p" value={pText(state.p)} accent="var(--color-brand-600)" />
        <Stat label="α" value={num(alpha, 2)} />
        <Stat label="Keputusan" value={state.reject ? 'Tolak H0' : 'Gagal tolak H0'} hint={state.reject ? 'p < α' : 'p ≥ α'} accent={state.reject ? RED : undefined} />
      </div>
      <Meaning>
        Seandainya H0 benar, peluang memperoleh {tailText} adalah <b>{state.p < 0.0001 ? 'kurang dari 0,01%' : pct(state.p, 2)}</b>.{' '}
        {state.reject ? 'Data cukup bertentangan dengan H0 pada taraf yang dipilih.' : 'Bukti belum cukup untuk menolak H0; ini tidak membuktikan H0 benar.'}
      </Meaning>
    </div>
  );
}

/* ---------- Galat & kuasa uji ---------- */
function areaPath(points: { x: number; y: number }[], from: number, to: number, xd: Domain, yd: Domain): string {
  const inside = points.filter((p) => p.x >= from && p.x <= to);
  if (inside.length < 2) return '';
  return `M${sx(inside[0].x, xd)},${sy(0, yd)} ${inside.map((p) => `L${sx(p.x, xd).toFixed(1)},${sy(p.y, yd).toFixed(1)}`).join(' ')} L${sx(inside[inside.length - 1].x, xd)},${sy(0, yd)} Z`;
}

export function PowerView({ state, effect, n, alpha }: { state: PowerState; effect: number; n: number; alpha: number }) {
  const { xd, yd, h0, h1, critical } = state;
  const hi = critical[critical.length - 1];
  const lo = critical.length === 2 ? critical[0] : xd[0];
  const line = (pts: { x: number; y: number }[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x, xd).toFixed(1)},${sy(p.y, yd).toFixed(1)}`).join(' ');
  const nullTrue = effect === 0;
  return (
    <div className="space-y-3">
      <Plot xd={xd} yd={yd} xLabel="statistik uji z" yLabel="kepadatan" label="Distribusi statistik uji di bawah H0 dan H1">
        {!nullTrue && <path d={areaPath(h1, lo, hi, xd, yd)} fill={YELLOW} opacity={0.4} />}
        {!nullTrue && <path d={areaPath(h1, hi, xd[1], xd, yd)} fill={GREEN} opacity={0.35} />}
        {!nullTrue && critical.length === 2 && <path d={areaPath(h1, xd[0], lo, xd, yd)} fill={GREEN} opacity={0.35} />}
        <path d={areaPath(h0, hi, xd[1], xd, yd)} fill={RED} opacity={0.55} />
        {critical.length === 2 && <path d={areaPath(h0, xd[0], lo, xd, yd)} fill={RED} opacity={0.55} />}
        <path d={line(h0)} fill="none" stroke="var(--muted)" strokeWidth={2.4} />
        {!nullTrue && <path d={line(h1)} fill="none" stroke={BLUE} strokeWidth={2.4} />}
        {critical.map((c) => <VLine key={c} x={c} xd={xd} color="var(--ink)" label="batas" />)}
      </Plot>
      <Legend items={[
        { color: 'var(--muted)', label: 'H0 benar' },
        { color: RED, label: 'α: galat tipe I' },
        ...(nullTrue ? [] : [{ color: BLUE, label: 'Efek ada (H1)' }, { color: YELLOW, label: 'β: galat tipe II' }, { color: GREEN, label: 'Kuasa' }]),
      ]} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {nullTrue
          ? <Stat label="Peluang salah menolak" value={pct(alpha)} hint="sama dengan α" accent={RED} />
          : <Stat label="Kuasa uji (1 − β)" value={pct(state.power)} accent={GREEN} />}
        <Stat label="Galat tipe II (β)" value={nullTrue ? 'tidak berlaku' : pct(state.beta)} />
        <Stat label={`Dari ${state.studies.toLocaleString('id-ID')} penelitian tiruan`} value={pct(state.simulatedRate)} hint={`${state.rejections.toLocaleString('id-ID')} menolak H0`} />
        <Stat label="n untuk kuasa 80%" value={state.nFor80 === null ? 'tidak ada' : state.nFor80.toLocaleString('id-ID')} hint={state.nFor80 === null ? 'efek nol' : 'dengan d dan α ini'} accent="var(--color-brand-600)" />
      </div>
      <Meaning>
        {nullTrue
          ? `Efeknya nol, tetapi dalam jangka panjang ${pct(alpha)} penelitian tetap menolak H0. Itulah galat tipe I.`
          : `Jika efek sebesar d = ${num(effect, 2)} benar ada, dari 100 penelitian dengan n = ${n} sekitar ${Math.round(state.power * 100)} akan mendeteksinya. ${state.power < 0.8 ? `Untuk mencapai 80% diperlukan sekitar n = ${state.nFor80}.` : 'Kuasanya memenuhi patokan umum 80%.'}`}
      </Meaning>
    </div>
  );
}

/* ---------- Korelasi ---------- */
function strength(r: number): string {
  const a = Math.abs(r);
  const level = a < 0.2 ? 'sangat lemah' : a < 0.4 ? 'lemah' : a < 0.6 ? 'sedang' : a < 0.8 ? 'kuat' : 'sangat kuat';
  return a < 0.05 ? 'hampir tidak ada hubungan linear' : `hubungan linear ${r > 0 ? 'positif' : 'negatif'} ${level}`;
}

const GUESS_TARGETS = [-0.95, -0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 0.95];
const newRound = () => ({ target: GUESS_TARGETS[Math.floor(Math.random() * GUESS_TARGETS.length)], seed: Math.floor(Math.random() * 1e9) });

function GuessGame() {
  const [round, setRound] = useState(newRound);
  const [guess, setGuess] = useState(0);
  const [checked, setChecked] = useState(false);
  const points = useMemo(() => generateCorrelated(round.target, 45, round.seed), [round]);
  const r = corrFromPoints(points);
  const diff = Math.abs(guess - r);
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">Data berikut baru dan nilai r-nya disembunyikan. Perkirakan hanya dari polanya.</p>
      <div className="pg-chart"><Scatter points={points} xd={[0, 10]} yd={[0, 10]} xLabel="x" yLabel="y" /></div>
      <Slider label="Tebakan r Anda" value={guess} min={-1} max={1} step={0.05} onChange={(v) => { setGuess(v); setChecked(false); }} format={(v) => num(v, 2)} />
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" onClick={() => setChecked(true)}>Periksa tebakan</Button>
        <Button size="sm" variant="secondary" onClick={() => { setRound(newRound()); setGuess(0); setChecked(false); }}><Dices size={15} /> Soal baru</Button>
        <span aria-live="polite">
          {checked && (
            <Chip className={diff <= 0.1 ? 'bg-ok/10 text-ok' : diff <= 0.25 ? 'bg-warn/10 text-warn' : 'bg-bad/10 text-bad'}>
              {diff <= 0.1 ? <Check size={13} /> : <X size={13} />}
              r sebenarnya {num(r, 2)} · selisih {num(diff, 2)}
            </Chip>
          )}
        </span>
      </div>
    </div>
  );
}

export function CorrView({ points, onDrag }: { points: CorrPoint[]; onDrag: (id: string, x: number, y: number) => void }) {
  const [mode, setMode] = useState<'explore' | 'guess'>('explore');
  const r = corrFromPoints(points);
  const rs = spearman(points.map((p) => p.x), points.map((p) => p.y));
  const inference = correlationInference(r, points.length);
  const curved = Math.abs(r) < 0.2;
  return (
    <div className="space-y-3">
      <div className="pg-tabs" role="group" aria-label="Mode korelasi">
        <button type="button" aria-pressed={mode === 'explore'} onClick={() => setMode('explore')}>Eksplorasi</button>
        <button type="button" aria-pressed={mode === 'guess'} onClick={() => setMode('guess')}>Tebak nilai r</button>
      </div>
      {mode === 'guess' ? <GuessGame /> : (
        <>
          <div className="pg-chart"><Scatter points={points} xd={[0, 10]} yd={[0, 10]} onPointDrag={onDrag} xLabel="x" yLabel="y" /></div>
          <p className="text-xs text-muted">Seret titik mana pun, misalnya satu titik ke sudut, lalu perhatikan perubahan angkanya.</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Pearson r" value={num(r, 3)} accent="var(--color-brand-600)" hint={`SK 95%: ${num(inference.lo, 2)} s.d. ${num(inference.hi, 2)}`} />
            <Stat label="Spearman rₛ" value={num(rs, 3)} hint="berbasis peringkat" />
            <Stat label="r²" value={num(r * r, 3)} hint="variasi bersama secara linear" />
            <Stat label="Nilai-p (H0: ρ = 0)" value={pText(inference.p)} hint={`n = ${points.length}`} />
          </div>
          <Meaning>
            Pada data ini terlihat {strength(r)}. {curved ? 'r kecil belum berarti tidak berhubungan: periksa kemungkinan pola melengkung. ' : ''}
            Korelasi tidak membuktikan sebab-akibat. Label kekuatan hanyalah pedoman kasar yang berbeda antarbidang; nilai-p dan selang kepercayaan mengandaikan sampel acak, hubungan linear, dan tanpa pencilan berat.
          </Meaning>
        </>
      )}
    </div>
  );
}

/* ---------- Regresi ---------- */
export function RegView({ points, yd, onDrag }: { points: CorrPoint[]; yd: Domain; onDrag: (id: string, x: number, y: number) => void }) {
  const [residuals, setResiduals] = useState(true);
  const [manual, setManual] = useState(false);
  const [guessA, setGuessA] = useState(5);
  const [guessB, setGuessB] = useState(0);
  const [xNew, setXNew] = useState(5);
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const fit = fitOLS(points);
  const detail = regressionDetail(xs, ys);
  const line = manual ? { a: guessA, b: guessB } : fit;
  const guessSse = sumSquaredError(xs, ys, guessA, guessB);
  const predicted = fit.a + fit.b * xNew;
  const outside = xNew < Math.min(...xs) || xNew > Math.max(...xs);
  const errors = points.map((p) => ({ x: fit.a + fit.b * p.x, e: p.y - fit.a - fit.b * p.x }));
  const fitted = errors.map((v) => v.x);
  const pad = Math.max(0.5, (Math.max(...fitted) - Math.min(...fitted)) * 0.08);
  const rxd: Domain = [Math.floor(Math.min(...fitted) - pad), Math.ceil(Math.max(...fitted) + pad)];
  const emax = Math.max(1, Math.ceil(Math.max(...errors.map((v) => Math.abs(v.e)))));
  const ryd: Domain = [-emax, emax];
  const equation = `ŷ = ${num(fit.a, 2)} ${fit.b < 0 ? '−' : '+'} ${num(Math.abs(fit.b), 2)} x`;
  return (
    <div className="space-y-3">
      <div className="pg-tabs" role="group" aria-label="Mode garis">
        <button type="button" aria-pressed={!manual} onClick={() => setManual(false)}>Garis OLS</button>
        <button type="button" aria-pressed={manual} onClick={() => setManual(true)}>Coba garis sendiri</button>
      </div>
      <div className="pg-chart pg-chart--clip"><Scatter points={points} xd={[0, 10]} yd={yd} line={line} residuals={residuals} onPointDrag={onDrag} xLabel="x" yLabel="y" /></div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">Garis merah putus-putus = residual. Titik dapat diseret.</p>
        <Button size="sm" variant="secondary" onClick={() => setResiduals((v) => !v)}>{residuals ? 'Sembunyikan residual' : 'Tampilkan residual'}</Button>
      </div>
      {manual ? (
        <div className="space-y-3 rounded-xl border border-line p-3">
          <p className="text-sm font-semibold">Tantangan: buat jumlah kuadrat galat (JKG) sekecil mungkin.</p>
          <Slider label="Intersep tebakan (a)" value={guessA} min={-6} max={16} step={0.1} onChange={setGuessA} format={(v) => num(v, 1)} />
          <Slider label="Kemiringan tebakan (b)" value={guessB} min={-3} max={3} step={0.05} onChange={setGuessB} format={(v) => num(v, 2)} />
          <div className="grid grid-cols-2 gap-2">
            <Stat label="JKG garis Anda" value={num(guessSse, 2)} accent="var(--color-brand-600)" />
            <Stat label="JKG minimum (OLS)" value={num(detail.sse, 2)} />
          </div>
          <p className="text-sm text-muted" aria-live="polite">{guessSse <= detail.sse * 1.05 ? 'Sangat dekat dengan garis OLS!' : `JKG Anda ${num(guessSse / detail.sse, 1)} kali minimum. Ubah a dan b.`}</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Persamaan" value={equation} />
            <Stat label="Kemiringan (b)" value={num(fit.b, 3)} hint={`SK 95%: ${num(detail.slopeLo, 2)} s.d. ${num(detail.slopeHi, 2)}`} accent="var(--color-brand-600)" />
            <Stat label="R²" value={num(fit.r2, 3)} accent={AMBER} hint={`${pct(fit.r2)} variasi y terjelaskan`} />
            <Stat label="Galat baku residual" value={num(detail.residualSe, 2)} hint={`JKG = ${num(detail.sse, 2)}`} />
          </div>
          <Meaning>
            Setiap x naik 1 satuan, perkiraan rata-rata y {fit.b >= 0 ? 'naik' : 'turun'} {num(Math.abs(fit.b), 2)} satuan.{' '}
            {detail.slopeLo <= 0 && detail.slopeHi >= 0 ? 'Selang kemiringan memuat 0, jadi arah hubungannya belum dapat dipastikan.' : 'Selang kemiringan tidak memuat 0, sehingga ada bukti hubungan linear.'}
          </Meaning>
          <div className="rounded-xl border border-line p-3">
            <Slider label="Prediksi untuk x =" value={xNew} min={-5} max={15} step={0.5} onChange={setXNew} format={(v) => num(v, 1)} />
            <p className="mt-1 text-sm" aria-live="polite">ŷ = <b className="font-mono">{num(predicted, 2)}</b>{outside && <span className="text-bad"> · di luar rentang data (ekstrapolasi), jangan terlalu dipercaya.</span>}</p>
          </div>
          <div className="pg-residual">
            <div className="mb-1 text-sm font-semibold text-muted">Plot residual terhadap nilai prediksi</div>
            <Plot xd={rxd} yd={ryd} xLabel="nilai prediksi ŷ" yLabel="residual" label="Plot residual">
              <line x1={0} x2={W} y1={sy(0, ryd)} y2={sy(0, ryd)} stroke={AMBER} strokeWidth={2} />
              {errors.map((v, i) => <circle key={i} cx={sx(v.x, rxd)} cy={sy(v.e, ryd)} r={Math.min(5, H / 70)} fill={BLUE} opacity={0.8} />)}
            </Plot>
          </div>
        </>
      )}
    </div>
  );
}
