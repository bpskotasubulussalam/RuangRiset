import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  ArrowUpRight, CalendarDays, Clock3, Eye, EyeOff, Link2, Plus, RefreshCw, Trash2,
} from 'lucide-react';
import { apiRequest, type CommunityEvent } from '@/lib/api';

type Notice = (notice: { kind: 'success' | 'error'; text: string }) => void;
type EventForm = {
  title: string;
  summary: string;
  description: string;
  category: CommunityEvent['category'];
  mode: CommunityEvent['mode'];
  startAt: string;
  duration: string;
  speaker: string;
  location: string;
  capacity: string;
  registrationUrl: string;
  status: 'published' | 'draft';
};

function toJakartaDateTimeInput(date: Date) {
  const jakarta = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${jakarta.getUTCFullYear()}-${pad(jakarta.getUTCMonth() + 1)}-${pad(jakarta.getUTCDate())}T${pad(jakarta.getUTCHours())}:${pad(jakarta.getUTCMinutes())}`;
}

function jakartaDateTimeInputToTimestamp(value: string) {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (!match) return Number.NaN;
  const [, year, month, day, hour, minute] = match;
  return Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute)) - 7 * 60 * 60 * 1000;
}

function makeEmptyForm(): EventForm {
  return {
    title: '', summary: '', description: '', category: 'Webinar', mode: 'Online',
    startAt: toJakartaDateTimeInput(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)),
    duration: '90', speaker: 'Tim Ruang Riset', location: 'Zoom / Google Meet',
    capacity: '', registrationUrl: '', status: 'draft',
  };
}

function formatEventDate(value: number) {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  }).format(value);
}

function formatEventTime(value: number) {
  return `${new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(value)} WIB`;
}

export default function EventManagement({ notify }: { notify: Notice }) {
  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [form, setForm] = useState<EventForm>(makeEmptyForm);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const result = await apiRequest<{ events: CommunityEvent[] }>('/api/community/events');
      setEvents(result.events);
    } catch (cause) {
      notify({ kind: 'error', text: cause instanceof Error ? cause.message : 'Daftar event gagal dimuat.' });
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => { void refresh(); }, [refresh]);

  const updateForm = <K extends keyof EventForm>(key: K, value: EventForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    const startAt = jakartaDateTimeInputToTimestamp(form.startAt);
    const durationMinutes = Number(form.duration);
    if (!Number.isFinite(startAt) || !Number.isInteger(durationMinutes) || durationMinutes < 15 || durationMinutes > 720) {
      setError('Periksa kembali tanggal dan durasi kegiatan.');
      return;
    }
    if (form.mode === 'Offline' && form.location.trim().length < 3) {
      setError('Lokasi wajib diisi untuk kegiatan tatap muka.');
      return;
    }
    setBusy(true);
    try {
      const result = await apiRequest<{ event: CommunityEvent }>('/api/admin/community/events', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title, summary: form.summary, description: form.description,
          category: form.category, mode: form.mode, startAt,
          endAt: startAt + durationMinutes * 60_000,
          speaker: form.speaker, location: form.location, capacity: form.capacity ? Number(form.capacity) : null,
          registrationUrl: form.registrationUrl, status: form.status,
        }),
      });
      setEvents((current) => [result.event, ...current].sort((a, b) => a.startAt - b.startAt));
      setForm(makeEmptyForm());
      notify({ kind: 'success', text: form.status === 'published' ? 'Event berhasil diterbitkan dan dapat dilihat peserta.' : 'Event disimpan sebagai draf.' });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Event gagal disimpan.');
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async (item: CommunityEvent) => {
    const status = item.status === 'published' ? 'draft' : 'published';
    try {
      const result = await apiRequest<{ event: CommunityEvent }>(`/api/admin/community/events/${encodeURIComponent(item.id)}`, {
        method: 'PATCH', body: JSON.stringify({ status }),
      });
      setEvents((current) => current.map((row) => row.id === item.id ? result.event : row));
      notify({ kind: 'success', text: status === 'published' ? 'Event berhasil diterbitkan.' : 'Event dipindahkan ke draf dan disembunyikan dari peserta.' });
    } catch (cause) {
      notify({ kind: 'error', text: cause instanceof Error ? cause.message : 'Status event gagal diperbarui.' });
    }
  };

  const remove = async (item: CommunityEvent) => {
    if (!window.confirm(`Hapus event “${item.title}”? Tindakan ini tidak dapat dibatalkan.`)) return;
    try {
      await apiRequest(`/api/admin/community/events/${encodeURIComponent(item.id)}`, { method: 'DELETE' });
      setEvents((current) => current.filter((row) => row.id !== item.id));
      notify({ kind: 'success', text: 'Event berhasil dihapus.' });
    } catch (cause) {
      notify({ kind: 'error', text: cause instanceof Error ? cause.message : 'Event gagal dihapus.' });
    }
  };

  const publishedCount = events.filter((item) => item.status === 'published').length;
  const draftCount = events.filter((item) => item.status === 'draft').length;

  return (
    <section className="admin-content-section event-admin">
      <div className="admin-section-heading">
        <div><span>AGENDA RUANG RISET</span><h2>Kelola event & pelatihan</h2><p>Buat agenda webinar, pelatihan, workshop, atau seminar. Hanya event berstatus terbit yang terlihat oleh peserta.</p></div>
        <span className="admin-section-count">{publishedCount} terbit · {draftCount} draf</span>
      </div>

      <div className="event-admin__grid">
        <form className="admin-form-panel event-admin__form" onSubmit={submit}>
          <div className="admin-form-title"><span><CalendarDays size={18} /></span><div><h3>Tambah event baru</h3><p>Lengkapi informasi kegiatan sebelum dipublikasikan.</p></div></div>
          <label>Nama event<input value={form.title} onChange={(event) => updateForm('title', event.target.value)} minLength={5} maxLength={140} placeholder="Contoh: Webinar Memilih Metode Analisis" required /></label>
          <label>Ringkasan singkat<textarea value={form.summary} onChange={(event) => updateForm('summary', event.target.value)} rows={2} minLength={12} maxLength={240} placeholder="Apa yang akan dipelajari peserta dari kegiatan ini?" required /></label>
          <div className="admin-form-row">
            <label>Jenis kegiatan<select value={form.category} onChange={(event) => updateForm('category', event.target.value as EventForm['category'])}><option>Webinar</option><option>Pelatihan</option><option>Workshop</option><option>Seminar</option></select></label>
            <label>Format<select value={form.mode} onChange={(event) => { const mode = event.target.value as EventForm['mode']; updateForm('mode', mode); updateForm('location', mode === 'Online' ? 'Zoom / Google Meet' : ''); }}><option>Online</option><option>Offline</option></select></label>
          </div>
          <div className="admin-form-row">
            <label>Tanggal dan waktu mulai (WIB)<input type="datetime-local" value={form.startAt} onChange={(event) => updateForm('startAt', event.target.value)} required /></label>
            <label>Durasi<select value={form.duration} onChange={(event) => updateForm('duration', event.target.value)}><option value="30">30 menit</option><option value="60">1 jam</option><option value="90">1,5 jam</option><option value="120">2 jam</option><option value="180">3 jam</option><option value="240">4 jam</option><option value="480">1 hari (8 jam)</option></select></label>
          </div>
          <div className="admin-form-row">
            <label>Narasumber / fasilitator<input value={form.speaker} onChange={(event) => updateForm('speaker', event.target.value)} maxLength={120} placeholder="Nama narasumber atau tim penyelenggara" /></label>
            <label>Kapasitas peserta (opsional)<input type="number" min="1" max="100000" step="1" value={form.capacity} onChange={(event) => updateForm('capacity', event.target.value)} placeholder="Contoh: 100" /></label>
          </div>
          <label>{form.mode === 'Online' ? 'Platform / lokasi online' : 'Lokasi kegiatan'}<input value={form.location} onChange={(event) => updateForm('location', event.target.value)} maxLength={160} placeholder={form.mode === 'Online' ? 'Zoom / Google Meet' : 'Alamat tempat kegiatan'} required={form.mode === 'Offline'} /></label>
          <label>Deskripsi kegiatan<textarea value={form.description} onChange={(event) => updateForm('description', event.target.value)} rows={4} minLength={20} maxLength={1800} placeholder="Jelaskan tujuan, pokok bahasan, sasaran peserta, dan hal yang perlu disiapkan…" required /></label>
          <label>Tautan pendaftaran (opsional)<input type="url" value={form.registrationUrl} onChange={(event) => updateForm('registrationUrl', event.target.value)} maxLength={500} placeholder="https://forms.gle/..." /></label>
          <label>Status publikasi<select value={form.status} onChange={(event) => updateForm('status', event.target.value as EventForm['status'])}><option value="draft">Simpan sebagai draf</option><option value="published">Terbitkan sekarang</option></select></label>
          {error && <p className="event-admin__error" role="alert">{error}</p>}
          <button className="admin-primary-button" type="submit" disabled={busy}><Plus size={16} />{busy ? 'Menyimpan event…' : form.status === 'published' ? 'Terbitkan event' : 'Simpan draf'}</button>
          <p className="event-admin__form-note">Pastikan jadwal, informasi narasumber, dan tautan pendaftaran sudah benar sebelum menerbitkan event.</p>
        </form>

        <section className="admin-list-panel event-admin__list">
          <div className="admin-list-heading"><div><h3>Daftar event</h3><span>{events.length} agenda tersimpan di server</span></div><button type="button" className="admin-subtle-button" onClick={() => void refresh()} disabled={loading}><RefreshCw size={14} /> Segarkan</button></div>
          {loading ? <div className="admin-loading"><span /> Memuat agenda…</div> : events.length ? events.map((item) => (
            <article className="event-admin-row" key={item.id}>
              <div className="event-admin-row__icon"><CalendarDays size={19} /></div>
              <div className="event-admin-row__main">
                <div className="event-admin-row__meta"><span>{item.category}</span><span className={`event-admin-status event-admin-status--${item.status}`}>{item.status === 'published' ? 'Terbit' : item.status === 'draft' ? 'Draf' : 'Dibatalkan'}</span></div>
                <strong>{item.title}</strong>
                <p>{item.summary}</p>
                <small><Clock3 size={12} /> {formatEventDate(item.startAt)} · {formatEventTime(item.startAt)} <span>·</span> {item.mode}</small>
                <div className="event-admin-row__actions">
                  <button type="button" onClick={() => void changeStatus(item)}><span>{item.status === 'published' ? <EyeOff size={13} /> : <Eye size={13} />}</span>{item.status === 'published' ? 'Jadikan draf' : 'Terbitkan'}</button>
                  {item.registrationUrl && <a href={item.registrationUrl} target="_blank" rel="noopener noreferrer"><Link2 size={13} /> Tautan pendaftaran <ArrowUpRight size={11} /></a>}
                </div>
              </div>
              <button className="event-admin-row__delete" type="button" onClick={() => void remove(item)} aria-label={`Hapus event ${item.title}`} title="Hapus event"><Trash2 size={15} /></button>
            </article>
          )) : <div className="event-admin__empty"><CalendarDays size={28} /><strong>Belum ada event</strong><p>Event yang dibuat di formulir ini akan tersimpan pada server dan dapat ditampilkan di halaman Komunitas.</p></div>}
        </section>
      </div>
    </section>
  );
}
