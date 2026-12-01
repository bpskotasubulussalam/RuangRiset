import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, Circle, ClipboardCheck, LockKeyhole, PlayCircle } from 'lucide-react';
import { PHASES, currentStageId, phaseQuizByPhase, stageModules, stageProgress, stages } from '@/content';
import { useStore } from '@/lib/store';
import { Card, ProgressBar } from '@/components/ui';
import type { Phase } from '@/lib/types';

const PHASE_ORDER: Phase[] = ['A', 'B', 'C'];

export default function JourneyPage() {
  const progress = useStore((state) => state.progress);
  const recommendedStart = useStore((state) => state.profile.diagnostic?.recommendedStart);
  const completedStages = stages.filter((stage) => stageProgress(stage.id, progress) >= 1).length;
  const activeStageId = currentStageId(progress, recommendedStart);
  const activeStage = stages.find((stage) => stage.id === activeStageId) ?? stages[0];
  const activeModules = stageModules(activeStage.id);
  const nextModule = activeModules.find((module) =>
    progress[`module:${module.id}`]?.state !== 'done' || module.activities.some((activity) => progress[activity.id]?.state !== 'done'),
  );
  const activeProgress = stageProgress(activeStage.id, progress);
  const allComplete = completedStages === stages.length;
  const finalStage = stages[stages.length - 1];
  const nextQuizPhase = PHASE_ORDER.find((phase) => {
    const phaseStages = stages.filter((stage) => stage.phase === phase);
    return phaseStages.length > 0 && phaseStages.every((stage) => stageProgress(stage.id, progress) >= 1) && progress[`phase-quiz:${phase}`]?.state !== 'done';
  });
  const allQuizzesPassed = PHASE_ORDER.every((phase) => progress[`phase-quiz:${phase}`]?.state === 'done');
  const allCompleteTarget = nextQuizPhase ? `/kuis/${nextQuizPhase}` : allQuizzesPassed ? `/sertifikat/${finalStage.phase}` : `/tahap/${finalStage.id}`;
  const continueTo = nextModule ? `/modul/${nextModule.id}` : `/tahap/${activeStage.id}`;
  const continueLabel = allComplete
    ? nextQuizPhase ? `Selesaikan kuis fase ${nextQuizPhase}` : allQuizzesPassed ? 'Lihat sertifikat terakhir' : 'Tinjau kembali materi'
    : nextModule
      ? 'Lanjutkan modul'
      : 'Buka tahap belajar';

  return (
    <div className="learning-hub">
      <header className="learning-page-intro">
        <div>
          <span className="learning-eyebrow">RUANG BELAJAR</span>
          <h1>Jalur Belajar</h1>
          <p>Ikuti perjalanan belajar secara bertahap. Anda hanya perlu fokus pada satu tahap dalam satu waktu.</p>
        </div>
        <div className="learning-intro-meta"><BookOpen size={16} /> 3 fase <span>·</span> 9 tahap</div>
      </header>

      <section className="learning-resume-card" aria-label="Rekomendasi langkah belajar">
        <div className="learning-resume-card__main">
          <span className="learning-eyebrow learning-eyebrow--light">{allComplete ? 'JALUR BELAJAR SELESAI' : 'LANJUTKAN DARI SINI'}</span>
          <h2>{allComplete ? 'Selamat, seluruh tahap telah diselesaikan.' : `Tahap ${activeStage.order} · ${activeStage.short}`}</h2>
          <p>{allComplete
            ? 'Semua materi sudah selesai. Selesaikan kuis fase yang belum diikuti atau buka sertifikat yang sudah tersedia.'
            : nextModule
              ? `Materi berikutnya: ${nextModule.title}. ${nextModule.estMinutes} menit perkiraan belajar.`
              : activeStage.description}</p>
          {!allComplete && (
            <div className="learning-resume-progress">
              <div><span>Progres tahap</span><strong>{Math.round(activeProgress * 100)}%</strong></div>
              <ProgressBar value={activeProgress} />
            </div>
          )}
        </div>
        <Link to={allComplete ? allCompleteTarget : continueTo} className="learning-primary-action">
          {continueLabel} <ArrowRight size={17} />
        </Link>
      </section>

      <div className="learning-overview-strip">
        <div><strong>{completedStages}<span>/{stages.length}</span></strong><small>Tahap selesai</small></div>
        <div><strong>{Math.round((completedStages / stages.length) * 100)}%</strong><small>Progres keseluruhan</small></div>
        <div><strong>3</strong><small>Fase pembelajaran</small></div>
        <p><PlayCircle size={15} /> Materi → Aktivitas → Refleksi → Kuis fase</p>
      </div>

      <section className="learning-roadmap-section">
        <div className="learning-section-heading">
          <div>
            <span className="learning-eyebrow">PETA PEMBELAJARAN</span>
            <h2>Perjalanan belajarmu</h2>
            <p>Buka fase untuk melihat tahap-tahap di dalamnya. Tahap dapat dibuka kapan saja, tetapi urutan yang disarankan membantu menjaga keterkaitan materi.</p>
          </div>
        </div>

        <div className="learning-phase-list">
          {PHASE_ORDER.map((phase) => {
            const phaseStages = stages.filter((stage) => stage.phase === phase);
            const completed = phaseStages.filter((stage) => stageProgress(stage.id, progress) >= 1).length;
            const percent = phaseStages.length ? completed / phaseStages.length : 0;
            const phaseDone = completed === phaseStages.length;
            const quiz = phaseQuizByPhase.get(phase);
            const quizPassed = progress[`phase-quiz:${phase}`]?.state === 'done';
            const phaseReady = phaseDone && Boolean(quiz);
            const isActivePhase = activeStage.phase === phase && !allComplete;

            return (
              <details key={phase} className={`learning-phase-card learning-phase-card--${phase.toLowerCase()}`} open={isActivePhase}>
                <summary>
                  <span className="learning-phase-marker" style={{ background: PHASES[phase].color }}>{phase}</span>
                  <span className="learning-phase-summary">
                    <strong>Fase {phase} · {PHASES[phase].name}</strong>
                    <small>{phase === 'A' ? 'Membangun fondasi dan menentukan masalah penelitian' : phase === 'B' ? 'Menyusun pertanyaan dan rancangan penelitian' : 'Menyiapkan analisis dan menyusun naskah ilmiah'}</small>
                  </span>
                  <span className="learning-phase-progress-copy">{completed}/{phaseStages.length} tahap</span>
                  <span className="learning-phase-chevron" aria-hidden="true">⌄</span>
                </summary>
                <div className="learning-phase-body">
                  <div className="learning-phase-progress"><ProgressBar value={percent} color={PHASES[phase].color} /></div>
                  <div className="learning-stage-list">
                    {phaseStages.map((stage) => {
                      const pct = stageProgress(stage.id, progress);
                      const done = pct >= 1;
                      const active = stage.id === activeStage.id && !done;
                      const started = pct > 0 && !done;
                      return (
                        <Link
                          key={stage.id}
                          to={`/tahap/${stage.id}`}
                          className={`learning-stage-item${active ? ' is-active' : ''}${done ? ' is-done' : ''}`}
                          aria-current={active ? 'step' : undefined}
                        >
                          <span className="learning-stage-item__number">
                            {done ? <CheckCircle2 size={18} /> : <span>{String(stage.order).padStart(2, '0')}</span>}
                          </span>
                          <span className="learning-stage-item__copy">
                            <strong>{stage.short}</strong>
                            <small>{stage.description}</small>
                            {started && <span className="learning-stage-item__mini-progress"><span style={{ width: `${Math.round(pct * 100)}%` }} /></span>}
                          </span>
                          <span className={`learning-stage-status${active ? ' is-active' : done ? ' is-done' : ''}`}>
                            {done ? 'Selesai' : active ? 'Sedang dipelajari' : started ? `${Math.round(pct * 100)}%` : 'Belum dimulai'}
                          </span>
                          <ArrowRight className="learning-stage-item__arrow" size={16} />
                        </Link>
                      );
                    })}
                  </div>
                  {phaseReady && (
                    <div className="learning-phase-gate">
                      <div className="learning-phase-gate__copy">
                        <ClipboardCheck size={17} />
                        <span><strong>{quizPassed ? 'Kuis fase telah lulus' : 'Semua tahap fase ini selesai'}</strong><small>{quizPassed ? 'Sertifikat fase sudah tersedia.' : `Uji pemahaman melalui ${quiz?.items.length ?? 0} soal sebelum melihat sertifikat.`}</small></span>
                      </div>
                      <Link to={quizPassed ? `/sertifikat/${phase}` : `/kuis/${phase}`}>
                        {quizPassed ? 'Lihat sertifikat' : 'Mulai kuis'} <ArrowRight size={14} />
                      </Link>
                    </div>
                  )}
                  {!phaseReady && quizPassed && (
                    <div className="learning-phase-gate learning-phase-gate--complete">
                      <div className="learning-phase-gate__copy"><CheckCircle2 size={17} /><span><strong>Kuis fase lulus</strong><small>Sertifikat fase dapat dibuka kapan saja.</small></span></div>
                      <Link to={`/sertifikat/${phase}`}>Lihat sertifikat <ArrowRight size={14} /></Link>
                    </div>
                  )}
                  {!phaseReady && !quizPassed && !phaseDone && (
                    <p className="learning-phase-hint"><LockKeyhole size={13} /> Kuis fase tersedia setelah seluruh tahap dalam fase ini selesai.</p>
                  )}
                </div>
              </details>
            );
          })}
        </div>
      </section>

      <Card className="learning-help-card">
        <div className="learning-help-card__icon"><Circle size={16} /></div>
        <div><strong>Belajar tidak harus terburu-buru</strong><p>Setiap tahap menggabungkan materi, aktivitas, dan refleksi. Progres tersimpan otomatis sehingga Anda dapat berhenti dan melanjutkan kapan saja.</p></div>
      </Card>
    </div>
  );
}
