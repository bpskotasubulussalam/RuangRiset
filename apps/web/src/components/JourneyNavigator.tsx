import { Check, Circle, Map } from 'lucide-react';
import { PHASES, currentStageId, stages, stageProgress } from '@/content';
import { useStore } from '@/lib/store';

/**
 * Penanda posisi belajar yang bersifat informatif.
 * Navigasi antar tahap tetap dilakukan dari halaman Peta Jalur, bukan dari setiap halaman materi.
 */
export function JourneyNavigator({ activeStageId, compact = false }: { activeStageId?: string; compact?: boolean }) {
  const progress = useStore((state) => state.progress);
  const recommendedStart = useStore((state) => state.profile.diagnostic?.recommendedStart);
  const currentId = activeStageId ?? currentStageId(progress, recommendedStart);
  const currentStage = stages.find((stage) => stage.id === currentId);
  const completed = stages.filter((stage) => stageProgress(stage.id, progress) >= 1).length;
  const phase = currentStage ? PHASES[currentStage.phase] : undefined;

  return (
    <section
      className={`mb-4 rounded-xl border border-line bg-surface/80 ${compact ? 'px-3 py-2.5' : 'px-3.5 py-3'}`}
      aria-label="Posisi Anda dalam jalur pembelajaran"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
          <Map size={15} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-[0.62rem] font-extrabold uppercase tracking-[0.12em] text-muted">Posisi belajar</span>
            <span className="text-[0.62rem] text-muted">·</span>
            <span className="text-[0.62rem] font-semibold text-muted">{completed} dari {stages.length} tahap selesai</span>
          </div>
          <div className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="truncate text-xs font-bold text-ink">
              {currentStage ? `Tahap ${currentStage.order} · ${currentStage.short}` : 'Jalur penelitian'}
            </span>
            {currentStage && phase && (
              <span className="inline-flex items-center gap-1 text-[0.65rem] font-semibold text-muted">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: phase.color }} />
                Fase {currentStage.phase} · {phase.name}
              </span>
            )}
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-surface2 px-2 py-1 text-[0.65rem] font-bold tabular-nums text-muted">
          {currentStage ? `${String(currentStage.order).padStart(2, '0')}/${String(stages.length).padStart(2, '0')}` : `00/${String(stages.length).padStart(2, '0')}`}
        </span>
      </div>

      <ol className="mt-2.5 flex items-center gap-1" aria-label="Status sembilan tahap; penanda ini bukan tombol">
        {stages.map((stage, index) => {
          const done = stageProgress(stage.id, progress) >= 1;
          const active = stage.id === currentId;
          return (
            <li key={stage.id} className="flex min-w-0 flex-1 items-center gap-1" title={`Tahap ${stage.order}: ${stage.short} — ${done ? 'selesai' : active ? 'sedang dipelajari' : 'belum selesai'}`}>
              <span
                className={`grid h-5 min-w-0 flex-1 place-items-center rounded-md text-[0.58rem] font-extrabold ${
                  active
                    ? 'bg-brand-600 text-white ring-2 ring-brand-600/15'
                    : done
                      ? 'bg-ok/15 text-ok'
                      : 'bg-surface2 text-muted'
                }`}
                aria-current={active ? 'step' : undefined}
              >
                {done ? <Check size={11} strokeWidth={3} /> : active ? String(stage.order).padStart(2, '0') : <Circle size={7} fill="currentColor" />}
              </span>
              {index < stages.length - 1 && <span className="h-px w-1 shrink-0 bg-line" aria-hidden />}
            </li>
          );
        })}
      </ol>
      {!compact && <p className="mt-1.5 text-[0.62rem] leading-relaxed text-muted">Penanda ini hanya menunjukkan posisi dan progres. Untuk berpindah tahap, buka Peta Jalur Sertifikasi.</p>}
    </section>
  );
}
