import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Printer, ShieldCheck } from 'lucide-react';
import { PHASES, stageProgress, stages } from '@/content';
import { useStore } from '@/lib/store';
import { enrichmentSummary } from '@/lib/enrichment';
import { Button, Card, PageHeader } from '@/components/ui';

const DATE_FMT = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

function certificateNumber(phaseId: string, seed: string): string {
  let h = 0;
  for (const ch of `${phaseId}:${seed}`) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const now = new Date();
  return `PS/BPS-JTI/${phaseId}/${now.getFullYear()}/${h.toString(36).toUpperCase().padStart(6, '0').slice(-6)}`;
}

export default function CertificatePage() {
  const { phaseId = '' } = useParams();
  const profile = useStore((s) => s.profile);
  const progress = useStore((s) => s.progress);
  const enrichment = useStore((s) => s.enrichment);
  const phase = PHASES[phaseId];

  const phaseStages = useMemo(() => stages.filter((s) => s.phase === phaseId).sort((a, b) => a.order - b.order), [phaseId]);
  const stagesDone = phaseStages.length > 0 && phaseStages.every((s) => stageProgress(s.id, progress) >= 1);
  const quizDone = progress[`phase-quiz:${phaseId}`]?.state === 'done';
  const complete = stagesDone && quizDone;
  const issuedAt = useMemo(() => new Date(), []);
  const quizScore = Math.round((progress[`phase-quiz:${phaseId}`]?.score ?? 0) * 100);
  const enrichmentResult = enrichmentSummary(enrichment, phaseId as 'A' | 'B' | 'C');
  const finalScore = Math.min(100, quizScore + enrichmentResult.points);

  if (!phase) {
    return (
      <div className="space-y-4">
        <PageHeader title="Sertifikat tidak ditemukan" subtitle="Fase yang Anda cari tidak ditemukan." />
        <Button onClick={() => window.history.back()}>Kembali</Button>
      </div>
    );
  }

  if (!complete) {
    return (
      <div className="space-y-4">
        <PageHeader title={`Sertifikat ${PHASES[phaseId].name}`} subtitle="Sertifikat diterbitkan setelah seluruh tahap selesai dan Anda lulus Kuis Akhir Fase." />
        <Card className="p-5">
          <p className="text-sm text-muted">
            {stagesDone
              ? 'Anda telah menyelesaikan seluruh materi pada fase ini. Sertifikat diterbitkan setelah Anda lulus Kuis Akhir Fase.'
              : 'Sertifikat fase ini belum dapat diterbitkan karena masih ada tahap yang belum selesai. Tuntaskan seluruh aktivitas pada setiap tahap, lalu kerjakan Kuis Akhir Fase.'}
          </p>
          <div className="mt-3">
            {stagesDone ? (
              <Link to={`/kuis/${phaseId}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline dark:text-brand-300">Kerjakan Kuis Akhir Fase →</Link>
            ) : (
              <Link to="/peta" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline dark:text-brand-300">Lanjutkan jalur sertifikasi →</Link>
            )}
          </div>
          <ul className="mt-3 space-y-1 text-sm">
            {phaseStages.map((s) => {
              const pct = Math.round(stageProgress(s.id, progress) * 100);
              return (
                <li key={s.id} className="flex items-center justify-between gap-3">
                  <Link to={`/tahap/${s.id}`} className="font-medium text-brand-700 hover:underline dark:text-brand-300">
                    Tahap {s.order} · {s.short}
                  </Link>
                  <span className={pct >= 100 ? 'font-mono text-ok' : 'font-mono text-muted'}>{pct}%</span>
                </li>
              );
            })}
          </ul>
          <div className="mt-4">
            <Link to="/">
              <Button variant="ghost">Kembali ke Beranda</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="no-print">
        <PageHeader
          title={`Sertifikat ${phase.name}`}
          subtitle="Sertifikat penyelesaian fase program Ruang Riset BPS Kota Jakarta Timur."
          action={
            <Button onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden />
              Cetak / simpan sebagai PDF
            </Button>
          }
        />
      </div>

      <div className="print-sheet mx-auto w-full max-w-4xl rounded-2xl border-4 border-brand-500 bg-[#ffffff] p-2 shadow-xl">
        <div className="rounded-xl border border-brand-300/60 px-8 py-10 text-[#16264f] sm:px-12">
          <div className="flex flex-col items-center text-center">
            <div className="flex items-center gap-3">
              <img src="/icons/icon.svg" alt="Emblem Ruang Riset" className="h-14 w-14" />
              <div className="text-left">
                <p className="font-display text-lg font-extrabold tracking-tight">RUANG RISET</p>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#6b5310]">Badan Pusat Statistik Kota Jakarta Timur</p>
              </div>
            </div>
            <p className="mt-2 text-xs uppercase tracking-[0.3em] text-muted">Program Pembelajaran Statistik & Metode Penelitian</p>
          </div>

          <div className="my-8 border-y-2 border-brand-400/50 py-1 text-center">
            <h1 className="font-display text-2xl font-extrabold uppercase tracking-[0.25em]">Sertifikat Penghargaan</h1>
          </div>

          <p className="text-center text-sm">Nomor: {certificateNumber(phaseId, profile.name || String(profile.createdAt))}</p>

          <div className="mt-8 text-center">
            <p className="text-sm text-muted">Diberikan kepada:</p>
            <p className="mt-2 font-display text-3xl font-extrabold">{profile.name || 'Peserta Ruang Riset'}</p>
            <div className="mx-auto mt-3 h-px w-56 bg-brand-400/60" />
            <p className="mt-4 text-sm leading-relaxed">
              telah menyelesaikan seluruh tahap pada <strong>{phase.name}</strong> dalam program Ruang Riset
              {' '}BPS Kota Jakarta Timur dengan baik.
            </p>
          </div>

          <div className="mt-7 rounded-lg border border-brand-200 bg-[#f7f9fc] px-5 py-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6b5310]">Rekapitulasi Nilai</p>
            <div className="mt-3 grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#69758a]">Nilai kuis fase</p>
                <p className="mt-1 text-2xl font-extrabold text-[#16264f]">{quizScore}</p>
                <p className="text-[10px] text-[#69758a]">dari 100</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#69758a]">Pengayaan fase</p>
                <p className="mt-1 text-2xl font-extrabold text-[#16734b]">+{enrichmentResult.points}</p>
                <p className="text-[10px] text-[#69758a]">{enrichmentResult.maxPoints > 0 ? `maks. ${enrichmentResult.maxPoints}` : 'tidak ada misi bonus fase ini'}</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#69758a]">Nilai akhir</p>
                <p className="mt-1 text-3xl font-extrabold text-[#16264f]">{finalScore}</p>
                <p className="text-[10px] text-[#69758a]">dari 100</p>
              </div>
            </div>
            <p className="mt-3 border-t border-[#dce3ec] pt-2 text-[10px] leading-relaxed text-[#69758a]">
              Nilai akhir = nilai kuis fase + bonus misi pengayaan yang relevan dengan fase ini, maksimum 100. Satu misi hanya dihitung sekali; XP/lencana tidak memengaruhi nilai sertifikat.
            </p>
            <div className="mt-3 space-y-1">
              {enrichmentResult.relevant.length === 0 && <p className="text-[10px] text-[#69758a]">Belum ada misi pengayaan yang dialokasikan untuk fase ini.</p>}
              {enrichmentResult.relevant.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 text-[10px] text-[#34435b]">
                  <span>{enrichment[item.id] ? '✓' : '○'} {item.title}</span>
                  <span className="font-semibold">{enrichment[item.id] ? `+${item.points}` : 'Belum'}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 rounded-lg bg-brand-50/70 px-5 py-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6b5310]">Cakupan Fase</p>
            <ul className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
              {phaseStages.map((s) => (
                <li key={s.id} className="flex items-baseline gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 translate-y-0.5 text-teal-700" aria-hidden />
                  <span>
                    Tahap {s.order} — {s.title}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-8 sm:flex-row sm:items-end">
            <p className="text-sm">
              Jakarta, {DATE_FMT.format(issuedAt)}
            </p>
            <div className="text-center">
              <p className="text-sm">Kepala BPS Kota Jakarta Timur,</p>
              <div className="h-16" />
              <div className="mx-auto h-px w-52 bg-[#16264f]/60" />
              <p className="mt-1 text-sm font-semibold">(………………………………………………)</p>
              <p className="text-xs text-muted">NIP. …………………………</p>
            </div>
          </div>

          <p className="mt-8 text-center text-[10px] text-muted">
            Sertifikat ini merupakan bukti penyelesaian pembelajaran dan kuis fase pada program Ruang Riset. Dokumen ini bukan sertifikasi profesi, lisensi, atau akreditasi kompetensi formal.
          </p>
        </div>
      </div>

      <div className="no-print flex justify-center">
        <Link to="/">
          <Button variant="ghost">Kembali ke Beranda</Button>
        </Link>
      </div>
    </div>
  );
}
