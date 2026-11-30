import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight, ArrowUpRight, Award, BookOpen, CheckCircle2, ChevronRight, Clock,
  Database, FileText, FlaskConical, Lightbulb, Microscope, RefreshCw, ScrollText,
  Signpost, Sparkles, Target, Trophy, Link2, CirclePlay, FileDown, FolderOpen,
} from 'lucide-react';
import {
  currentStageId, PHASES, skippableStageIds, stageById, stageModules,
  stageProgress, stages, phaseQuizByPhase, diagnosticItems, skillById,
} from '@/content';
import { useStore } from '@/lib/store';
import { dueReviews, levelFromXp, readinessFromScores, startStageForReadiness } from '@/lib/engine';
import { buildProposal, PROPOSAL_SECTIONS } from '@/lib/proposal';
import { enrichmentSummary } from '@/lib/enrichment';
import { Button, Card, Dialog, ProgressBar } from '@/components/ui';
import { QuizPlayer, type QuizResult } from '@/components/QuizPlayer';

const TOOLS = [
  { to: '/playground', icon: FlaskConical, label: 'Simulasi Statistik', desc: 'Eksperimen konsep distribusi, korelasi, regresi, nilai-p, dan sampling.', color: 'text-brand-600 dark:text-brand-300', tone: 'orange' },
  { to: '/video-pembelajaran', icon: CirclePlay, label: 'Video Pembelajaran', desc: 'Tonton materi metode penelitian melalui video YouTube pilihan.', color: 'text-phase-a dark:text-blue-300', tone: 'blue' },
  { to: '/modul-pembelajaran', icon: FileDown, label: 'Modul Pembelajaran', desc: 'Baca dan unduh bahan belajar dalam format PDF.', color: 'text-phase-c dark:text-emerald-300', tone: 'green' },
];

const PRACTICE_FLOW = [
  { to: '/riset', icon: Microscope, number: '01', label: 'Rancang penelitian', desc: 'Tentukan masalah, pertanyaan, pendekatan, desain, sampel, instrumen, dan rencana analisis.', output: 'Draf rancangan penelitian' },
  { to: '/workspace?tab=keselarasan', icon: Link2, number: '02', label: 'Cek konsistensi rancangan', desc: 'Periksa apakah masalah, pertanyaan, tujuan, variabel/konsep, dan metode saling mendukung.', output: 'Peta konsistensi dan catatan perbaikan' },
  { to: '/navigator', icon: Signpost, number: '03', label: 'Pilih metode analisis', desc: 'Jawab pertanyaan tentang tujuan, jenis data, kelompok, dan rancangan pengamatan untuk menelaah metode yang sesuai.', output: 'Pilihan metode dan alasannya' },
  { to: '/datalab', icon: Database, number: '04', label: 'Olah data di DataLab', desc: 'Muat dataset, periksa kualitas, tangani data kosong atau duplikat, lalu jelajahi pola awal sebelum analisis.', output: 'Dataset terolah dan catatan kualitas data' },
  { to: '/datalab?tool=statlab', icon: FlaskConical, number: '05', label: 'Uji statistik di StatLab', desc: 'Jalankan metode yang sesuai dan telaah asumsi serta batas interpretasinya sebelum menyimpulkan hasil.', output: 'Keluaran uji statistik untuk ditinjau' },
];

const PORTFOLIO = [
  { to: '/workspace', icon: FileText, label: 'Ruang Kerja', desc: 'Simpan artefak penelitian', color: 'text-phase-c', tone: 'green' },
  { to: '/proposal', icon: ScrollText, label: 'Proposal Penelitian', desc: 'Rangkuman hasil kerja', color: 'text-phase-a', tone: 'blue' },
];

