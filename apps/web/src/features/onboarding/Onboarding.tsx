import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Compass, FlaskConical, HeartHandshake, ShieldCheck, Sparkles } from 'lucide-react';
import { clsx } from 'clsx';
import { diagnosticItems, skillById } from '@/content';
import { useStore } from '@/lib/store';
import { readinessFromScores, startStageForReadiness } from '@/lib/engine';
import { Button, Card, ProgressBar } from '@/components/ui';
import { QuizPlayer, type QuizResult } from '@/components/QuizPlayer';
import { celebrate } from '@/lib/celebrate';

const GOALS = [
  { id: 'skripsi', label: 'Menyelesaikan skripsi', desc: 'Dari topik hingga naskah utuh' },
  { id: 'statistik', label: 'Memahami statistik', desc: 'Penguasaan konsep, bukan hafalan rumus' },
  { id: 'peneliti', label: 'Persiapan menjadi peneliti', desc: 'Fondasi metodologi yang kokoh' },
  { id: 'penasaran', label: 'Eksplorasi umum', desc: 'Jelajahi materi tanpa target khusus' },
];

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [goal, setGoal] = useState('skripsi');
  const finishOnboarding = useStore((s) => s.finishOnboarding);
  const finishDiagnostic = useStore((s) => s.finishDiagnostic);
  const navigate = useNavigate();

  const onDiagnosticDone = (results: QuizResult[]) => {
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
    setStep(4);
    celebrate(true);
  };

  return (
    <div className="onboarding-wrap mx-auto flex min-h-dvh w-full max-w-2xl flex-col justify-center px-4 py-10">
      {step === 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
          <img src="/icons/icon.svg" alt="Ruang Riset" className="mx-auto h-20 w-20 rounded-3xl shadow-lg" />
          <h1 className="mt-6 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Belajar Statistik dan<br />
            <span className="text-brand-700 dark:text-brand-300">Metode Penelitian</span>
          </h1>
          <p className="mx-auto mt-3 max-w-md text-muted">
            Belajar statistik dan metode penelitian secara bertahap: mulai dari merumuskan masalah, menyiapkan data, memilih metode analisis, sampai menyajikan hasil penelitian.
          </p>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              { icon: FlaskConical, title: 'Simulasi Interaktif', desc: 'Ubah parameter, buat prediksi, lalu amati bagaimana hasilnya berubah.' },
              { icon: HeartHandshake, title: 'Pembelajaran Formatif', desc: 'Dapatkan penjelasan dari jawaban dan lihat materi yang masih perlu dipelajari.' },
              { icon: ShieldCheck, title: 'Data tersimpan lokal', desc: 'Data latihan diproses langsung di perangkat. Hasil belajar disimpan secara lokal.' },
            ].map((f) => (
              <Card key={f.title} className="p-4 text-left">
                <f.icon size={22} className="text-brand-600 dark:text-brand-400" />
                <div className="mt-2 font-display text-sm font-bold">{f.title}</div>
                <div className="mt-1 text-xs leading-relaxed text-muted">{f.desc}</div>
              </Card>
            ))}
          </div>
          <Button size="lg" className="mt-8 w-full sm:w-auto" onClick={() => setStep(1)}>
            Mulai Program <ArrowRight size={18} />
          </Button>
          <p className="mt-3 text-xs text-muted">Gratis · Bisa digunakan tanpa koneksi internet · Tanpa akun</p>
        </motion.div>
      )}

      {step === 1 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card>
            <h2 className="font-display text-xl font-extrabold">Identitas Peserta</h2>
            <p className="mt-1 text-sm text-muted">Nama ini akan ditampilkan pada profil dan sertifikat Anda.</p>
            <label className="mt-5 block">
              <span className="text-sm font-semibold">Nama lengkap</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="mis. Aisyah Rahman"
                maxLength={40}
                className="mt-1.5 min-h-12 w-full rounded-xl border-2 border-line bg-surface px-4 text-base focus:border-brand-500"
                autoFocus
              />
            </label>
            <div className="mt-5">
              <span className="text-sm font-semibold">Tujuan pembelajaran Anda</span>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {GOALS.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => setGoal(g.id)}
                    className={clsx('rounded-xl border-2 px-4 py-3 text-left transition-all', goal === g.id ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30' : 'border-line hover:border-brand-300')}
                    aria-pressed={goal === g.id}
                  >
                    <div className="text-sm font-bold">{g.label}</div>
                    <div className="text-xs text-muted">{g.desc}</div>
                  </button>
                ))}
              </div>
            </div>
            <Button
              size="lg"
              className="mt-6 w-full"
              disabled={name.trim().length === 0}
              onClick={() => setStep(2)}
            >
              Lanjut <ArrowRight size={18} />
            </Button>
          </Card>
        </motion.div>
      )}

      {step === 2 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-phase-a/10 text-phase-a"><Compass size={26} /></div>
            <h2 className="mt-4 font-display text-xl font-extrabold">Pemetaan Kesiapan Awal</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">
              Asesmen 12 soal (sekitar 3 menit) untuk melihat materi yang sudah Anda kuasai dan yang masih perlu dipelajari.
              <strong className="text-ink"> Asesmen ini bukan ujian kelulusan.</strong> Hasilnya menjadi dasar rekomendasi jalur pembelajaran.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Button size="lg" onClick={() => setStep(3)}><Sparkles size={17} /> Mulai Asesmen</Button>
              <Button variant="ghost" size="lg" onClick={() => { finishOnboarding(name.trim(), goal); navigate('/'); }}>Lewati asesmen</Button>
            </div>
          </Card>
        </motion.div>
      )}

      {step === 3 && <QuizPlayer items={diagnosticItems} mode="diagnostic" onDone={onDiagnosticDone} />}

      {step === 4 && <DiagnosticResult onContinue={() => { finishOnboarding(name.trim(), goal); navigate('/'); }} />}
    </div>
  );
}

