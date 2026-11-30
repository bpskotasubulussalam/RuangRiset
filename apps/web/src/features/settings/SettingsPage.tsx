import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import { Database, Download, Monitor, Moon, ShieldCheck, Sun, Trash2, Upload, WifiOff } from 'lucide-react';
import { useStore } from '@/lib/store';
import { MAX_PORTFOLIO_BYTES, buildPortfolio, parsePortfolio, type ImportSummary } from '@/lib/portfolio';
import type { PersistedState, Settings } from '@/lib/types';
import { Button, Card, Dialog, PageHeader } from '@/components/ui';

function Toggle({ checked, onChange, label, desc }: { checked: boolean; onChange: (v: boolean) => void; label: string; desc: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div>
        <div className="text-sm font-semibold">{label}</div>
        <div className="mt-0.5 text-xs leading-relaxed text-muted">{desc}</div>
      </div>
      <button
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={clsx(
          'relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors',
          checked ? 'bg-brand-600' : 'bg-line',
        )}
      >
        <span
          className={clsx(
            'absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all',
            checked ? 'left-[1.4rem]' : 'left-0.5',
          )}
        />
      </button>
    </div>
  );
}

const THEMES: { id: Settings['theme']; label: string; icon: typeof Sun }[] = [
  { id: 'system', label: 'Sistem', icon: Monitor },
  { id: 'light', label: 'Terang', icon: Sun },
  { id: 'dark', label: 'Gelap', icon: Moon },
];

