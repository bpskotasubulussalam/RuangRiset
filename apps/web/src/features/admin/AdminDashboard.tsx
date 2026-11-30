import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowUpRight, BookOpen, CalendarDays, CheckCircle2, CircleHelp, FilePlus2, FileText, LayoutDashboard,
  MessageCircle, Plus, RefreshCw, Search, ShieldCheck, Trash2, Users, UserPlus, Video, X, Youtube, BarChart3,
} from 'lucide-react';
import { apiRequest, type AdminOverview, type ApiModule, type ApiVideo, type CommunityThread } from '@/lib/api';
import UserManagement from './UserManagement';
import LearningAnalytics from './LearningAnalytics';
import EventManagement from './EventManagement';
import './admin.css';

type Tab = 'overview' | 'users' | 'analytics' | 'videos' | 'modules' | 'community' | 'events';
type Notice = { kind: 'success' | 'error'; text: string } | null;
type CommunityFilter = 'all' | 'open' | 'unanswered' | 'solved' | 'demo';

const emptyVideo = { title: '', url: '', creator: '', category: 'Metode Penelitian', description: '', tags: '' };
const emptyModule = { title: '', description: '', topic: 'Dasar Metode', level: 'Dasar' as ApiModule['level'], pages: '5', readingTime: '10 menit', outcomes: '' };

function formatDate(value: number) {
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(value);
}