const LEARNING_STEPS = [
  {
    title: 'Pahami jalurnya',
    desc: <>Buka <Link to="/peta" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">Peta Jalur Sertifikasi</Link>, lalu mulai dari tahap yang disarankan. Urutan belajar membantu menjaga keterkaitan antarbagian penelitian.</>,
  },
  {
    title: 'Belajar sambil praktik',
    desc: <>Pelajari materi modul, kemudian selesaikan aktivitas yang tersedia, seperti simulasi, praktik olah data, atau tugas tertulis. Modul selesai setelah seluruh aktivitasnya dituntaskan.</>,
  },
  {
    title: 'Catat proses berpikir',
    desc: <>Isi <span className="font-semibold">refleksi</span> pada setiap tahap. Refleksi akan dicantumkan pada <Link to="/proposal" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">Proposal Penelitian</Link> di bagian Catatan Proses.</>,
  },
  {
    title: 'Uji pemahaman',
    desc: <>Setelah semua tahap dalam satu fase selesai, kerjakan kuis akhir fase melalui Peta Jalur Sertifikasi. Kuis yang memenuhi ketentuan akan membuka sertifikat fase.</>,
  },
  {
    title: 'Rangkai hasil penelitian',
    desc: <>Simpan setiap hasil kerja di <Link to="/workspace" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">Ruang Kerja</Link>. Gunakan draf proposal otomatis sebagai bahan awal, lalu lengkapi sesuai pedoman kampus dan arahan pembimbing.</>,
  },
];

