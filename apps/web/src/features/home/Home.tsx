import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BookOpen, CheckCircle2, ClipboardCheck, Database,
  FileCheck2, FlaskConical, FolderOpen, Microscope, RefreshCw, Trophy,
} from 'lucide-react';
import {
  currentStageId, PHASES, stageById, stageProgress, stages,
} from '@/content';
import { useStore } from '@/lib/store';
import { dueReviews, levelFromXp } from '@/lib/engine';
import { ProgressBar } from '@/components/ui';

const CAPABILITIES = [
  {
    icon: BookOpen,
    label: 'Belajar statistik',
    description: 'Pahami konsep penelitian dan statistik melalui materi bertahap, latihan, dan simulasi.',
    to: '/peta',
    action: 'Jelajahi jalur belajar',
    tone: 'learning',
  },
  {
    icon: Microscope,
    label: 'Merancang penelitian',
    description: 'Uraikan masalah, pertanyaan, tujuan, desain, sampel, instrumen, dan rencana analisis.',
    to: '/riset',
    action: 'Rancang penelitian',
    tone: 'research',
  },
  {
    icon: ClipboardCheck,
    label: 'Memilih metode',
    description: 'Temukan kandidat metode berdasarkan tujuan, jenis variabel, dan desain pengamatan.',
    to: '/navigator',
    action: 'Pilih metode analisis',
    tone: 'method',
  },
  {
    icon: Database,
    label: 'Mengolah dan membaca data',
    description: 'Periksa kualitas dataset, lakukan eksplorasi, jalankan analisis, dan pahami hasilnya.',
    to: '/datalab',
    action: 'Buka Laboratorium Data',
    tone: 'data',
  },
] as const;

