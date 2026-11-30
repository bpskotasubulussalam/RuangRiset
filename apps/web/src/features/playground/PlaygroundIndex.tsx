import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Calculator,
  Check,
  CircleHelp,
  FlaskConical,
  Gauge,
  Grid3X3,
  Layers,
  ScatterChart,
  Sparkles,
  Target,
  TrendingUp,
  WifiOff,
  type LucideIcon,
} from 'lucide-react';
import { SIMS } from '@risetku/sim';
import { SIM_META, skillById } from '@/content';
import { useStore } from '@/lib/store';
import { Chip } from '@/components/ui';

const ICONS: Record<string, LucideIcon> = {
  Bell,
  Layers,
  ScatterChart,
  TrendingUp,
  Gauge,
  Target,
  Grid3X3,
  Calculator,
  FlaskConical,
};

const TONES: Record<string, string> = {
  'normal-distribution': 'normal',
  'sampling-clt': 'sampling',
  'correlation-guess': 'correlation',
  'regression-play': 'regression',
  'pvalue-lab': 'pvalue',
  'ci-capture': 'interval',
  'sampling-methods': 'methods',
  'descriptive-stats': 'sampling',
  'power-lab': 'regression',
};

export default function PlaygroundIndex() {
  const progress = useStore((s) => s.progress);
  const doneCount = SIMS.filter((s) => progress[`sim:${s.id}`]?.state === 'done').length;
  const completionRate = SIMS.length ? Math.round((doneCount / SIMS.length) * 100) : 0;

  return (
    <div className="playground-page">
      <section className="playground-hero">
        <div className="playground-hero__copy">
          <div className="playground-kicker"><Sparkles size={14} /> LABORATORIUM BELAJAR INTERAKTIF</div>
          <h1>Simulasi Statistik</h1>
          <p>
            Ubah parameter, buat prediksi, lalu lihat bagaimana data merespons. Pelajari konsep statistik
            melalui eksperimen yang bisa Anda kendalikan sendiri.
          </p>
          <div className="playground-hero__meta">
            <span className="playground-hero__meta-icon"><WifiOff size={15} /></span>
            <span>Diproses langsung di perangkat. Dapat digunakan tanpa mengirim data ke server.</span>
          </div>
        </div>
        <div className="playground-hero__visual" aria-hidden="true">
          <div className="playground-orbit playground-orbit--one" />
          <div className="playground-orbit playground-orbit--two" />
          <div className="playground-hero__symbol playground-hero__symbol--main"><TrendingUp size={47} strokeWidth={1.5} /></div>
          <span className="playground-float playground-float--mu">μ</span>
          <span className="playground-float playground-float--sigma">σ</span>
          <span className="playground-float playground-float--r">r = 0,82</span>
        </div>
        <div className="playground-hero__bottom">
          <div className="playground-progress-copy">
            <span>Perjalanan simulasi Anda</span>
            <strong>{doneCount} dari {SIMS.length} selesai</strong>
          </div>
          <div className="playground-progress-track" role="progressbar" aria-valuenow={completionRate} aria-valuemin={0} aria-valuemax={100} aria-label="Penyelesaian simulasi">
            <span style={{ width: `${completionRate}%` }} />
          </div>
          <span className="playground-progress-rate">{completionRate}%</span>
        </div>
      </section>

      <section className="playground-method" aria-label="Alur belajar simulasi">
        <div className="playground-method__intro">
          <span className="playground-section-kicker">BELAJAR DENGAN SIKLUS EKSPERIMEN</span>
          <h2>Jangan hanya membaca. Coba dan buktikan.</h2>
          <p>Setiap simulasi dirancang untuk mengajak Anda berpikir sebelum melihat hasil.</p>
        </div>
        <div className="playground-method__steps">
          <article className="playground-method-step">
            <span className="playground-method-step__number">01</span>
            <div><strong>Prediksi</strong><span>Perkirakan hasil sebelum grafik dibuka.</span></div>
          </article>
          <article className="playground-method-step">
            <span className="playground-method-step__number">02</span>
            <div><strong>Observasi</strong><span>Ubah parameter dan amati pola data.</span></div>
          </article>
          <article className="playground-method-step">
            <span className="playground-method-step__number">03</span>
            <div><strong>Jelaskan</strong><span>Uji pemahaman dan tarik kesimpulan.</span></div>
          </article>
        </div>
      </section>

      <section className="playground-library">
        <div className="playground-library__heading">
          <div>
            <span className="playground-section-kicker">PILIH LABORATORIUM</span>
            <h2>Eksplorasi konsep statistik</h2>
            <p>Pilih topik yang ingin Anda pahami lebih dalam. Anda dapat mengulang simulasi kapan saja.</p>
          </div>
          <Chip className="playground-count-chip">{SIMS.length} simulasi tersedia</Chip>
        </div>

        <div className="playground-grid">
          {SIMS.map((sim, index) => {
            const meta = SIM_META[sim.id];
            const Icon = ICONS[meta?.icon ?? 'Bell'] ?? Bell;
            const done = progress[`sim:${sim.id}`]?.state === 'done';
            const tone = TONES[sim.id] ?? 'normal';
            return (
              <Link key={sim.id} to={`/playground/${sim.id}`} className={`playground-card playground-card--${tone}`}>
                <div className="playground-card__top">
                  <span className="playground-card__index">LAB {String(index + 1).padStart(2, '0')}</span>
                  {done ? (
                    <span className="playground-card__status"><Check size={12} /> Selesai</span>
                  ) : (
                    <span className="playground-card__status playground-card__status--new">Belum dicoba</span>
                  )}
                </div>
                <div className="playground-card__icon"><Icon size={25} strokeWidth={1.8} /></div>
                <div className="playground-card__body">
                  <h3>{meta?.title ?? sim.title}</h3>
                  <p>{meta?.desc ?? sim.description}</p>
                </div>
                <div className="playground-card__footer">
                  <div className="playground-card__skills">
                    {sim.skills.map((sk) => (
                      <span key={sk}>{skillById.get(sk)?.name ?? sk}</span>
                    ))}
                  </div>
                  <span className="playground-card__open">Buka <ArrowRight size={15} /></span>
                </div>
                <div className="playground-card__progress"><span className={done ? 'is-complete' : ''} /></div>
              </Link>
            );
          })}
        </div>
      </section>

      <aside className="playground-help">
        <span className="playground-help__icon"><CircleHelp size={19} /></span>
        <div>
          <strong>Belum yakin harus mulai dari mana?</strong>
          <p>Ikuti urutan nomor LAB: ringkasan data, distribusi normal, sampling, pendugaan dan uji hipotesis, lalu korelasi dan regresi.</p>
        </div>
        <span className="playground-help__hint">Pilih sesuai kebutuhan belajar</span>
      </aside>
    </div>
  );
}
