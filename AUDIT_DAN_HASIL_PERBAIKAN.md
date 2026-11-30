# Audit dan Hasil Perbaikan — Ruang Riset

Tanggal pemeriksaan: 28 November 2026  
Basis pemeriksaan: source code pada `arsip aplikasi sebelumnya` dan dokumen `dokumen rencana perbaikan sebelumnya`.

## 1. Kesimpulan teknis

Aplikasi memiliki fondasi produk yang layak dipertahankan: React/Vite untuk antarmuka, Node.js built-in HTTP server untuk API, IndexedDB/Dexie untuk data lokal, dan katalog modul/kompetensi berbasis JSON. Masalah paling berisiko bukan pada tampilan, melainkan pada batas kepercayaan antara browser dan server, pemulihan database, validasi akses berkas privat, dan pola penyimpanan bersama.

Perbaikan pada paket ini memprioritaskan keamanan dan integritas data. Fitur pembelajaran, simulator/statistik, workspace, dan struktur frontend utama tidak dibangun ulang.

**Status:** sebagian besar hardening backend Tahap 1 yang dapat dilakukan tanpa mengubah fondasi database sudah diterapkan dan diuji. Paket ini belum menyelesaikan seluruh Tahap 1 maupun Tahap 2. Jangan menganggap aplikasi sudah siap untuk multi-instance atau skala produksi besar.

## 2. Temuan audit pada source awal

| Area | Temuan | Risiko |
|---|---|---|
| Startup database | Kegagalan parse `store.json` ditangani dengan fallback ke `seedData()` | Data lama yang rusak berisiko tertimpa database seed baru |
| Sesi dan PDF | Pemeriksaan status akun tidak konsisten antara API dan rute file PDF privat | Cookie lama berpotensi melewati status suspend pada akses file |
| Request API | Body JSON belum memaksa `application/json` dan belum selalu mensyaratkan objek | Input seperti `null`, array, atau media type salah dapat memicu error yang tidak tepat |
| CSRF | Belum ada allowlist Origin untuk semua operasi tulis berbasis cookie | Situs/origin lain dapat mencoba memicu perubahan data melalui browser |
| Autentikasi | Hash/verifikasi password sinkron dan rate limit tidak punya pembersihan key menyeluruh | Event loop dapat tertahan; struktur limiter dapat tumbuh; pendaftaran/login dapat disalahgunakan |
| Analitik | Browser mengirim progres dan metadata pembelajaran | Data mudah dimanipulasi; agregat tidak boleh diperlakukan sebagai aktivitas server terverifikasi |
| Upload PDF | PDF dikirim sebagai base64 dalam JSON | Payload membengkak dan proses decode/write meningkatkan penggunaan memori |
| Manajemen akun | Daftar akun dipotong di browser setelah seluruh data diambil | Transfer dan render membesar seiring jumlah akun |
| Database | Satu JSON dimuat ke memori dan ditulis ulang pada perubahan | Tidak memiliki transaksi multi-proses; rawan lost update bila lebih dari satu instance aktif |
| Operasional | Backup, restore drill, health, monitoring, dan load test belum lengkap | Pemulihan dan kapasitas belum dapat dibuktikan |

## 3. Perubahan yang diterapkan

### 3.1 Backend — `server/index.mjs`

1. **Safe startup dan recovery database**
   - First-run bootstrap harus diizinkan secara eksplisit pada produksi (`ALLOW_FIRST_BOOTSTRAP=true` hanya saat instalasi awal).
   - Jika `store.json` ada tetapi tidak dapat diparse, server menghentikan startup; tidak mengganti file dengan seed.
   - File rusak asli dipertahankan dan server berusaha membuat salinan diagnostik bertimestamp.
   - Ditambahkan `schemaVersion` dan migrasi berurutan hingga versi 2.
   - Penulisan JSON memakai file sementara, `fsync`, rename atomik, serta backup rotasi.
   - Lock proses mencegah dua proses Node memakai `DATA_DIR` JSON yang sama.

