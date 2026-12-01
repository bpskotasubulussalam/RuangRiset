import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { clsx } from 'clsx';
import {
  Award, BookOpen, Database, FileText, FlaskConical, FolderOpen, Home, Map, Menu, Microscope,
  Moon, RefreshCw, Settings, Signpost, Sun, User, Wifi, WifiOff, ExternalLink, Link2,
  CirclePlay, FileDown, MessageCircle, LayoutDashboard, LogOut, Search, ChevronDown, X,
} from 'lucide-react';
import { useStore } from '@/lib/store';
import { levelFromXp } from '@/lib/engine';
import { stageProgress, stages } from '@/content';
import { loadState, saveState } from '@/lib/db';
import { Dialog } from '@/components/ui';
import type { AppUser } from '@/lib/api';

const NAV = [
  { to: '/', label: 'Beranda', short: 'Beranda', icon: Home, description: 'Pilih kebutuhan Anda, lihat rekomendasi awal, dan lanjutkan proyek terakhir.', nextLabel: 'Pilih jalur yang sesuai', nextTo: '/praktik' },
  { to: '/peta', label: 'Jalur Belajar · Sertifikasi', short: 'Jalur Belajar', icon: Map, description: 'Pelajari statistik dan metode penelitian secara bertahap; hasilnya adalah progres kompetensi dan sertifikat per fase.', nextLabel: 'Lanjutkan tahap yang disarankan', nextTo: '/peta' },
  { to: '/playground', label: 'Simulasi Statistik', short: 'Simulasi', icon: FlaskConical, description: 'Ubah parameter dan amati konsep statistik secara interaktif; hasilnya berupa pemahaman tentang perilaku metode.', nextLabel: 'Perkuat konsep melalui modul', nextTo: '/modul-pembelajaran' },
  { to: '/video-pembelajaran', label: 'Video Pembelajaran', short: 'Video', icon: CirclePlay, description: 'Pelajari topik pilihan melalui video; gunakan sebagai pengantar atau penguatan konsep.', nextLabel: 'Lanjutkan dengan bahan bacaan', nextTo: '/modul-pembelajaran' },
  { to: '/modul-pembelajaran', label: 'Modul Pembelajaran', short: 'Modul', icon: FileDown, description: 'Baca dan unduh bahan belajar terstruktur; hasilnya adalah bekal konsep sebelum praktik.', nextLabel: 'Terapkan dalam jalur belajar', nextTo: '/peta' },
  { to: '/praktik', label: 'Pusat Praktik', short: 'Pusat Praktik', icon: BookOpen, description: 'Temukan urutan kerja dari gagasan hingga analisis data; hasilnya adalah langkah yang jelas dan pintasan alat.', nextLabel: 'Mulai merancang penelitian', nextTo: '/riset' },
  { to: '/riset', label: 'Rancang Penelitian', short: 'Rancang', icon: Microscope, description: 'Rumuskan masalah, pertanyaan, tujuan, desain, sampel, instrumen, dan rencana analisis; hasilnya draf rancangan penelitian.', nextLabel: 'Periksa konsistensi rancangan', nextTo: '/workspace?tab=keselarasan' },
  { to: '/workspace?tab=keselarasan', label: 'Cek Konsistensi Rancangan', short: 'Konsistensi', icon: Link2, description: 'Periksa keterhubungan masalah, pertanyaan, tujuan, variabel, dan metode; hasilnya peta hubungan serta catatan perbaikan.', nextLabel: 'Telaah metode analisis', nextTo: '/navigator' },
  { to: '/navigator', label: 'Navigator Metode', short: 'Navigator', icon: Signpost, description: 'Saring metode berdasarkan tujuan, jenis data, kelompok, dan desain pengamatan; hasilnya rencana analisis beserta alasannya.', nextLabel: 'Olah data dengan metode terpilih', nextTo: '/datalab' },
  { to: '/datalab', label: 'DataLab · Olah Data', short: 'DataLab', icon: Database, description: 'Muat, periksa, bersihkan, dan jelajahi dataset; hasilnya dataset terolah dan ringkasan kualitas data.', nextLabel: 'Lanjutkan ke uji statistik', nextTo: '/datalab?tool=statlab' },
  { to: '/datalab?tool=statlab', label: 'StatLab · Uji Statistik', short: 'StatLab', icon: FlaskConical, description: 'Jalankan analisis statistik yang tersedia dan telaah asumsi serta batas interpretasinya; hasilnya keluaran analisis untuk ditinjau.', nextLabel: 'Simpan dan rangkai hasil', nextTo: '/workspace' },
  { to: '/workspace', label: 'Ruang Kerja', short: 'Ruang Kerja', icon: FolderOpen, description: 'Simpan rumusan, keputusan, dan artefak penelitian beserta riwayat versi; hasilnya kumpulan bahan kerja yang terorganisasi.', nextLabel: 'Rangkai menjadi proposal', nextTo: '/proposal' },
  { to: '/proposal', label: 'Proposal Penelitian', short: 'Proposal', icon: FileText, description: 'Rangkai hasil kerja menjadi draf proposal; hasilnya naskah awal yang tetap perlu disesuaikan dengan pedoman kampus.', nextLabel: 'Tinjau konsistensi isi', nextTo: '/workspace?tab=keselarasan' },
  { to: '/tinjauan', label: 'Tinjauan Berkala', short: 'Tinjauan', icon: RefreshCw, description: 'Ulangi konsep yang perlu diperkuat sesuai jadwal; hasilnya penguatan daya ingat dan pemantauan penguasaan.', nextLabel: 'Kembali ke jalur belajar', nextTo: '/peta' },
  { to: '/komunitas', label: 'Komunitas', short: 'Komunitas', icon: MessageCircle, description: 'Bertukar pengalaman dan berdiskusi dengan peserta lain; hasilnya ruang berbagi dan saling membantu.', nextLabel: 'Kembali ke ruang belajar', nextTo: '/' },
  { to: '/profil', label: 'Profil & Progres', short: 'Profil', icon: User, description: 'Lihat pencapaian, progres, dan kompetensi yang telah dibangun.', nextLabel: 'Lanjutkan aktivitas', nextTo: '/' },
  { to: '/pengaturan', label: 'Pengaturan', short: 'Pengaturan', icon: Settings, description: 'Atur tampilan dan preferensi penggunaan aplikasi.', nextLabel: 'Kembali ke beranda', nextTo: '/' },
  { to: '/admin', label: 'Dashboard Admin', short: 'Admin', icon: LayoutDashboard, description: 'Kelola pengguna, materi, dan pemantauan program sesuai hak akses administrator.', nextLabel: 'Kembali ke beranda', nextTo: '/' },
] as const;

