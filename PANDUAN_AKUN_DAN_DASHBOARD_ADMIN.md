# Panduan Akun, Dashboard Admin, dan Server Ruang Riset

## Catatan rebranding dan kompatibilitas data

Nama produk pada antarmuka, metadata, sertifikat, dan ekspor baru adalah **Ruang Riset**. Untuk menjaga kesinambungan penggunaan, beberapa identifier teknis lama sengaja tidak diganti: database browser IndexedDB tetap bernama `risetku`, skema dan key data tetap sama, cookie sesi server tetap `ps_session`, sedangkan key localStorage komunitas versi awal hanya tercatat sebagai referensi historis dan tidak otomatis dimigrasikan. Berkas portofolio lama yang berlabel **Pojok Statistik** tetap dapat diimpor; ekspor baru menggunakan label **Ruang Riset**.

**Jika memperbarui instalasi yang sudah berjalan:** jangan mengganti atau mengosongkan `DATA_DIR` hanya karena nama aplikasi berubah. Pertahankan nilai `DATA_DIR` lama dan seluruh isi folder datanya (termasuk `store.json`, secret sesi, backup, dan unggahan). Jika memang ingin memindahkan folder data, hentikan server, salin seluruh folder secara utuh, atur `DATA_DIR` ke lokasi baru, lalu verifikasi login, konten, percakapan, dan file unggahan sebelum menghapus salinan lama. Email administrator yang sudah tersimpan juga dipertahankan kecuali sengaja diubah melalui konfigurasi.

## Fitur yang ditambahkan

- Halaman masuk dan pendaftaran akun peserta.
- Peran akun `user` dan `admin`. Pendaftaran publik selalu menghasilkan akun peserta; peran admin hanya dibuat oleh server.
- Dashboard Admin di `/admin` untuk melihat ringkasan akun, pertumbuhan peserta 7 hari, katalog, kesehatan diskusi, peserta terbaru, dan aktivitas komunitas.
- Moderasi komunitas dilengkapi pencarian serta filter diskusi terbuka, belum terjawab, terjawab, dan konten contoh; ringkasan menampilkan rasio diskusi terjawab dan prioritas pertanyaan tanpa balasan.
- Pengelolaan video YouTube: tambah dan hapus video, kategori, deskripsi, kreator, serta tag.
- Pengelolaan modul PDF: unggah PDF hingga 20 MB, isi metadata, pratinjau, dan hapus materi.
- Moderasi komunitas: melihat diskusi dan menghapus diskusi beserta tanggapannya.
- Komunitas tersimpan pada server: membuat diskusi, membalas, memberi dukungan, dan menandai pertanyaan sendiri sebagai terjawab.
- Cookie sesi `HttpOnly`, hash kata sandi dengan `scrypt`, pembatasan percobaan login, serta pemeriksaan peran pada endpoint admin.
- Progres belajar, pengaturan, proyek dan dataset lokal dipisahkan berdasarkan akun pada browser/perangkat yang digunakan. Dataset lama dari versi demo dipindahkan satu kali ke akun pertama yang masuk.

## Menjalankan untuk pengembangan

Gunakan Node.js 22.12.0 atau lebih baru (sesuai persyaratan toolchain yang dikunci pada `package-lock.json`).

```bash
npm install
npm run dev
```

Perintah tersebut menjalankan server API di `http://localhost:8787` dan Vite di `http://localhost:5173`. Buka alamat Vite. Jangan jalankan hanya `npm run dev:web` karena halaman login, dashboard admin, dan komunitas memerlukan server API.

### Akun administrator demo

Saat menjalankan `npm run dev` untuk pertama kali, server membuat akun demo lokal berikut:

- Email: `admin@ruangriset.local`
- Kata sandi: `AdminDemo2026!`

Akun demo hanya untuk pengujian lokal. Sebelum aplikasi dipublikasikan, salin `.env.example` menjadi `.env`, lalu isi `ADMIN_EMAIL`, `ADMIN_PASSWORD`, dan `ADMIN_NAME` dengan email yang valid dan kata sandi minimal 12 karakter yang kuat. Server produksi akan menolak membuat akun admin awal bila `ADMIN_PASSWORD` belum diatur. Saat server dijalankan kembali, konfigurasi admin pada `.env` akan diterapkan pada akun administrator yang tersimpan.

Peserta dapat membuat akun sendiri melalui tombol **Daftar sekarang** pada halaman login. Akun yang didaftarkan tidak memperoleh hak admin.

## Mengelola konten