2. **Autentikasi terpusat dan invalidasi sesi**
   - `resolveSessionUser()` menjadi pemeriksaan bersama untuk API privat dan file PDF privat.
   - Token memuat `sessionVersion`; perubahan status akun menaikkan versi tersebut.
   - Sesi akun suspended ditolak; setelah akun diaktifkan kembali, cookie sebelum suspend tetap tidak berlaku.
   - Setiap perubahan status akun dicatat pada `adminAuditLogs` dengan aktor, target, waktu, dan status sebelum/sesudah.

3. **Validasi request dan proteksi CSRF**
   - Operasi POST/PUT/PATCH/DELETE harus berasal dari Origin yang tercantum tepat di `APP_ORIGINS`.
   - Endpoint JSON mewajibkan `Content-Type: application/json` dan objek JSON non-null (bukan array).
   - JSON invalid dan payload dengan bentuk salah dikembalikan sebagai 400; media type salah 415; body melebihi 2 MB 413.
   - Menambahkan beberapa header keamanan pada respons API.

4. **Rate limit dan password hashing**
   - Login dibatasi per IP dan identitas email yang dinormalisasi (identitas disimpan sebagai HMAC key), serta registrasi dibatasi per IP dan identitas.
   - Limiter memiliki cleanup TTL dan batas jumlah key; respons pembatasan menyertakan `Retry-After`.
   - Hash/verifikasi password memakai `crypto.scrypt` asinkron dengan batas konkurensi.
   - Validasi email dan batas panjang password dilakukan sebelum hashing.

5. **Integritas analitik dan persetujuan**
   - ID modul dan kompetensi diperiksa terhadap katalog resmi backend.
   - ID duplikat/tidak dikenal ditolak; judul, fase, dan nama kompetensi ditetapkan backend.
   - Angka progres turunan dihitung ulang; jumlah aktivitas dibandingkan dengan definisi modul; waktu masa depan dan nilai di luar rentang ditolak.
   - Snapshot diberi `schemaVersion`, `sourceType=client-reported`, `receivedAt` server, dan waktu sinkronisasi.
   - Nama profil dan target belajar tidak lagi dikirim/disimpan dalam snapshot analitik baru.
   - Persetujuan menyimpan waktu dan versi kebijakan; opt-out menghapus snapshot server.

6. **Upload PDF**
   - Upload admin menggunakan body `application/pdf` mentah, bukan base64 di JSON.
   - File ditulis secara streaming ke staging, dibatasi 20 MB, diperiksa signature awal `%PDF-`, diberi nama acak, dan dihitung SHA-256.
   - Penghapusan file dilakukan setelah metadata database diperbarui.
   - File tetap privat dan unduhan selalu melewati pemeriksaan sesi.

7. **API dan operasi**
   - `/api/admin/users` menerima filter, pencarian, `page`, dan `limit`; pemotongan halaman dilakukan di server.
   - Ditambahkan `/health/live` dan `/health/ready`.
   - Ditambahkan graceful shutdown dan timeout server yang eksplisit.

### 3.2 Frontend

- `apps/web/src/lib/api.ts`: mendukung request berbasis `Blob`/`File` tanpa memaksa content type JSON; memperbarui tipe data consent dan snapshot.
- `apps/web/src/features/admin/AdminDashboard.tsx`: upload PDF langsung menggunakan `File` dan metadata pada header khusus.
- `apps/web/src/features/admin/UserManagement.tsx`: daftar akun menggunakan pagination server-side, filter/search memulai dari halaman pertama, dan daftar dimuat ulang setelah status akun berubah.
- `apps/web/src/App.tsx`: menghilangkan nama profil, target belajar, dan status onboarding dari payload analitik.
- `apps/web/src/features/settings/SettingsPage.tsx`: menjelaskan bahwa snapshot merupakan laporan mandiri perangkat dan bukan aktivitas server terverifikasi.
- `apps/web/src/features/admin/LearningAnalytics.tsx`: menampilkan sumber data `client-reported` dan waktu snapshot terbaru, dengan peringatan interpretasi.