export default function Home() {
  const profile = useStore((state) => state.profile);
  const progress = useStore((state) => state.progress);
  const xp = useStore((state) => state.xp);
  const review = useStore((state) => state.review);
  const projects = useStore((state) => state.projects);
  const artifacts = useStore((state) => state.artifacts);

  const project = projects[0];
  const projectArtifacts = useMemo(
    () => (project ? artifacts.filter((artifact) => artifact.projectId === project.id) : []),
    [artifacts, project],
  );
  const latestArtifact = useMemo(
    () => [...projectArtifacts].sort((a, b) => b.updatedAt - a.updatedAt)[0],
    [projectArtifacts],
  );

  const completedStages = stages.filter((stage) => stageProgress(stage.id, progress) >= 1).length;
  const activeStageId = currentStageId(progress, profile.diagnostic?.recommendedStart);
  const activeStage = stageById.get(activeStageId) ?? stages[0];
  const due = dueReviews(review, Date.now());
  const level = levelFromXp(xp);
  const overallLearningProgress = stages.length ? completedStages / stages.length : 0;
  const activeStageComplete = stageProgress(activeStage.id, progress) >= 1;

  return (
    <div className="rr-home">
      <section className="rr-home-hero" aria-labelledby="rr-home-title">
        <div className="rr-home-hero__copy">
          <span className="rr-eyebrow">RUANG RISET · BPS KOTA JAKARTA TIMUR</span>
          {profile.name && <p className="rr-home-greeting">Selamat datang kembali, {profile.name}.</p>}
          <h1 id="rr-home-title">Dari ide hingga hasil penelitian, mulai dari satu ruang.</h1>
          <p className="rr-home-hero__description">
            Ruang Riset membantu Anda memahami metode penelitian, merancang studi, memilih analisis,
            mengolah data, dan menyimpan hasil kerja dalam satu alur yang saling terhubung.
          </p>
          <div className="rr-home-hero__actions">
            <Link to="/praktik" className="rr-action rr-action--primary">Mulai mengerjakan penelitian <ArrowRight size={17} /></Link>
            <Link to="/peta" className="rr-action rr-action--secondary">Pelajari statistik <ArrowRight size={16} /></Link>
          </div>
          <p className="rr-home-hero__note">Anda bisa belajar dari dasar atau langsung masuk ke alat sesuai tahap penelitian.</p>
        </div>

        <div className="rr-home-visual" aria-label="Alur kerja dari ide, metode, data, hingga hasil">
          <div className="rr-home-visual__topline"><span>ALUR PENELITIAN</span><span>01 — 04</span></div>
          <div className="rr-home-visual__route">
            <div className="rr-home-visual__node rr-home-visual__node--active"><span><Microscope size={19} /></span><div><strong>Ide</strong><small>Rancang pertanyaan</small></div></div>
            <div className="rr-home-visual__connector" />
            <div className="rr-home-visual__node"><span><ClipboardCheck size={19} /></span><div><strong>Metode</strong><small>Tentukan pendekatan</small></div></div>
            <div className="rr-home-visual__connector" />
            <div className="rr-home-visual__node"><span><Database size={19} /></span><div><strong>Data</strong><small>Olah dan analisis</small></div></div>
            <div className="rr-home-visual__connector" />
            <div className="rr-home-visual__node"><span><FileCheck2 size={19} /></span><div><strong>Hasil</strong><small>Simpan dan laporkan</small></div></div>
          </div>
          <div className="rr-home-visual__footer"><CheckCircle2 size={15} /> Setiap tahap terhubung dengan alat yang sesuai</div>
          <div className="rr-home-visual__glow" />
        </div>
      </section>

      <section className="rr-home-capabilities" aria-labelledby="rr-home-capabilities-title">
        <div className="rr-section-heading">
          <div>
            <span className="rr-eyebrow">APA YANG BISA ANDA LAKUKAN</span>
            <h2 id="rr-home-capabilities-title">Satu aplikasi, empat kebutuhan utama.</h2>
          </div>
          <p>Mulai dari kebutuhan yang sedang Anda hadapi. Tidak perlu membuka semua menu sekaligus.</p>
        </div>
        <div className="rr-capability-grid">
          {CAPABILITIES.map((item, index) => {
            const Icon = item.icon;
            return (
              <article className={`rr-capability-card rr-capability-card--${item.tone}`} key={item.label}>
                <div className="rr-capability-card__top"><span className="rr-capability-card__icon"><Icon size={20} /></span><span>0{index + 1}</span></div>
                <h3>{item.label}</h3>
                <p>{item.description}</p>
                <Link to={item.to}>{item.action} <ArrowRight size={15} /></Link>
              </article>
            );
          })}
        </div>
      </section>

      <section className="rr-home-work-grid" aria-label="Ringkasan aktivitas Anda">
        <article className="rr-project-card">
          <div className="rr-project-card__heading">
            <span className="rr-project-card__icon"><FolderOpen size={20} /></span>
            <div><span className="rr-eyebrow">RUANG KERJA PENELITIAN</span><h2>{project ? project.title : 'Siapkan ruang penelitian Anda'}</h2></div>
          </div>
          <p>
            {project
              ? latestArtifact
                ? `Pekerjaan terakhir: ${latestArtifact.title}. Diperbarui ${new Date(latestArtifact.updatedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}. ${projectArtifacts.length} hasil kerja tersimpan.`
                : 'Ruang penelitian Anda sudah tersedia. Simpan rancangan, rencana analisis, catatan, dan hasil kerja di sini.'
              : 'Mulai susun rancangan penelitian. Hasil kerja yang disimpan akan terkumpul di Ruang Kerja.'}
          </p>
          <Link to={project ? '/workspace' : '/riset'} className="rr-action rr-action--primary rr-project-card__action">
            {project ? 'Buka Ruang Kerja' : 'Mulai merancang'} <ArrowRight size={16} />
          </Link>
        </article>

        <article className="rr-learning-card">
          <div className="rr-learning-card__heading">
            <div><span className="rr-eyebrow">PROGRES BELAJAR</span><h2>Perjalanan kompetensi</h2></div>
            <span className="rr-learning-card__level"><Trophy size={14} /> Level {level.level}</span>
          </div>
          <div className="rr-learning-card__stats">
            <div><strong>{completedStages}<small>/{stages.length}</small></strong><span>Tahap selesai</span></div>
            <div><strong>{due.length}</strong><span>Materi perlu ditinjau</span></div>
            <div><strong>{xp.toLocaleString('id-ID')}</strong><span>Total poin</span></div>
          </div>
          <div className="rr-learning-card__progress-label"><span>Progres jalur belajar</span><strong>{Math.round(overallLearningProgress * 100)}%</strong></div>
          <ProgressBar value={overallLearningProgress} />
          <p className="rr-learning-card__next"><RefreshCw size={14} /> {activeStageComplete ? 'Seluruh tahap telah selesai. Anda dapat meninjau kembali materi kapan saja.' : <>Tahap belajar berikutnya: <strong>{activeStage.short}</strong></>}</p>
          <Link to="/peta" className="rr-text-link">Lihat perjalanan belajar <ArrowRight size={14} /></Link>
        </article>
      </section>

      <details className="rr-home-extras">
        <summary><span><FlaskConical size={17} /> Fitur pendukung lainnya</span><small>Buka bila diperlukan</small></summary>
        <div className="rr-home-extras__grid">
          <Link to="/playground"><FlaskConical size={18} /><span><strong>Simulasi Statistik</strong><small>Eksperimen konsep secara interaktif</small></span><ArrowRight size={15} /></Link>
          <Link to="/video-pembelajaran"><BookOpen size={18} /><span><strong>Video Pembelajaran</strong><small>Penguatan konsep melalui video</small></span><ArrowRight size={15} /></Link>
          <Link to="/modul-pembelajaran"><FileCheck2 size={18} /><span><strong>Perpustakaan Modul</strong><small>Bahan bacaan dan materi PDF</small></span><ArrowRight size={15} /></Link>
          <Link to="/komunitas"><RefreshCw size={18} /><span><strong>Komunitas</strong><small>Berbagi dan berdiskusi</small></span><ArrowRight size={15} /></Link>
        </div>
      </details>

      <p className="rr-home-disclaimer">Ruang Riset merupakan sarana belajar dan pendampingan proses penelitian. Keputusan metodologis tetap perlu ditelaah berdasarkan bukti ilmiah, pedoman institusi, dan arahan pembimbing.</p>
    </div>
  );
}
