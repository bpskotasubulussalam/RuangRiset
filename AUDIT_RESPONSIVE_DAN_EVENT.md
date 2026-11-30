# Audit Responsivitas dan Penambahan Fitur Event — Ruang Riset

Tanggal pemeriksaan: 30 November 2026  
Basis pemeriksaan: `ruang-riset-tahap-1-fixed.zip`

## 1. Ringkasan

Fondasi antarmuka Ruang Riset sudah menggunakan pendekatan responsif. Pada layar desktop, aplikasi memakai navigasi samping; pada layar yang lebih sempit, navigasi beralih ke header dan dock bawah. Aplikasi web juga sudah dikonfigurasi sebagai Progressive Web App (PWA) dengan mode `standalone`.

Kekosongan fungsional yang ditemukan pada modul Komunitas adalah belum tersedianya katalog Event, model data event, API, dan halaman pengelolaan agenda oleh administrator. Perbaikan ini menambahkan alur tersebut tanpa mengganti mekanisme forum diskusi yang sudah ada.

**Tidak ada agenda contoh yang dimasukkan sebagai event resmi.** Halaman peserta menampilkan empty state sampai administrator menerbitkan agenda yang benar.

## 2. Temuan audit tampilan sebelum perubahan

| Area | Kondisi pada paket awal | Tindakan |
|---|---|---|
| Desktop | Sudah memiliki sidebar dan batas lebar konten agar halaman tidak terlalu melebar | Dipertahankan; layout Event memakai kolom konten dan panel informasi |
| Tablet | Sidebar disembunyikan dan navigasi utama berubah ke header/dock | Dipertahankan; panel samping Event ditumpuk di bawah daftar |
| Ponsel | Sudah memiliki dock navigasi bawah dan sejumlah breakpoint kecil | Disempurnakan untuk filter horizontal, kartu event ringkas, tombol sentuh, dan ruang aman perangkat |
| Dialog | Dialog menggunakan panel scrollable | Disempurnakan dengan batas tinggi berbasis viewport dinamis, safe-area bawah, dan overscroll containment |
| Komunitas | Baru menyediakan forum diskusi | Ditambah tab Forum Diskusi dan Event & Pelatihan |
| Administrasi | Belum ada pengelolaan event | Ditambah tab Event pada Dashboard Admin |
| Android | Vite PWA sudah menggunakan `display: standalone` dan service worker | Responsivitas disiapkan untuk browser/PWA Android; belum ada proyek Android native/Capacitor pada paket ini |

### Catatan kompatibilitas Android

Konfigurasi PWA memungkinkan aplikasi web dipasang dari browser Android dan dibuka dalam mode standalone pada perangkat yang mendukungnya. Namun, di repositori ini tidak ditemukan `capacitor.config.*`, direktori `android/`, atau `AndroidManifest.xml`. Karena itu, perubahan ini **belum menghasilkan APK/AAB native** dan belum diuji pada Android Studio atau emulator native.

## 3. Perubahan antarmuka yang dibuat

### Halaman Komunitas

- Menambahkan navigasi internal **Forum Diskusi** dan **Event & Pelatihan** tanpa membuat rute aplikasi baru. Tab Event memakai query `?tab=events`, sehingga dapat dibuka langsung melalui URL.
- Menambahkan ringkasan jumlah event terbit, agenda aktif/mendatang, dan event online.
- Menambahkan pencarian, filter jenis kegiatan (Webinar, Pelatihan, Workshop, Seminar), serta filter waktu (akan datang, telah berlangsung, semua jadwal).
- Menambahkan kartu event dengan kategori, tanggal, waktu, format, lokasi/platform, dan narasumber.
- Menambahkan dialog detail kegiatan, tautan pendaftaran eksternal, dan tautan untuk menambahkan jadwal ke Google Calendar.
- Menambahkan status memuat, kondisi gagal memuat, empty state, serta informasi ketika hasil filter tidak ditemukan.
- Waktu input dan tampilan event dikunci ke zona waktu Asia/Jakarta (WIB), sehingga tidak bergantung pada zona waktu lokal perangkat administrator.

### Dashboard Admin

Tab **Event** ditambahkan untuk administrator, berisi formulir pembuatan agenda dan daftar event tersimpan. Administrator dapat:

- Mengisi judul, ringkasan, kategori, format online/offline, tanggal mulai, durasi, narasumber, kapasitas, lokasi/platform, deskripsi, dan tautan pendaftaran.
- Menyimpan agenda sebagai draf atau menerbitkannya.
- Memindahkan agenda terbit menjadi draf, menerbitkan kembali draf, dan menghapus agenda.
- Melihat jumlah event terbit dan draf. Ringkasan dashboard juga menghitung event yang sudah diterbitkan.

Formulir dimulai dalam status draf agar agenda tidak terpublikasi sebelum diperiksa.

## 4. Perubahan backend dan keamanan