### 3.3 Konfigurasi dan dokumentasi

- `.env.example`: menambahkan contoh `APP_ORIGINS`, `ALLOW_FIRST_BOOTSTRAP`, `TRUST_PROXY`, dan `SCRYPT_CONCURRENCY`.
- `package.json` dan `package-lock.json`: menetapkan Node.js minimal `22.12.0` sesuai toolchain terkunci.
- `PANDUAN_AKUN_DAN_DASHBOARD_ADMIN.md`: memperbarui persyaratan runtime dan panduan konfigurasi produksi.
- `server/tests/integration.test.mjs`: tes integrasi backend memakai test runner bawaan Node.js; tidak menambah dependensi.

## 4. Hasil pengujian

Perintah yang dijalankan:

```bash
node --check server/index.mjs
node --check server/tests/integration.test.mjs
node --test server/tests/*.test.mjs
```

Hasil terakhir: **2 tes lulus, 0 gagal**. Tes integrasi memverifikasi:

- health live/ready;
- request tanpa Origin dan dari Origin yang tidak diizinkan;
- media type salah, JSON `null`, array, dan body melebihi batas;
- login admin, registrasi peserta, dan pagination pencarian akun;
- upload PDF raw binary dan unduh oleh peserta aktif;
- persetujuan analitik, penolakan ID modul fiktif, dan penerimaan snapshot valid;
- status suspend memblokir API dan PDF memakai cookie lama;
- audit log perubahan status tersimpan;
- startup gagal jika JSON database rusak serta file asli tidak ditimpa.

**Pemeriksaan frontend:** `npm run typecheck` telah dicoba, tetapi tidak dapat selesai karena dependensi belum tersedia: TypeScript tidak menemukan `vite-plugin-pwa/client`, `vite/client`, dan `vitest`. Sebelumnya, instalasi dependensi dengan `npm ci --no-audit --no-fund` pada lingkungan pemeriksaan mengalami timeout sehingga `node_modules` tidak tersedia. `npm run build` dan suite Vitest penuh belum dapat dijalankan. Lakukan typecheck/build/test penuh setelah dependensi berhasil dipasang pada komputer pengembangan/deployment Anda.

## 5. Langkah menjalankan paket hasil perbaikan

1. Gunakan Node.js **22.12.0 atau lebih baru**.
2. Jalankan `npm ci` pada root proyek.
3. Salin `.env.example` menjadi `.env`.
4. Isi `ADMIN_EMAIL`, `ADMIN_PASSWORD` yang kuat (minimal 12 karakter), dan `APP_ORIGINS` dengan origin aplikasi yang persis, termasuk skema dan port bila ada.
5. Untuk first-run server produksi, set `ALLOW_FIRST_BOOTSTRAP=true` sekali. Setelah `data/store.json` terbentuk, ubah kembali menjadi `false`.
6. Jalankan `npm run test:server`, kemudian `npm run typecheck` dan `npm run build`.
7. Sebelum mengganti aplikasi lama, backup seluruh `DATA_DIR`, termasuk `store.json`, secret sesi, dan direktori `uploads`.
8. Jalankan staging dengan salinan data, lalu uji login, upload/download PDF, manajemen akun, komunitas, materi, simulator, dan seluruh alur belajar.

Contoh pengaturan produksi:

```dotenv
NODE_ENV=production
HOST=127.0.0.1
PORT=8787
DATA_DIR=/var/lib/ruang-riset
ADMIN_EMAIL=admin@domain-resmi.id
ADMIN_PASSWORD=GANTI_DENGAN_KATA_SANDI_UNIK_MINIMAL_12_KARAKTER
APP_ORIGINS=https://ruang-riset.domain-resmi.id
ALLOW_FIRST_BOOTSTRAP=true
TRUST_PROXY=false
SCRYPT_CONCURRENCY=4
```

