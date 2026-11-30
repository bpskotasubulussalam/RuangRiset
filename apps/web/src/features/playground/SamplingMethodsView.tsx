import {
  SAMPLING_METHODS,
  SAMPLING_POPULATION_SIZE,
  type SamplingMethodId,
  type SamplingMethodsState,
  type SamplingSummary,
} from '@risetku/sim';
import { Meaning } from './kit';

const METHOD_INFO: Record<SamplingMethodId, { title: string; description: string; procedure: string; formula: string; caution: string }> = {
  srs: {
    title: 'Simple Random Sampling (acak sederhana)',
    description: 'Setiap unit dalam kerangka sampel mempunyai peluang terpilih yang sama. Unit dipilih tanpa pengembalian sehingga satu unit tidak muncul dua kali dalam satu sampel.',
    procedure: 'Acak n unit dari seluruh 240 unit populasi.',
    formula: 'μ̂ = x̄ = Σ yᵢ / n',
    caution: 'Membutuhkan kerangka sampel lengkap. Pada satu realisasi, wilayah atau kelompok kecil bisa saja kurang terwakili secara kebetulan.',
  },
  systematic: {
    title: 'Systematic Sampling (acak sistematis)',
    description: 'Pilih satu titik awal secara acak, lalu ambil unit setiap interval k = N/n dari kerangka yang sudah diurutkan.',
    procedure: 'Titik awal acak r di antara 0 dan k, lalu r, r + k, r + 2k, dan seterusnya. Bila k pecahan, setiap posisi dibulatkan ke bawah.',
    formula: 'k = N / n',
    caution: 'Periksa pola urutan kerangka sampel. Periodisitas yang berimpit dengan interval dapat membuat sampel tidak representatif.',
  },
  stratified: {
    title: 'Stratified Sampling (acak berstrata)',
    description: 'Bagi populasi ke dalam strata yang saling lepas, kemudian lakukan pemilihan acak di setiap strata. Simulasi ini menggunakan alokasi proporsional dengan pembulatan metode sisa terbesar.',
    procedure: 'Ambil sampel dari keenam wilayah; banyaknya sampel mengikuti ukuran setiap wilayah.',
    formula: 'μ̂ₛₜ = Σ Wₕ x̄ₕ, dengan Wₕ = Nₕ / N',
    caution: 'Strata harus dibentuk dengan jelas dan tidak tumpang tindih. Alokasi proporsional bukan selalu alokasi paling efisien ketika biaya atau variasi antarstrata berbeda.',
  },
  cluster: {
    title: 'Cluster Sampling (sampling klaster)',
    description: 'Pilih sejumlah klaster secara acak, lalu amati seluruh unit di dalam klaster terpilih. Ini adalah one-stage cluster sampling. Anggota dalam satu klaster pada data contoh dibuat relatif mirip, sehingga korelasi intraklaster dapat memperbesar variasi estimasi.',
    procedure: 'Pilih 1–6 klaster secara acak; setiap klaster berisi 20 unit dan seluruh anggotanya masuk sampel.',
    formula: 'μ̂ = rerata seluruh unit pada klaster terpilih',
    caution: 'Contoh ini sengaja memakai klaster berukuran sama agar ukuran sampel setara. Cluster sampling dapat menekan biaya lapangan, tetapi kemiripan anggota dalam klaster dapat menurunkan presisi. Ukuran klaster yang berbeda memerlukan penyesuaian peluang dan estimator.',
  },
};

const fmt = (value: number, digits = 2) => value.toLocaleString('id-ID', {
  minimumFractionDigits: digits,
  maximumFractionDigits: digits,
});

function Metric({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="rounded-xl bg-surface2 px-3 py-2.5">
      <div className="text-xs font-semibold text-muted">{label}</div>
      <div className="mt-0.5 font-mono text-lg font-bold text-ink">{value}</div>
      {detail && <div className="mt-0.5 text-xs text-muted">{detail}</div>}
    </div>
  );
}

