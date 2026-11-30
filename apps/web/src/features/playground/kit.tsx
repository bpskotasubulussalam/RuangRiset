import { useId, type ReactNode } from 'react';
import { Lightbulb } from 'lucide-react';
import { H, W, fmt, niceTicks, sx, sy, type Domain } from '@/components/charts';

export const num = (v: number, d = 2) => v.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
export const pct = (v: number, d = 1) => `${(v * 100).toLocaleString('id-ID', { maximumFractionDigits: d })}%`;
export const pText = (p: number) => (p < 0.0001 ? '< 0,0001' : num(p, 4));

export function Stat({ label, value, hint, accent }: { label: string; value: string; hint?: string; accent?: string }) {
  return (
    <div className="min-w-0 rounded-xl bg-surface2 px-3 py-2">
      <div className="text-xs font-medium text-muted">{label}</div>
      <div className="break-words font-mono text-base font-bold" style={accent ? { color: accent } : undefined}>{value}</div>
      {hint && <div className="text-[0.7rem] leading-snug text-muted">{hint}</div>}
    </div>
  );
}

/** Ringkasan bahasa sehari-hari yang mengikuti hasil saat ini. */
export function Meaning({ children }: { children: ReactNode }) {
  return (
    <div className="pg-meaning" aria-live="polite">
      <Lightbulb size={17} aria-hidden="true" />
      <div><strong>Artinya apa?</strong> {children}</div>
    </div>
  );
}

export function Legend({ items }: { items: { color: string; label: string; dashed?: boolean }[] }) {
  return (
    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span className="inline-block w-4" style={{ borderTop: `3px ${item.dashed ? 'dashed' : 'solid'} ${item.color}` }} />
          {item.label}
        </span>
      ))}
    </div>
  );
}

/** Bingkai grafik SVG dengan sumbu; isi dipotong pada area gambar. */
export function Plot({ xd, yd, xLabel, yLabel, label, children, hideY }: {
  xd: Domain; yd: Domain; xLabel?: string; yLabel?: string; label: string; children: ReactNode; hideY?: boolean;
}) {
  const clip = useId();
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="pg-svg w-full" role="img" aria-label={label}>
      <defs><clipPath id={clip}><rect x={sx(xd[0], xd)} y={sy(yd[1], yd) - 8} width={sx(xd[1], xd) - sx(xd[0], xd)} height={sy(yd[0], yd) - sy(yd[1], yd) + 16} /></clipPath></defs>
      {!hideY && niceTicks(yd[0], yd[1], 4).map((t) => (
        <g key={`y${t}`}>
          <line x1={sx(xd[0], xd)} x2={sx(xd[1], xd)} y1={sy(t, yd)} y2={sy(t, yd)} stroke="var(--line)" />
          <text x={sx(xd[0], xd) - 8} y={sy(t, yd) + 4} textAnchor="end" fontSize={11} fill="var(--muted)">{fmt(t)}</text>
        </g>
      ))}
      {niceTicks(xd[0], xd[1], 6).map((t) => (
        <text key={`x${t}`} x={sx(t, xd)} y={sy(yd[0], yd) + 18} textAnchor="middle" fontSize={11} fill="var(--muted)">{fmt(t)}</text>
      ))}
      <line x1={sx(xd[0], xd)} x2={sx(xd[1], xd)} y1={sy(yd[0], yd)} y2={sy(yd[0], yd)} stroke="var(--muted)" opacity={0.4} />
      <g clipPath={`url(#${clip})`}>{children}</g>
      {xLabel && <text x={(sx(xd[0], xd) + sx(xd[1], xd)) / 2} y={H - 4} textAnchor="middle" fontSize={12} fontWeight={600} fill="var(--muted)">{xLabel}</text>}
      {yLabel && <text x={4} y={11} fontSize={11} fontWeight={600} fill="var(--muted)">{yLabel}</text>}
    </svg>
  );
}

export function VLine({ x, xd, color, label, labelY = 28, dashed = true }: { x: number; xd: Domain; color: string; label?: string; labelY?: number; dashed?: boolean }) {
  return (
    <g>
      <line x1={sx(x, xd)} x2={sx(x, xd)} y1={16} y2={H - 40} stroke={color} strokeWidth={2.2} strokeDasharray={dashed ? '6 4' : undefined} />
      {label && <text x={sx(x, xd)} y={labelY} textAnchor="middle" fontSize={11} fontWeight={700} fill={color} stroke="var(--surface)" strokeWidth={3} paintOrder="stroke">{label}</text>}
    </g>
  );
}