Sesudah bootstrap berhasil, ubah `ALLOW_FIRST_BOOTSTRAP=false`. Atur `TRUST_PROXY=true` hanya bila reverse proxy tepercaya mengisi `X-Forwarded-For` dengan benar. Jangan menjalankan beberapa worker/server dengan `DATA_DIR` JSON yang sama.

## 6. Pekerjaan yang belum selesai terhadap rencana Tahap 1–2

| Area rencana | Status pada paket ini | Pekerjaan lanjutan |
|---|---|---|
| Tahap 1.0 — safe startup/recovery | Diterapkan dan diuji untuk JSON rusak | Uji restore backup dan skenario filesystem/disk penuh di staging |
| Tahap 1.1 — auth/API/PDF/sessionVersion | Diterapkan dan diuji | Uji E2E browser pada seluruh route privat dan kebijakan retensi audit log |
| Tahap 1.2 — Origin/body validation | Diterapkan dan diuji | Pastikan origin resmi dan kebijakan integrasi server-to-server pada deployment nyata |
| Tahap 1.3 — rate limit/scrypt async | Diterapkan sebagian dan backend smoke-tested | Kalibrasi limit untuk NAT kampus/kantor; gunakan shared limiter saat multi-instance |
| Tahap 1.4 — analytics/consent | Validasi katalog, sumber data, dan opt-out diterapkan | Jika perlu pelaporan terverifikasi, catat event pembelajaran di server; tetapkan retensi/penghapusan terjadwal |
| Tahap 1.5 — offline read-only PWA | Belum diterapkan | Pisahkan `server-authenticated`, `local-offline-session`, dan `unauthenticated`; batasi masa offline; uji isolasi akun dan reconnect |
| Tahap 1.6 — regresi | Tes integrasi Node backend ditambahkan | Tambahkan Playwright E2E, CI, serta regresi fitur pembelajaran/StatLab/simulator/workspace/komunitas |
| Tahap 2.1 — database transaksional | Belum diterapkan; JSON tetap dipakai satu proses | Migrasi terukur ke PostgreSQL untuk multi-instance (atau SQLite WAL hanya bila satu proses/VM sesuai kebutuhan) |
| Tahap 2.2 — storage | Upload streaming dan lifecycle lokal diperbaiki sebagian | Private object storage, malware scanning, full PDF validation, cleanup worker, dan migrasi file lama |
| Tahap 2.3 — pagination | Manajemen akun sudah server-side | Pagination komunitas dan pengambilan reply secara terpisah |
| Tahap 2.4–2.5 — operasi/load test | Health check, graceful shutdown dan log dasar tersedia | Backup off-host, restore drill, metrics/alert, graceful worker drain, load test dan persetujuan RPO/RTO |

## 7. Batasan keamanan yang masih berlaku

- `store.json` tetap database sementara dan hanya aman untuk satu proses server. Lock mencegah penggunaan bersamaan, tetapi bukan pengganti transaksi database.
- Rate limiter masih berada di memori satu proses; untuk beberapa instance harus dipindahkan ke Redis/shared store.
- PDF masih disimpan pada filesystem lokal. Pemeriksaan `%PDF-` hanya pemeriksaan signature awal, bukan validasi struktur PDF lengkap atau malware scan.
- Snapshot progres adalah laporan mandiri perangkat. Validasi struktur/katalog tidak membuktikan aktivitas belajar benar-benar terjadi.
- Mode offline aman read-only belum ada; ketika server tidak dapat memvalidasi sesi, aplikasi masih dapat menampilkan alur login seperti perilaku sebelumnya.
- Backup yang dibuat otomatis berada di `DATA_DIR` yang sama; tetap perlu backup terenkripsi di luar host dan uji pemulihan.

**Rekomendasi deployment:** gunakan paket ini di staging terlebih dahulu. Jangan aktifkan multi-worker. Sebelum akses publik berskala besar, selesaikan migrasi PostgreSQL, private object storage, backup/restore, monitoring, offline policy, serta pengujian beban sesuai keputusan pemilik layanan.