export default function SettingsPage() {
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const resetAll = useStore((s) => s.resetAll);
  const toast = useStore((s) => s.toast);
  const navigate = useNavigate();
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const importState = useStore((s) => s.importState);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ state: PersistedState; summary: ImportSummary; warnings: string[]; fileName: string } | null>(null);
  const [importing, setImporting] = useState(false);

  const exportPortfolio = () => {
    const out = buildPortfolio(useStore.getState());
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ruang-riset-portofolio-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Portofolio berhasil diekspor dalam format JSON.', 'success');
  };

  const onPickFile = async (file: File | undefined) => {
    if (fileRef.current) fileRef.current.value = '';
    if (!file) return;
    if (file.size > MAX_PORTFOLIO_BYTES) {
      toast('Berkas terlalu besar (maksimal 8 MB).', 'info');
      return;
    }
    const result = parsePortfolio(await file.text());
    if (!result.ok) {
      toast(result.error, 'info');
      return;
    }
    setPending({ state: result.state, summary: result.summary, warnings: result.warnings, fileName: file.name });
  };

  const doImport = async () => {
    if (!pending) return;
    setImporting(true);
    await importState(pending.state);
    setImporting(false);
    setPending(null);
    toast('Portofolio berhasil diimpor. Data sebelumnya dicadangkan otomatis di perangkat ini.', 'success');
    navigate('/');
  };

  const doReset = async () => {
    setResetting(true);
    await resetAll();
    setResetting(false);
    setConfirmReset(false);
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Pengaturan" subtitle="Sesuaikan preferensi pembelajaran Anda. Seluruh pengaturan tersimpan pada perangkat ini." />

      <Card>
        <h3 className="font-display text-base font-bold">Tampilan</h3>
        <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Tema">
          {THEMES.map((t) => (
            <button
              key={t.id}
              role="radio"
              aria-checked={settings.theme === t.id}
              onClick={() => updateSettings({ theme: t.id })}
              className={clsx(
                'flex flex-col items-center gap-1.5 rounded-xl border-2 px-3 py-3 text-sm font-semibold transition-all',
                settings.theme === t.id ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300' : 'border-line text-muted hover:border-brand-300',
              )}
            >
              <t.icon size={20} />
              {t.label}
            </button>
          ))}
        </div>
        <div className="mt-2 divide-y divide-line">
          <Toggle
            checked={settings.reducedMotion}
            onChange={(v) => updateSettings({ reducedMotion: v })}
            label="Kurangi animasi"
            desc="Mematikan animasi dan efek konfeti. Sebaiknya aktifkan bila Anda sensitif terhadap gerakan atau memakai perangkat dengan spesifikasi terbatas."
          />
          <Toggle
            checked={settings.dataSaver}
            onChange={(v) => updateSettings({ dataSaver: v })}
            label="Hemat efek (data saver)"
            desc="Efek perayaan seperti konfeti tidak ditampilkan agar tampilan lebih ringan. Seluruh materi tetap dapat diakses secara luring."
          />
        </div>
      </Card>

      <Card className="mt-4">
        <div className="flex items-center gap-2">
          <ShieldCheck size={18} className="text-ok" />
          <h3 className="font-display text-base font-bold">Privasi & Persetujuan</h3>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-muted">
          Data kerja, artefak penelitian, dan dataset disimpan di perangkat Anda. Pengiriman ringkasan progres ke server hanya dilakukan bila Anda mengaktifkan persetujuan khusus di bawah ini. Persetujuan dapat dicabut kapan saja.
        </p>
        <div className="mt-2 divide-y divide-line">
          <Toggle
            checked={settings.consents.analytics}
            onChange={(v) => updateSettings({ consents: { ...settings.consents, analytics: v } })}
            label="Analitik peningkatan"
            desc="Bila diaktifkan, statistik penggunaan dicatat secara lokal untuk memperbaiki layanan. Data pribadi tidak dibagikan kepada pihak lain."
          />
          <Toggle
            checked={settings.consents.learningAnalytics}
            onChange={(v) => updateSettings({ consents: { ...settings.consents, learningAnalytics: v } })}
            label="Bagikan ringkasan progres belajar"
            desc="Opsional. Bila diaktifkan, ringkasan jumlah modul/aktivitas selesai, progres fase, XP, dan bukti kompetensi dikirim dari browser ke server agar administrator dapat memantau pembelajaran. Data ini bersifat laporan mandiri dari perangkat (belum diverifikasi sebagai aktivitas oleh server). Nama profil, target belajar, isi artefak, jawaban, dokumen, dataset, dan kata sandi tidak dikirim. Mematikan persetujuan ini akan menghapus snapshot progres akun dari server."
          />
          <Toggle
            checked={settings.consents.ai}
            onChange={(v) => updateSettings({ consents: { ...settings.consents, ai: v } })}
            label="Asisten AI (mendatang)"
            desc="Bila fitur asisten AI tersedia, teks artefak Anda diolah untuk memberi umpan balik. Bawaan: tidak aktif."
          />
        </div>
      </Card>

      <Card className="mt-4">
        <div className="flex items-center gap-2">
          <Database size={18} className="text-brand-600 dark:text-brand-400" />
          <h3 className="font-display text-base font-bold">Data Anda</h3>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-muted">
          Portofolio memuat profil, progres, artefak, riwayat versi, rencana analisis, dan riwayat belajar dalam satu berkas JSON.
          Dataset mentah tidak disertakan — unduh berkas CSV bersih dari menu Olah & Analisis Data bila diperlukan.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={exportPortfolio}>
            <Download size={17} /> Ekspor portofolio (JSON)
          </Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            <Upload size={17} /> Impor portofolio (JSON)
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            aria-label="Pilih berkas portofolio JSON"
            onChange={(e) => void onPickFile(e.target.files?.[0])}
          />
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          Impor akan <strong className="text-ink">menggantikan</strong> seluruh data di perangkat ini dengan isi berkas. Anda diminta mengonfirmasi lebih dulu, dan data yang ada dicadangkan otomatis.
        </p>
        <div className="mt-5 rounded-xl border-2 border-bad/20 bg-bad/5 p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-bad">
            <Trash2 size={16} /> Zona berbahaya
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Menghapus seluruh data pembelajaran: progres, poin, artefak, dataset, dan pengaturan pada perangkat ini. Tindakan ini tidak dapat dibatalkan.
          </p>
          <Button variant="danger" size="sm" className="mt-3" onClick={() => setConfirmReset(true)}>
            Hapus semua data…
          </Button>
        </div>
      </Card>

      <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-muted">
        <WifiOff size={13} /> Ruang Riset adalah aplikasi web progresif (PWA). Setelah pertama kali dibuka, seluruh fitur inti berjalan secara luring.
      </p>

      <Dialog open={!!pending} onClose={() => setPending(null)} title="Impor portofolio?">
        {pending && (
          <>
            <p className="text-sm leading-relaxed text-muted">
              Berkas <strong className="text-ink">{pending.fileName}</strong>
              {pending.summary.exportedAt ? ` (diekspor ${new Date(pending.summary.exportedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })})` : ''} memuat:
            </p>
            <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
              <li>{pending.summary.filledArtifacts} artefak terisi (dari {pending.summary.artifacts})</li>
              <li>{pending.summary.versions} versi tersimpan</li>
              <li>{pending.summary.completedItems} aktivitas selesai</li>
              <li>{pending.summary.xp} poin · {pending.summary.badges} lencana</li>
            </ul>
            {pending.warnings.length > 0 && (
              <ul className="mt-3 list-disc space-y-0.5 pl-5 text-xs text-warn">
                {pending.warnings.map((w) => <li key={w}>{w}</li>)}
              </ul>
            )}
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Seluruh progres, artefak, dan profil di perangkat ini akan <strong className="text-ink">diganti</strong> dengan isi berkas. Dataset pada menu Olah & Analisis Data tidak ikut berubah.
            </p>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={() => setPending(null)}>Batal</Button>
              <Button disabled={importing} onClick={() => void doImport()}>
                <Upload size={16} /> {importing ? 'Mengimpor…' : 'Ya, timpa dengan berkas ini'}
              </Button>
            </div>
          </>
        )}
      </Dialog>

      <Dialog open={confirmReset} onClose={() => setConfirmReset(false)} title="Hapus semua data?">
        <p className="text-sm leading-relaxed text-muted">
          Seluruh progres, poin, lencana, artefak penelitian, dataset, dan pengaturan akan dihapus permanen dari perangkat ini.
          Sebaiknya <strong className="text-ink">ekspor portofolio</strong> terlebih dahulu agar karya Anda tidak hilang.
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setConfirmReset(false)}>Batal</Button>
          <Button variant="danger" disabled={resetting} onClick={() => void doReset()}>
            <Trash2 size={16} /> {resetting ? 'Menghapus…' : 'Ya, hapus semuanya'}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}