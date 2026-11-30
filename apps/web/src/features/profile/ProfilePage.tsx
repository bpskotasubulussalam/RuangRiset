import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Award,
  Brain,
  Compass,
  FlaskConical,
  Footprints,
  Link2,
  Lock,
  PenLine,
  RefreshCw,
  Signpost,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { clsx } from 'clsx';
import { diagnosticItems, skillById, skills } from '@/content';
import { useStore, BADGE_DEFS } from '@/lib/store';
import { levelFromXp, MASTERY_LABELS, readinessFromScores, startStageForReadiness } from '@/lib/engine';
import { Button, Card, Chip, PageHeader, ProgressBar } from '@/components/ui';
import { ENRICHMENT_DEFS, enrichmentSummary } from '@/lib/enrichment';
import { QuizPlayer, type QuizResult } from '@/components/QuizPlayer';
import { celebrate } from '@/lib/celebrate';

const BADGE_ICONS: Record<string, typeof Award> = {
  Footprints,
  Compass,
  FlaskConical,
  Brain,
  Sparkles,
  Signpost,
  PenLine,
  Link2,
  TrendingUp,
  RefreshCw,
};

const GOAL_LABELS: Record<string, string> = {
  skripsi: 'Menyelesaikan skripsi',
  statistik: 'Memahami statistik',
  peneliti: 'Persiapan menjadi peneliti',
  penasaran: 'Eksplorasi umum',
};

