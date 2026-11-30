import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowUpRight, BadgeCheck, Bookmark, CalendarDays, CalendarPlus, CheckCircle2, Clock3,
  ExternalLink, Filter, Globe2, GraduationCap, HelpCircle, MapPin, MessageCircle,
  MessageSquareText, MonitorPlay, Plus, Search, Send, ShieldCheck, Sparkles, ThumbsUp,
  Users, Wrench,
} from 'lucide-react';
import { apiRequest, type AppUser, type CommunityEvent, type CommunityThread, type CommunityReply } from '@/lib/api';
import { Button, Dialog } from '@/components/ui';
import './community.css';

const CATEGORIES = ['Semua topik', 'Metodologi', 'Sampling', 'Analisis Data', 'Instrumen', 'Penulisan'];
const EVENT_CATEGORIES = ['Semua event', 'Webinar', 'Pelatihan', 'Workshop', 'Seminar'] as const;
type CommunityView = 'forum' | 'events';
type EventSchedule = 'upcoming' | 'past' | 'all';

function relativeDate(timestamp: number) {
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60_000));
  if (minutes < 1) return 'Baru saja';
  if (minutes < 60) return `${minutes} menit lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari lalu`;
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(timestamp);
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'PS';
}

function formatEventDate(value: number, long = false) {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta', weekday: long ? 'long' : 'short', day: 'numeric', month: long ? 'long' : 'short', year: 'numeric',
  }).format(value);
}

function formatEventTime(value: number) {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(value);
}