type NavItem = (typeof NAV)[number];
type NavEntry = { item: NavItem; step?: string; suffix?: string };

const byPath = (path: string) => NAV.find((item) => item.to === path)!;

const NAV_GROUPS: { label: string; items: NavEntry[] }[] = [
  { label: 'RINGKASAN', items: [{ item: byPath('/') }] },
  { label: 'JALUR BELAJAR', items: [{ item: byPath('/peta') }] },
  {
    label: 'MATERI PENDUKUNG',
    items: [
      { item: byPath('/playground') },
      { item: byPath('/video-pembelajaran') },
      { item: byPath('/modul-pembelajaran') },
    ],
  },
  {
    label: 'ALUR MENGERJAKAN PENELITIAN',
    items: [
      { item: byPath('/praktik') },
      { item: byPath('/riset'), step: '01' },
      { item: byPath('/workspace?tab=keselarasan'), step: '02' },
      { item: byPath('/navigator'), step: '03' },
      { item: byPath('/datalab'), step: '04' },
      { item: byPath('/datalab?tool=statlab'), step: '05' },
    ],
  },
  {
    label: 'HASIL & PENGELOLAAN',
    items: [
      { item: byPath('/workspace') },
      { item: byPath('/proposal') },
      { item: byPath('/tinjauan') },
      { item: byPath('/profil') },
      { item: byPath('/pengaturan') },
    ],
  },
  { label: 'KOMUNITAS', items: [{ item: byPath('/komunitas') }] },
  { label: 'ADMINISTRASI', items: [{ item: byPath('/admin') }] },
];