export default function ProfilePage() {
  const profile = useStore((s) => s.profile);
  const xp = useStore((s) => s.xp);
  const mastery = useStore((s) => s.mastery);
  const badges = useStore((s) => s.badges);
  const progress = useStore((s) => s.progress);
  const review = useStore((s) => s.review);
  const enrichment = useStore((s) => s.enrichment);
  const finishDiagnostic = useStore((s) => s.finishDiagnostic);
  const toast = useStore((s) => s.toast);
  const [searchParams, setSearchParams] = useSearchParams();
  const [retaking, setRetaking] = useState(searchParams.get('asesmen') === '1');

  const lvl = levelFromXp(xp);
  const earnedIds = new Set(badges.map((b) => b.id));
  const doneCount = Object.entries(progress).filter(([id, entry]) => entry.state === 'done' && !id.startsWith('module:')).length;
  const graduatedReviews = useStore((s) => s.events).filter((e) => e.name === 'review_correct').length;
  const enrichmentProgress = enrichmentSummary(enrichment);

  const onRetakeDone = (results: QuizResult[]) => {
    const bySkill: Record<string, { sum: number; n: number }> = {};
    for (const r of results) {
      bySkill[r.skill] ??= { sum: 0, n: 0 };
      bySkill[r.skill].sum += r.correct ? 1 : 0;
      bySkill[r.skill].n += 1;
    }
    const scores: Record<string, number> = {};
    for (const [k, v] of Object.entries(bySkill)) scores[k] = v.sum / v.n;
    const readiness = readinessFromScores(scores);
    finishDiagnostic(scores, startStageForReadiness(readiness));
    setRetaking(false);
    setSearchParams({}, { replace: true });
    toast('Peta kesiapan Anda diperbarui.', 'success');
    celebrate(true);
  };

  if (retaking) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader title="Asesmen diagnostik ulang" subtitle="Pemetaan ulang kesiapan awal. Hasilnya memperbarui rekomendasi tahap tanpa menghapus progres Anda." />
        <QuizPlayer items={diagnosticItems} mode="diagnostic" onDone={onRetakeDone} />
      </div>
    );
  }

  const diag = profile.diagnostic;
  const skillRows = skills
    .map((sk) => ({ sk, level: mastery[sk.id]?.level ?? 0, evidence: mastery[sk.id]?.evidence.length ?? 0 }))
    .sort((a, b) => b.level - a.level || b.evidence - a.evidence);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Profil & Progres" subtitle="Rekap pencapaian Anda sampai saat ini — bukan rapor, melainkan peta kompetensi." />

      <Card className="relative overflow-hidden">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-brand-500/10" />
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600 font-display text-2xl font-extrabold text-white">
            {(profile.name || '?').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-xl font-extrabold">{profile.name || 'Peserta'}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
              <Chip className="bg-phase-c/10 text-phase-c">{GOAL_LABELS[profile.goal] ?? profile.goal ?? 'Pembelajaran statistik'}</Chip>
              <span>Tingkat {lvl.level} · {lvl.name}</span>
            </div>
          </div>
          <div className="text-right">
            <div className="flex items-center justify-end gap-1.5 font-display text-2xl font-extrabold text-brand-600 dark:text-brand-400">
              <Zap size={20} /> {xp}
            </div>
            <div className="text-xs text-muted">total poin</div>
          </div>
        </div>
        <div className="mt-4">
          <div className="mb-1 flex justify-between text-xs text-muted">
            <span>{lvl.name}</span>
            <span>{lvl.next ? `${lvl.next.xp - xp} poin menuju ${lvl.next.name}` : 'Anda telah mencapai tingkat tertinggi.'}</span>
          </div>
          <ProgressBar value={lvl.progress} />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[
            { label: 'Aktivitas selesai', value: doneCount },
            { label: 'Lencana diperoleh', value: `${earnedIds.size}/${BADGE_DEFS.length}` },
            { label: 'Tinjauan benar', value: graduatedReviews },
          ].map((s) => (
            <div key={s.label} className="rounded-xl bg-surface2 px-2 py-3">
              <div className="font-display text-lg font-extrabold">{s.value}</div>
              <div className="text-[0.7rem] text-muted">{s.label}</div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold">Capaian pengayaan sertifikat</h3>
            <p className="mt-0.5 text-sm text-muted">Misi praktik bernilai 2 poin tiap capaian. Total pengayaan dibatasi 10 poin dan dihitung terpisah dari XP.</p>
          </div>
          <Chip className="bg-ok/10 font-semibold text-ok">+{enrichmentProgress.points}/{enrichmentProgress.maxPoints}</Chip>
        </div>
        <ProgressBar value={enrichmentProgress.points / enrichmentProgress.maxPoints} color="var(--color-ok)" className="mt-3" />
        <div className="mt-3 space-y-2">
          {ENRICHMENT_DEFS.map((item) => (
            <div key={item.id} className="flex items-start gap-2 text-sm">
              <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${enrichment[item.id] ? 'bg-ok/10 text-ok' : 'bg-surface2 text-muted'}`}>{enrichment[item.id] ? '✓' : '·'}</span>
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{item.title}</div>
                <p className="text-xs text-muted">{item.description}</p>
              </div>
              <span className={`shrink-0 text-xs font-bold ${enrichment[item.id] ? 'text-ok' : 'text-muted'}`}>{enrichment[item.id] ? `+${item.points}` : `+${item.points} tersedia`}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold">Peta kesiapan (asesmen diagnostik)</h3>
            <p className="mt-0.5 text-sm text-muted">
              {diag
                ? `Terakhir diikuti ${new Date(diag.takenAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}.`
                : 'Anda belum mengikuti asesmen diagnostik. Silakan ikuti kapan saja.'}
            </p>
          </div>
          <Button variant={diag ? 'secondary' : 'primary'} size="sm" onClick={() => setRetaking(true)}>
            <Compass size={16} /> {diag ? 'Ikuti ulang' : 'Mulai asesmen'}
          </Button>
        </div>
        {diag && (
          <div className="mt-4 space-y-2.5">
            {Object.entries(diag.scores)
              .sort((a, b) => b[1] - a[1])
              .map(([skillId, score]) => (
                <div key={skillId} className="flex items-center gap-3">
                  <span className="w-40 shrink-0 truncate text-sm font-medium">{skillById.get(skillId)?.name ?? skillId}</span>
                  <ProgressBar value={score} className="flex-1" color={score >= 0.7 ? 'var(--color-ok)' : score >= 0.4 ? 'var(--color-brand-500)' : 'var(--color-warn)'} />
                  <span className="w-10 text-right font-mono text-xs text-muted">{Math.round(score * 100)}%</span>
                </div>
              ))}
            <div className="rounded-xl bg-brand-50 px-4 py-2.5 text-sm dark:bg-brand-900/30">
              Rekomendasi mulai: Tahap {diag.recommendedStart.replace('s', '')}.{' '}
              <Link to={`/tahap/${diag.recommendedStart}`} className="font-semibold text-brand-700 underline-offset-2 hover:underline dark:text-brand-300">
                Buka tahapnya →
              </Link>
            </div>
          </div>
        )}
      </Card>

      <Card className="mt-4">
        <h3 className="font-display text-base font-bold">Penguasaan konsep</h3>
        <p className="mt-0.5 text-sm text-muted">Level naik berdasarkan bukti capaian (kuis, simulasi, tinjauan), bukan lama waktu belajar.</p>
        <div className="mt-4 space-y-3">
          {skillRows.map(({ sk, level, evidence }) => (
            <div key={sk.id}>
              <div className="mb-1 flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium">{sk.name}</span>
                <span className={clsx('text-xs font-semibold', level >= 3 ? 'text-ok' : level >= 1 ? 'text-brand-600 dark:text-brand-400' : 'text-muted')}>
                  {MASTERY_LABELS[level]}{evidence > 0 ? ` · ${evidence} bukti` : ''}
                </span>
              </div>
              <ProgressBar value={level / 4} color={level >= 3 ? 'var(--color-ok)' : level >= 1 ? 'var(--color-brand-500)' : 'var(--color-line)'} />
            </div>
          ))}
        </div>
      </Card>

      <Card className="mt-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-base font-bold">Lencana Kompetensi</h3>
          <Chip><Award size={13} /> {earnedIds.size}/{BADGE_DEFS.length}</Chip>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {BADGE_DEFS.map((b, i) => {
            const earned = earnedIds.has(b.id);
            const Icon = BADGE_ICONS[b.icon] ?? Award;
            return (
              <motion.div
                key={b.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className={clsx(
                  'rounded-2xl border-2 p-3.5 text-center',
                  earned ? 'border-phase-b/40 bg-phase-b/5' : 'border-line bg-surface2/50 opacity-70',
                )}
                title={b.description}
              >
                <div className={clsx('mx-auto flex h-11 w-11 items-center justify-center rounded-xl', earned ? 'bg-phase-b/15 text-phase-b' : 'bg-line/60 text-muted')}>
                  {earned ? <Icon size={22} /> : <Lock size={18} />}
                </div>
                <div className="mt-2 text-xs font-bold">{b.name}</div>
                <div className="mt-0.5 text-[0.68rem] leading-snug text-muted">{b.description}</div>
              </motion.div>
            );
          })}
        </div>
      </Card>

      {review.length > 0 && (
        <p className="mt-4 text-center text-sm text-muted">
          {review.length} konsep menunggu tinjauan berkala.{' '}
          <Link to="/tinjauan" className="font-semibold text-brand-600 hover:underline dark:text-brand-400">Buka Tinjauan Berkala →</Link>
        </p>
      )}
    </div>
  );
}