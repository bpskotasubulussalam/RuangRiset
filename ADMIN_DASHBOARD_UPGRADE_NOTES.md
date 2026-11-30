# Catatan Penyempurnaan Dashboard Admin

## Perubahan pada ringkasan

- Menampilkan jumlah peserta terdaftar (tidak termasuk administrator).
- Menampilkan peserta baru dalam 7 hari terakhir.
- Menampilkan jumlah video, modul PDF, diskusi peserta, dan diskusi yang belum mendapat balasan.
- Menampilkan rasio diskusi peserta yang sudah ditandai terjawab, jumlah diskusi terbuka, dan jumlah diskusi tanpa balasan.
- Menampilkan daftar peserta terbaru dan aktivitas diskusi terbaru.
- Menampilkan waktu pembuatan data ringkasan dari server, bukan waktu render komponen.
- Refresh manual dilakukan di latar belakang agar halaman yang sedang dibuka tidak diganti layar loading.

## Perubahan moderasi komunitas

- Pencarian berdasarkan judul, isi diskusi, nama penulis, dan kategori.
- Filter semua diskusi, masih terbuka, belum ada balasan, sudah terjawab, dan konten contoh.
- Diskusi tanpa balasan diberi penanda visual.
- Aksi dari ringkasan dapat membuka daftar moderasi dengan filter belum terjawab aktif.

## Definisi metrik

- Peserta terdaftar: akun dengan role `user`; akun administrator tidak dihitung.
- Peserta baru 7 hari: akun `user` dengan `createdAt` dalam rentang 7 x 24 jam terakhir.
- Diskusi peserta: diskusi dengan `isDemo` bukan `true`.
- Diskusi terjawab: diskusi peserta dengan `solved === true`.
- Diskusi terbuka: seluruh diskusi peserta yang belum ditandai terjawab.
- Belum terjawab: diskusi peserta yang belum ditandai terjawab dan belum memiliki balasan.
- Rasio terjawab: diskusi terjawab / seluruh diskusi peserta x 100; bernilai 0 jika belum ada diskusi peserta.
- Konten contoh tetap dapat dilihat dan difilter pada halaman moderasi, tetapi tidak dimasukkan ke KPI kualitas diskusi peserta.

## File yang diubah

- `server/index.mjs`
- `apps/web/src/lib/api.ts`
- `apps/web/src/features/admin/AdminDashboard.tsx`
- `apps/web/src/features/admin/admin.css`
- `PANDUAN_AKUN_DAN_DASHBOARD_ADMIN.md`

## Validasi

- `node --check server/index.mjs`: berhasil.
- Pemeriksaan sintaks TypeScript/TSX: berhasil.
- Uji integrasi endpoint `/api/admin/overview` pada server sementara: berhasil.
- Build penuh dan Vitest belum dapat dijalankan karena instalasi dependensi (`npm ci`) mengalami timeout pada lingkungan pemeriksaan ini. Jalankan `npm ci`, `npm run typecheck`, `npm test`, dan `npm run build` pada komputer pengembangan sebelum deployment.


## Tahap 2 — Manajemen pengguna dan analitik pembelajaran

### Manajemen pengguna
- Tab `Manajemen Pengguna` menyediakan pencarian nama/email, filter peran, filter status, dan pagination.
- Panel detail menampilkan profil akun, tanggal registrasi, login terakhir, target belajar, XP, penyelesaian modul, aktivitas, dan progres fase.
- Administrator dapat mengaktifkan atau menonaktifkan akun peserta. Penonaktifan memblokir login baru dan sesi aktif, tanpa menghapus akun maupun data komunitas.
- Akun administrator dilindungi dari perubahan status melalui menu ini.
- Status akun lama dimigrasikan secara default menjadi `active` saat server membaca database.

### Analitik pembelajaran
- Pengiriman ringkasan progres dilindungi persetujuan terpisah `learningAnalytics` yang secara default nonaktif. Peserta mengaturnya pada Pengaturan → Privasi & Persetujuan; status persetujuan akun dibaca dari server saat aplikasi dibuka agar perangkat baru tidak salah mencabut persetujuan yang sudah diberikan.
- Ringkasan progres per peserta dikirim dari browser ke endpoint autentikasi `/api/learning/snapshot` setelah sesi peserta dimuat dan ketika data progres berubah. Server menolak snapshot tanpa persetujuan akun yang tercatat.
- Snapshot berisi agregat XP, modul selesai, aktivitas selesai/berjalan, progres fase A/B/C, progres tiap modul, ringkasan penguasaan kompetensi, dan waktu progres terakhir. Password, isi artefak, data riset, dan dataset lokal tidak dikirim.
- Tab `Analitik Pembelajaran` menampilkan jumlah peserta terpantau, peserta aktif 7/30 hari, rata-rata penyelesaian modul, cakupan sinkronisasi, tren 14 hari, progres fase, modul yang paling banyak diakses berdasarkan penghitung kunjungan halaman pelajaran, peta kompetensi, dan peserta terakhir aktif.
- Hari aktif dihitung menurut zona waktu Asia/Jakarta.
- Data analitik hanya tersedia bagi administrator melalui endpoint `/api/admin/learning-analytics`.

### Batasan dan interpretasi data
- Progres awal tersimpan secara lokal pada IndexedDB per akun/per browser. Sinkronisasi tahap ini mengirim ringkasan dari browser yang sedang digunakan; data antarperangkat untuk akun yang sama belum digabungkan.
- Peserta yang belum membuka aplikasi setelah pembaruan belum mengirim snapshot sehingga belum masuk cakupan data analitik.
- Aktivitas aktif berarti sesi aplikasi yang tersinkron, bukan durasi belajar atau waktu membaca aktual.
- Kunjungan modul dicatat ketika halaman pelajaran dibuka. Penghitung kunjungan disimpan lokal pada browser/perangkat peserta dan dikirim sebagai angka agregat; penghitung antarperangkat belum digabungkan.
- Modul yang dihitung pada analitik jalur belajar adalah 14 modul kurikulum yang tersedia pada aplikasi, bukan jumlah PDF tambahan di pustaka admin.
- Pengelolaan status hanya mengubah `active`/`suspended`; tidak menghapus peserta atau mengubah kredensial.

### Endpoint tambahan
- `GET /api/learning/consent` — membaca status persetujuan pada akun yang sedang login.
- `PUT /api/learning/consent` — mencatat persetujuan eksplisit; mematikan persetujuan juga menghapus snapshot.
- `POST /api/learning/snapshot` — sinkronisasi ringkasan belajar milik akun yang sedang login dan telah menyetujui.
- `DELETE /api/learning/snapshot` — mencabut persetujuan dan menghapus snapshot akun.
- `GET /api/admin/users` — daftar akun dengan pencarian/filter.
- `GET /api/admin/users/:id` — detail akun dan snapshot belajar.
- `PATCH /api/admin/users/:id` — mengubah status aktif/nonaktif.
- `GET /api/admin/learning-analytics` — agregat analitik seluruh peserta.

### Validasi tambahan
- `node --check server/index.mjs`: berhasil.
- Pemeriksaan parse TS/TSX pada file aplikasi yang berubah: berhasil.
- Uji integrasi endpoint: login admin, pendaftaran peserta, sinkronisasi snapshot, pencarian/list akun, detail akun, agregasi analitik, penonaktifan, blokir sesi berjalan, dan blokir login ulang: berhasil.
- Build penuh/typecheck/Vitest belum dapat dijalankan karena instalasi paket tidak selesai (timeout); percobaan offline juga terhenti karena paket `zustand` tidak tersedia di cache lokal.