function StatCard({ icon: Icon, label, value, note }: { icon: typeof Users; label: string; value: number; note: string }) {
  return <article className="admin-stat-card"><span className="admin-stat-card__icon"><Icon size={19} /></span><span className="admin-stat-card__label">{label}</span><strong>{value.toLocaleString('id-ID')}</strong><small>{note}</small></article>;
}

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [videos, setVideos] = useState<ApiVideo[]>([]);
  const [modules, setModules] = useState<ApiModule[]>([]);
  const [threads, setThreads] = useState<CommunityThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const hasLoaded = useRef(false);
  const [communityQuery, setCommunityQuery] = useState('');
  const [communityFilter, setCommunityFilter] = useState<CommunityFilter>('all');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [videoForm, setVideoForm] = useState(emptyVideo);
  const [moduleForm, setModuleForm] = useState(emptyModule);
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const refresh = useCallback(async () => {
    if (!hasLoaded.current) setLoading(true);
    else setRefreshing(true);
    try {
      const [summary, resourceData, communityData] = await Promise.all([
        apiRequest<AdminOverview>('/api/admin/overview'),
        apiRequest<{ videos: ApiVideo[]; modules: ApiModule[] }>('/api/resources'),
        apiRequest<{ threads: CommunityThread[] }>('/api/community/threads'),
      ]);
      setOverview(summary); setVideos(resourceData.videos); setModules(resourceData.modules); setThreads(communityData.threads);
      setLastUpdated(summary.generatedAt || Date.now());
      hasLoaded.current = true;
    } catch (error) {
      setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Data dashboard gagal dimuat.' });
    } finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const showNotice = useCallback((next: Notice) => {
    setNotice(next);
    if (next) window.setTimeout(() => setNotice((current) => current === next ? null : current), 5000);
  }, []);

  const submitVideo = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); showNotice(null);
    try {
      const result = await apiRequest<{ video: ApiVideo }>('/api/admin/videos', {
        method: 'POST', body: JSON.stringify({ ...videoForm, tags: videoForm.tags.split(',').map((tag) => tag.trim()).filter(Boolean) }),
      });
      setVideos((current) => [result.video, ...current]); setVideoForm(emptyVideo);
      showNotice({ kind: 'success', text: 'Video berhasil ditambahkan ke katalog pembelajaran.' });
      void refreshOverviewOnly();
    } catch (error) { showNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Video gagal ditambahkan.' }); }
    finally { setBusy(false); }
  };

  const submitModule = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!pdfFile) { showNotice({ kind: 'error', text: 'Pilih berkas PDF terlebih dahulu.' }); return; }
    if (pdfFile.type !== 'application/pdf' && !pdfFile.name.toLowerCase().endsWith('.pdf')) { showNotice({ kind: 'error', text: 'Berkas yang diunggah harus berformat PDF.' }); return; }
    if (pdfFile.size > 20 * 1024 * 1024) { showNotice({ kind: 'error', text: 'Ukuran PDF maksimal 20 MB.' }); return; }
    setBusy(true); showNotice(null);
    try {
      const metadata = { ...moduleForm, pages: Number(moduleForm.pages) || 1 };
      const bytes = new TextEncoder().encode(JSON.stringify(metadata));
      let binary = '';
      for (const byte of bytes) binary += String.fromCharCode(byte);
      const metadataHeader = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
      const result = await apiRequest<{ module: ApiModule }>('/api/admin/modules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/pdf', 'X-Module-Metadata': metadataHeader },
        body: pdfFile,
      });
      setModules((current) => [result.module, ...current]); setModuleForm(emptyModule); setPdfFile(null);
      const input = document.getElementById('admin-pdf-file') as HTMLInputElement | null;
      if (input) input.value = '';
      showNotice({ kind: 'success', text: 'Modul PDF berhasil diunggah dan langsung tersedia di pustaka.' });
      void refreshOverviewOnly();
    } catch (error) { showNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Modul PDF gagal diunggah.' }); }
    finally { setBusy(false); }
  };

  const refreshOverviewOnly = async () => {
    try {
      const summary = await apiRequest<AdminOverview>('/api/admin/overview');
      setOverview(summary);
      setLastUpdated(summary.generatedAt || Date.now());
    } catch { /* Ringkasan dapat dimuat ulang melalui tombol segarkan. */ }
  };

  const removeVideo = async (video: ApiVideo) => {
    if (!window.confirm(`Hapus video “${video.title}” dari katalog?`)) return;
    try {
      await apiRequest(`/api/admin/videos/${encodeURIComponent(video.id)}`, { method: 'DELETE' });
      setVideos((current) => current.filter((item) => item.id !== video.id));
      showNotice({ kind: 'success', text: 'Video berhasil dihapus.' }); void refreshOverviewOnly();
    } catch (error) { showNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Video gagal dihapus.' }); }
  };

  const removeModule = async (module: ApiModule) => {
    if (!window.confirm(`Hapus modul “${module.title}”? Berkas PDF yang diunggah melalui dashboard juga akan dihapus.`)) return;
    try {
      await apiRequest(`/api/admin/modules/${encodeURIComponent(module.id)}`, { method: 'DELETE' });
      setModules((current) => current.filter((item) => item.id !== module.id));
      showNotice({ kind: 'success', text: 'Modul berhasil dihapus dari pustaka.' }); void refreshOverviewOnly();
    } catch (error) { showNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Modul gagal dihapus.' }); }
  };

  const removeThread = async (thread: CommunityThread) => {
    if (!window.confirm(`Hapus diskusi “${thread.title}” beserta seluruh tanggapannya?`)) return;
    try {
      await apiRequest(`/api/admin/community/${encodeURIComponent(thread.id)}`, { method: 'DELETE' });
      setThreads((current) => current.filter((item) => item.id !== thread.id));
      showNotice({ kind: 'success', text: 'Diskusi berhasil dihapus dari komunitas.' }); void refreshOverviewOnly();
    } catch (error) { showNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Diskusi gagal dihapus.' }); }
  };

  const filteredThreads = useMemo(() => {
    const query = communityQuery.trim().toLocaleLowerCase('id-ID');
    return threads.filter((thread) => {
      const matchesQuery = !query || [thread.title, thread.body, thread.author, thread.category].some((value) => value.toLocaleLowerCase('id-ID').includes(query));
      const matchesFilter = communityFilter === 'all'
        || (communityFilter === 'open' && !thread.solved)
        || (communityFilter === 'unanswered' && !thread.solved && thread.replies.length === 0)
        || (communityFilter === 'solved' && thread.solved)
        || (communityFilter === 'demo' && thread.isDemo);
      return matchesQuery && matchesFilter;
    });
  }, [threads, communityQuery, communityFilter]);

  const tabs = useMemo(() => [
    { id: 'overview' as const, label: 'Ringkasan', icon: LayoutDashboard },
    { id: 'users' as const, label: 'Manajemen Pengguna', icon: Users },
    { id: 'analytics' as const, label: 'Analitik Pembelajaran', icon: BarChart3 },
    { id: 'videos' as const, label: 'Video', icon: Video, count: videos.length },
    { id: 'modules' as const, label: 'Modul PDF', icon: FileText, count: modules.length },
    { id: 'community' as const, label: 'Komunitas', icon: MessageCircle, count: threads.length },
    { id: 'events' as const, label: 'Event', icon: CalendarDays },
  ], [videos.length, modules.length, threads.length, overview?.unansweredThreads]);

  return (
    <div className="admin-page">
      <section className="admin-hero">
        <div className="admin-hero__topline"><span><span /> PUSAT PENGELOLAAN</span><span className="admin-role-pill"><ShieldCheck size={13} /> ADMINISTRATOR</span></div>
        <div className="admin-hero__main"><div><h1>Dashboard <em>Admin.</em></h1><p>Kelola akun, pantau perkembangan belajar, dan jaga kualitas ruang diskusi Ruang Riset dari satu tempat.</p></div><button type="button" className="admin-refresh" onClick={() => void refresh()} disabled={refreshing}><RefreshCw size={16} className={refreshing ? 'admin-spin-icon' : ''} /> {refreshing ? 'Memperbarui…' : 'Segarkan data'}</button></div>
        <div className="admin-hero__footer"><span><CheckCircle2 size={15} /> Data tersimpan pada server aplikasi</span><span>{lastUpdated ? `Data diperbarui · ${formatDate(lastUpdated)}` : 'Menunggu data dimuat'}</span></div>
      </section>

      {notice && <div className={`admin-notice admin-notice--${notice.kind}`} role="status">{notice.kind === 'success' ? <CheckCircle2 size={17} /> : <X size={17} />}{notice.text}<button onClick={() => setNotice(null)} aria-label="Tutup pemberitahuan"><X size={15} /></button></div>}

      <nav className="admin-tabs" aria-label="Bagian dashboard admin">
        {tabs.map((tab) => <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)} className={activeTab === tab.id ? 'is-active' : ''}><tab.icon size={17} />{tab.label}{tab.count !== undefined && <span>{tab.count}</span>}</button>)}
      </nav>

      {loading ? <div className="admin-loading"><span /> Memuat data dashboard…</div> : <>
        {activeTab === 'overview' && <section className="admin-overview">
          <div className="admin-section-heading"><div><span>IKHTISAR PLATFORM</span><h2>Aktivitas dan konten</h2><p>Gambaran singkat kondisi Ruang Riset saat ini.</p></div></div>
          <div className="admin-stat-grid">
            <StatCard icon={Users} label="Peserta terdaftar" value={overview?.participantUsers ?? 0} note="Tidak termasuk administrator" />
            <StatCard icon={UserPlus} label="Peserta baru · 7 hari" value={overview?.newUsers7d ?? 0} note="Pendaftaran dalam 7 hari terakhir" />
            <StatCard icon={Video} label="Video pembelajaran" value={overview?.videos ?? 0} note="Materi pada katalog video" />
            <StatCard icon={BookOpen} label="Modul PDF" value={overview?.modules ?? 0} note="Materi pada pustaka belajar" />
            <StatCard icon={MessageCircle} label="Diskusi komunitas" value={overview?.threads ?? 0} note={`${overview?.replies ?? 0} tanggapan · ${overview?.demoThreads ?? 0} konten contoh dikecualikan`} />
            <StatCard icon={CalendarDays} label="Event diterbitkan" value={overview?.events ?? 0} note="Agenda yang terlihat oleh peserta" />
            <StatCard icon={CircleHelp} label="Belum terjawab" value={overview?.unansweredThreads ?? 0} note="Diskusi tanpa tanggapan dan belum selesai" />
          </div>
          <div className="admin-health-grid">
            <section className="admin-panel admin-health-panel">
              <div className="admin-panel__heading"><div><span>KESEHATAN KOMUNITAS</span><h3>Status penyelesaian diskusi</h3></div><span className="admin-health-percent">{overview?.solvedRate ?? 0}%</span></div>
              <div className="admin-progress-track"><span style={{ width: `${Math.min(100, Math.max(0, overview?.solvedRate ?? 0))}%` }} /></div>
              <div className="admin-health-stats"><span><strong>{overview?.solvedThreads ?? 0}</strong> Terjawab</span><span><strong>{overview?.openThreads ?? 0}</strong> Masih terbuka</span><span><strong>{overview?.unansweredThreads ?? 0}</strong> Tanpa balasan</span></div>
            </section>
            <section className="admin-panel admin-health-note"><span>PRIORITAS ADMIN</span><strong>{overview?.unansweredThreads ? `${overview.unansweredThreads} diskusi perlu ditinjau` : 'Tidak ada diskusi tanpa balasan'}</strong><p>{overview?.unansweredThreads ? 'Mulai dari pertanyaan yang belum memperoleh tanggapan agar peserta tidak menunggu terlalu lama.' : 'Pantau diskusi baru secara berkala untuk menjaga kualitas komunitas.'}</p><button type="button" onClick={() => { setCommunityFilter('unanswered'); setActiveTab('community'); }}>Tinjau diskusi <ArrowUpRight size={14} /></button></section>
          </div>
          <div className="admin-lower-grid">
            <section className="admin-panel"><div className="admin-panel__heading"><div><span>TERBARU</span><h3>Aktivitas komunitas</h3></div><button onClick={() => setActiveTab('community')}>Kelola diskusi <ArrowUpRight size={14} /></button></div>
              {(overview?.recentThreads ?? []).length ? <div className="admin-activity-list">{overview?.recentThreads.map((item) => <article key={item.id}><span className="admin-activity-icon"><MessageCircle size={16} /></span><div><strong>{item.title}</strong><small>{item.author} · {formatDate(item.createdAt)}</small></div><span className="admin-activity-replies">{item.replies} balasan</span></article>)}</div> : <p className="admin-empty-copy">Belum ada diskusi yang tercatat.</p>}
            </section>
            <section className="admin-panel admin-users-panel"><div className="admin-panel__heading"><div><span>PERTUMBUHAN AKUN</span><h3>Peserta terbaru</h3></div><span className="admin-users-count">{overview?.newUsers7d ?? 0} baru / 7 hari</span></div>
              {(overview?.recentUsers ?? []).filter((item) => item.role !== 'admin').length ? (overview?.recentUsers ?? []).filter((item) => item.role !== 'admin').slice(0, 5).map((item) => <article className="admin-user-row" key={item.id}><span>{item.name.trim().charAt(0).toUpperCase() || 'P'}</span><div><strong>{item.name}</strong><small>{item.email}</small></div><time>{formatDate(item.createdAt)}</time></article>) : <p className="admin-empty-copy">Belum ada peserta yang mendaftar.</p>}
            </section>
            <section className="admin-panel admin-quick-panel"><span>AKSI CEPAT</span><h3>Perbarui ruang belajar</h3><p>Tambahkan video referensi atau unggah bahan ajar PDF baru agar peserta selalu mendapatkan materi yang relevan.</p><button onClick={() => setActiveTab('videos')}><Plus size={16} /> Tambah video</button><button onClick={() => setActiveTab('modules')}><FilePlus2 size={16} /> Unggah modul PDF</button></section>
          </div>
        </section>}

        {activeTab === 'users' && <UserManagement notify={showNotice} />}
        {activeTab === 'analytics' && <LearningAnalytics />}
        {activeTab === 'events' && <EventManagement notify={showNotice} />}

        {activeTab === 'videos' && <section className="admin-content-section">
          <div className="admin-section-heading"><div><span>KELOLA VIDEO</span><h2>Video pembelajaran</h2><p>Masukkan tautan YouTube. Video yang disimpan akan otomatis muncul pada halaman Video Pembelajaran.</p></div><span className="admin-section-count">{videos.length} video aktif</span></div>
          <div className="admin-content-grid">
            <form className="admin-form-panel" onSubmit={submitVideo}><div className="admin-form-title"><span><Youtube size={18} /></span><div><h3>Tambah video baru</h3><p>Video YouTube akan diputar langsung di aplikasi.</p></div></div>
              <label>Judul video<input value={videoForm.title} onChange={(event) => setVideoForm({ ...videoForm, title: event.target.value })} placeholder="Contoh: Memahami regresi linear" minLength={3} maxLength={140} required /></label>
              <label>Tautan YouTube<input type="url" value={videoForm.url} onChange={(event) => setVideoForm({ ...videoForm, url: event.target.value })} placeholder="https://www.youtube.com/watch?v=..." required /></label>
              <div className="admin-form-row"><label>Kreator / sumber<input value={videoForm.creator} onChange={(event) => setVideoForm({ ...videoForm, creator: event.target.value })} placeholder="Nama kanal atau institusi" /></label><label>Kategori<input value={videoForm.category} onChange={(event) => setVideoForm({ ...videoForm, category: event.target.value })} placeholder="Metode Penelitian" required /></label></div>
              <label>Deskripsi<textarea value={videoForm.description} onChange={(event) => setVideoForm({ ...videoForm, description: event.target.value })} rows={3} maxLength={500} placeholder="Ringkasan materi video…" /></label>
              <label>Tag (pisahkan dengan koma)<input value={videoForm.tags} onChange={(event) => setVideoForm({ ...videoForm, tags: event.target.value })} placeholder="Statistik, penelitian, metode" /></label>
              <button className="admin-primary-button" disabled={busy}><Plus size={16} /> {busy ? 'Menyimpan…' : 'Tambahkan video'}</button>
            </form>
            <section className="admin-list-panel"><div className="admin-list-heading"><div><h3>Video di katalog</h3><span>{videos.length} materi ditampilkan</span></div></div>
              {videos.length ? videos.map((video) => <article className="admin-resource-row" key={video.id}><img src={`https://i.ytimg.com/vi/${video.youtubeId}/mqdefault.jpg`} alt="" /><div><span>{video.category}</span><strong>{video.title}</strong><small>{video.creator}</small><a href={`https://www.youtube.com/watch?v=${video.youtubeId}`} target="_blank" rel="noopener noreferrer">Lihat tautan <ArrowUpRight size={12} /></a></div><button type="button" onClick={() => void removeVideo(video)} aria-label={`Hapus ${video.title}`}><Trash2 size={16} /></button></article>) : <p className="admin-empty-copy">Belum ada video. Tambahkan video pertama melalui formulir ini.</p>}
            </section>
          </div>
        </section>}

        {activeTab === 'modules' && <section className="admin-content-section">
          <div className="admin-section-heading"><div><span>KELOLA MATERI</span><h2>Modul pembelajaran PDF</h2><p>Unggah berkas PDF dan lengkapi metadata. Materi akan tersedia untuk dibaca maupun diunduh oleh peserta.</p></div><span className="admin-section-count">{modules.length} modul aktif</span></div>
          <div className="admin-content-grid">
            <form className="admin-form-panel" onSubmit={submitModule}><div className="admin-form-title"><span><FilePlus2 size={18} /></span><div><h3>Unggah modul baru</h3><p>PDF disimpan pada server aplikasi (maksimal 20 MB).</p></div></div>
              <label>Judul modul<input value={moduleForm.title} onChange={(event) => setModuleForm({ ...moduleForm, title: event.target.value })} placeholder="Contoh: Analisis Regresi Dasar" minLength={3} maxLength={140} required /></label>
              <label>Deskripsi<textarea value={moduleForm.description} onChange={(event) => setModuleForm({ ...moduleForm, description: event.target.value })} rows={3} maxLength={600} placeholder="Jelaskan isi dan ruang lingkup modul…" minLength={10} required /></label>
              <div className="admin-form-row"><label>Topik<input value={moduleForm.topic} onChange={(event) => setModuleForm({ ...moduleForm, topic: event.target.value })} placeholder="Analisis Data" required /></label><label>Tingkat<select value={moduleForm.level} onChange={(event) => setModuleForm({ ...moduleForm, level: event.target.value as ApiModule['level'] })}><option>Dasar</option><option>Menengah</option><option>Lanjutan</option></select></label></div>
              <div className="admin-form-row"><label>Jumlah halaman<input type="number" min="1" max="500" value={moduleForm.pages} onChange={(event) => setModuleForm({ ...moduleForm, pages: event.target.value })} /></label><label>Waktu baca<input value={moduleForm.readingTime} onChange={(event) => setModuleForm({ ...moduleForm, readingTime: event.target.value })} placeholder="10 menit" /></label></div>
              <label>Kompetensi yang diharapkan<textarea value={moduleForm.outcomes} onChange={(event) => setModuleForm({ ...moduleForm, outcomes: event.target.value })} rows={2} maxLength={300} placeholder="Setelah mempelajari modul ini, peserta dapat…" /></label>
              <label className="admin-file-picker" htmlFor="admin-pdf-file"><FileText size={20} /><span><strong>{pdfFile?.name || 'Pilih berkas PDF'}</strong><small>{pdfFile ? `${(pdfFile.size / 1024 / 1024).toFixed(2)} MB` : 'Format PDF · Maksimal 20 MB'}</small></span><input id="admin-pdf-file" type="file" accept="application/pdf,.pdf" onChange={(event) => setPdfFile(event.target.files?.[0] ?? null)} required /></label>
              <button className="admin-primary-button" disabled={busy || !pdfFile}><FilePlus2 size={16} /> {busy ? 'Mengunggah…' : 'Unggah dan publikasikan modul'}</button>
            </form>
            <section className="admin-list-panel"><div className="admin-list-heading"><div><h3>Modul di pustaka</h3><span>{modules.length} materi PDF ditampilkan</span></div></div>
              {modules.length ? modules.map((module) => <article className="admin-module-row" key={module.id}><span className="admin-module-file"><FileText size={20} /></span><div><span>{module.topic} · {module.level}</span><strong>{module.title}</strong><small>{module.pages} halaman · {module.fileSize} · {module.readingTime}</small><a href={module.file} target="_blank" rel="noopener noreferrer">Pratinjau PDF <ArrowUpRight size={12} /></a></div><button type="button" onClick={() => void removeModule(module)} aria-label={`Hapus ${module.title}`}><Trash2 size={16} /></button></article>) : <p className="admin-empty-copy">Belum ada modul dalam pustaka.</p>}
            </section>
          </div>
        </section>}

        {activeTab === 'community' && <section className="admin-content-section">
          <div className="admin-section-heading"><div><span>MODERASI FORUM</span><h2>Diskusi komunitas</h2><p>Pantau percakapan dan hapus konten yang tidak sesuai dengan pedoman komunitas.</p></div><span className="admin-section-count">{threads.length} diskusi</span></div>
          <div className="admin-community-tools"><label className="admin-search"><Search size={16} /><input value={communityQuery} onChange={(event) => setCommunityQuery(event.target.value)} placeholder="Cari judul, isi, penulis, atau kategori…" /></label><label className="admin-filter"><span>Filter</span><select value={communityFilter} onChange={(event) => setCommunityFilter(event.target.value as CommunityFilter)}><option value="all">Semua diskusi</option><option value="open">Masih terbuka</option><option value="unanswered">Belum ada balasan</option><option value="solved">Sudah terjawab</option><option value="demo">Konten contoh</option></select></label><span className="admin-results-count">{filteredThreads.length} dari {threads.length} diskusi</span></div>
          <div className="admin-moderation-list">{filteredThreads.length ? filteredThreads.map((thread) => <article key={thread.id}><div className="admin-moderation-main"><div className="admin-moderation-meta"><span>{thread.category}</span><span className={thread.solved ? 'is-solved' : ''}>{thread.solved ? 'Terjawab' : 'Terbuka'}</span>{thread.replies.length === 0 && !thread.solved && <span className="is-pending">Belum ada balasan</span>}{thread.isDemo && <span>Konten contoh</span>}</div><strong>{thread.title}</strong><p>{thread.body}</p><small>{thread.author} · {formatDate(thread.createdAt)} · {thread.replies.length} tanggapan</small></div><button type="button" onClick={() => void removeThread(thread)}><Trash2 size={15} /> Hapus diskusi</button></article>) : <p className="admin-empty-copy">{threads.length ? 'Tidak ada diskusi yang sesuai dengan pencarian atau filter.' : 'Belum ada diskusi pada komunitas.'}</p>}</div>
        </section>}
      </>}
    </div>
  );
}