function StartHere() {
  const [assessmentOpen, setAssessmentOpen] = useState(false);
  const [assessmentResult, setAssessmentResult] = useState<{ scores: Record<string, number>; readiness: 'pemula' | 'menengah' | 'lanjut'; recommendedStart: string } | null>(null);
  const finishDiagnostic = useStore((s) => s.finishDiagnostic);
  const project = useStore((s) => s.projects[0]);
  const projectId = project?.id;
  const artifacts = useStore((s) => s.artifacts);
  const projectArtifacts = useMemo(
    () => (projectId ? artifacts.filter((artifact) => artifact.projectId === projectId) : []),
    [artifacts, projectId],
  );
  const latestArtifact = useMemo(
    () => [...projectArtifacts].sort((a, b) => b.updatedAt - a.updatedAt)[0],
    [projectArtifacts],
  );

  const closeAssessment = () => {
    setAssessmentOpen(false);
    setAssessmentResult(null);
  };

  const completeAssessment = (results: QuizResult[]) => {
    const bySkill: Record<string, { sum: number; count: number }> = {};
    for (const result of results) {
      bySkill[result.skill] ??= { sum: 0, count: 0 };
      bySkill[result.skill].sum += result.correct ? 1 : 0;
      bySkill[result.skill].count += 1;
    }
    const scores = Object.fromEntries(Object.entries(bySkill).map(([key, value]) => [key, value.sum / value.count]));
    const readiness = readinessFromScores(scores);
    const recommendedStart = startStageForReadiness(readiness);
    finishDiagnostic(scores, recommendedStart);
    setAssessmentResult({ scores, readiness, recommendedStart });
  };

  const recommendedStage = assessmentResult ? stageById.get(assessmentResult.recommendedStart) : undefined;
  const recommendedModule = assessmentResult ? stageModules(assessmentResult.recommendedStart)[0] : undefined;
  const readinessLabel = assessmentResult?.readiness === 'lanjut'
    ? 'Fondasi awal Anda sudah kuat'
    : assessmentResult?.readiness === 'menengah'
      ? 'Fondasi awal Anda cukup baik'
      : 'Mulai dari konsep paling dasar';

  return (
    <>
      <section className="home-start-here" aria-labelledby="home-start-title">
        <div className="home-start-here__heading">
          <div>
            <span className="home-section-kicker">ORIENTASI RUANG RISET</span>
            <h2 id="home-start-title" className="home-section-title">Mulai dari sini</h2>
            <p className="home-section-description">Pilih berdasarkan kebutuhan Anda saat ini. Jalur belajar dan alur mengerjakan penelitian adalah dua hal berbeda—Anda tidak harus menjalani keduanya secara berurutan.</p>
          </div>
          <span className="home-start-here__step">01 / PILIH TUJUAN</span>
        </div>

        <div className="home-start-choices">
          <article className="home-start-card home-start-card--learn">
            <div className="home-start-card__top">
              <span className="home-start-card__icon"><BookOpen size={22} /></span>
              <span className="home-start-card__eyebrow">JALUR BELAJAR</span>
            </div>
            <h3>Saya ingin belajar statistik</h3>
            <p>Saya ingin memahami konsep statistik dan metode penelitian dari dasar, atau memperkuat pengetahuan sebelum menerapkannya.</p>
            <div className="home-start-card__examples">
              <span>Belajar dari nol</span><span>Memahami uji statistik</span><span>Persiapan skripsi</span>
            </div>
            <div className="home-start-card__actions">
              <Button size="md" onClick={() => { setAssessmentResult(null); setAssessmentOpen(true); }}>Mulai asesmen 3 menit <ArrowRight size={16} /></Button>
              <Link to="/peta">Lihat Peta Jalur Belajar <ChevronRight size={15} /></Link>
            </div>
            <p className="home-start-card__flow">Asesmen kesiapan <span>→</span> rekomendasi tahap dan modul <span>→</span> Jalur Belajar</p>
          </article>

          <article className="home-start-card home-start-card--research">
            <div className="home-start-card__top">
              <span className="home-start-card__icon"><Microscope size={22} /></span>
              <span className="home-start-card__eyebrow">ALUR MENGERJAKAN PENELITIAN</span>
            </div>
            <h3>Saya sedang mengerjakan penelitian</h3>
            <p>Saya sudah memiliki topik, pertanyaan, rancangan, atau data dan ingin mengetahui langkah kerja yang tepat.</p>
            <div className="home-start-card__examples">
              <span>Menentukan desain</span><span>Memilih metode</span><span>Mengolah data</span>
            </div>
            <div className="home-start-card__actions">
              <Link to="/praktik" className="home-start-card__primary">Buka Pusat Praktik <ArrowRight size={16} /></Link>
              <Link to="/riset">Langsung rancang penelitian <ChevronRight size={15} /></Link>
            </div>
            <p className="home-start-card__flow">Pusat Praktik <span>→</span> Rancang <span>→</span> Cek Konsistensi <span>→</span> Navigator <span>→</span> DataLab / StatLab</p>
          </article>
        </div>

        <article className="home-continue-card">
          <span className="home-continue-card__icon"><FolderOpen size={20} /></span>
          <div className="home-continue-card__copy">
            <span className="home-continue-card__eyebrow">LANJUTKAN PEKERJAAN</span>
            <h3>{project?.title ?? 'Belum ada proyek penelitian'}</h3>
            <p>{project
              ? latestArtifact
                ? `Terakhir diperbarui: ${latestArtifact.title} · ${new Date(latestArtifact.updatedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}. ${projectArtifacts.length} bagian hasil kerja tersimpan.`
                : 'Proyek sudah tersedia, tetapi belum ada hasil kerja yang disimpan. Mulai dari Pusat Praktik atau buka Ruang Kerja.'
              : 'Proyek penelitian akan muncul setelah Anda menyelesaikan orientasi akun.'}</p>
          </div>
          <Link to={project ? '/workspace' : '/praktik'} className="home-continue-card__action">{project ? 'Lanjutkan proyek' : 'Mulai praktik'} <ArrowRight size={16} /></Link>
        </article>
      </section>

      <Dialog open={assessmentOpen} onClose={closeAssessment} title={assessmentResult ? 'Rekomendasi jalur belajar' : 'Asesmen kesiapan awal'} wide>
        {assessmentResult ? (
          <div className="home-assessment-result">
            <span className="home-assessment-result__eyebrow">HASIL ASESMEN · BUKAN UJIAN KELULUSAN</span>
            <h3>{readinessLabel}</h3>
            <p>Rekomendasi awal Anda adalah <strong>{recommendedStage?.short ?? 'Tahap awal'}</strong>. Hasil asesmen menjadi panduan mulai belajar, bukan pembatas untuk membuka tahap lain.</p>
            <div className="home-assessment-result__skills">
              {Object.entries(assessmentResult.scores).map(([skillId, score]) => (
                <div key={skillId}>
                  <span>{skillById.get(skillId)?.name ?? skillId}</span>
                  <strong>{Math.round(score * 100)}%</strong>
                </div>
              ))}
            </div>
            <div className="home-assessment-result__actions">
              {recommendedModule && <Link to={`/modul/${recommendedModule.id}`} onClick={closeAssessment} className="home-start-card__primary">Mulai modul rekomendasi <ArrowRight size={16} /></Link>}
              <Link to="/peta" onClick={closeAssessment}>Buka Peta Jalur Belajar <ChevronRight size={15} /></Link>
            </div>
          </div>
        ) : (
          <div>
            <p className="mb-4 text-sm leading-relaxed text-muted">Jawab 12 pertanyaan singkat (sekitar 3 menit). Hasilnya membantu merekomendasikan titik awal belajar, bukan menentukan kelulusan atau membatasi akses Anda.</p>
            <QuizPlayer key={assessmentOpen ? 'active-diagnostic' : 'closed-diagnostic'} items={diagnosticItems} mode="diagnostic" onDone={completeAssessment} />
          </div>
        )}
      </Dialog>
    </>
  );
}