function calendarDate(value: number) {
  return new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function googleCalendarUrl(event: CommunityEvent) {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Ruang Riset · ${event.title}`,
    dates: `${calendarDate(event.startAt)}/${calendarDate(event.endAt)}`,
    details: event.description,
    location: event.location || event.mode,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function eventIcon(category: CommunityEvent['category']) {
  if (category === 'Webinar') return MonitorPlay;
  if (category === 'Pelatihan') return GraduationCap;
  if (category === 'Workshop') return Wrench;
  return CalendarDays;
}

function EventCard({ event, onOpen }: { event: CommunityEvent; onOpen: (event: CommunityEvent) => void }) {
  const EventIcon = eventIcon(event.category);
  const now = Date.now();
  const isPast = event.endAt < now;
  const isOngoing = event.startAt <= now && event.endAt >= now;
  return (
    <article className={`community-event-card community-event-card--${event.category.toLocaleLowerCase('id-ID')}`}>
      <div className="community-event-card__cover">
        <div className="community-event-card__cover-top"><span>AGENDA RUANG RISET</span><span className={isPast ? 'is-past' : isOngoing ? 'is-ongoing' : 'is-upcoming'}>{isPast ? 'Selesai' : isOngoing ? 'Sedang berlangsung' : 'Akan datang'}</span></div>
        <div className="community-event-card__cover-bottom"><span className="community-event-card__icon"><EventIcon size={23} /></span><span>{event.category}</span></div>
        <span className="community-event-card__decoration" aria-hidden="true" />
      </div>
      <div className="community-event-card__body">
        <div className="community-event-card__meta"><span><CalendarDays size={14} /> {formatEventDate(event.startAt)}</span><span><Clock3 size={14} /> {formatEventTime(event.startAt)} WIB</span></div>
        <h3>{event.title}</h3>
        <p>{event.summary}</p>
        <div className="community-event-card__facts">
          <span>{event.mode === 'Online' ? <Globe2 size={14} /> : <MapPin size={14} />}{event.mode}{event.location ? ` · ${event.location}` : ''}</span>
          {event.speaker && <span><Users size={14} /> {event.speaker}</span>}
        </div>
        <div className="community-event-card__footer">
          <button type="button" onClick={() => onOpen(event)}>Detail event <ArrowUpRight size={14} /></button>
          {event.registrationUrl && !isPast
            ? <a href={event.registrationUrl} target="_blank" rel="noopener noreferrer">Daftar <ExternalLink size={13} /></a>
            : <span className="community-event-card__registration">{isPast ? 'Kegiatan selesai' : 'Info pendaftaran menyusul'}</span>}
        </div>
      </div>
    </article>
  );
}

export default function CommunityPage({ user }: { user: AppUser }) {
  const profileName = user.name;
  const [searchParams, setSearchParams] = useSearchParams();
  const activeView: CommunityView = searchParams.get('tab') === 'events' ? 'events' : 'forum';
  const [threads, setThreads] = useState<CommunityThread[]>([]);
  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsLoadError, setEventsLoadError] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Semua topik');
  const [sortBy, setSortBy] = useState<'newest' | 'popular' | 'unanswered'>('newest');
  const [composerOpen, setComposerOpen] = useState(false);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [activeEventId, setActiveEventId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [draftCategory, setDraftCategory] = useState('Metodologi');
  const [draftTags, setDraftTags] = useState('');
  const [replyDraft, setReplyDraft] = useState('');
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [eventQuery, setEventQuery] = useState('');
  const [eventCategory, setEventCategory] = useState<(typeof EVENT_CATEGORIES)[number]>('Semua event');
  const [eventSchedule, setEventSchedule] = useState<EventSchedule>('upcoming');

  useEffect(() => {
    let cancelled = false;
    void apiRequest<{ threads: CommunityThread[] }>('/api/community/threads')
      .then(({ threads: serverThreads }) => { if (!cancelled) setThreads(serverThreads); })
      .catch((error) => {
        if (!cancelled) setNotice(error instanceof Error ? error.message : 'Server komunitas tidak dapat dihubungi.');
      });
    void apiRequest<{ events: CommunityEvent[] }>('/api/community/events')
      .then(({ events: serverEvents }) => {
        if (!cancelled) {
          setEvents(serverEvents.filter((event) => event.status === 'published'));
          setEventsLoadError('');
        }
      })
      .catch((error) => {
        if (!cancelled) {
          const message = error instanceof Error ? error.message : 'Agenda event tidak dapat dimuat.';
          setEventsLoadError(message);
          setNotice(message);
        }
      })
      .finally(() => { if (!cancelled) setEventsLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const activeThread = threads.find((thread) => thread.id === activeThreadId) ?? null;
  const activeEvent = events.find((event) => event.id === activeEventId) ?? null;
  const visibleThreads = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('id-ID');
    const filtered = threads.filter((thread) => {
      const categoryMatch = category === 'Semua topik' || thread.category === category;
      const searchText = `${thread.title} ${thread.body} ${thread.author} ${thread.category} ${thread.tags.join(' ')}`.toLocaleLowerCase('id-ID');
      return categoryMatch && (!normalized || searchText.includes(normalized));
    });
    return filtered.sort((a, b) => {
      if (sortBy === 'popular') return (b.votes + b.replies.length * 2) - (a.votes + a.replies.length * 2);
      if (sortBy === 'unanswered') return Number(a.replies.length > 0) - Number(b.replies.length > 0) || b.createdAt - a.createdAt;
      return b.createdAt - a.createdAt;
    });
  }, [threads, query, category, sortBy]);

  const visibleEvents = useMemo(() => {
    const now = Date.now();
    const normalized = eventQuery.trim().toLocaleLowerCase('id-ID');
    return events.filter((event) => {
      const isPast = event.endAt < now;
      const scheduleMatch = eventSchedule === 'all' || (eventSchedule === 'past' ? isPast : !isPast);
      const categoryMatch = eventCategory === 'Semua event' || event.category === eventCategory;
      const searchText = `${event.title} ${event.summary} ${event.description} ${event.category} ${event.speaker} ${event.location}`.toLocaleLowerCase('id-ID');
      return scheduleMatch && categoryMatch && (!normalized || searchText.includes(normalized));
    }).sort((a, b) => {
      if (eventSchedule === 'past') return b.startAt - a.startAt;
      if (eventSchedule === 'all') {
        const aPast = a.endAt < now;
        const bPast = b.endAt < now;
        if (aPast !== bPast) return Number(aPast) - Number(bPast);
        return aPast ? b.startAt - a.startAt : a.startAt - b.startAt;
      }
      return a.startAt - b.startAt;
    });
  }, [events, eventQuery, eventCategory, eventSchedule]);

  const replyCount = threads.reduce((total, thread) => total + thread.replies.length, 0);
  const solvedCount = threads.filter((thread) => thread.solved).length;
  const upcomingEvents = events.filter((event) => event.endAt >= Date.now());
  const onlineEvents = upcomingEvents.filter((event) => event.mode === 'Online').length;

  const toggleView = (view: CommunityView) => {
    const nextParams = new URLSearchParams(searchParams);
    if (view === 'events') nextParams.set('tab', 'events');
    else nextParams.delete('tab');
    setSearchParams(nextParams, { replace: true });
  };

  const toggleLike = async (threadId: string) => {
    try {
      const { thread } = await apiRequest<{ thread: CommunityThread }>(`/api/community/threads/${encodeURIComponent(threadId)}/vote`, { method: 'POST' });
      setThreads((current) => current.map((item) => item.id === threadId ? thread : item));
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Dukungan tidak dapat disimpan.'); }
  };

  const publishQuestion = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = draftTitle.trim();
    const body = draftBody.trim();
    if (title.length < 12) { setFormError('Judul minimal 12 karakter agar konteks pertanyaan jelas.'); return; }
    if (body.length < 30) { setFormError('Detail pertanyaan minimal 30 karakter. Sertakan konteks penelitian yang relevan.'); return; }
    const tags = draftTags.split(',').map((tag) => tag.trim()).filter(Boolean).slice(0, 4);
    let newThread: CommunityThread;
    try {
      const result = await apiRequest<{ thread: CommunityThread }>('/api/community/threads', {
        method: 'POST', body: JSON.stringify({ title, body, category: draftCategory, tags }),
      });
      newThread = result.thread;
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Pertanyaan gagal dipublikasikan.');
      return;
    }
    setThreads((current) => [newThread, ...current]);
    setComposerOpen(false);
    setDraftTitle(''); setDraftBody(''); setDraftTags(''); setDraftCategory('Metodologi'); setFormError('');
    setCategory('Semua topik'); setSortBy('newest'); setQuery('');
    setNotice('Pertanyaan berhasil dipublikasikan ke komunitas.');
    setActiveThreadId(newThread.id);
    window.setTimeout(() => setNotice(''), 4200);
  };

  const publishReply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = replyDraft.trim();
    if (!body || !activeThreadId) return;
    try {
      const result = await apiRequest<{ reply: CommunityReply }>(`/api/community/threads/${encodeURIComponent(activeThreadId)}/replies`, {
        method: 'POST', body: JSON.stringify({ body }),
      });
      setThreads((current) => current.map((thread) => thread.id === activeThreadId
        ? { ...thread, replies: [...thread.replies, result.reply] }
        : thread));
      setReplyDraft('');
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Tanggapan gagal dikirim.'); }
  };

  const toggleSolved = async (threadId: string) => {
    const current = threads.find((thread) => thread.id === threadId);
    if (!current) return;
    try {
      const result = await apiRequest<{ thread: CommunityThread }>(`/api/community/threads/${encodeURIComponent(threadId)}/solved`, {
        method: 'PATCH', body: JSON.stringify({ solved: !current.solved }),
      });
      setThreads((items) => items.map((thread) => thread.id === threadId ? result.thread : thread));
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Status diskusi gagal diperbarui.'); }
  };

  return (
    <div className="community-page">
      <section className="community-hero">
        <div className="community-hero__glow community-hero__glow--one" />
        <div className="community-hero__glow community-hero__glow--two" />
        <div className="community-hero__content">
          <div className="community-eyebrow"><span /> RUANG KOLABORASI PENELITIAN <span className="community-demo-pill">KOMUNITAS RUANG RISET</span></div>
          <div className="community-hero__main">
            <div>
              {activeView === 'forum' ? <h1>Belajar bersama,<br /><em>bertumbuh bersama.</em></h1> : <h1>Temukan agenda,<br /><em>perluas wawasan.</em></h1>}
              <p>{activeView === 'forum'
                ? 'Tempat bertanya, bertukar gagasan, dan menemukan sudut pandang baru seputar statistik serta metodologi penelitian.'
                : 'Ikuti webinar, pelatihan, dan kegiatan pengembangan kapasitas yang diselenggarakan Ruang Riset.'}</p>
              <button className="community-hero__cta" type="button" onClick={() => activeView === 'forum' ? setComposerOpen(true) : document.getElementById('community-event-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
                {activeView === 'forum' ? <><Plus size={17} /> Ajukan pertanyaan</> : <><CalendarDays size={17} /> Lihat agenda</>} <ArrowUpRight size={15} />
              </button>
            </div>
            <div className="community-hero-art" aria-hidden="true">
              <div className="community-hero-art__orbit community-hero-art__orbit--outer" />
              <div className="community-hero-art__orbit community-hero-art__orbit--inner" />
              <span className="community-hero-art__bubble community-hero-art__bubble--one"><MessageCircle size={23} /></span>
              <span className="community-hero-art__bubble community-hero-art__bubble--two"><Users size={20} /></span>
              <span className="community-hero-art__bubble community-hero-art__bubble--three"><Sparkles size={17} /></span>
              <div className="community-hero-art__core">{activeView === 'forum' ? <Users size={42} strokeWidth={1.4} /> : <CalendarDays size={42} strokeWidth={1.4} />}<span>{activeView === 'forum' ? <>IDEA<br />SHARING</> : <>LEARN<br />TOGETHER</>}</span></div>
            </div>
          </div>
          <div className="community-hero__metrics">
            {activeView === 'forum' ? <>
              <div><strong>{threads.length}</strong><span>Diskusi tersedia</span></div>
              <div><strong>{replyCount}</strong><span>Tanggapan</span></div>
              <div><strong>{solvedCount}</strong><span>Diskusi terjawab</span></div>
              <div className="community-hero__metric-note"><ShieldCheck size={16} /> Ruang belajar yang saling menghargai</div>
            </> : <>
              <div><strong>{events.length}</strong><span>Event diterbitkan</span></div>
              <div><strong>{upcomingEvents.length}</strong><span>Agenda mendatang</span></div>
              <div><strong>{onlineEvents}</strong><span>Event online</span></div>
              <div className="community-hero__metric-note"><ShieldCheck size={16} /> Agenda resmi Ruang Riset</div>
            </>}
          </div>
        </div>
      </section>

      <nav className="community-view-tabs" aria-label="Menu komunitas">
        <button type="button" className={activeView === 'forum' ? 'is-active' : ''} onClick={() => toggleView('forum')} aria-pressed={activeView === 'forum'}><MessageCircle size={17} /> Forum Diskusi <span>{threads.length}</span></button>
        <button type="button" className={activeView === 'events' ? 'is-active' : ''} onClick={() => toggleView('events')} aria-pressed={activeView === 'events'}><CalendarDays size={17} /> Event & Pelatihan <span>{events.length}</span></button>
      </nav>

      {notice && <div className="community-notice" role="status"><CheckCircle2 size={17} /> {notice}</div>}

      {activeView === 'forum' ? <div className="community-main-layout">
        <section className="community-feed">
          <div className="community-section-heading">
            <div><span className="community-kicker">FORUM DISKUSI</span><h2>Jelajahi percakapan</h2><p>Temukan pertanyaan yang relevan atau mulai diskusi baru.</p></div>
            <Button onClick={() => setComposerOpen(true)}><Plus size={17} /> Buat pertanyaan</Button>
          </div>

          <label className="community-search"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari pertanyaan, topik, atau nama peserta…" /><kbd>/</kbd></label>

          <div className="community-filter-bar">
            <div className="community-category-list" aria-label="Filter kategori">
              {CATEGORIES.map((item) => <button type="button" key={item} className={category === item ? 'is-active' : ''} onClick={() => setCategory(item)} aria-pressed={category === item}>{item}</button>)}
            </div>
            <label className="community-sort"><Filter size={14} /><select value={sortBy} onChange={(event) => setSortBy(event.target.value as 'newest' | 'popular' | 'unanswered')} aria-label="Urutkan diskusi"><option value="newest">Terbaru</option><option value="popular">Paling ramai</option><option value="unanswered">Belum ada jawaban</option></select></label>
          </div>

          <div className="community-thread-list">
            {visibleThreads.length ? visibleThreads.map((thread) => (
              <article key={thread.id} className="community-thread-card">
                <div className="community-thread-card__topline"><span className="community-category-tag">{thread.category}</span>{thread.solved ? <span className="community-solved-tag"><CheckCircle2 size={12} /> Terjawab</span> : <span className="community-open-tag"><HelpCircle size={12} /> Diskusi terbuka</span>}</div>
                <button className="community-thread-card__title" type="button" onClick={() => setActiveThreadId(thread.id)}>{thread.title}</button>
                <p className="community-thread-card__excerpt">{thread.body}</p>
                <div className="community-thread-card__tags">{thread.tags.map((tag) => <span key={tag}>#{tag.replace(/\s+/g, '')}</span>)}</div>
                <div className="community-thread-card__footer">
                  <div className="community-author"><span className="community-avatar">{initials(thread.author)}</span><span><strong>{thread.author}</strong><small>{relativeDate(thread.createdAt)}{thread.isDemo ? ' · Contoh' : ''}</small></span></div>
                  <div className="community-thread-actions">
                    <button type="button" className={thread.liked ? 'is-liked' : ''} onClick={() => toggleLike(thread.id)} aria-label={thread.liked ? 'Batalkan dukungan' : 'Dukung pertanyaan'}><ThumbsUp size={15} /> {thread.votes}</button>
                    <button type="button" onClick={() => setActiveThreadId(thread.id)} aria-label="Lihat tanggapan"><MessageCircle size={15} /> {thread.replies.length}</button>
                    <button type="button" className="community-open-detail" onClick={() => setActiveThreadId(thread.id)}>Buka diskusi <ArrowUpRight size={13} /></button>
                  </div>
                </div>
              </article>
            )) : (
              <div className="community-empty"><div><Search size={23} /></div><strong>Belum ada diskusi yang cocok</strong><p>Coba kata kunci atau kategori lain, atau mulai pertanyaan baru.</p><button type="button" onClick={() => { setQuery(''); setCategory('Semua topik'); }}>Hapus filter</button></div>
            )}
          </div>
          <p className="community-result-count">Menampilkan {visibleThreads.length} dari {threads.length} diskusi</p>
        </section>

        <aside className="community-sidebar">
          <section className="community-side-card community-side-card--welcome">
            <div className="community-side-card__icon"><Users size={19} /></div><span className="community-kicker">KOMUNITAS RUANG RISET</span>
            <h3>Ruang aman untuk bertanya dan berbagi.</h3>
            <p>Diskusi yang baik membantu semua peserta memahami proses penelitian dengan lebih terarah.</p>
            <button type="button" onClick={() => setComposerOpen(true)}>Mulai diskusi <ArrowUpRight size={14} /></button>
          </section>
          <section className="community-side-card">
            <div className="community-side-heading"><h3>Topik populer</h3><Bookmark size={16} /></div>
            {[
              { name: 'Pemilihan metode analisis', count: '12 diskusi', category: 'Analisis Data' },
              { name: 'Teknik sampling', count: '8 diskusi', category: 'Sampling' },
              { name: 'Instrumen penelitian', count: '6 diskusi', category: 'Instrumen' },
              { name: 'Rumusan masalah', count: '5 diskusi', category: 'Metodologi' },
            ].map((topic) => <button className="community-popular-topic" key={topic.name} type="button" onClick={() => { setCategory(topic.category); setQuery(''); }}><span><strong>{topic.name}</strong><small>{topic.count}</small></span><ArrowUpRight size={14} /></button>)}
          </section>
          <section className="community-guideline-card"><div><BadgeCheck size={17} /><strong>Etika berdiskusi</strong></div><ul><li>Gunakan judul yang spesifik dan deskriptif.</li><li>Sertakan konteks serta informasi yang relevan.</li><li>Hargai pendapat dan hindari membagikan data pribadi.</li><li>Berikan sumber saat mengutip referensi.</li></ul></section>
          <div className="community-demo-note"><Sparkles size={16} /><p><strong>Komunitas aktif</strong><br />Diskusi, tanggapan, dan dukungan tersimpan pada server agar dapat dibaca oleh seluruh pengguna.</p></div>
        </aside>
      </div> : <section className="community-events" id="community-event-list">
        <div className="community-section-heading">
          <div><span className="community-kicker">AGENDA & PENGEMBANGAN KAPASITAS</span><h2>Event Ruang Riset</h2><p>Ikuti kegiatan untuk memperdalam pengetahuan dan keterampilan penelitian.</p></div>
          <span className="community-event-total"><CalendarDays size={15} /> {events.length} event tersedia</span>
        </div>
        <div className="community-event-toolbar">
          <label className="community-search"><Search size={18} /><input value={eventQuery} onChange={(event) => setEventQuery(event.target.value)} placeholder="Cari judul, tema, narasumber…" /></label>
          <label className="community-event-schedule"><span>Waktu</span><select value={eventSchedule} onChange={(event) => setEventSchedule(event.target.value as EventSchedule)}><option value="upcoming">Akan datang</option><option value="past">Telah berlangsung</option><option value="all">Semua jadwal</option></select></label>
        </div>
        <div className="community-event-categories" role="group" aria-label="Filter jenis event">
          {EVENT_CATEGORIES.map((item) => <button type="button" key={item} className={eventCategory === item ? 'is-active' : ''} onClick={() => setEventCategory(item)} aria-pressed={eventCategory === item}>{item}</button>)}
        </div>

        <div className="community-events-layout">
          <div className="community-event-grid">
            {eventsLoading ? (
              <div className="community-event-loading" role="status"><span /><strong>Memuat agenda Ruang Riset…</strong><p>Menyiapkan informasi event yang telah dipublikasikan.</p></div>
            ) : eventsLoadError ? (
              <div className="community-event-empty"><span><CalendarDays size={25} /></span><strong>Agenda belum dapat dimuat</strong><p>Periksa koneksi internet, lalu buka kembali halaman komunitas untuk mencoba lagi.</p></div>
            ) : visibleEvents.length ? visibleEvents.map((event) => <EventCard key={event.id} event={event} onOpen={(item) => setActiveEventId(item.id)} />) : (
              <div className="community-event-empty"><span><CalendarDays size={25} /></span><strong>{events.length ? 'Tidak ada event yang sesuai' : 'Belum ada agenda yang dipublikasikan'}</strong><p>{events.length
                ? 'Coba ubah kata kunci, jenis kegiatan, atau rentang waktu yang dipilih.'
                : 'Agenda webinar dan pelatihan Ruang Riset akan tampil di halaman ini setelah tim penyelenggara menerbitkannya.'}</p>
                {events.length > 0 && <button type="button" onClick={() => { setEventQuery(''); setEventCategory('Semua event'); setEventSchedule('upcoming'); }}>Atur ulang filter</button>}
              </div>
            )}
          </div>
          <aside className="community-event-sidebar">
            <section className="community-event-info-card community-event-info-card--accent">
              <span className="community-event-info-card__icon"><GraduationCap size={20} /></span>
              <span className="community-kicker">BELAJAR BERSAMA</span>
              <h3>Kembangkan kapasitas riset, satu kegiatan dalam satu waktu.</h3>
              <p>Agenda dirancang untuk membantu peserta memahami konsep dan mencoba penerapannya dalam kegiatan penelitian.</p>
            </section>
            <section className="community-event-info-card">
              <h3>Alur mengikuti event</h3>
              <ol><li><span>01</span><div><strong>Pilih kegiatan</strong><small>Periksa topik, waktu, dan format kegiatan.</small></div></li><li><span>02</span><div><strong>Baca detail dan daftar</strong><small>Gunakan tautan pendaftaran yang disediakan penyelenggara.</small></div></li><li><span>03</span><div><strong>Ikuti kegiatan</strong><small>Catat jadwal dan siapkan kebutuhan yang diinformasikan.</small></div></li></ol>
            </section>
            <div className="community-event-contact-note"><ShieldCheck size={16} /><p><strong>Informasi resmi</strong><br />Periksa kembali detail dan tautan pendaftaran pada setiap event sebelum mendaftar.</p></div>
          </aside>
        </div>
        <p className="community-event-result-count">Menampilkan {visibleEvents.length} dari {events.length} event yang dipublikasikan</p>
      </section>}

      <Dialog open={composerOpen} onClose={() => { setComposerOpen(false); setFormError(''); }} title="Ajukan pertanyaan ke komunitas" wide>
        <form className="community-form" onSubmit={publishQuestion}>
          <p className="community-form-intro">Ceritakan konteks penelitianmu agar peserta lain dapat memberikan tanggapan yang relevan.</p>
          <label>Judul pertanyaan<input autoFocus value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} maxLength={120} placeholder="Contoh: Kapan menggunakan uji korelasi Spearman?" required /></label>
          <div className="community-form-row"><label>Kategori<select value={draftCategory} onChange={(event) => setDraftCategory(event.target.value)}>{CATEGORIES.filter((item) => item !== 'Semua topik').map((item) => <option key={item}>{item}</option>)}</select></label><label>Tag (pisahkan dengan koma)<input value={draftTags} onChange={(event) => setDraftTags(event.target.value)} placeholder="Korelasi, statistik, skripsi" /></label></div>
          <label>Detail pertanyaan<textarea value={draftBody} onChange={(event) => setDraftBody(event.target.value)} rows={5} maxLength={1400} placeholder="Jelaskan latar belakang singkat, data atau variabel yang digunakan, serta bagian yang ingin didiskusikan…" required /></label>
          <div className="community-form-footer"><span>{draftBody.length}/1.400 karakter · Nama ditampilkan sebagai {profileName.trim() || 'Peserta Demo'}</span><Button type="submit"><Send size={16} /> Publikasikan pertanyaan</Button></div>
          {formError && <p className="community-form-error" role="alert">{formError}</p>}
        </form>
      </Dialog>

      <Dialog open={Boolean(activeThread)} onClose={() => { setActiveThreadId(null); setReplyDraft(''); }} title="Ruang diskusi" wide>
        {activeThread && (
          <div className="community-detail">
            <div className="community-detail__meta"><span className="community-category-tag">{activeThread.category}</span>{activeThread.solved ? <span className="community-solved-tag"><CheckCircle2 size={12} /> Terjawab</span> : <span className="community-open-tag"><HelpCircle size={12} /> Diskusi terbuka</span>}</div>
            <h3>{activeThread.title}</h3>
            <div className="community-detail__author"><span className="community-avatar">{initials(activeThread.author)}</span><span><strong>{activeThread.author}</strong><small>{relativeDate(activeThread.createdAt)}</small></span></div>
            <p className="community-detail__body">{activeThread.body}</p>
            <div className="community-detail__tags">{activeThread.tags.map((tag) => <span key={tag}>#{tag.replace(/\s+/g, '')}</span>)}</div>
            <div className="community-detail__tools"><button type="button" className={activeThread.liked ? 'is-liked' : ''} onClick={() => toggleLike(activeThread.id)}><ThumbsUp size={15} /> {activeThread.liked ? 'Didukung' : 'Dukung'} ({activeThread.votes})</button><span><MessageCircle size={15} /> {activeThread.replies.length} tanggapan</span>{(user.role === 'admin' || (!activeThread.isDemo && activeThread.authorId === user.id)) && <button type="button" onClick={() => toggleSolved(activeThread.id)}><CheckCircle2 size={15} /> {activeThread.solved ? 'Buka kembali' : 'Tandai terjawab'}</button>}</div>
            <div className="community-replies"><div className="community-replies__heading"><h4>Tanggapan komunitas</h4><span>{activeThread.replies.length}</span></div>
              {activeThread.replies.length ? activeThread.replies.map((reply) => <article className="community-reply" key={reply.id}><span className="community-avatar community-avatar--reply">{initials(reply.author)}</span><div><div className="community-reply__meta"><strong>{reply.author}</strong>{reply.isExpert && <span><BadgeCheck size={12} /> Kontributor</span>}<small>{relativeDate(reply.createdAt)}</small></div><p>{reply.body}</p></div></article>) : <div className="community-no-replies"><MessageSquareText size={20} /><span>Belum ada tanggapan. Jadilah orang pertama yang membantu.</span></div>}
            </div>
            <form className="community-reply-form" onSubmit={publishReply}><label htmlFor="community-reply-input">Tulis tanggapan</label><textarea id="community-reply-input" value={replyDraft} onChange={(event) => setReplyDraft(event.target.value)} rows={3} placeholder="Bagikan pengetahuan atau pengalaman yang relevan…" required /><div><span>Gunakan bahasa yang santun dan konstruktif.</span><Button size="sm" type="submit" disabled={!replyDraft.trim()}><Send size={14} /> Kirim tanggapan</Button></div></form>
          </div>
        )}
      </Dialog>

      <Dialog open={Boolean(activeEvent)} onClose={() => setActiveEventId(null)} title="Detail event" wide>
        {activeEvent && <div className="community-event-detail">
          <div className="community-event-detail__top"><span>{activeEvent.category}</span><span>{activeEvent.mode}</span></div>
          <h3>{activeEvent.title}</h3>
          <p className="community-event-detail__summary">{activeEvent.summary}</p>
          <div className="community-event-detail__facts">
            <div><CalendarDays size={17} /><span><small>Tanggal</small><strong>{formatEventDate(activeEvent.startAt, true)}</strong></span></div>
            <div><Clock3 size={17} /><span><small>Waktu</small><strong>{formatEventTime(activeEvent.startAt)}–{formatEventTime(activeEvent.endAt)} WIB</strong></span></div>
            <div>{activeEvent.mode === 'Online' ? <Globe2 size={17} /> : <MapPin size={17} />}<span><small>Format / lokasi</small><strong>{activeEvent.mode}{activeEvent.location ? ` · ${activeEvent.location}` : ''}</strong></span></div>
            {activeEvent.speaker && <div><Users size={17} /><span><small>Narasumber / fasilitator</small><strong>{activeEvent.speaker}</strong></span></div>}
            {activeEvent.capacity && <div><Users size={17} /><span><small>Kapasitas</small><strong>{activeEvent.capacity.toLocaleString('id-ID')} peserta</strong></span></div>}
          </div>
          <div className="community-event-detail__description"><h4>Tentang kegiatan</h4><p>{activeEvent.description}</p></div>
          <div className="community-event-detail__actions">
            {activeEvent.endAt >= Date.now() && activeEvent.registrationUrl
              ? <a className="community-event-detail__register" href={activeEvent.registrationUrl} target="_blank" rel="noopener noreferrer">Daftar kegiatan <ExternalLink size={15} /></a>
              : <span className="community-event-detail__registration-note">{activeEvent.endAt < Date.now() ? 'Kegiatan ini telah selesai.' : 'Informasi pendaftaran akan diumumkan oleh penyelenggara.'}</span>}
            <a className="community-event-detail__calendar" href={googleCalendarUrl(activeEvent)} target="_blank" rel="noopener noreferrer"><CalendarPlus size={15} /> Tambahkan ke Google Calendar</a>
          </div>
        </div>}
      </Dialog>
    </div>
  );
}