function getMobileNav(pathname: string, search: string): NavItem[] {
  const params = new URLSearchParams(search);
  const home = byPath('/');
  const currentTool = params.get('tool');
  if (pathname === '/peta' || pathname.startsWith('/tahap/') || pathname.startsWith('/modul/') || pathname.startsWith('/kuis/') || pathname.startsWith('/sertifikat/')) {
    return [home, byPath('/peta'), byPath('/playground'), byPath('/modul-pembelajaran')];
  }
  if (pathname.startsWith('/playground')) return [home, byPath('/peta'), byPath('/playground'), byPath('/modul-pembelajaran')];
  if (pathname === '/video-pembelajaran') return [home, byPath('/peta'), byPath('/video-pembelajaran'), byPath('/modul-pembelajaran')];
  if (pathname === '/modul-pembelajaran') return [home, byPath('/peta'), byPath('/modul-pembelajaran'), byPath('/video-pembelajaran')];
  if (pathname === '/praktik') return [home, byPath('/praktik'), byPath('/riset'), byPath('/navigator')];
  if (pathname === '/riset') return [home, byPath('/praktik'), byPath('/riset'), byPath('/workspace?tab=keselarasan')];
  if (pathname === '/navigator') return [home, byPath('/workspace?tab=keselarasan'), byPath('/navigator'), byPath('/datalab')];
  if (pathname === '/datalab' && currentTool === 'statlab') return [home, byPath('/navigator'), byPath('/datalab?tool=statlab'), byPath('/datalab')];
  if (pathname === '/datalab') return [home, byPath('/navigator'), byPath('/datalab'), byPath('/datalab?tool=statlab')];
  if (pathname === '/workspace' && params.get('tab') === 'keselarasan') return [home, byPath('/praktik'), byPath('/workspace?tab=keselarasan'), byPath('/navigator')];
  if (pathname === '/workspace') return [home, byPath('/riset'), byPath('/workspace'), byPath('/proposal')];
  if (pathname === '/proposal') return [home, byPath('/workspace'), byPath('/proposal'), byPath('/navigator')];
  if (pathname === '/komunitas') return [home, byPath('/komunitas'), byPath('/peta'), byPath('/praktik')];
  if (pathname === '/profil') return [home, byPath('/peta'), byPath('/profil'), byPath('/pengaturan')];
  if (pathname === '/pengaturan') return [home, byPath('/profil'), byPath('/pengaturan'), byPath('/praktik')];
  if (pathname === '/tinjauan') return [home, byPath('/peta'), byPath('/tinjauan'), byPath('/profil')];
  if (pathname === '/admin') return [home, byPath('/komunitas'), byPath('/admin'), byPath('/profil')];
  return [home, byPath('/praktik'), byPath('/peta'), byPath('/workspace')];
}