1. Masuk menggunakan akun admin.
2. Pilih **Dashboard Admin** pada navigasi.
3. Buka tab **Video** untuk menambahkan tautan YouTube. Tautan `youtube.com/watch`, `youtu.be`, dan tautan embed didukung.
4. Buka tab **Modul PDF** untuk mengunggah berkas PDF dan mengisi metadata materi.
5. Buka tab **Komunitas** untuk memoderasi diskusi.
6. Materi yang dikelola akan otomatis tampil pada halaman Video Pembelajaran dan Modul Pembelajaran.

PDF yang diunggah disimpan di `data/uploads/modules/`. Modul contoh bawaan tetap menunjuk ke berkas pada `apps/web/public/modul-pembelajaran/`.

## Menjalankan untuk deployment

```bash
npm install
npm run build
npm start
```

Server menyajikan aplikasi hasil build dan API pada `127.0.0.1:8787` (dapat diubah melalui `HOST` dan `PORT`). Gunakan `HOST=0.0.0.0` hanya bila server perlu menerima koneksi dari container atau host lain. Pasang reverse proxy HTTPS di depan server untuk domain publik. Atur `.env` pada server dan jangan memasukkan file `.env` atau folder `data/` ke repositori publik.

Folder `data/` berisi `store.json`, secret sesi, dan berkas PDF yang diunggah. Buat backup berkala untuk seluruh folder tersebut. Jangan menghapusnya saat pembaruan aplikasi, karena berisi akun, konten yang dikelola, percakapan, dan file upload.

## Batasan yang perlu diketahui

- Akun, materi yang dikelola, dan komunitas disimpan bersama pada server sehingga dapat digunakan lintas browser/perangkat yang mengakses server yang sama.
- Progres belajar pribadi, proyek, pengaturan dan dataset analisis tetap disimpan di IndexedDB browser dan dipisahkan per akun pada perangkat tersebut. Sinkronisasi progres lintas perangkat belum dibuat.
- Belum tersedia verifikasi email, reset kata sandi mandiri, MFA, lampiran gambar pada diskusi, notifikasi, atau sistem pelaporan konten.
- Konten diskusi awal yang sudah diberi label **Contoh** merupakan data seed untuk demonstrasi dan dapat dihapus oleh admin.
- Server JSON ini sesuai untuk tahap pilot/internal dengan trafik terbatas. Untuk penerapan publik berskala besar, gunakan basis data terkelola, backup terjadwal, logging/monitoring, HTTPS, dan kebijakan privasi/retensi yang disetujui organisasi.


## Manajemen pengguna dan analitik pembelajaran

Dashboard Admin memiliki dua bagian tambahan:

1. **Manajemen Pengguna** — cari peserta melalui nama/email, filter peran/status, buka detail profil, lihat ringkasan progres, dan aktifkan/nonaktifkan akun. Akun nonaktif tidak dapat login dan sesi yang masih berjalan juga ditolak oleh server. Data akun tidak dihapus.
2. **Analitik Pembelajaran** — menampilkan peserta terpantau, peserta aktif 7/30 hari, rata-rata penyelesaian 14 modul kurikulum, tren aktivitas 14 hari, ringkasan fase A/B/C, modul yang paling banyak diikuti, dan daftar peserta terakhir aktif.

### Cara kerja sinkronisasi progres

Peserta perlu mengaktifkan persetujuan **Bagikan ringkasan progres belajar** pada Pengaturan → Privasi & Persetujuan. Pilihan ini secara default nonaktif dan terpisah dari analitik lokal. Setelah disetujui, browser mengirim snapshot agregat progres ke server ketika aplikasi dibuka dan saat progres berubah. Ringkasan ini tidak mengirim kata sandi, isi dokumen/artefak, jawaban, atau dataset kerja peserta. Mematikan persetujuan menghapus snapshot akun dari server. Peserta yang belum menyetujui atau belum masuk kembali setelah menyetujui belum muncul sebagai peserta terpantau.

**Perhatian:** data kerja dan progres asli masih disimpan di IndexedDB browser. Implementasi ini mengirim ringkasan dari browser peserta ke server, tetapi belum menyatukan progres dari beberapa perangkat untuk satu akun. Angka aktivitas menunjukkan sesi yang tersinkron, bukan durasi belajar aktual.


