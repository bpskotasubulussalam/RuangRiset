import { useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, CheckCircle2, CirclePlay, ExternalLink, Search, Sparkles, Youtube } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLearningResources } from '@/lib/resources';
import './resources.css';

export default function VideoLearningPage() {
  const { videos } = useLearningResources();
  const categories = useMemo(() => ['Semua', ...new Set(videos.map((video) => video.category))], [videos]);
  const [activeVideoId, setActiveVideoId] = useState('');
  const [category, setCategory] = useState('Semua');
  const [query, setQuery] = useState('');

  const filteredVideos = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('id-ID');
    return videos.filter((video) => {
      const matchesCategory = category === 'Semua' || video.category === category;
      const searchable = `${video.title} ${video.creator} ${video.description} ${video.tags.join(' ')}`.toLocaleLowerCase('id-ID');
      return matchesCategory && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [videos, category, query]);

  const activeVideo = filteredVideos.find((video) => video.id === activeVideoId) ?? filteredVideos[0];

  return (
    <div className="resource-page">
      <section className="resource-hero resource-hero--video">
        <div className="resource-hero__orb resource-hero__orb--one" />
        <div className="resource-hero__orb resource-hero__orb--two" />
        <div className="resource-hero__content">
          <div className="resource-eyebrow"><span className="resource-eyebrow__dot" /> PENGUATAN KONSEP <span className="resource-eyebrow__slash">/</span> VIDEO PEMBELAJARAN</div>
          <div className="resource-hero__heading-row">
            <div>
              <h1 className="resource-hero__title">Belajar lewat <span>video.</span></h1>
              <p className="resource-hero__description">Perkuat pemahaman metode penelitian melalui video pilihan. Tonton materi, catat ide penting, lalu lanjutkan dengan praktik di Ruang Riset.</p>
            </div>
            <div className="resource-hero__illustration resource-hero__illustration--video" aria-hidden="true">
              <span className="resource-hero__illustration-disc"><CirclePlay size={39} strokeWidth={1.6} /></span>
              <span className="resource-hero__spark resource-hero__spark--one">✦</span>
              <span className="resource-hero__spark resource-hero__spark--two">✧</span>
            </div>
          </div>
          <div className="resource-hero__meta">
            <span><Youtube size={15} /> Video dari YouTube</span>
            <span><BookOpen size={15} /> Belajar sesuai topik</span>
            <span><CheckCircle2 size={15} /> Bisa diputar langsung</span>
          </div>
        </div>
      </section>

      <div className="resource-intro-row">
        <div>
          <span className="resource-section-kicker">RUANG TONTON</span>
          <h2 className="resource-section-title">Pilih materi dan mulai belajar</h2>
          <p className="resource-section-copy">Pilih video dari daftar untuk memutarnya di panel utama.</p>
        </div>
        <Link to="/modul-pembelajaran" className="resource-inline-link">Buka modul PDF <ArrowUpRight size={15} /></Link>
      </div>

      <div className="resource-video-layout">
        <section className="resource-player-card" aria-label="Pemutar video pembelajaran">
          {activeVideo ? (
            <>
              <div className="resource-player-frame">
                <iframe
                  key={activeVideo.id}
                  src={`https://www.youtube-nocookie.com/embed/${activeVideo.youtubeId}?rel=0&modestbranding=1&playsinline=1`}
                  title={activeVideo.title}
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
              <div className="resource-player-details">
                <div className="resource-player-details__topline">
                  <span className="resource-topic-pill">{activeVideo.category}</span>
                  <a href={`https://www.youtube.com/watch?v=${activeVideo.youtubeId}`} target="_blank" rel="noopener noreferrer" className="resource-outbound-link">Buka di YouTube <ExternalLink size={13} /></a>
                </div>
                <h3>{activeVideo.title}</h3>
                <p className="resource-player-creator">Sumber video: {activeVideo.creator}</p>
                <p className="resource-player-description">{activeVideo.description}</p>
                <div className="resource-tags">{activeVideo.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
              </div>
            </>
          ) : (
            <div className="resource-empty-state">
              <div className="resource-empty-state__icon"><Search size={23} /></div>
              <h3>Video tidak ditemukan</h3>
              <p>Coba kata kunci atau kategori lain untuk menemukan materi yang sesuai.</p>
              <button type="button" onClick={() => { setQuery(''); setCategory('Semua'); }}>Tampilkan semua video</button>
            </div>
          )}
        </section>

        <aside className="resource-video-list-panel">
          <div className="resource-video-list-panel__heading">
            <div><span className="resource-section-kicker">DAFTAR VIDEO</span><h3>Materi pilihan</h3></div>
            <span className="resource-count-pill">{filteredVideos.length} video</span>
          </div>
          <label className="resource-search">
            <Search size={16} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari topik video..." aria-label="Cari video pembelajaran" />
          </label>
          <div className="resource-filter-row" aria-label="Filter kategori video">
            {categories.map((item) => (
              <button key={item} type="button" onClick={() => setCategory(item)} className={`resource-filter-chip ${category === item ? 'is-active' : ''}`} aria-pressed={category === item}>{item}</button>
            ))}
          </div>
          <div className="resource-video-list">
            {filteredVideos.map((video, index) => {
              const selected = activeVideo?.id === video.id;
              return (
                <button key={video.id} type="button" onClick={() => setActiveVideoId(video.id)} className={`resource-video-item ${selected ? 'is-selected' : ''}`} aria-pressed={selected}>
                  <span className="resource-video-thumb">
                    <img src={`https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`} alt="" loading="lazy" />
                    <span className="resource-video-thumb__play"><CirclePlay size={21} /></span>
                  </span>
                  <span className="resource-video-item__body">
                    <span className="resource-video-item__category">{video.category}</span>
                    <strong>{video.title}</strong>
                    <small>{video.creator}</small>
                  </span>
                  <span className="resource-video-item__number">{String(index + 1).padStart(2, '0')}</span>
                </button>
              );
            })}
            {filteredVideos.length === 0 && <p className="resource-list-empty">Belum ada video pada pencarian ini.</p>}
          </div>
        </aside>
      </div>

      <section className="resource-tip-strip">
        <span className="resource-tip-strip__icon"><Sparkles size={18} /></span>
        <p><strong>Tips belajar:</strong> setelah menonton, tuliskan satu konsep baru dan satu pertanyaan yang masih ingin kamu dalami. Kamu bisa melanjutkan dengan <Link to="/playground">Simulasi Statistik</Link> atau mengunduh bahan bacaan di <Link to="/modul-pembelajaran">Modul Pembelajaran</Link>.</p>
      </section>
      <p className="resource-footnote">Video dikelola melalui Dashboard Admin. Perubahan katalog akan ditampilkan pada halaman ini tanpa perlu mengubah kode aplikasi.</p>
    </div>
  );
}
