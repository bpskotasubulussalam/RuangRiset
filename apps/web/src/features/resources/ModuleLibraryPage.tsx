import { useMemo, useState } from 'react';
import {
  ArrowDownToLine, ArrowUpRight, BookOpen, BookOpenCheck, CheckCircle2, Clock3,
  FileText, LibraryBig, Search, ShieldCheck, Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLearningResources } from '@/lib/resources';
import type { LearningModule } from './resourceData';
import './resources.css';

function ModuleCover({ module, index }: { module: LearningModule; index: number }) {
  const coverClass = `resource-cover resource-cover--${index % 4}`;
  return (
    <div className={coverClass} aria-hidden="true">
      <div className="resource-cover__top"><span>RUANG RISET</span><span>MODUL {String(index + 1).padStart(2, '0')}</span></div>
      <div className="resource-cover__sheet">
        <span className="resource-cover__mark"><FileText size={20} /></span>
        <span className="resource-cover__type">MODUL PEMBELAJARAN · PDF</span>
        <strong>{module.title}</strong>
        <span className="resource-cover__rule" />
        <span className="resource-cover__line resource-cover__line--long" />
        <span className="resource-cover__line" />
        <span className="resource-cover__line resource-cover__line--short" />
        <small>Bahan belajar demonstrasi</small>
      </div>
      <span className="resource-cover__decoration" />
      <span className="resource-cover__pdf">PDF</span>
    </div>
  );
}

function ModuleCard({ module, index }: { module: LearningModule; index: number }) {
  return (
    <article className="resource-module-card resource-module-card--enhanced">
      <ModuleCover module={module} index={index} />
      <div className="resource-module-card__body resource-module-card__body--enhanced">
        <div className="resource-module-card__meta"><span>{module.topic}</span>{module.level && <><span>•</span><span>{module.level}</span></>}</div>
        <h3>{module.title}</h3>
        <p>{module.description}</p>
        <div className="resource-module-stats">
          {module.pages != null && <span><FileText size={14} /> {module.pages} halaman</span>}
          {module.readingTime && <span><Clock3 size={14} /> {module.readingTime}</span>}
          <span>{module.fileSize}</span>
        </div>
        {module.outcomes && <div className="resource-module-outcome"><CheckCircle2 size={14} /> {module.outcomes}</div>}
      </div>
      <div className="resource-module-card__footer">
        <span className="resource-module-index">MATERI {String(index + 1).padStart(2, '0')}</span>
        <div className="resource-module-actions">
          <a href={module.file} target="_blank" rel="noopener noreferrer" className="resource-module-view">Baca PDF <ArrowUpRight size={14} /></a>
          <a href={module.file} download className="resource-download-button"><ArrowDownToLine size={15} /> Unduh</a>
        </div>
      </div>
    </article>
  );
}

