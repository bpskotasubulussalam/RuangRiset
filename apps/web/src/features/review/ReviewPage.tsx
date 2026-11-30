import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, Check, RefreshCw, Sparkles } from 'lucide-react';
import { dueReviews, LEITNER_INTERVALS_DAYS } from '@/lib/engine';
import { quizItemById, skillById } from '@/content';
import { useStore } from '@/lib/store';
import { QuizPlayer, type QuizResult } from '@/components/QuizPlayer';
import { Button, Card, Chip, EmptyState, PageHeader } from '@/components/ui';

export default function ReviewPage() {
  const review = useStore((s) => s.review);
  const [session, setSession] = useState<{ ids: string[] } | null>(null);
  const [lastResults, setLastResults] = useState<QuizResult[] | null>(null);

  const now = Date.now();
  const due = useMemo(() => dueReviews(review, now), [review, now]);
  const upcoming = useMemo(() => review.filter((r) => r.dueAt > now).sort((a, b) => a.dueAt - b.dueAt), [review, now]);
  const items = useMemo(() => {
    if (!session) return [];
    return session.ids.map((id) => quizItemById(id)).filter((q): q is NonNullable<typeof q> => !!q);
  }, [session]);

  const start = () => {
    setLastResults(null);
    setSession({ ids: due.map((d) => d.id) });
  };

  if (session && items.length > 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader title="Tinjauan Berkala" subtitle="Jawab tanpa melihat catatan. Usaha mengingat justru memperkuat daya ingat." />
        <QuizPlayer
          items={items}
          mode="review"
          onDone={(results) => {
            setLastResults(results);
            setSession(null);
          }}
        />
      </div>
    );
  }

  const correct = lastResults?.filter((r) => r.correct).length ?? 0;

  return (
    <div>
      <PageHeader
        title="Tinjauan Berkala"
        subtitle="Konsep yang belum kuat dijadwalkan ulang dengan jeda yang semakin panjang (1 → 3 → 7 → 14 → 30 hari). Belajar rutin jauh lebih efektif daripada sistem kebut semalam."
        action={<Chip className="bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">{due.length} jatuh tempo</Chip>}
      />

      {lastResults && (
        <Card className="mb-5 border-ok/40 bg-ok/5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ok/15 text-ok"><Check size={20} /></div>
            <div>
              <h3 className="font-display text-base font-bold">Sesi tinjauan selesai: {correct}/{lastResults.length} dijawab benar</h3>
              <p className="text-xs text-muted">Jawaban benar memindahkan konsep ke kotak dengan jeda lebih panjang; yang belum tepat kembali ke jeda 1 hari. Tidak ada penalti — hanya penjadwalan ulang.</p>
            </div>
          </div>
        </Card>
      )}

      {due.length > 0 ? (
        <Card className="mb-5">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
              <RefreshCw size={24} />
            </div>
            <div className="flex-1">
              <h2 className="font-display text-lg font-bold">{due.length} konsep siap ditinjau</h2>
              <p className="text-sm text-muted">Perkiraan durasi: {Math.max(1, Math.round(due.length * 0.5))} menit. Jawab dengan tenang — kekeliruan adalah bagian dari proses belajar.</p>
            </div>
            <Button size="lg" onClick={start}><Sparkles size={17} /> Mulai tinjauan</Button>
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {due.slice(0, 8).map((d) => (
              <Chip key={d.id}>{skillById.get(d.skill)?.name ?? d.skill} · kotak {d.box}</Chip>
            ))}
            {due.length > 8 && <Chip>+{due.length - 8} lainnya</Chip>}
          </div>
        </Card>
      ) : (
        !lastResults && (
          <EmptyState
            icon={<CalendarClock size={26} />}
            title={review.length === 0 ? 'Belum ada jadwal tinjauan' : 'Semua sudah ditinjau'}
            desc={review.length === 0
              ? 'Setiap mengerjakan kuis, soal yang belum kuat otomatis dijadwalkan untuk Tinjauan Berkala. Selesaikan beberapa modul terlebih dahulu, lalu kembali ke halaman ini.'
              : 'Tidak ada konsep yang jatuh tempo hari ini. Konsep yang perlu diperkuat akan muncul sesuai jadwal pada daftar berikut.'}
            action={review.length === 0 ? <Link to="/peta"><Button>Mulai belajar</Button></Link> : undefined}
          />
        )
      )}

      {upcoming.length > 0 && (
        <Card className="mt-5">
          <h3 className="font-display text-base font-bold">Jadwal mendatang</h3>
          <div className="mt-3 space-y-1.5">
            {upcoming.slice(0, 12).map((r) => {
              const q = quizItemById(r.id);
              const days = Math.max(0, Math.ceil((r.dueAt - now) / 86_400_000));
              return (
                <div key={r.id} className="flex items-center gap-3 rounded-xl bg-surface2 px-3 py-2 text-sm">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[0.65rem] font-bold text-brand-700 dark:bg-brand-900 dark:text-brand-300">{r.box}</span>
                  <span className="min-w-0 flex-1 truncate">{q?.prompt ?? r.id}</span>
                  <span className="shrink-0 text-xs text-muted">{days === 0 ? 'hari ini' : `${days} hari lagi`}</span>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-muted">
            Kotak Leitner: {LEITNER_INTERVALS_DAYS.map((d, i) => `${i + 1}→${d}h`).join(' · ')}. Jawaban benar menaikkan kotak; yang belum tepat kembali ke kotak 1.
          </p>
        </Card>
      )}
    </div>
  );
}