export default function Home() {
  const profile = useStore((s) => s.profile);
  const progress = useStore((s) => s.progress);
  const xp = useStore((s) => s.xp);
  const badges = useStore((s) => s.badges);
  const review = useStore((s) => s.review);
  const artifacts = useStore((s) => s.artifacts);
  const enrichment = useStore((s) => s.enrichment);
  const project = useStore((s) => s.projects[0]);
  const projectId = project?.id;
  const navigate = useNavigate();

  const stageId = currentStageId(progress, profile.diagnostic?.recommendedStart);
  const skipped = skippableStageIds(profile.diagnostic?.recommendedStart).filter((id) => stageProgress(id, progress) < 1);
  const stage = stageById.get(stageId)!;
  const mods = stageModules(stageId);
  const nextModule = mods.find((m) => progress[`module:${m.id}`]?.state !== 'done' || m.activities.some((a) => progress[a.id]?.state !== 'done'));
  const lv = levelFromXp(xp);
  const due = dueReviews(review, Date.now());
  const proposal = useMemo(() => buildProposal(artifacts.filter((a) => a.projectId === projectId)), [artifacts, projectId]);
  const nextSection = proposal.firstIncomplete;
  const nextSectionDef = nextSection ? PROPOSAL_SECTIONS.find((section) => section.id === nextSection.id) : undefined;
  const nextSectionHref = nextSectionDef?.fieldId ? `/proposal#editor-${nextSectionDef.fieldId}` : nextSection ? `/proposal#bagian-${nextSection.id}` : '/proposal';
  const enrichmentProgress = enrichmentSummary(enrichment);
  const stagePercent = Math.round(stageProgress(stageId, progress) * 100);
  const completedStages = stages.filter((item) => stageProgress(item.id, progress) >= 1).length;

  return (
    <div className="home-page">
      <StartHere />
      <motion.section
        className="home-hero-v2"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: 'easeOut' }}
      >
        <div className="home-hero-v2__glow home-hero-v2__glow--one" />
        <div className="home-hero-v2__glow home-hero-v2__glow--two" />
        <div className="home-hero-v2__content">
          <div className="home-hero-v2__copy">
            <div className="home-kicker"><span className="home-kicker__dot" /> RUANG BELAJAR STATISTIK & METODE PENELITIAN</div>
            <p className="home-welcome">Selamat datang, {profile.name || 'Peserta'}.</p>
            <h1 className="home-hero-v2__title">Dari pertanyaan, menjadi <span>penelitian yang bermakna.</span></h1>
            <p className="home-hero-v2__description">
              Bangun pemahaman statistik dan susun penelitian secara bertahap. Setiap materi, latihan, dan hasil kerja membawamu lebih dekat pada rancangan penelitian yang utuh.
            </p>
            <div className="home-hero-v2__actions">
              <Button size="lg" onClick={() => navigate(nextModule ? `/modul/${nextModule.id}` : `/tahap/${stageId}`)}>
                {nextModule ? 'Lanjutkan belajar' : `Lanjut ke Tahap ${stage.order}`} <ArrowRight size={18} />
              </Button>
              <Link to={`/tahap/${stageId}`} className="home-hero-v2__secondary">Lihat detail tahap <ChevronRight size={16} /></Link>
            </div>
            {skipped.length > 0 && (
              <p className="home-skip-note">
                Asesmen awal menyarankan Anda mulai dari tahap yang lebih lanjut. {skipped.length === 1 ? `Tahap ${skipped[0].replace('s', '')}` : `Tahap ${skipped[0].replace('s', '')}–${skipped[skipped.length - 1].replace('s', '')}`} tetap perlu diselesaikan untuk memperoleh sertifikat fase terkait.{' '}
                <Link to={`/tahap/${skipped[0]}`} className="font-semibold underline underline-offset-2">Tetap buka</Link>
              </p>
            )}
          </div>

          <div className="home-journey-panel">
            <div className="home-journey-panel__top">
              <div>
                <span className="home-panel-eyebrow">PERJALANAN BELAJARMU</span>
                <p className="home-journey-panel__stage">Tahap {stage.order}<span> / {stages.length}</span></p>
              </div>
              <div className="home-journey-panel__emblem"><Target size={22} /></div>
            </div>
            <div className="home-journey-panel__divider" />
            <div className="home-journey-panel__current">
              <span className="home-panel-eyebrow">TAHAP YANG SEDANG DIJALANI</span>
              <h2>{stage.short}</h2>
              <p>{stage.description}</p>
            </div>
            <div className="home-journey-panel__progress">
              <div className="flex items-center justify-between gap-3">
                <span>Progres tahap</span>
                <strong>{stagePercent}%</strong>
              </div>
              <ProgressBar value={stageProgress(stageId, progress)} className="home-journey-progress" />
            </div>
            <div className="home-journey-panel__next">
              <div className="home-journey-panel__next-icon"><BookOpen size={17} /></div>
              <div className="min-w-0 flex-1">
                <span className="home-panel-eyebrow">LANGKAH BERIKUTNYA</span>
                <p>{nextModule ? nextModule.title : 'Semua modul tahap ini selesai'}</p>
              </div>
              {nextModule && <span className="home-duration"><Clock size={12} /> {nextModule.estMinutes} mnt</span>}
            </div>
            <p className="home-journey-panel__hint">
              {nextModule
                ? 'Selesaikan seluruh kartu dan aktivitas pada modul. Refleksi tahap juga menjadi syarat wajib.'
                : 'Pastikan refleksi tahap sudah disimpan untuk menuntaskan tahap ini.'}
            </p>
          </div>
        </div>
        <div className="home-hero-v2__bottom">
          <span><CheckCircle2 size={15} /> Progres tersimpan otomatis di perangkat Anda</span>
          <span className="home-hero-v2__institution">Program BPS Kota Jakarta Timur</span>
        </div>
      </motion.section>

      <section className="home-overview" aria-label="Ringkasan pembelajaran">
        <div className="home-overview__heading">
          <div>
            <span className="home-section-kicker">RINGKASAN</span>
            <h2 className="home-section-title">Perkembangan belajarmu</h2>
          </div>
          <Link to="/profil" className="home-text-link">Lihat profil <ArrowUpRight size={15} /></Link>
        </div>
        <div className="home-overview__grid">
          <div className="home-stat-card">
            <div className="home-stat-icon home-stat-icon--blue"><BookOpen size={19} /></div>
            <div><span className="home-stat-label">Tahap dituntaskan</span><strong>{completedStages}<small> / {stages.length}</small></strong><span className="home-stat-foot">Dalam jalur sertifikasi</span></div>
          </div>
          <div className="home-stat-card">
            <div className="home-stat-icon home-stat-icon--orange"><Trophy size={19} /></div>
            <div><span className="home-stat-label">Poin pengalaman</span><strong>{xp.toLocaleString('id-ID')}</strong><span className="home-stat-foot">Tingkat {lv.level} · {lv.name}</span></div>
          </div>
          <div className="home-stat-card">
            <div className="home-stat-icon home-stat-icon--green"><RefreshCw size={19} /></div>
            <div><span className="home-stat-label">Tinjauan hari ini</span><strong>{due.length}</strong><span className="home-stat-foot">Konsep menunggu pengulangan</span></div>
          </div>
        </div>
      </section>

      <section className="home-section">
        <div className="home-section-heading">
          <div>
            <span className="home-section-kicker">JALUR BELAJAR · PROGRES KOMPETENSI</span>
            <h2 className="home-section-title">Peta Jalur Belajar & Sertifikasi</h2>
            <p className="home-section-description">Pelajari materi, aktivitas, refleksi, dan kuis secara bertahap untuk membangun kompetensi. Jalur ini tidak menjadi urutan wajib saat Anda sedang mengerjakan penelitian.</p>
          </div>
          <Link to="/peta" className="home-text-link">Lihat peta lengkap <ArrowUpRight size={15} /></Link>
        </div>
        <div className="home-phase-grid">
          {(['A', 'B', 'C'] as const).map((phaseId) => {
            const phaseStages = stages.filter((item) => item.phase === phaseId);
            const doneStages = phaseStages.filter((item) => stageProgress(item.id, progress) >= 1).length;
            const phaseDone = phaseStages.length > 0 && doneStages === phaseStages.length;
            const quizPassed = progress[`phase-quiz:${phaseId}`]?.state === 'done';
            const quiz = phaseQuizByPhase.get(phaseId);
            const firstIncomplete = phaseStages.find((item) => stageProgress(item.id, progress) < 1);
            const target = quizPassed ? `/sertifikat/${phaseId}` : phaseDone ? `/kuis/${phaseId}` : firstIncomplete ? `/tahap/${firstIncomplete.id}` : '/peta';
            const status = quizPassed ? 'Lulus · sertifikat tersedia' : phaseDone ? `Materi selesai · kuis ${quiz ? `ambang ${Math.round(quiz.passingScore * 100)}%` : 'terbuka'}` : `${doneStages} dari ${phaseStages.length} tahap selesai`;
            const percent = phaseStages.length ? (doneStages / phaseStages.length) * 100 : 0;
            return (
              <Link key={phaseId} to={target} className={`home-phase-card home-phase-card--${phaseId.toLowerCase()}`}>
                <div className="home-phase-card__top">
                  <span className="home-phase-index">FASE {phaseId}</span>
                  <span className={`home-phase-status ${quizPassed ? 'is-done' : ''}`}>{quizPassed ? <><CheckCircle2 size={13} /> LULUS</> : phaseDone ? 'SIAP KUIS' : 'WAJIB'}</span>
                </div>
                <h3>{PHASES[phaseId].name}</h3>
                <p className="home-phase-description">{phaseId === 'A' ? 'Kenali fondasi dan temukan masalah penelitian.' : phaseId === 'B' ? 'Rancang pertanyaan, tujuan, dan metodologi.' : 'Olah data, interpretasikan hasil, dan susun naskah.'}</p>
                <div className="home-phase-progress">
                  <div className="home-phase-progress__labels"><span>{status}</span><strong>{Math.round(percent)}%</strong></div>
                  <ProgressBar value={percent / 100} color={PHASES[phaseId].color} />
                </div>
                <span className="home-phase-link">{quizPassed ? 'Lihat sertifikat' : phaseDone ? 'Kerjakan kuis' : 'Lanjutkan fase'} <ArrowUpRight size={15} /></span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="home-guide-section">
        <div className="home-section-heading">
          <div>
            <span className="home-section-kicker">PANDUAN</span>
            <h2 className="home-section-title">Bagaimana perjalanan belajarnya?</h2>
            <p className="home-section-description">Ikuti alur berikut agar setiap keputusan penelitian saling terhubung.</p>
          </div>
          <div className="home-guide-mark"><Lightbulb size={20} /></div>
        </div>
        <div className="home-guide-grid">
          {LEARNING_STEPS.map((step, index) => (
            <article key={step.title} className="home-guide-step">
              <span className="home-guide-step__number">0{index + 1}</span>
              <div className="home-guide-step__body">
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="home-section">
        <div className="home-section-heading">
          <div>
            <span className="home-section-kicker">PANTAU HASIL KERJA</span>
            <h2 className="home-section-title">Tinjauan & proposal</h2>
            <p className="home-section-description">Jaga pemahaman tetap kuat dan rangkai hasil latihan menjadi draf penelitian.</p>
          </div>
        </div>
        <div className="home-work-grid">
          <Card className="home-work-card">
            <div className="home-work-card__heading">
              <div className="home-work-icon home-work-icon--orange"><RefreshCw size={19} /></div>
              <div><h3>Tinjauan berkala</h3><p>Pengulangan terjadwal</p></div>
              <span className="home-work-count">{due.length}</span>
            </div>
            {due.length > 0 ? (
              <>
                <p className="home-work-copy">Ada {due.length} konsep yang menunggu untuk diulang hari ini. Sesi singkat membantu menjaga pemahaman tetap melekat.</p>
                <Button variant="secondary" size="md" className="home-work-action" onClick={() => navigate('/tinjauan')}>Mulai tinjauan <ArrowRight size={16} /></Button>
              </>
            ) : (
              <>
                <p className="home-work-copy">Belum ada materi yang perlu diulang hari ini. Materi akan muncul sesuai jadwal pengulangan.</p>
                <Link to="/tinjauan" className="home-work-link">Lihat tinjauan berkala <ArrowRight size={15} /></Link>
              </>
            )}
          </Card>

          <Card className="home-work-card">
            <div className="home-work-card__heading">
              <div className="home-work-icon home-work-icon--blue"><ScrollText size={19} /></div>
              <div><h3>Proposal penelitian</h3><p>Rangkuman hasil perjalananmu</p></div>
              <span className="home-work-count">{proposal.completeCount + proposal.notRequiredCount}<small>/{proposal.sections.length}</small></span>
            </div>
            <ProgressBar value={proposal.percent / 100} className="home-proposal-progress" />
            {nextSection ? (
              <p className="home-work-copy">{nextSection.status === 'kosong' ? 'Bagian berikutnya yang perlu diisi: ' : 'Bagian yang perlu dilengkapi: '}<Link to={nextSectionHref} className="font-semibold text-brand-700 hover:underline dark:text-brand-300">{nextSection.title}</Link>{nextSection.status === 'kosong' ? ` — lengkapi melalui ${nextSectionDef?.fieldId ? 'editor proposal' : nextSection.moduleLabel}.` : '.'}</p>
            ) : (
              <p className="home-work-copy">Seluruh bagian proposal sudah lengkap. Periksa kembali konsistensi dan kelengkapan naskah.</p>
            )}
            <Button variant="secondary" size="md" className="home-work-action" onClick={() => navigate('/proposal')}>Buka proposal <ArrowRight size={16} /></Button>
          </Card>
        </div>
      </section>

      <section className="home-enrichment">
        <div className="home-enrichment__copy">
          <div className="home-enrichment__icon"><Sparkles size={20} /></div>
          <div>
            <span className="home-section-kicker">TANTANGAN OPSIONAL</span>
            <h2>Perluas pengalaman praktikmu</h2>
            <p>Misi pengayaan memberi kesempatan untuk mencoba keterampilan tambahan melalui praktik yang menghasilkan bukti kerja.</p>
          </div>
        </div>
        <div className="home-enrichment__score">
          <div className="home-enrichment__score-label"><strong>+{enrichmentProgress.points}</strong><span> / {enrichmentProgress.maxPoints} poin</span></div>
          <ProgressBar value={enrichmentProgress.points / enrichmentProgress.maxPoints} color="var(--color-ok)" />
          <span>{enrichmentProgress.completed.length} dari 5 misi diselesaikan</span>
        </div>
      </section>

      <section className="home-section">
        <div className="home-section-heading">
          <div>
            <span className="home-section-kicker">ALUR MENGERJAKAN PENELITIAN</span>
            <h2 className="home-section-title">Dari rancangan sampai analisis data</h2>
            <p className="home-section-description">Gunakan alur ini saat Anda sedang menyusun penelitian. Urutan alat membantu menjaga keputusan tetap terhubung, tetapi Anda dapat masuk dari langkah yang sesuai dengan pekerjaan saat ini.</p>
          </div>
          <Link to="/praktik" className="home-text-link">Buka pusat praktik <ArrowUpRight size={15} /></Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {PRACTICE_FLOW.map((item) => (
            <Link key={item.to} to={item.to} className="group flex h-full gap-3 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-brand-400 hover:bg-surface2">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300"><item.icon size={20} /></span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs font-bold text-brand-600 dark:text-brand-300">{item.number}</span><strong className="text-sm">{item.label}</strong></span>
                <span className="mt-1 block text-xs leading-relaxed text-muted">{item.desc}</span>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 dark:text-brand-300">Keluaran: {item.output} <ArrowUpRight size={13} /></span>
              </span>
            </Link>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">Simulasi Statistik dapat digunakan kapan saja untuk memperkuat pemahaman konsep. Simpan hasil penting di Ruang Kerja dan rangkai menjadi Proposal Penelitian.</p>
      </section>

      <section className="home-section">
        <div className="home-section-heading">
          <div>
            <span className="home-section-kicker">PENGUATAN KONSEP</span>
            <h2 className="home-section-title">Perkuat konsep dengan berbagai media belajar</h2>
            <p className="home-section-description">Pahami konsep melalui simulasi, video pembelajaran, dan bahan bacaan PDF. Gunakan semuanya sebagai bekal sebelum menerapkannya dalam praktik penelitian.</p>
          </div>
        </div>
        <div className="home-tool-grid">
          {TOOLS.map((item) => (
            <Link key={item.to} to={item.to} className={`home-tool-card home-tool-card--${item.tone}`}>
              <span className="home-tool-icon"><item.icon size={21} className={item.color} /></span>
              <span className="home-tool-title">{item.label}</span>
              <span className="home-tool-description">{item.desc}</span>
              <span className="home-tool-open">{item.to === '/playground' ? 'Buka simulasi' : item.to === '/video-pembelajaran' ? 'Tonton video' : 'Buka materi'} <ArrowUpRight size={14} /></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-section">
        <div className="home-section-heading">
          <div>
            <span className="home-section-kicker">SIMPAN & KELOLA</span>
            <h2 className="home-section-title">Portofolio penelitian</h2>
            <p className="home-section-description">Semua keluaran penting tersimpan dan dapat ditinjau kembali melalui ruang kerja.</p>
          </div>
          <Link to="/workspace" className="home-text-link">Buka ruang kerja <ArrowUpRight size={15} /></Link>
        </div>
        <div className="home-portfolio-grid">
          {PORTFOLIO.map((item) => (
            <Link key={item.to} to={item.to} className="home-portfolio-card">
              <span className={`home-portfolio-icon home-portfolio-icon--${item.tone}`}><item.icon size={20} className={item.color} /></span>
              <span className="min-w-0 flex-1"><strong>{item.label}</strong><small>{item.desc}</small></span>
              <ArrowUpRight size={17} className="home-portfolio-arrow" />
            </Link>
          ))}
        </div>
      </section>

      <div className="home-achievement-strip">
        <div className="home-achievement-strip__icon"><Award size={18} /></div>
        <div><strong>Tingkat {lv.level} · {lv.name}</strong><span>{xp.toLocaleString('id-ID')} poin pengalaman · {badges.length} lencana diperoleh</span></div>
        <div className="home-achievement-strip__progress"><ProgressBar value={lv.progress} /><small>{lv.next ? `${lv.next.xp - xp} poin lagi menuju ${lv.next.name}` : 'Tingkat maksimum tercapai'}</small></div>
        <Link to="/profil" aria-label="Buka profil" className="home-achievement-strip__link"><ArrowUpRight size={17} /></Link>
      </div>

      {!profile.diagnostic && (
        <Card className="home-assessment">
          <div className="home-assessment__icon"><Target size={21} /></div>
          <div className="min-w-0 flex-1">
            <span className="home-section-kicker">LANGKAH AWAL</span>
            <h2>Kenali titik awal belajarmu</h2>
            <p>Asesmen awal berlangsung sekitar 3 menit dan membantu menentukan tahap belajar yang sesuai. Ini bukan ujian dan tidak dinilai.</p>
          </div>
          <Button variant="secondary" onClick={() => navigate('/profil?asesmen=1')}>Mulai asesmen <ArrowRight size={16} /></Button>
        </Card>
      )}
    </div>
  );
}
