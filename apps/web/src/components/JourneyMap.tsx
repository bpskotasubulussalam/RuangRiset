import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { PHASES, currentStageId, skippableStageIds, stages, stageProgress } from '@/content';
import { useStore } from '@/lib/store';

const POS = [
  { x: 150, y: 100 }, { x: 450, y: 100 }, { x: 750, y: 100 },
  { x: 750, y: 245 }, { x: 450, y: 245 }, { x: 150, y: 245 },
  { x: 150, y: 390 }, { x: 450, y: 390 }, { x: 750, y: 390 },
];

const PHASE_COLOR: Record<string, string> = { A: '#16337a', B: '#ee7621', C: '#12b76a' };

function segmentPath(from: (typeof POS)[number], to: (typeof POS)[number]) {
  if (from.y === to.y) return `M${from.x},${from.y} L${to.x},${to.y}`;
  const midY = (from.y + to.y) / 2;
  return `M${from.x},${from.y} C${from.x},${midY} ${to.x},${midY} ${to.x},${to.y}`;
}

export function JourneyMap({ compact }: { compact?: boolean }) {
  const progress = useStore((s) => s.progress);
  const toast = useStore((s) => s.toast);
  const navigate = useNavigate();
  const recommendedStart = useStore((s) => s.profile.diagnostic?.recommendedStart);
  const currentId = currentStageId(progress, recommendedStart);
  const skippable = skippableStageIds(recommendedStart);

  return (
    <div className="w-full pb-1">
      <div className="grid gap-3 md:hidden">
        {(['A', 'B', 'C'] as const).map((phase) => {
          const phaseStages = stages.filter((stage) => stage.phase === phase);
          const phaseDone = phaseStages.filter((stage) => stageProgress(stage.id, progress) >= 1).length;
          return (
            <section key={phase} className="rounded-xl border border-line p-3" style={{ borderLeftWidth: 4, borderLeftColor: PHASES[phase].color }}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold">Fase {phase} · {PHASES[phase].name}</h3>
                <span className="text-[0.65rem] text-muted">{phaseDone}/{phaseStages.length} tuntas</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {phaseStages.map((stage) => {
                  const pct = stageProgress(stage.id, progress);
                  const done = pct >= 1;
                  const active = stage.id === currentId && !done;
                  return (
                    <button key={stage.id} type="button" onClick={() => navigate(`/tahap/${stage.id}`)} className={`min-h-[76px] rounded-xl border p-3 text-left transition ${active ? 'border-brand-500 bg-brand-50/70 ring-1 ring-brand-500/20 dark:bg-brand-900/20' : done ? 'border-ok/30 bg-ok/5' : 'border-line bg-surface2/50 hover:border-brand-300'}`}>
                      <span className="flex items-center justify-between gap-2 text-[0.62rem] font-bold text-muted"><span>Tahap {stage.order}</span>{done ? '✓ Selesai' : `${Math.round(pct * 100)}%`}</span>
                      <span className="mt-1 block text-xs font-bold leading-snug">{stage.short}</span>
                      <span className="mt-1 block text-[0.62rem] text-muted">{active ? 'Sedang dikerjakan' : done ? 'Buka kembali' : 'Mulai tahap'}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      <svg viewBox="0 0 900 480" className="hidden w-full md:block" role="group" aria-label="Peta perjalanan sembilan tahap penelitian">
        <rect x="28" y="22" width="844" height="126" rx="20" fill={PHASE_COLOR.A} opacity="0.055" />
        <rect x="28" y="167" width="844" height="126" rx="20" fill={PHASE_COLOR.B} opacity="0.055" />
        <rect x="28" y="312" width="844" height="145" rx="20" fill={PHASE_COLOR.C} opacity="0.055" />

        <text x="48" y="48" fill={PHASE_COLOR.A} fontSize="12" fontWeight="800" letterSpacing="1.4">FASE A · FONDASI PENELITIAN</text>
        <text x="48" y="193" fill={PHASE_COLOR.B} fontSize="12" fontWeight="800" letterSpacing="1.4">FASE B · PERANCANGAN PENELITIAN</text>
        <text x="48" y="338" fill={PHASE_COLOR.C} fontSize="12" fontWeight="800" letterSpacing="1.4">FASE C · ANALISIS & PENULISAN</text>

        {POS.slice(1).map((point, index) => (
          <path key={`base-${index}`} d={segmentPath(POS[index], point)} fill="none" stroke="var(--line)" strokeWidth="9" strokeLinecap="round" opacity="0.8" />
        ))}
        {POS.slice(1).map((point, index) => {
          const previousDone = stageProgress(stages[index].id, progress) >= 1;
          return (
            <motion.path
              key={`complete-${index}`}
              d={segmentPath(POS[index], point)}
              fill="none"
              stroke={PHASE_COLOR[stages[index].phase]}
              strokeWidth="9"
              strokeLinecap="round"
              initial={false}
              animate={{ opacity: previousDone ? 0.92 : 0 }}
              transition={{ duration: 0.35, delay: index * 0.025 }}
            />
          );
        })}

        {stages.map((stage, index) => {
          const point = POS[index];
          const pct = stageProgress(stage.id, progress);
          const done = pct >= 1;
          const active = stage.id === currentId && !done;
          const color = PHASE_COLOR[stage.phase];
          return (
            <g
              key={stage.id}
              className="cursor-pointer outline-none"
              onClick={() => {
                const unfinishedBefore = stages.slice(0, index).some((item) => stageProgress(item.id, progress) < 1 && !skippable.includes(item.id));
                if (unfinishedBefore) toast('Semua tahap tetap dapat dibuka. Mengikuti urutan membantu menjaga hubungan antarartefak penelitian.', 'info');
                navigate(`/tahap/${stage.id}`);
              }}
              role="button"
              aria-label={`Buka Tahap ${stage.order}: ${stage.title}. ${done ? 'Selesai' : `${Math.round(pct * 100)} persen selesai`}`}
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  navigate(`/tahap/${stage.id}`);
                }
              }}
            >
              {active && (
                <motion.circle
                  cx={point.x}
                  cy={point.y}
                  fill="none"
                  stroke={color}
                  strokeWidth="3"
                  initial={{ r: 32, opacity: 0.7 }}
                  animate={{ r: [32, 41, 32], opacity: [0.7, 0.12, 0.7] }}
                  transition={{ duration: 2.3, repeat: Infinity, ease: 'easeInOut' }}
                />
              )}
              <circle cx={point.x} cy={point.y} r="29" fill={done ? color : 'var(--surface)'} stroke={color} strokeWidth={active ? 4 : 3} />
              {done ? (
                <text x={point.x} y={point.y + 8} textAnchor="middle" fontSize="25" fontWeight="900" fill="#fff">✓</text>
              ) : (
                <text x={point.x} y={point.y + 7} textAnchor="middle" fontSize="20" fontWeight="850" fill={active ? color : 'var(--muted)'}>{stage.order}</text>
              )}
              <text x={point.x} y={point.y + 51} textAnchor="middle" fontSize="14" fontWeight="750" fill="var(--ink)">{stage.short}</text>
              {!compact && (
                <text x={point.x} y={point.y + 69} textAnchor="middle" fontSize="11" fill="var(--muted)">
                  {done ? 'Selesai' : pct > 0 ? `${Math.round(pct * 100)}% · dalam proses` : stage.outcome}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
        {Object.entries(PHASES).map(([key, phase]) => (
          <span key={key} className="flex items-center gap-1.5 text-[0.68rem] font-semibold text-muted">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: phase.color }} />
            Fase {key} · {phase.name}
          </span>
        ))}
      </div>
    </div>
  );
}