function isNavigationItemActive(item: NavItem, pathname: string, search: string) {
  const params = new URLSearchParams(search);
  const isAlignment = params.get('tab') === 'keselarasan';
  const isStatLab = params.get('tool') === 'statlab';

  if (item.to === '/workspace?tab=keselarasan') return pathname === '/workspace' && isAlignment;
  if (item.to === '/workspace') return pathname === '/workspace' && !isAlignment;
  if (item.to === '/datalab?tool=statlab') return pathname === '/datalab' && isStatLab;
  if (item.to === '/datalab') return pathname === '/datalab' && !isStatLab;
  if (item.to === '/peta') {
    return pathname === '/peta' || ['/tahap/', '/modul/', '/kuis/', '/sertifikat/'].some((prefix) => pathname.startsWith(prefix));
  }
  if (item.to === '/playground') return pathname === '/playground' || pathname.startsWith('/playground/');
  if (item.to === '/') return pathname === '/';
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

const OFFICIAL_LINKS = [
  { href: 'https://www.bps.go.id', label: 'BPS Republik Indonesia' },
  { href: 'https://jakartatimurkota.bps.go.id', label: 'BPS Kota Jakarta Timur' },
  { href: 'https://lms.bps.go.id', label: 'e-Warkop BPS' },
];

function Logo({ small, inverse }: { small?: boolean; inverse?: boolean }) {
  return (
    <div
      className={clsx('brand-lockup', inverse && 'brand-lockup--inverse')}
      role="img"
      aria-label="Ruang Riset, BPS Kota Jakarta Timur"
    >
      <img src="/icons/icon.svg" alt="" className={small ? 'brand-lockup__mark brand-lockup__mark--small' : 'brand-lockup__mark'} />
      <div className="brand-lockup__type">
        <div className="brand-lockup__word" aria-hidden="true">
          <span>Ruang</span>
          <span className="brand-lockup__word-accent">Riset</span>
        </div>
        <div className="brand-lockup__sub">PLATFORM RISET DIGITAL</div>
        {!small && <div className="brand-lockup__institution">BPS KOTA JAKARTA TIMUR</div>}
      </div>
    </div>
  );
}

function ThemeToggle() {
  const theme = useStore((s) => s.settings.theme);
  const update = useStore((s) => s.updateSettings);
  const dark = document.documentElement.classList.contains('dark');
  return (
    <button
      onClick={() => update({ theme: dark ? 'light' : 'dark' })}
      aria-label={dark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
      className="app-icon-button"
      data-theme={theme}
      title={dark ? 'Mode terang' : 'Mode gelap'}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

function OnlineBadge() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return (
    <span className={clsx('app-online-badge', online ? 'app-online-badge--online' : 'app-online-badge--offline')} title={online ? 'Koneksi jaringan tersedia; akses layanan tetap bergantung pada server aplikasi.' : 'Tidak ada koneksi jaringan. Akun, materi bersama, dan komunitas memerlukan server.'}>
      <span className="app-online-badge__dot" />
      {online ? <Wifi size={13} /> : <WifiOff size={13} />}
      {online ? 'Daring' : 'Luring'}
    </span>
  );
}

function PoinChip() {
  const xp = useStore((s) => s.xp);
  const lv = levelFromXp(xp);
  return (
    <NavLink to="/profil" className="app-points-chip" title={`Tingkat ${lv.level} — ${lv.name} · ${xp} poin`}>
      <Award size={15} />
      <span className="app-points-chip__level">Lv. {lv.level}</span>
      <span className="app-points-chip__name">{lv.name}</span>
      <span className="app-points-chip__xp">{xp} poin</span>
    </NavLink>
  );
}

function NavigationBadge({ to, petaBaru, dueCount }: { to: string; petaBaru: number; dueCount: number }) {
  if (to === '/peta' && petaBaru > 0) {
    return <span className="app-nav-count app-nav-count--brand" title="Ada tahap sertifikasi yang baru diselesaikan">{petaBaru}</span>;
  }
  if (to === '/tinjauan' && dueCount > 0) {
    return <span className="app-nav-count app-nav-count--review" title="Kartu tinjauan sudah jatuh tempo">{dueCount}</span>;
  }
  return null;
}

export function AppShell({ children, user, onLogout }: { children: ReactNode; user: AppUser; onLogout: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileMenuQuery, setMobileMenuQuery] = useState('');
  const [expandedMobileGroups, setExpandedMobileGroups] = useState<string[]>([]);
  const location = useLocation();
  const dueCount = useStore((s) => s.review.filter((r) => r.dueAt <= Date.now()).length);
  const progress = useStore((s) => s.progress);
  const doneStages = stages.filter((st) => stageProgress(st.id, progress) >= 1).length;
  const [petaSeen, setPetaSeen] = useState<number | null>(null);

  useEffect(() => {
    void loadState<number>('peta:seen').then((value) => setPetaSeen(typeof value === 'number' ? value : 0));
  }, []);

  useEffect(() => {
    if (location.pathname === '/peta' && petaSeen !== null && petaSeen !== doneStages) {
      setPetaSeen(doneStages);
      void saveState('peta:seen', doneStages);
    }
  }, [location.pathname, doneStages, petaSeen]);

  const petaBaru = petaSeen === null ? 0 : Math.max(doneStages - petaSeen, 0);
  const showToast = useStore((s) => s.toast);
  const prevDone = useRef<number | null>(null);

  useEffect(() => {
    if (prevDone.current !== null && doneStages > prevDone.current) {
      showToast('Selamat, ada tahap yang baru Anda selesaikan. Buka Peta Jalur Sertifikasi untuk melihat langkah berikutnya.', 'success');
    }
    prevDone.current = doneStages;
  }, [doneStages, showToast]);

  useEffect(() => {
    setMenuOpen(false);
    setMobileMenuQuery('');
    window.scrollTo({ top: 0 });
  }, [location.pathname, location.search]);

  const visibleNavGroups = user.role === 'admin' ? NAV_GROUPS : NAV_GROUPS.filter((group) => group.label !== 'ADMINISTRASI');
  const activeItem = NAV.find((item) => isNavigationItemActive(item, location.pathname, location.search)) ?? byPath('/');
  const activeGroup = visibleNavGroups.find((group) => group.items.some((entry) => entry.item.to === activeItem.to))?.label ?? 'RUANG RISET';
  const ActiveIcon = activeItem.icon;
  const mobileNav = getMobileNav(location.pathname, location.search);
  const normalizedMenuQuery = mobileMenuQuery.trim().toLocaleLowerCase('id-ID');
  const filteredMobileGroups = visibleNavGroups
    .map((group) => ({
      ...group,
      items: group.items.filter(({ item, step, suffix }) => {
        if (!normalizedMenuQuery) return true;
        const searchable = `${group.label} ${item.label} ${item.short} ${item.description} ${step ?? ''} ${suffix ?? ''}`.toLocaleLowerCase('id-ID');
        return searchable.includes(normalizedMenuQuery);
      }),
    }))
    .filter((group) => group.items.length > 0);
  const mobileMenuResultCount = filteredMobileGroups.reduce((total, group) => total + group.items.length, 0);

  const openMobileMenu = useCallback(() => {
    setMobileMenuQuery('');
    setExpandedMobileGroups([activeGroup]);
    setMenuOpen(true);
  }, [activeGroup]);
  const closeMobileMenu = useCallback(() => {
    setMenuOpen(false);
    setMobileMenuQuery('');
  }, []);
  const toggleMobileGroup = (label: string) => {
    setExpandedMobileGroups((current) => current.includes(label)
      ? current.filter((entry) => entry !== label)
      : [...current, label]);
  };

  return (
    <div className="min-h-dvh">
      <aside className="app-sidebar no-print fixed inset-y-0 left-0 z-30 hidden flex-col lg:flex" aria-label="Panel navigasi utama">
        <div className="sidebar-brand">
          <Logo />
          <div className="sidebar-brand__caption">
            <span>RUANG BELAJAR DIGITAL</span>
            <span className="sidebar-brand__status"><span /> Aktif untuk belajar</span>
          </div>
        </div>

        <nav className="app-sidebar__nav" aria-label="Navigasi utama">
          {visibleNavGroups.map((group, groupIndex) => (
            <section key={group.label} className="app-nav-group" aria-label={group.label}>
              <div className="app-nav-group__heading">
                <span>{group.label}</span>
              </div>
              <div className="app-nav-group__items">
                {group.items.map(({ item, step, suffix }) => {
                  const selected = isNavigationItemActive(item, location.pathname, location.search);
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/'}
                      title={`${item.label}. ${item.description}${suffix ? ` · ${suffix}` : ''}`}
                      aria-label={`${item.label}. ${item.description}`}
                      data-step={step}
                      aria-current={selected ? 'page' : undefined}
                      className={clsx('app-nav-link', selected && 'is-active')}
                    >
                      <span className="app-nav-link__icon"><item.icon size={18} strokeWidth={1.9} /></span>
                      <span className="app-nav-link__label">{item.label}</span>
                      <NavigationBadge to={item.to} petaBaru={petaBaru} dueCount={dueCount} />
                    </NavLink>
                  );
                })}
              </div>
              {groupIndex < visibleNavGroups.length - 1 && <div className="app-nav-group__divider" />}
            </section>
          ))}
        </nav>

        <TingkatSidebar />
      </aside>

      <header className="app-header no-print sticky top-0 z-20">
        <div className="app-header__context">
          <div className="app-header__mobile-brand"><Logo small /></div>
          <div className="app-header__desktop-context">
            <span className="app-header__context-icon"><ActiveIcon size={18} strokeWidth={1.9} /></span>
            <div className="app-header__context-copy">
              <span className="app-header__eyebrow">{activeGroup}</span>
              <span className="app-header__title">{activeItem.label}</span>
            </div>
          </div>
        </div>
        <div className="app-header__actions">
          <OnlineBadge />
          <PoinChip />
          <ThemeToggle />
          <div className="app-account-chip"><span className="app-account-chip__avatar">{user.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('')}</span><span className="app-account-chip__copy"><strong>{user.name}</strong><small>{user.role === 'admin' ? 'ADMINISTRATOR' : 'PESERTA'}</small></span><button type="button" onClick={onLogout} title="Keluar dari akun" aria-label="Keluar dari akun" className="app-account-chip__logout"><LogOut size={16} /></button></div>
        </div>
      </header>

      <main className="app-main mx-auto w-full max-w-5xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12 lg:pl-70">
        {children}
      </main>

      <footer className="app-footer no-print border-t border-line bg-[#16264f] text-[#eaf1fb] dark:bg-[#0a1120]">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3 lg:pl-70">
          <div>
            <Logo inverse />
            <p className="mt-3 text-sm leading-relaxed text-[#d8cfba]">
              Ruang belajar untuk memahami statistik dan metode penelitian melalui materi, latihan,
              serta simulasi. Program ini diselenggarakan oleh Badan Pusat Statistik Kota Jakarta Timur.
            </p>
          </div>
          <div>
            <div className="gov-label text-brand-300">Tautan Resmi</div>
            <ul className="mt-3 space-y-2 text-sm">
              {OFFICIAL_LINKS.map((link) => (
                <li key={link.href}>
                  <a href={link.href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-[#d8cfba] hover:text-brand-200 hover:underline">
                    <ExternalLink size={13} /> {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="gov-label text-brand-300">Ketentuan Data</div>
            <p className="mt-3 text-sm leading-relaxed text-[#d8cfba]">
              Akun, materi yang dipublikasikan, dan diskusi komunitas disimpan pada server aplikasi.
              Progres belajar, proyek, pengaturan, dan dataset analisis disimpan pada browser
              atau perangkat ini. Jangan unggah data pribadi atau data rahasia yang tidak diperlukan.
            </p>
          </div>
        </div>
        <div className="border-t border-[#3b3320]">
          <div className="mx-auto max-w-5xl px-4 py-4 text-xs text-[#b0a691] sm:px-6 lg:pl-70">
            © 2026 Badan Pusat Statistik Kota Jakarta Timur — Ruang Riset. Seluruh hak cipta dilindungi.
          </div>
        </div>
      </footer>

      <nav className="mobile-dock no-print fixed inset-x-0 bottom-0 z-30 lg:hidden" aria-label="Navigasi bawah">
        {mobileNav.map((item) => {
          const selected = isNavigationItemActive(item, location.pathname, location.search);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              aria-current={selected ? 'page' : undefined}
              title={item.description}
              className={clsx('mobile-dock-link', selected && 'is-active')}
            >
              <span className="mobile-dock-link__icon-wrap">
                <item.icon size={20} strokeWidth={1.9} />
                {item.to === '/peta' && petaBaru > 0 && <span className="mobile-dock-link__count">{petaBaru}</span>}
              </span>
              <span>{item.short}</span>
            </NavLink>
          );
        })}
        <button
          onClick={openMobileMenu}
          className={clsx('mobile-dock-link', menuOpen && 'is-active')}
          aria-label="Buka semua menu"
          aria-expanded={menuOpen}
          aria-haspopup="dialog"
        >
          <span className="mobile-dock-link__icon-wrap"><Menu size={20} strokeWidth={1.9} /></span>
          <span>Menu</span>
        </button>
      </nav>

      <Dialog
        open={menuOpen}
        onClose={closeMobileMenu}
        title="Jelajahi Ruang Riset"
        wide
        panelClassName="mobile-menu-dialog"
      >
        <div className="mobile-menu-content">
          <div className="mobile-menu-current">
            <span className="mobile-menu-current__icon"><ActiveIcon size={15} /></span>
            <span className="mobile-menu-current__copy">
              <span className="mobile-menu-current__eyebrow">HALAMAN SAAT INI</span>
              <strong>{activeItem.label}</strong>
            </span>
            <span className="mobile-menu-current__status">Aktif</span>
          </div>

          <div className="mobile-menu-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={mobileMenuQuery}
              onChange={(event) => setMobileMenuQuery(event.target.value)}
              placeholder="Cari menu atau fitur..."
              aria-label="Cari menu atau fitur"
              autoComplete="off"
            />
            {mobileMenuQuery && (
              <button type="button" onClick={() => setMobileMenuQuery('')} aria-label="Hapus pencarian">
                <X size={16} />
              </button>
            )}
          </div>
          <div className="mobile-menu-search-meta" aria-live="polite">
            {normalizedMenuQuery
              ? `${mobileMenuResultCount} menu ditemukan`
              : 'Pilih kelompok untuk melihat menu di dalamnya'}
          </div>

          <div className="mobile-menu-groups">
            {filteredMobileGroups.length > 0 ? filteredMobileGroups.map((group, groupIndex) => {
              const expanded = Boolean(normalizedMenuQuery) || expandedMobileGroups.includes(group.label);
              const groupId = `mobile-menu-group-${groupIndex}`;
              return (
                <section key={group.label} className={clsx('mobile-menu-group', expanded && 'is-expanded')}>
                  <button
                    type="button"
                    className="mobile-menu-group__toggle"
                    onClick={() => toggleMobileGroup(group.label)}
                    aria-expanded={expanded}
                    aria-controls={groupId}
                    disabled={Boolean(normalizedMenuQuery)}
                    title={normalizedMenuQuery ? 'Hapus pencarian untuk mengubah kelompok' : undefined}
                  >
                    <span className="mobile-menu-group__heading-copy">
                      <span className="mobile-menu-group__title">{group.label}</span>
                      <span className="mobile-menu-group__count">{group.items.length} {group.items.length === 1 ? 'tujuan' : 'tujuan'}</span>
                    </span>
                    <ChevronDown size={17} className="mobile-menu-group__chevron" aria-hidden="true" />
                  </button>
                  {expanded && (
                    <div id={groupId} className="mobile-menu-group__items" hidden={!expanded}>
                      {group.items.map(({ item, step, suffix }) => {
                        const selected = isNavigationItemActive(item, location.pathname, location.search);
                        return (
                          <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.to === '/'}
                            title={`${item.label}. ${item.description}${suffix ? ` · ${suffix}` : ''}`}
                            aria-label={`${item.label}. ${item.description}`}
                            data-step={step}
                            onClick={closeMobileMenu}
                            aria-current={selected ? 'page' : undefined}
                            className={clsx('mobile-menu-link', selected && 'is-active')}
                          >
                            <span className="mobile-menu-link__icon"><item.icon size={18} strokeWidth={1.9} /></span>
                            <span className="mobile-menu-link__copy">
                              <span className="mobile-menu-link__label">{item.label}</span>
                              <span className="mobile-menu-link__description">{item.description}</span>
                            </span>
                            <NavigationBadge to={item.to} petaBaru={petaBaru} dueCount={dueCount} />
                          </NavLink>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            }) : (
              <div className="mobile-menu-empty">
                <Search size={21} />
                <strong>Menu tidak ditemukan</strong>
                <span>Coba kata kunci lain, misalnya “data”, “modul”, atau “proposal”.</span>
                <button type="button" onClick={() => setMobileMenuQuery('')}>Tampilkan semua kelompok</button>
              </div>
            )}
          </div>
          <div className="mobile-menu-footer">
            <span>Ruang Riset · BPS Kota Jakarta Timur</span>
            <button type="button" onClick={closeMobileMenu}>Tutup menu</button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

function TingkatSidebar() {
  const xp = useStore((s) => s.xp);
  const lv = levelFromXp(xp);
  const progressPercent = Math.round(lv.progress * 100);
  const nextStep = lv.next ? `${(lv.next.xp - xp).toLocaleString('id-ID')} poin menuju tingkat berikutnya` : 'Tingkat maksimum telah dicapai';

  return (
    <NavLink
      to="/profil"
      className="sidebar-progress-mini"
      title={`${lv.name} · Level ${lv.level} · ${xp.toLocaleString('id-ID')} XP · ${nextStep}`}
      aria-label={`Buka Profil dan Progres. ${lv.name}, level ${lv.level}, ${xp.toLocaleString('id-ID')} XP. ${nextStep}.`}
    >
      <span className="sidebar-progress-mini__icon" aria-hidden="true"><Award size={16} strokeWidth={2} /></span>
      <span className="sidebar-progress-mini__content">
        <span className="sidebar-progress-mini__topline">
          <span className="sidebar-progress-mini__eyebrow">PROGRES KOMPETENSI</span>
          <strong>Lv. {lv.level}</strong>
        </span>
        <span className="sidebar-progress-mini__rank">{lv.name}</span>
        <span
          className="sidebar-progress-mini__track"
          role="progressbar"
          aria-label="Progres menuju tingkat kompetensi berikutnya"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPercent}
        >
          <span style={{ width: `${progressPercent}%` }} />
        </span>
      </span>
      <span className="sidebar-progress-mini__xp">{xp.toLocaleString('id-ID')} XP</span>
    </NavLink>
  );
}
