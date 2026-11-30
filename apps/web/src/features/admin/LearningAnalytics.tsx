import { useCallback, useEffect, useState } from 'react';
import { Activity, BookOpenCheck, CalendarDays, GraduationCap, LoaderCircle, RefreshCw, TrendingUp, Users } from 'lucide-react';
import { apiRequest, type AdminLearningAnalytics } from '@/lib/api';

const phaseLabels: Record<string, string> = { A: 'Fondasi Penelitian', B: 'Perancangan Penelitian', C: 'Analisis & Penulisan' };

function dateLabel(value: string | number | null) {
  if (!value) return 'Belum tercatat';
  const date = typeof value === 'string' ? new Date(`${value}T00:00:00+07:00`) : new Date(value);
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', ...(typeof value === 'number' ? { hour: '2-digit', minute: '2-digit' } : {}) }).format(date);
}

function Metric({ icon: Icon, label, value, note }: { icon: typeof Users; label: string; value: string; note: string }) {
  return <article className="admin-stat-card"><span className="admin-stat-card__icon"><Icon size={18} /></span><span className="admin-stat-card__label">{label}</span><strong>{value}</strong><small>{note}</small></article>;
}

export default function LearningAnalytics() {
  const [data, setData] = useState<AdminLearningAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true); else setLoading(true);
    setError('');
    try {
      setData(await apiRequest<AdminLearningAnalytics>('/api/admin/learning-analytics'));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Analitik pembelajaran gagal dimuat.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  if (loading) return <section className="admin-content-section"><div className="admin-loading"><span /> Mengumpulkan ringkasan pembelajaran peserta…</div></section>;
  if (error) return <section className="admin-content-section"><div className="admin-notice admin-notice--error">{error}<button type="button" onClick={() => void load()}><RefreshCw size={14} /> Coba lagi</button></div></section>;
  if (!data) return null;

  const coverage = data.totalLearners ? Math.round((data.trackedLearners / data.totalLearners) * 100) : 0;
  const maxDaily = Math.max(1, ...data.activeDays.map((item) => item.activeLearners));

  return (
    <section className="admin-content-section">
      <div className="admin-section-heading"><div><span>ANALITIK PEMBELAJARAN</span><h2>Perkembangan belajar peserta</h2><p>Pantau keterlibatan peserta, penyelesaian modul, dan tahapan pembelajaran.</p></div><button type="button" className="admin-subtle-button" onClick={() => void load(true)} disabled={refreshing}><RefreshCw size={15} className={refreshing ? 'admin-spin-icon' : ''} /> Perbarui analitik</button></div>

      <div className="admin-data-note"><strong>Sumber data: laporan mandiri perangkat (client-reported).</strong> Angka berasal dari ringkasan progres yang dikirim browser peserta dan telah divalidasi konsistensinya terhadap katalog resmi. Validasi format tidak membuktikan bahwa aktivitas benar-benar terjadi; jangan menafsirkannya sebagai log aktivitas server yang terverifikasi. {data.latestReceivedAt ? `Sinkronisasi terakhir: ${dateLabel(data.latestReceivedAt)}.` : 'Belum ada waktu sinkronisasi.'}</div>

      <div className="admin-stat-grid">
        <Metric icon={Users} label="Peserta terpantau" value={`${data.trackedLearners.toLocaleString('id-ID')}/${data.totalLearners.toLocaleString('id-ID')}`} note={`${coverage}% akun sudah mengirim data belajar`} />
        <Metric icon={Activity} label="Aktif · 7 hari" value={data.activeLearners7d.toLocaleString('id-ID')} note="Peserta membuka aplikasi dalam 7 hari terakhir" />
        <Metric icon={CalendarDays} label="Aktif · 30 hari" value={data.activeLearners30d.toLocaleString('id-ID')} note="Peserta membuka aplikasi dalam 30 hari terakhir" />
        <Metric icon={TrendingUp} label="Rata-rata progres modul" value={`${data.averageModuleCompletion}%`} note="Rata-rata penyelesaian modul peserta terpantau" />
      </div>

      <div className="admin-analytics-grid">
        <section className="admin-panel admin-analytics-chart">
          <div className="admin-panel__heading"><div><span>AKTIVITAS HARIAN</span><h3>Peserta aktif · 14 hari</h3></div><span className="admin-section-count">Per hari · WIB</span></div>
          {data.trackedLearners ? <div className="admin-bar-chart" role="img" aria-label="Grafik jumlah peserta aktif harian selama 14 hari terakhir">
            {data.activeDays.map((item) => <div className="admin-bar-chart__column" key={item.date}><div className="admin-bar-chart__bar-wrap"><span className="admin-bar-chart__value">{item.activeLearners || ''}</span><span className="admin-bar-chart__bar" style={{ height: `${Math.max(item.activeLearners ? 8 : 2, (item.activeLearners / maxDaily) * 100)}%` }} /></div><small>{dateLabel(item.date)}</small></div>)}
          </div> : <div className="admin-empty-state"><Activity size={24} /><strong>Belum ada data aktivitas</strong><p>Grafik akan terisi setelah peserta masuk ke aplikasi dan ringkasan belajarnya tersinkron ke server.</p></div>}
        </section>

        <section className="admin-panel admin-analytics-coverage"><div className="admin-panel__heading"><div><span>CAKUPAN DATA</span><h3>Sinkronisasi peserta</h3></div><span className="admin-coverage-value">{coverage}%</span></div>
          <div className="admin-progress-track"><span style={{ width: `${coverage}%` }} /></div>
          <div className="admin-coverage-legend"><span><i className="is-tracked" /> Sudah tersinkron <strong>{data.trackedLearners}</strong></span><span><i /> Belum tersinkron <strong>{Math.max(0, data.totalLearners - data.trackedLearners)}</strong></span></div>
          <p>Data progres berasal dari ringkasan mandiri yang dikirim browser peserta setelah mereka membuka aplikasi. Peserta yang belum menyetujui pengiriman ringkasan atau belum masuk kembali setelah menyetujui belum masuk perhitungan progres. Data ini bukan bukti aktivitas yang diverifikasi server.</p>
        </section>
      </div>

      <section className="admin-panel admin-phase-panel"><div className="admin-panel__heading"><div><span>PROGRES KURIKULUM</span><h3>Penyelesaian berdasarkan fase</h3></div><span className="admin-section-count">3 fase pembelajaran</span></div>
        <div className="admin-phase-grid">{data.phases.map((phase) => <article key={phase.phase}><div className="admin-phase-card__top"><span>FASE {phase.phase}</span><strong>{phase.averageCompletion}%</strong></div><h4>{phaseLabels[phase.phase]}</h4><div className="admin-progress-track"><span style={{ width: `${phase.averageCompletion}%` }} /></div><small>{phase.completedModules.toLocaleString('id-ID')} modul selesai dari {phase.totalModules.toLocaleString('id-ID')} catatan modul peserta</small><small>{phase.learners.toLocaleString('id-ID')} peserta memiliki data fase ini</small></article>)}</div>
      </section>

      <section className="admin-panel admin-skill-panel"><div className="admin-panel__heading"><div><span>PETA KOMPETENSI</span><h3>Kompetensi dengan bukti belajar terbanyak</h3></div><GraduationCap size={17} className="admin-heading-icon" /></div>
        {data.skillMastery.length ? <div className="admin-skill-list">{data.skillMastery.slice(0, 8).map((skill) => <article key={skill.id}><div><strong>{skill.name}</strong><small>{skill.group} · {skill.learners} peserta memiliki bukti</small></div><div className="admin-skill-level"><b>{skill.averageLevel.toLocaleString('id-ID', { maximumFractionDigits: 1 })}/4</b><div className="admin-progress-track"><span style={{ width: `${Math.min(100, (skill.averageLevel / 4) * 100)}%` }} /></div></div></article>)}</div> : <p className="admin-empty-copy">Belum ada bukti asesmen atau latihan yang tersinkron untuk kompetensi.</p>}
      </section>

      <div className="admin-analytics-lower">
        <section className="admin-panel"><div className="admin-panel__heading"><div><span>MODUL PEMBELAJARAN</span><h3>Modul yang paling banyak diakses</h3></div><BookOpenCheck size={17} className="admin-heading-icon" /></div>
          {data.topModules.length ? <div className="admin-top-modules">{data.topModules.map((module, index) => <article key={module.id}><span className="admin-module-rank">{index + 1}</span><div><strong>{module.title}</strong><small>Fase {module.phase} · {module.totalViews.toLocaleString('id-ID')} kunjungan · {module.learners} peserta membuka · {module.completed} selesai</small><div className="admin-progress-track"><span style={{ width: `${module.completionRate}%` }} /></div></div><b>{module.completionRate}%</b></article>)}</div> : <p className="admin-empty-copy">Belum tersedia data modul peserta.</p>}
        </section>
        <section className="admin-panel"><div className="admin-panel__heading"><div><span>AKTIVITAS TERBARU</span><h3>Peserta yang terakhir aktif</h3></div><GraduationCap size={17} className="admin-heading-icon" /></div>
          {data.recentLearners.length ? <div className="admin-recent-learners">{data.recentLearners.map((learner) => <article key={learner.id}><span className="admin-managed-avatar">{learner.name.trim().charAt(0).toUpperCase() || 'P'}</span><div><strong>{learner.name}</strong><small>{dateLabel(learner.lastSeenAt)} · {learner.modulesCompleted}/{learner.modulesTotal} modul</small></div></article>)}</div> : <p className="admin-empty-copy">Belum ada peserta yang tersinkron.</p>}
        </section>
      </div>
      <p className="admin-data-note">Interpretasi: jumlah akses dihitung setiap kali halaman pelajaran modul dibuka dan disimpan pada perangkat peserta, bukan setiap klik pada daftar materi. Aktivitas harian menunjukkan sesi aplikasi yang tersinkron, bukan durasi belajar. Data lintas perangkat untuk satu akun belum digabungkan.</p>
    </section>
  );
}