export default function ModuleLibraryPage() {
  const { modules } = useLearningResources();
  const categories = useMemo(() => ['Semua', ...new Set(modules.map((module) => module.topic))], [modules]);
  const [category, setCategory] = useState('Semua');
  const [query, setQuery] = useState('');

  const filteredModules = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('id-ID');
    return modules.filter((module) => {
      const matchesCategory = category === 'Semua' || module.topic === category;
      const searchable = `${module.title} ${module.description} ${module.topic} ${module.level ?? ''} ${module.outcomes ?? ''}`.toLocaleLowerCase('id-ID');
      return matchesCategory && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [modules, category, query]);

  const featuredModule = filteredModules[0];
  const supportingModules = filteredModules.slice(1);
  const totalPages = modules.reduce((total, module) => total + (module.pages ?? 0), 0);

  return (
    <div className="resource-page resource-page--library">
      <section className="resource-hero resource-hero--modules resource-hero--library">
        <div className="resource-hero__orb resource-hero__orb--one" />
        <div className="resource-hero__orb resource-hero__orb--two" />
        <div className="resource-hero__content">
          <div className="resource-eyebrow"><span className="resource-eyebrow__dot" /> PENGUATAN KONSEP <span className="resource-eyebrow__slash">/</span> MODUL PEMBELAJARAN</div>
          <div className="resource-hero__heading-row">
            <div>
              <h1 className="resource-hero__title">Satu topik, <span>selangkah lebih paham.</span></h1>
              <p className="resource-hero__description">Pustaka materi ringkas untuk mendampingi proses belajar metodologi penelitian dan statistik. Buka langsung di browser atau simpan PDF untuk dibaca kembali.</p>
            </div>
            <div className="resource-library-hero-art" aria-hidden="true">
              <div className="resource-library-hero-art__back" />
              <div className="resource-library-hero-art__front"><span>PDF</span><FileText size={38} /><i /><i /><i /></div>
              <span className="resource-library-hero-art__spark">✦</span>
            </div>
          </div>
          <div className="resource-hero__meta">
            <span><FileText size={15} /> Materi format PDF</span>
            <span><ShieldCheck size={15} /> Bisa dibaca & diunduh</span>
            <span><BookOpen size={15} /> Disusun berdasarkan topik</span>
          </div>
        </div>
      </section>

      <section className="resource-library-overview" aria-label="Ringkasan pustaka">
        <div><span className="resource-library-overview__icon"><LibraryBig size={17} /></span><span><strong>{modules.length}</strong><small>Modul tersedia</small></span></div>
        <div><span className="resource-library-overview__icon resource-library-overview__icon--green"><BookOpenCheck size={17} /></span><span><strong>{categories.length - 1}</strong><small>Kelompok topik</small></span></div>
        <div><span className="resource-library-overview__icon resource-library-overview__icon--orange"><FileText size={17} /></span><span><strong>{totalPages}</strong><small>Total halaman</small></span></div>
        <div className="resource-library-overview__note"><Sparkles size={16} /><span>Materi dikelola administrator</span></div>
      </section>

      <div className="resource-intro-row resource-intro-row--library">
        <div>
          <span className="resource-section-kicker">PUSTAKA BELAJAR</span>
          <h2 className="resource-section-title">Pilih materi dan mulai belajar</h2>
          <p className="resource-section-copy">Setiap modul dilengkapi ringkasan isi dan berkas PDF yang dapat dibuka.</p>
        </div>
        <Link to="/video-pembelajaran" className="resource-inline-link">Lanjut ke video pembelajaran <ArrowUpRight size={15} /></Link>
      </div>

      <section className="resource-library-tools resource-library-tools--enhanced" aria-label="Pencarian dan filter modul">
        <label className="resource-search resource-search--large">
          <Search size={17} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari judul, topik, atau kompetensi…" aria-label="Cari modul pembelajaran" />
        </label>
        <div className="resource-filter-row">
          {categories.map((item) => (
            <button key={item} type="button" onClick={() => setCategory(item)} className={`resource-filter-chip ${category === item ? 'is-active' : ''}`} aria-pressed={category === item}>{item}</button>
          ))}
        </div>
      </section>

      {featuredModule ? (
        <>
          <section className="resource-featured-module">
            <div className="resource-featured-module__visual">
              <ModuleCover module={featuredModule} index={modules.findIndex((item) => item.id === featuredModule.id)} />
              <div className="resource-featured-module__stamp"><CheckCircle2 size={13} /> PILIHAN MATERI</div>
            </div>
            <div className="resource-featured-module__content">
              <span className="resource-featured-module__eyebrow">MULAI DARI SINI{featuredModule.level ? ` · ${featuredModule.level.toUpperCase()}` : ''}</span>
              <h3>{featuredModule.title}</h3>
              <p>{featuredModule.description}</p>
              <div className="resource-featured-module__facts">{featuredModule.pages != null && <span><FileText size={15} /> {featuredModule.pages} halaman</span>}{featuredModule.readingTime && <span><Clock3 size={15} /> {featuredModule.readingTime}</span>}<span>{featuredModule.fileSize}</span></div>
              <div className="resource-featured-module__outcome"><strong>Setelah mempelajari modul ini</strong><span>{featuredModule.outcomes ?? 'Memahami konsep inti dan istilah penting pada topik.'}</span></div>
              <div className="resource-featured-module__actions"><a href={featuredModule.file} target="_blank" rel="noopener noreferrer" className="resource-featured-module__primary">Buka materi PDF <ArrowUpRight size={15} /></a><a href={featuredModule.file} download className="resource-featured-module__secondary"><ArrowDownToLine size={15} /> Unduh</a></div>
            </div>
          </section>

          {supportingModules.length > 0 && <div className="resource-list-heading"><div><span className="resource-section-kicker">LANJUTKAN EKSPLORASI</span><h2>Materi lainnya</h2></div><span>{supportingModules.length} modul</span></div>}
          {supportingModules.length > 0 && <div className="resource-module-grid resource-module-grid--enhanced">{supportingModules.map((module) => <ModuleCard key={module.id} module={module} index={modules.findIndex((item) => item.id === module.id)} />)}</div>}
        </>
      ) : (
        <div className="resource-empty-state resource-empty-state--library">
          <div className="resource-empty-state__icon"><Search size={23} /></div>
          <h3>Materi belum ditemukan</h3>
          <p>Coba kata kunci atau kategori lain. Materi baru akan ditampilkan di sini setelah ditambahkan ke pustaka.</p>
          <button type="button" onClick={() => { setQuery(''); setCategory('Semua'); }}>Tampilkan semua modul</button>
        </div>
      )}

      <section className="resource-library-note resource-library-note--enhanced">
        <span className="resource-library-note__icon"><CheckCircle2 size={18} /></span>
        <div><strong>Gunakan materi secara kritis</strong><p>Pastikan setiap berkas yang diterbitkan telah ditelaah, memiliki sumber yang jelas, serta menggunakan versi materi yang disetujui pengelola.</p></div>
      </section>
      <p className="resource-footnote">Modul PDF dikelola oleh administrator melalui Dashboard Admin. Materi yang dipublikasikan akan otomatis tersedia pada pustaka ini.</p>
    </div>
  );
}
