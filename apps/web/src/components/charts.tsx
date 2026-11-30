import { useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { motion } from 'framer-motion';

export const W = 600;
export const H = 340;
const M = { l: 48, r: 16, t: 16, b: 40 };

export type Domain = [number, number];

export function sx(x: number, d: Domain): number {
  return M.l + ((x - d[0]) / (d[1] - d[0])) * (W - M.l - M.r);
}
export function sy(y: number, d: Domain): number {
  return H - M.b - ((y - d[0]) / (d[1] - d[0])) * (H - M.t - M.b);
}
export function invX(px: number, d: Domain): number {
  return d[0] + ((px - M.l) / (W - M.l - M.r)) * (d[1] - d[0]);
}
export function invY(py: number, d: Domain): number {
  return d[0] + ((H - M.b - py) / (H - M.t - M.b)) * (d[1] - d[0]);
}

export function niceTicks(min: number, max: number, count = 5): number[] {
  const span = max - min;
  if (span <= 0) return [min];
  const raw = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = (norm >= 5 ? 5 : norm >= 2 ? 2 : 1) * mag;
  const start = Math.ceil(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + 1e-9; v += step) ticks.push(Number(v.toFixed(10)));
  return ticks;
}

export function fmt(v: number): string {
  if (Math.abs(v) >= 1000) return v.toLocaleString('id-ID', { maximumFractionDigits: 0 });
  if (Number.isInteger(v)) return String(v);
  return v.toLocaleString('id-ID', { maximumFractionDigits: 2 });
}

function Axes({ xd, yd, xLabel, yLabel }: { xd: Domain; yd: Domain; xLabel?: string; yLabel?: string }) {
  return (
    <g>
      {niceTicks(yd[0], yd[1], 4).map((t) => (
        <g key={`y${t}`}>
          <line x1={M.l} x2={W - M.r} y1={sy(t, yd)} y2={sy(t, yd)} stroke="var(--line)" strokeWidth={1} />
          <text x={M.l - 8} y={sy(t, yd) + 4} textAnchor="end" fontSize={11} fill="var(--muted)">{fmt(t)}</text>
        </g>
      ))}
      {niceTicks(xd[0], xd[1], 6).map((t) => (
        <text key={`x${t}`} x={sx(t, xd)} y={H - M.b + 18} textAnchor="middle" fontSize={11} fill="var(--muted)">{fmt(t)}</text>
      ))}
      <line x1={M.l} x2={W - M.r} y1={H - M.b} y2={H - M.b} stroke="var(--muted)" strokeWidth={1} opacity={0.4} />
      {xLabel && <text x={(M.l + W - M.r) / 2} y={H - 4} textAnchor="middle" fontSize={12} fill="var(--muted)" fontWeight={600}>{xLabel}</text>}
      {yLabel && <text x={12} y={M.t + 4} fontSize={12} fill="var(--muted)" fontWeight={600}>{yLabel}</text>}
    </g>
  );
}

export interface Bin { x0: number; x1: number; count: number }

export function Histogram({
  bins,
  xd,
  yd,
  color = 'var(--color-brand-500)',
  overlay,
  meanLine,
  xLabel,
  yLabel = 'frekuensi',
}: {
  bins: Bin[];
  xd: Domain;
  yd: Domain;
  color?: string;
  overlay?: { x: number; y: number }[];
  meanLine?: number;
  xLabel?: string;
  yLabel?: string;
}) {
  const base = H - M.b;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Histogram">
      <Axes xd={xd} yd={yd} xLabel={xLabel} yLabel={yLabel} />
      {bins.map((b, i) => {
        const x = sx(b.x0, xd) + 1;
        const w = Math.max(1, sx(b.x1, xd) - sx(b.x0, xd) - 2);
        const y = sy(b.count, yd);
        return (
          <motion.rect
            key={i}
            x={x}
            width={w}
            rx={2}
            fill={color}
            opacity={0.85}
            initial={false}
            animate={{ y, height: Math.max(0, base - y) }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          />
        );
      })}
      {overlay && overlay.length > 1 && (
        <motion.path
          initial={false}
          animate={{ d: overlay.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.x, xd).toFixed(1)},${sy(p.y, yd).toFixed(1)}`).join(' ') }}
          transition={{ duration: 0.3 }}
          fill="none"
          stroke="var(--color-phase-b)"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      )}
      {meanLine !== undefined && (
        <line x1={sx(meanLine, xd)} x2={sx(meanLine, xd)} y1={M.t} y2={base} stroke="var(--color-phase-c)" strokeWidth={2} strokeDasharray="5 4" />
      )}
    </svg>
  );
}

export interface Pt { id?: string; x: number; y: number }

export function Scatter({
  points,
  xd,
  yd,
  color = 'var(--color-brand-500)',
  line,
  residuals,
  onPointDrag,
  xLabel,
  yLabel,
  highlight,
}: {
  points: Pt[];
  xd: Domain;
  yd: Domain;
  color?: string;
  line?: { a: number; b: number };
  residuals?: boolean;
  onPointDrag?: (id: string, x: number, y: number) => void;
  xLabel?: string;
  yLabel?: string;
  highlight?: string | null;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragId, setDragId] = useState<string | null>(null);

  const toDomain = (e: RPointerEvent<SVGSVGElement>) => {
    const rect = svgRef.current!.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const py = ((e.clientY - rect.top) / rect.height) * H;
    return { x: invX(px, xd), y: invY(py, yd) };
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      className="w-full touch-none"
      role="img"
      aria-label="Scatter plot"
      onPointerMove={(e) => {
        if (dragId && onPointDrag) {
          const p = toDomain(e);
          onPointDrag(dragId, Math.min(xd[1], Math.max(xd[0], p.x)), Math.min(yd[1], Math.max(yd[0], p.y)));
        }
      }}
      onPointerUp={() => setDragId(null)}
      onPointerLeave={() => setDragId(null)}
    >
      <Axes xd={xd} yd={yd} xLabel={xLabel} yLabel={yLabel} />
      {line && (
        <motion.line
          initial={false}
          animate={{
            x1: sx(xd[0], xd),
            y1: sy(line.a + line.b * xd[0], yd),
            x2: sx(xd[1], xd),
            y2: sy(line.a + line.b * xd[1], yd),
          }}
          transition={{ duration: 0.15 }}
          stroke="var(--color-phase-b)"
          strokeWidth={3}
          strokeLinecap="round"
        />
      )}
      {residuals && line && points.map((p, i) => (
        <line key={`r${i}`} x1={sx(p.x, xd)} y1={sy(p.y, yd)} x2={sx(p.x, xd)} y2={sy(line.a + line.b * p.x, yd)} stroke="var(--color-bad)" strokeWidth={1.5} opacity={0.5} strokeDasharray="3 3" />
      ))}
      {points.map((p, i) => {
        const id = p.id ?? String(i);
        const active = dragId === id || highlight === id;
        return (
          <motion.circle
            key={id}
            initial={false}
            animate={{ cx: sx(p.x, xd), cy: sy(p.y, yd) }}
            transition={{ duration: onPointDrag ? 0 : 0.25 }}
            r={active ? 9 : 6.5}
            fill={active ? 'var(--color-phase-b)' : color}
            stroke="var(--surface)"
            strokeWidth={2}
            opacity={0.9}
            style={{ cursor: onPointDrag ? 'grab' : 'default' }}
            onPointerDown={(e) => {
              if (!onPointDrag) return;
              e.preventDefault();
              (e.target as Element).setPointerCapture?.(e.pointerId);
              setDragId(id);
            }}
          />
        );
      })}
    </svg>
  );
}

export function Curve({
  points,
  xd,
  yd,
  color = 'var(--color-brand-500)',
  area,
  shade,
  shades,
  markers,
  xLabel,
  yLabel,
}: {
  points: { x: number; y: number }[];
  xd: Domain;
  yd: Domain;
  color?: string;
  area?: boolean;
  shade?: { from: number; to: number; color?: string };
  shades?: { from: number; to: number; color?: string }[];
  markers?: { x: number; label: string; color?: string }[];
  xLabel?: string;
  yLabel?: string;
}) {
  const base = H - M.b;
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.x, xd).toFixed(1)},${sy(p.y, yd).toFixed(1)}`).join(' ');
  const regions = shades ?? (shade ? [shade] : []);
  const shadePaths = regions
    .map((s) => {
      const pts = points.filter((p) => p.x >= s.from && p.x <= s.to);
      if (pts.length < 2) return null;
      const d =
        `M${sx(pts[0].x, xd).toFixed(1)},${base} ` +
        pts.map((p) => `L${sx(p.x, xd).toFixed(1)},${sy(p.y, yd).toFixed(1)}`).join(' ') +
        ` L${sx(pts[pts.length - 1].x, xd).toFixed(1)},${base} Z`;
      return { d, color: s.color ?? 'var(--color-brand-500)' };
    })
    .filter((s): s is { d: string; color: string } => s !== null);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Kurva">
      <Axes xd={xd} yd={yd} xLabel={xLabel} yLabel={yLabel} />
      {area && <path d={`${path} L${sx(points[points.length - 1]?.x ?? 0, xd)},${base} L${sx(points[0]?.x ?? 0, xd)},${base} Z`} fill={color} opacity={0.08} />}
      {shadePaths.map((s, i) => (
        <motion.path key={i} initial={false} animate={{ d: s.d }} transition={{ duration: 0.2 }} fill={s.color} opacity={0.35} />
      ))}
      <motion.path initial={false} animate={{ d: path }} transition={{ duration: 0.25 }} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" />
      {markers?.map((m, i) => (
        <g key={i}>
          <line x1={sx(m.x, xd)} x2={sx(m.x, xd)} y1={M.t} y2={base} stroke={m.color ?? 'var(--color-phase-c)'} strokeWidth={2} strokeDasharray="5 4" />
          <text x={sx(m.x, xd)} y={M.t + 12} textAnchor="middle" fontSize={11} fontWeight={700} fill={m.color ?? 'var(--color-phase-c)'}>{m.label}</text>
        </g>
      ))}
    </svg>
  );
}

export function BoxPlot({
  stats,
  xd,
  color = 'var(--color-brand-500)',
  label,
}: {
  stats: { min: number; q1: number; median: number; q3: number; max: number; outliers?: number[]; whiskerLo?: number; whiskerHi?: number };
  xd: Domain;
  color?: string;
  label?: string;
}) {
  const cy = H / 2;
  const bh = 70;
  const wLo = stats.whiskerLo ?? stats.min;
  const wHi = stats.whiskerHi ?? stats.max;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Box plot">
      {niceTicks(xd[0], xd[1], 6).map((t) => (
        <g key={t}>
          <line x1={sx(t, xd)} x2={sx(t, xd)} y1={M.t} y2={H - M.b} stroke="var(--line)" />
          <text x={sx(t, xd)} y={H - M.b + 18} textAnchor="middle" fontSize={11} fill="var(--muted)">{fmt(t)}</text>
        </g>
      ))}
      <line x1={sx(wLo, xd)} x2={sx(stats.q1, xd)} y1={cy} y2={cy} stroke={color} strokeWidth={2} />
      <line x1={sx(stats.q3, xd)} x2={sx(wHi, xd)} y1={cy} y2={cy} stroke={color} strokeWidth={2} />
      <line x1={sx(wLo, xd)} x2={sx(wLo, xd)} y1={cy - 18} y2={cy + 18} stroke={color} strokeWidth={2} />
      <line x1={sx(wHi, xd)} x2={sx(wHi, xd)} y1={cy - 18} y2={cy + 18} stroke={color} strokeWidth={2} />
      <motion.rect
        initial={false}
        animate={{ x: sx(stats.q1, xd), width: Math.max(2, sx(stats.q3, xd) - sx(stats.q1, xd)) }}
        y={cy - bh / 2}
        height={bh}
        rx={8}
        fill={color}
        opacity={0.25}
        stroke={color}
        strokeWidth={2}
      />
      <line x1={sx(stats.median, xd)} x2={sx(stats.median, xd)} y1={cy - bh / 2} y2={cy + bh / 2} stroke={color} strokeWidth={3.5} />
      {stats.outliers?.map((o, i) => (
        <circle key={i} cx={sx(o, xd)} cy={cy} r={5} fill="var(--color-bad)" opacity={0.7} />
      ))}
      {label && <text x={M.l} y={M.t + 6} fontSize={12} fontWeight={600} fill="var(--muted)">{label}</text>}
    </svg>
  );
}