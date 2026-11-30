import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2, ChevronLeft, ChevronRight, Clock3, Eye, LoaderCircle, Mail, Search,
  ShieldAlert, ShieldCheck, UserRound, UserX, Users,
} from 'lucide-react';
import { apiRequest, type AdminManagedUser, type LearningSnapshot } from '@/lib/api';

type Notice = (notice: { kind: 'success' | 'error'; text: string }) => void;
type UserDetail = { user: AdminManagedUser; learning: LearningSnapshot | null };

const PAGE_SIZE = 20;
const phaseLabels: Record<string, string> = {
  A: 'Fondasi Penelitian',
  B: 'Perancangan Penelitian',
  C: 'Analisis & Penulisan',
};

function dateLabel(value?: number | null) {
  if (!value) return 'Belum tercatat';
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(value);
}

function percent(value: number) {
  return `${Math.min(100, Math.max(0, value))}%`;
}

export default function UserManagement({ notify }: { notify: Notice }) {
  const [users, setUsers] = useState<AdminManagedUser[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [activeCount, setActiveCount] = useState(0);
  const [suspendedCount, setSuspendedCount] = useState(0);
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('user');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<UserDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);

  const loadUsers = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true); else setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (role !== 'all') params.set('role', role);
      if (status !== 'all') params.set('status', status);
      params.set('page', String(page));
      params.set('limit', String(PAGE_SIZE));
      const result = await apiRequest<{ users: AdminManagedUser[]; page: number; totalItems: number; totalPages: number; activeCount: number; suspendedCount: number }>(`/api/admin/users?${params.toString()}`);
      setUsers(result.users);
      if (result.page !== page) setPage(result.page);
      setTotalItems(result.totalItems);
      setTotalPages(result.totalPages);
      setActiveCount(result.activeCount);
      setSuspendedCount(result.suspendedCount);
    } catch (error) {
      notify({ kind: 'error', text: error instanceof Error ? error.message : 'Daftar akun gagal dimuat.' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [query, role, status, page, notify]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadUsers(); }, 220);
    return () => window.clearTimeout(timer);
  }, [loadUsers]);

  const openDetail = async (id: string) => {
    setSelectedId(id);
    setDetail(null);
    setDetailLoading(true);
    try {
      const result = await apiRequest<{ user: AdminManagedUser; learning: LearningSnapshot | null }>(`/api/admin/users/${encodeURIComponent(id)}`);
      setDetail(result);
    } catch (error) {
      notify({ kind: 'error', text: error instanceof Error ? error.message : 'Detail akun gagal dimuat.' });
    } finally {
      setDetailLoading(false);
    }
  };

  const changeStatus = async () => {
    if (!detail) return;
    const nextStatus = (detail.user.status || 'active') === 'active' ? 'suspended' : 'active';
    const action = nextStatus === 'suspended' ? 'menonaktifkan' : 'mengaktifkan kembali';
    if (!window.confirm(`Yakin ingin ${action} akun ${detail.user.name}? ${nextStatus === 'suspended' ? 'Peserta tidak dapat masuk selama akun dinonaktifkan.' : 'Peserta dapat masuk kembali ke aplikasi.'}`)) return;
    setSavingStatus(true);
    try {
      const result = await apiRequest<{ user: AdminManagedUser }>(`/api/admin/users/${encodeURIComponent(detail.user.id)}`, {
        method: 'PATCH', body: JSON.stringify({ status: nextStatus }),
      });
      setDetail((current) => current ? { ...current, user: result.user } : current);
      setUsers((current) => current.map((item) => item.id === result.user.id ? { ...item, ...result.user } : item));
      await loadUsers(true);
      notify({ kind: 'success', text: `Akun ${result.user.name} berhasil ${nextStatus === 'active' ? 'diaktifkan' : 'dinonaktifkan'}.` });
    } catch (error) {
      notify({ kind: 'error', text: error instanceof Error ? error.message : 'Status akun gagal diperbarui.' });
    } finally {
      setSavingStatus(false);
    }
  };


  return (
    <section className="admin-content-section">
      <div className="admin-section-heading">
        <div><span>PENGELOLAAN PENGGUNA</span><h2>Manajemen akun peserta</h2><p>Temukan akun, tinjau profil dan progres, lalu kendalikan akses peserta.</p></div>
        <button type="button" className="admin-subtle-button" onClick={() => void loadUsers(true)} disabled={refreshing}><LoaderCircle size={15} className={refreshing ? 'admin-spin-icon' : ''} /> Perbarui daftar</button>
      </div>

      <div className="admin-stat-grid admin-stat-grid--compact">
        <article className="admin-stat-card"><span className="admin-stat-card__icon"><Users size={18} /></span><span className="admin-stat-card__label">Akun sesuai filter</span><strong>{totalItems.toLocaleString('id-ID')}</strong><small>Total sesuai filter</small></article>
        <article className="admin-stat-card"><span className="admin-stat-card__icon"><ShieldCheck size={18} /></span><span className="admin-stat-card__label">Akun aktif</span><strong>{activeCount.toLocaleString('id-ID')}</strong><small>Dalam hasil filter</small></article>
        <article className="admin-stat-card"><span className="admin-stat-card__icon"><ShieldAlert size={18} /></span><span className="admin-stat-card__label">Akun nonaktif</span><strong>{suspendedCount.toLocaleString('id-ID')}</strong><small>Dalam hasil filter</small></article>
      </div>

      <div className="admin-user-management-grid">
        <section className="admin-panel admin-user-directory">
          <div className="admin-community-tools">
            <label className="admin-search"><Search size={16} /><input value={query} onChange={(event) => { setPage(1); setQuery(event.target.value); }} placeholder="Cari nama atau email peserta…" aria-label="Cari peserta" /></label>
            <label className="admin-filter">Peran <select value={role} onChange={(event) => { setPage(1); setRole(event.target.value); }}><option value="user">Peserta</option><option value="admin">Administrator</option><option value="all">Semua</option></select></label>
            <label className="admin-filter">Status <select value={status} onChange={(event) => { setPage(1); setStatus(event.target.value); }}><option value="all">Semua</option><option value="active">Aktif</option><option value="suspended">Nonaktif</option></select></label>
          </div>
          <div className="admin-directory-caption"><span>{loading ? 'Memuat akun…' : `${totalItems.toLocaleString('id-ID')} akun ditemukan`}</span><span>Urut berdasarkan pendaftaran terbaru</span></div>
          {loading ? <div className="admin-loading"><span /> Memuat daftar akun…</div> : users.length ? <div className="admin-user-directory-list">
            {users.map((item) => {
              const isActive = (item.status || 'active') === 'active';
              const selected = selectedId === item.id;
              const learning = item.learningSummary;
              return <button type="button" className={`admin-managed-user ${selected ? 'is-selected' : ''}`} key={item.id} onClick={() => void openDetail(item.id)}>
                <span className="admin-managed-avatar">{item.name.trim().charAt(0).toUpperCase() || 'P'}</span>
                <span className="admin-managed-main"><strong>{item.name}</strong><small>{item.email}</small><span className="admin-managed-meta"><span className={`admin-account-status ${isActive ? 'is-active' : 'is-suspended'}`}>{isActive ? 'Aktif' : 'Nonaktif'}</span><span>{item.role === 'admin' ? 'Administrator' : 'Peserta'}</span></span></span>
                <span className="admin-managed-progress"><strong>{learning?.modulesTotal ? `${Math.round((learning.modulesCompleted / learning.modulesTotal) * 100)}%` : '—'}</strong><small>Progres modul</small></span>
                <Eye size={16} className="admin-managed-eye" />
              </button>;
            })}
          </div> : <div className="admin-empty-state"><Users size={24} /><strong>Akun tidak ditemukan</strong><p>Coba ubah kata kunci atau filter pencarian.</p></div>}
          {totalPages > 1 && <div className="admin-pagination"><span>Halaman {page} dari {totalPages} · {totalItems.toLocaleString('id-ID')} akun</span><div><button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1} aria-label="Halaman sebelumnya"><ChevronLeft size={16} /></button><button type="button" onClick={() => setPage((value) => Math.min(totalPages, value + 1))} disabled={page >= totalPages} aria-label="Halaman berikutnya"><ChevronRight size={16} /></button></div></div>}
        </section>

        <aside className="admin-panel admin-user-detail">
          {!selectedId ? <div className="admin-detail-placeholder"><span><UserRound size={24} /></span><strong>Pilih peserta untuk melihat detail</strong><p>Informasi profil, status akun, dan ringkasan pembelajaran akan tampil di panel ini.</p></div> : detailLoading ? <div className="admin-loading"><span /> Memuat profil peserta…</div> : detail ? <>
            <div className="admin-user-detail__top"><span className="admin-managed-avatar admin-managed-avatar--large">{detail.user.name.trim().charAt(0).toUpperCase() || 'P'}</span><div><h3>{detail.user.name}</h3><p>{detail.user.email}</p><span className={`admin-account-status ${(detail.user.status || 'active') === 'active' ? 'is-active' : 'is-suspended'}`}>{(detail.user.status || 'active') === 'active' ? 'Akun aktif' : 'Akun dinonaktifkan'}</span></div></div>
            <div className="admin-user-detail__actions"><button type="button" className={(detail.user.status || 'active') === 'active' ? 'admin-danger-button' : 'admin-primary-button'} onClick={() => void changeStatus()} disabled={savingStatus || detail.user.role === 'admin'}>{savingStatus ? <LoaderCircle size={15} className="admin-spin-icon" /> : (detail.user.status || 'active') === 'active' ? <UserX size={15} /> : <CheckCircle2 size={15} />}{(detail.user.status || 'active') === 'active' ? 'Nonaktifkan akun' : 'Aktifkan kembali'}</button></div>
            <div className="admin-detail-facts">
              <div><span><Clock3 size={14} /> Terdaftar</span><strong>{dateLabel(detail.user.createdAt)}</strong></div>
              <div><span><Mail size={14} /> Login terakhir</span><strong>{dateLabel(detail.user.lastLoginAt)}</strong></div>
              <div><span><ShieldCheck size={14} /> Persetujuan analitik</span><strong>{detail.user.learningAnalyticsConsent ? 'Diizinkan' : 'Tidak diaktifkan'}</strong></div>
            </div>
            <div className="admin-detail-learning">
              <div className="admin-detail-learning__heading"><strong>Ringkasan pembelajaran</strong><span>{detail.learning ? `${detail.learning.xp.toLocaleString('id-ID')} XP` : 'Belum tersinkron'}</span></div>
              {detail.learning ? <>
                <div className="admin-detail-metrics"><div><strong>{detail.learning.modulesCompleted}/{detail.learning.modulesTotal}</strong><small>Modul selesai</small></div><div><strong>{detail.learning.activitiesCompleted}</strong><small>Aktivitas selesai</small></div><div><strong>{detail.learning.activitiesInProgress}</strong><small>Sedang berjalan</small></div></div>
                <div className="admin-phase-progress">{detail.learning.phaseProgress.map((phase) => <div key={phase.phase}><div><span>{phaseLabels[phase.phase]}</span><strong>{phase.completionRate}%</strong></div><div className="admin-progress-track"><span style={{ width: percent(phase.completionRate) }} /></div><small>{phase.completedModules} dari {phase.totalModules} modul selesai</small></div>)}</div>
                {detail.learning.skillMastery.filter((skill) => skill.evidenceCount > 0).length > 0 && <div className="admin-detail-skills"><strong>Kompetensi yang memiliki bukti</strong>{detail.learning.skillMastery.filter((skill) => skill.evidenceCount > 0).sort((a, b) => b.level - a.level).slice(0, 6).map((skill) => <div key={skill.id}><div><span>{skill.name}</span><small>{skill.evidenceCount} bukti · Level {skill.level}/4</small></div><div className="admin-progress-track"><span style={{ width: percent((skill.level / 4) * 100) }} /></div></div>)}</div>}
                <p className="admin-detail-last-seen">Sinkronisasi terakhir: {dateLabel(detail.learning.receivedAt || detail.learning.lastSeenAt)} · Sumber: laporan mandiri perangkat, belum diverifikasi server.</p>
              </> : <div className="admin-data-note">Belum ada snapshot progres. {detail.user.learningAnalyticsConsent ? 'Peserta sudah menyetujui, tetapi mungkin belum membuka aplikasi kembali.' : 'Peserta belum mengaktifkan persetujuan sinkronisasi progres.'}</div>}
            </div>
          </> : <div className="admin-empty-copy">Detail peserta belum tersedia.</div>}
        </aside>
      </div>
      <p className="admin-data-note">Catatan: akun administrator tidak dapat dinonaktifkan melalui menu peserta. Status nonaktif akan membatasi akses login tanpa menghapus akun maupun riwayat diskusi.</p>
    </section>
  );
}