function DiagnosticResult({ onContinue }: { onContinue: () => void }) {
  const diagnostic = useStore((s) => s.profile.diagnostic);
  const name = useStore((s) => s.profile.name);
  if (!diagnostic) return null;
  const entries = Object.entries(diagnostic.scores).sort((a, b) => b[1] - a[1]);
  const label = diagnostic.readiness === 'lanjut' ? 'Kesiapan awal Anda kuat' : diagnostic.readiness === 'menengah' ? 'Kesiapan awal Anda memadai' : 'Disarankan mulai dari fondasi';
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
      <Card>
        <h2 className="font-display text-xl font-extrabold">Peta Kesiapan Anda — {name}</h2>
        <p className="mt-1 text-sm text-muted">{label}. Hasil ini menunjukkan materi yang sudah dikuasai dan bagian yang masih perlu diperkuat. Asesmen ini bukan penentu kelulusan.</p>
        <div className="mt-5 space-y-2.5">
          {entries.map(([skillId, score]) => (
            <div key={skillId} className="flex items-center gap-3">
              <span className="w-40 shrink-0 truncate text-sm font-medium">{skillById.get(skillId)?.name ?? skillId}</span>
              <ProgressBar value={score} className="flex-1" color={score >= 0.7 ? 'var(--color-ok)' : score >= 0.4 ? 'var(--color-brand-500)' : 'var(--color-warn)'} />
              <span className="w-10 text-right font-mono text-xs text-muted">{Math.round(score * 100)}%</span>
            </div>
          ))}
        </div>
        <div className="mt-5 rounded-xl bg-brand-50 px-4 py-3 text-sm dark:bg-brand-900/30">
          <strong>Saran awal:</strong> mulai dari Tahap {diagnostic.recommendedStart === 's1' ? '1 (Kesiapan Meneliti)' : diagnostic.recommendedStart === 's2' ? '2 (Identifikasi Topik)' : '3 (Pertanyaan & Tujuan)'}.
          Tahap sebelumnya ditandai dapat dilewati. Anda tetap dapat membuka tahap mana pun; urutannya bersifat rekomendasi, bukan pembatasan.
        </div>
        <Button size="lg" className="mt-6 w-full" onClick={onContinue}>Masuk ke Beranda <ArrowRight size={18} /></Button>
      </Card>
    </motion.div>
  );
}