### Penghitungan kunjungan modul
- Setiap pembukaan halaman pelajaran modul menambah penghitung kunjungan lokal peserta.
- Setelah persetujuan sinkronisasi diberikan, jumlah kunjungan agregat per modul dikirim ke server dan dipakai untuk mengurutkan modul yang paling banyak diakses.
- Angka kunjungan berasal dari browser/perangkat yang tersinkron; data dari beberapa perangkat untuk akun yang sama belum digabungkan.


## Catatan keamanan dan operasional (pembaruan 28 November 2026)

Server sekarang membedakan first-run database yang memang diizinkan dari database yang rusak. Pada produksi, siapkan `.env` terlebih dahulu, set `ADMIN_EMAIL`, `ADMIN_PASSWORD` (minimal 12 karakter), dan `APP_ORIGINS` yang berisi origin frontend secara persis. Untuk first-run produksi, set `ALLOW_FIRST_BOOTSTRAP=true` hanya pada startup pertama; setelah file database berhasil dibuat, kembalikan ke `false`. Jangan menghapus `store.json` untuk memperbaiki error parse.

Contoh konfigurasi:

```dotenv
NODE_ENV=production
HOST=127.0.0.1
PORT=8787
DATA_DIR=/var/lib/ruang-riset
ADMIN_NAME=Administrator Ruang Riset
ADMIN_EMAIL=admin@domain-resmi.id
ADMIN_PASSWORD=GANTI_DENGAN_KATA_SANDI_PANJANG_DAN_UNIK
APP_ORIGINS=https://ruang-riset.domain-resmi.id
ALLOW_FIRST_BOOTSTRAP=true
```

Setelah bootstrap pertama sukses, ubah `ALLOW_FIRST_BOOTSTRAP=false`, lalu restart. `APP_ORIGINS` wajib sama persis dengan skema + host + port frontend. Untuk Vite development default mengizinkan `http://localhost:5173` dan `http://127.0.0.1:5173`; untuk alamat LAN atau domain lain tambahkan ke `APP_ORIGINS`. Request tulis tanpa Origin atau dari origin di luar allowlist akan ditolak.

`DATA_DIR` JSON saat ini dikunci agar hanya satu proses Node menggunakan direktori yang sama. Ini sengaja mencegah beberapa worker saling menimpa perubahan; jangan menjalankan cluster/multi-instance sebelum migrasi database transaksional diselesaikan. Penulisan JSON memakai file sementara, fsync, rename, dan backup rotasi, tetapi JSON tetap bukan pengganti transaksi database.

Upload PDF admin menggunakan body `application/pdf` langsung, bukan base64 dalam JSON. File ditulis ke staging, diperiksa ukuran dan signature awal `%PDF-`, lalu dipindahkan ke lokasi privat dengan nama acak. Pemeriksaan signature awal bukan pemindaian malware atau validasi struktur PDF penuh.

Snapshot analitik baru menyimpan `sourceType=client-reported`, waktu penerimaan server, schema version, dan identitas modul/skill dari katalog resmi. Nama profil, target belajar, serta label modul/skill dari browser tidak digunakan sebagai sumber kebenaran. Validasi konsistensi tidak membuktikan bahwa kegiatan benar-benar dilakukan; dashboard harus tetap menyebutnya laporan mandiri perangkat.

### Pekerjaan yang sudah diperbaiki pada paket ini

- Safe startup, schema version dasar, backup file berotasi, atomic replace, dan lock satu proses.
- Session resolver bersama untuk API dan PDF privat; `sessionVersion` mencabut cookie lama setelah suspend/reaktivasi.
- Origin allowlist/CSRF, Content-Type JSON, pemeriksaan plain-object, dan batas body JSON 2 MB.
- Rate limit login/registrasi dengan key IP dan identitas email berbasis HMAC, TTL cleanup, `Retry-After`, serta scrypt asinkron dengan batas konkurensi.
- Validasi snapshot dengan katalog modul/skill resmi, hitung ulang progres turunan, consent timestamp/policy version, dan label sumber data.
- Pagination server-side endpoint manajemen akun; upload PDF raw binary; health live/ready; graceful shutdown.

### Batas pekerjaan yang belum selesai

Paket ini belum mengganti `store.json` dengan SQLite/PostgreSQL, belum memindahkan PDF ke object storage privat, belum menerapkan pagination server-side komunitas, belum membuat offline read-only session, dan belum menyiapkan backup off-host/restore drill/monitoring/load-test produksi. Karena itu, paket ini belum boleh diperlakukan sebagai penyelesaian penuh Tahap 2. Untuk beberapa instance dan skala produksi, lanjutkan migrasi ke PostgreSQL sesuai dokumen rencana teknis.