function PopulationMap({ state }: { state: SamplingMethodsState }) {
  const selected = new Set(state.sampleIndexes);
  const selectedClusters = new Set(state.selectedClusters);
  const xStart = 132;
  const xStep = 14.4;
  const yStart = 31;
  const rowStep = 29;

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-sm font-bold">Peta unit populasi</h3>
          <p className="text-xs text-muted">Setiap titik adalah satu unit; titik jingga masuk ke sampel yang ditampilkan.</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-brand-500" /> Terpilih</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border border-line bg-surface2" /> Tidak terpilih</span>
        </div>
      </div>
      <svg viewBox="0 0 760 205" className="w-full" role="img" aria-label="Peta 240 unit populasi, dikelompokkan ke dalam enam wilayah dan dua klaster per wilayah">
        {Array.from({ length: 6 }, (_, stratum) => {
          const y = yStart + stratum * rowStep;
          return (
            <g key={stratum}>
              <text x="8" y={y + 4} fontSize="11" fill="var(--muted)" fontWeight="600">Wilayah {stratum + 1}</text>
              {[0, 1].map((clusterInStratum) => {
                const clusterId = stratum * 2 + clusterInStratum;
                const x = xStart + clusterInStratum * 20 * xStep - 7;
                const clusterSelected = state.method === 'cluster' && selectedClusters.has(clusterId);
                return (
                  <rect
                    key={clusterId}
                    x={x}
                    y={y - 10}
                    width={20 * xStep + 1}
                    height="20"
                    rx="6"
                    fill={clusterSelected ? 'var(--color-brand-50)' : 'transparent'}
                    stroke={clusterSelected ? 'var(--color-brand-500)' : 'var(--line)'}
                    strokeWidth={clusterSelected ? 1.5 : 0.8}
                    strokeDasharray={state.method === 'cluster' ? undefined : '3 4'}
                  />
                );
              })}
              {Array.from({ length: 40 }, (_, member) => {
                const index = stratum * 40 + member;
                const isSelected = selected.has(index);
                return (
                  <circle
                    key={index}
                    cx={xStart + member * xStep}
                    cy={y}
                    r={isSelected ? 4.6 : 3.2}
                    fill={isSelected ? 'var(--color-brand-500)' : 'var(--surface-2)'}
                    stroke={isSelected ? 'var(--color-brand-700)' : 'var(--line)'}
                    strokeWidth={isSelected ? 1 : 0.7}
                  >
                    <title>{state.population[index].id}: {fmt(state.population[index].value, 1)}</title>
                  </circle>
                );
              })}
              <text x="728" y={y + 4} textAnchor="end" fontSize="10" fill="var(--muted)">{state.sampleStratumCounts[stratum]} / 40</text>
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>Setiap wilayah terdiri atas 40 unit; setiap kotak putus-putus mewakili klaster berisi 20 unit.</span>
        <span className="font-semibold text-ink">{state.sample.length} unit terpilih</span>
      </div>
    </div>
  );
}

function SamplingDistributionChart({ state }: { state: SamplingMethodsState }) {
  const summaries = state.summaries;
  const values = summaries.flatMap((item) => [item.min, item.max]);
  values.push(state.populationMean, state.sampleEstimate);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const padding = Math.max((rawMax - rawMin) * 0.1, 2);
  const domain: [number, number] = [rawMin - padding, rawMax + padding];
  const left = 152;
  const right = 22;
  const top = 27;
  const bottom = 30;
  const width = 790;
  const height = 254;
  const plotWidth = width - left - right;
  const x = (value: number) => left + ((value - domain[0]) / (domain[1] - domain[0])) * plotWidth;
  const yPositions = [54, 103, 152, 201];
  const ticks = Array.from({ length: 5 }, (_, index) => domain[0] + ((domain[1] - domain[0]) * index) / 4);
  const selectedMethod = state.method;

  return (
    <div>
      <div className="mb-1 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-sm font-bold">Sebaran estimasi rerata dari pengulangan</h3>
          <p className="text-xs text-muted">Ringkasan rentang, kuartil, dan median dari {state.repetitions} kali pengambilan sampel per metode.</p>
        </div>
        <span className="text-xs font-semibold text-muted">Garis putus-putus = μ populasi</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label="Perbandingan distribusi estimasi rerata untuk empat metode sampling">
        {ticks.map((tick, index) => (
          <g key={index}>
            <line x1={x(tick)} x2={x(tick)} y1={top} y2={height - bottom} stroke="var(--line)" strokeWidth="1" />
            <text x={x(tick)} y={height - 9} textAnchor="middle" fontSize="10" fill="var(--muted)">{fmt(tick, 1)}</text>
          </g>
        ))}
        <line x1={x(state.populationMean)} x2={x(state.populationMean)} y1={top - 6} y2={height - bottom} stroke="var(--color-teal-600)" strokeWidth="2" strokeDasharray="5 4" />
        <text x={x(state.populationMean)} y="12" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--color-teal-700)">μ populasi</text>
        {summaries.map((summary, index) => {
          const y = yPositions[index];
          const active = summary.method === selectedMethod;
          const boxColor = active ? 'var(--color-brand-500)' : 'var(--color-phase-a)';
          return (
            <g key={summary.method}>
              {active && <rect x="2" y={y - 19} width={width - 4} height="38" rx="8" fill="var(--surface-2)" />}
              <text x="8" y={y + 4} fontSize="11" fontWeight={active ? 700 : 500} fill="var(--ink)">{SAMPLING_METHODS.find((item) => item.id === summary.method)?.label}</text>
              <line x1={x(summary.min)} x2={x(summary.max)} y1={y} y2={y} stroke="var(--muted)" strokeWidth="1.5" opacity="0.7" />
              <line x1={x(summary.min)} x2={x(summary.min)} y1={y - 5} y2={y + 5} stroke="var(--muted)" />
              <line x1={x(summary.max)} x2={x(summary.max)} y1={y - 5} y2={y + 5} stroke="var(--muted)" />
              <rect x={x(summary.q1)} y={y - 9} width={Math.max(2, x(summary.q3) - x(summary.q1))} height="18" rx="3" fill={boxColor} fillOpacity={active ? 0.8 : 0.52} stroke={boxColor} strokeWidth="1" />
              <line x1={x(summary.median)} x2={x(summary.median)} y1={y - 10} y2={y + 10} stroke="var(--ink)" strokeWidth="2" />
              {active && <circle cx={x(state.sampleEstimate)} cy={y} r="5.5" fill="var(--color-bad)" stroke="var(--surface)" strokeWidth="1.5"><title>Estimasi sampel yang ditampilkan: {fmt(state.sampleEstimate)}</title></circle>}
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.7rem] text-muted">
        <span>Garis tipis: min–maks</span>
        <span>Kotak: Q1–Q3</span>
        <span>Garis di kotak: median</span>
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-bad" /> Estimasi sampel terpilih</span>
      </div>
    </div>
  );
}

function designEffect(state: SamplingMethodsState, summary: SamplingSummary): number {
  const srs = state.summaries.find((item) => item.method === 'srs');
  return srs && srs.empiricalSe > 0 ? (summary.empiricalSe / srs.empiricalSe) ** 2 : 1;
}

function SummaryTable({ state }: { state: SamplingMethodsState }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[620px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
            <th className="px-3 py-2 font-semibold">Metode</th>
            <th className="px-3 py-2 text-right font-semibold">Bias empiris</th>
            <th className="px-3 py-2 text-right font-semibold">Galat baku empiris</th>
            <th className="px-3 py-2 text-right font-semibold">RMSE</th>
            <th className="px-3 py-2 text-right font-semibold">Efek desain</th>
          </tr>
        </thead>
        <tbody>
          {state.summaries.map((summary) => {
            const active = summary.method === state.method;
            return (
              <tr key={summary.method} className={`border-b border-line/70 ${active ? 'bg-surface2 font-semibold' : ''}`}>
                <td className="px-3 py-2.5">{SAMPLING_METHODS.find((item) => item.id === summary.method)?.label}</td>
                <td className="px-3 py-2.5 text-right font-mono">{fmt(summary.bias, 3)}</td>
                <td className="px-3 py-2.5 text-right font-mono">{fmt(summary.empiricalSe, 3)}</td>
                <td className="px-3 py-2.5 text-right font-mono">{fmt(summary.rmse, 3)}</td>
                <td className="px-3 py-2.5 text-right font-mono">{fmt(designEffect(state, summary), 2)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function SamplingMethodsView({ state }: { state: SamplingMethodsState }) {
  const info = METHOD_INFO[state.method];
  const selectedSummary: SamplingSummary | undefined = state.summaries.find((summary) => summary.method === state.method);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
        <Metric label="Ukuran populasi" value={String(SAMPLING_POPULATION_SIZE)} detail="6 wilayah · 12 klaster" />
        <Metric label="Mean populasi (μ)" value={fmt(state.populationMean)} detail={`Simpangan baku ${fmt(state.populationSd)}`} />
        <Metric label="Estimasi sampel (μ̂)" value={fmt(state.sampleEstimate)} detail={info.title} />
        <Metric label="Fraksi sampel" value={`${fmt((state.n / SAMPLING_POPULATION_SIZE) * 100, 1)}%`} detail={`n = ${state.n} dari 240 unit`} />
      </div>

      <section className="rounded-xl border border-line p-3 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[0.68rem] font-bold uppercase tracking-wide text-brand-600">Metode yang sedang diamati</div>
            <h3 className="font-display text-base font-bold">{info.title}</h3>
          </div>
          <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">{state.sample.length} unit terpilih</span>
        </div>
        <p className="text-sm text-muted">{info.description}</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg bg-surface2 p-3">
            <div className="text-xs font-semibold uppercase tracking-wide text-muted">Prosedur pemilihan</div>
            <p className="mt-1 text-sm text-ink">{info.procedure}</p>
          </div>
          <div className="rounded-lg bg-surface2 p-3">
            <div className="text-xs font-semibold uppercase tracking-wide text-muted">Rumus / aturan inti</div>
            <p className="mt-1 font-mono text-sm font-semibold text-ink">{info.formula}</p>
          </div>
        </div>
        <div className="mt-3 rounded-lg border border-warn/30 bg-warn/5 px-3 py-2.5 text-sm">
          <span className="font-semibold text-ink">Hal yang perlu diperiksa: </span><span className="text-muted">{info.caution}</span>
        </div>
      </section>

      <section className="rounded-xl border border-line p-3 sm:p-4">
        <PopulationMap state={state} />
      </section>

      <section className="rounded-xl border border-line p-3 sm:p-4">
        <SamplingDistributionChart state={state} />
      </section>

      <section className="rounded-xl border border-line p-3 sm:p-4">
        <div className="mb-2">
          <h3 className="font-display text-sm font-bold">Ukuran kinerja estimator</h3>
          <p className="text-xs text-muted">Semua angka dihitung dari {state.repetitions} pengulangan untuk setiap metode pada populasi dan ukuran sampel yang sama.</p>
        </div>
        <SummaryTable state={state} />
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <div className="rounded-lg bg-surface2 p-3 text-xs text-muted"><strong className="text-ink">Bias</strong><br />Rerata estimasi simulasi dikurangi mean populasi. Nilai dekat nol menunjukkan estimator tidak banyak menyimpang secara sistematis.</div>
          <div className="rounded-lg bg-surface2 p-3 text-xs text-muted"><strong className="text-ink">Galat baku empiris</strong><br />Simpangan baku distribusi estimasi dari pengulangan. Makin kecil berarti estimasi lebih stabil pada skenario ini.</div>
          <div className="rounded-lg bg-surface2 p-3 text-xs text-muted"><strong className="text-ink">RMSE</strong><br />Akar rerata kuadrat selisih estimasi terhadap μ populasi; merangkum variasi sekaligus bias.</div>
        </div>
        <Meaning>
          Pada populasi ini, sebaran estimasi paling sempit dihasilkan metode <b>{SAMPLING_METHODS.find((item) => item.id === [...state.summaries].sort((a, b) => a.rmse - b.rmse)[0].method)?.label.toLowerCase()}</b>.
          {' '}Efek desain di bawah 1 berarti lebih presisi daripada acak sederhana pada n yang sama; di atas 1 berarti sebaliknya.
          {' '}Sampling sistematis tampil sangat baik di sini karena kerangka sampelnya terurut menurut wilayah dan klaster, sehingga pengambilan berselang meratakan sampel. Pada urutan acak keunggulan itu hilang.
          {state.n === SAMPLING_POPULATION_SIZE / 2 && state.method === 'systematic' ? ' Dengan interval 2, hanya ada dua kemungkinan sampel sistematis.' : ''}
        </Meaning>
        {selectedSummary && (
          <p className="mt-3 text-sm text-muted">
            Untuk metode terpilih, galat baku empiris = <strong className="text-ink">{fmt(selectedSummary.empiricalSe)}</strong> dan RMSE = <strong className="text-ink">{fmt(selectedSummary.rmse)}</strong>. Hasil dapat berubah ketika seed diacak ulang.
          </p>
        )}
      </section>

      <div className="rounded-xl bg-surface2 px-3 py-3 text-xs leading-relaxed text-muted">
        <strong className="text-ink">Catatan interpretasi.</strong> Populasi di laboratorium ini adalah data sintetis untuk pembelajaran: enam strata berukuran sama, dua klaster per strata, dan 20 unit per klaster. Perbandingan menunjukkan kinerja relatif pada struktur populasi ini saja—bukan peringkat universal metode sampling. Bias empiris juga mengandung galat Monte Carlo karena jumlah pengulangan terbatas.
      </div>
    </div>
  );
}