- Menambahkan koleksi `events` pada database JSON.
- Menaikkan `schemaVersion` dari 2 menjadi 3. Database versi lama dimigrasikan otomatis dan dibuatkan backup pra-migrasi sebelum penulisan skema baru.
- Menambahkan `GET /api/community/events`. Peserta hanya menerima event berstatus `published`; administrator dapat melihat seluruh status.
- Menambahkan `POST /api/admin/community/events` untuk pembuatan event dan `PATCH`/`DELETE /api/admin/community/events/:id` untuk pengelolaan status dan penghapusan.
- Endpoint admin memerlukan sesi administrator. Peserta tidak dapat membuat, mengubah, atau menghapus event.
- Validasi backend meliputi panjang judul/ringkasan/deskripsi, kategori, format, timestamp mulai/selesai, lokasi untuk event offline, kapasitas peserta, URL pendaftaran HTTP/HTTPS, dan status publikasi.
- Penulisan database menggunakan rollback pada memori ketika persistensi gagal, mengikuti pola aman yang telah digunakan server.

## 5. Responsivitas yang disiapkan

| Ukuran/perangkat | Perilaku UI Event |
|---|---|
| Desktop lebar | Grid dua kartu per baris dan panel informasi di sisi kanan |
| Tablet / layar menengah | Panel informasi turun di bawah daftar; elemen tetap dalam satu kolom yang terkontrol |
| Ponsel | Kartu event menjadi susunan horizontal yang lebih ringkas; filter jenis event dapat digeser horizontal; toolbar dan panel informasi ditumpuk |
| Ponsel sangat kecil | Tab lebih ringkas, detail event satu kolom, tombol detail/pendaftaran melebar agar mudah disentuh |
| Android PWA | Mengikuti breakpoint web responsif, viewport-fit dan safe-area perangkat; perlu validasi pada perangkat nyata setelah build/deploy |

Selain itu ditambahkan focus-visible untuk navigasi keyboard dan penanganan `prefers-reduced-motion` pada animasi kartu/loading.

## 6. Hasil pengujian yang berhasil

Pengujian yang dapat dijalankan pada lingkungan kerja:

- `node --check server/index.mjs` — lulus.
- `node --check server/tests/integration.test.mjs` — lulus.
- `npm run test:server` — **3 pengujian lulus, 0 gagal**. Cakupan termasuk:
  - Hak akses peserta dan administrator untuk endpoint event.
  - Validasi kategori dan status publikasi.
  - Pembuatan event terbit dan draf, visibilitas event bagi peserta, perubahan status, penghapusan, serta hitungan dashboard.
  - Migrasi database `schemaVersion 2` ke `3` beserta backup pra-migrasi.
  - Pengujian keamanan dan integritas server yang sudah ada.
- Transpilasi/syntax check TypeScript/TSX menggunakan compiler TypeScript yang tersedia — empat file yang disentuh lulus pemeriksaan sintaks.

## 7. Pengujian yang belum dapat dikonfirmasi

Dependensi frontend tidak terpasang di lingkungan kerja ini. Akibatnya:

- `npm test` belum dapat dijalankan karena `vitest` tidak ditemukan.
- `tsc --noEmit -p apps/web/tsconfig.json` belum dapat diselesaikan karena tipe `vite/client` dan `vite-plugin-pwa/client` tidak tersedia.
- Build Vite dan pengujian interaksi visual pada browser aktual belum dapat dikonfirmasi.
- Pengujian Android pada emulator/perangkat fisik belum dilakukan; paket juga belum memiliki proyek APK/AAB native.

Sebelum deployment, jalankan `npm ci`, lalu `npm run typecheck`, `npm test`, `npm run test:server`, dan `npm run build`. Setelah build berhasil, lakukan pemeriksaan tampilan pada setidaknya viewport desktop 1440 px, tablet 768 px, ponsel 390 px, dan ponsel kecil 360 px. Untuk Android PWA, uji instalasi dari Chrome Android, mode standalone, safe area, tautan eksternal, dan pembukaan Google Calendar.

## 8. Batasan fitur Event saat ini

- Pendaftaran masih diarahkan ke tautan eksternal yang diisi administrator. Belum ada pencatatan peserta, kuota tersisa otomatis, check-in, pembayaran, sertifikat, atau ekspor daftar peserta di dalam Ruang Riset.
- Kapasitas yang diisi admin hanya ditampilkan sebagai informasi, belum menjadi mekanisme pembatasan pendaftaran.
- Pengelolaan admin pada tahap ini mencakup tambah, terbit/draf, dan hapus. Formulir edit detail event belum disediakan.
- Event yang sudah diterbitkan akan tampil untuk pengguna yang masuk ke aplikasi. API komunitas pada aplikasi ini tetap berada di belakang autentikasi pengguna.

## 9. File utama yang berubah

- `server/index.mjs`
- `server/tests/integration.test.mjs`
- `apps/web/src/lib/api.ts`
- `apps/web/src/features/community/CommunityPage.tsx`
- `apps/web/src/features/community/community.css`
- `apps/web/src/features/admin/AdminDashboard.tsx`
- `apps/web/src/features/admin/EventManagement.tsx` (baru)
- `apps/web/src/features/admin/admin.css`
- `apps/web/src/styles/index.css`
