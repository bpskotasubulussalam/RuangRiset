# Laporan Rebranding Aplikasi menjadi Ruang Riset

## Ringkasan

Audit lanjutan rebranding memastikan seluruh permukaan aplikasi yang disertakan dalam paket menggunakan nama tampilan **Ruang Riset**. Pemeriksaan visual tambahan menemukan wordmark pada komponen logo bersama masih menampilkan teks lama meskipun ikon, judul dokumen, metadata, dan beberapa area lain sudah diperbarui. Wordmark tersebut kini telah diselaraskan di sidebar desktop, header mobile, dan footer. Empat PDF modul bawaan yang sebelumnya memakai nama lama pada sampul, header halaman, dan metadata pembuat juga sudah diperbarui. Struktur fitur, skema data, dan alur aplikasi tidak diubah.

## Temuan arsitektur yang memengaruhi risiko perubahan

1. **Frontend React + Vite + TypeScript.** Nama produk pada HTML, manifest PWA, SVG/PNG ikon, komponen shell, autentikasi, onboarding, sertifikat, dashboard admin, komunitas, modul, proposal, serta metadata dan isi PDF bawaan menggunakan Ruang Riset.
2. **Penyimpanan browser menggunakan IndexedDB/Dexie.** Nama database aktif adalah `risetku`, bukan nama brand lama. Nama ini sengaja dipertahankan agar pekerjaan dan progres lokal tidak terputus.
3. **Portofolio memiliki penanda aplikasi.** Ekspor baru menggunakan `Ruang Riset`; parser impor tetap menerima penanda lama `Pojok Statistik` sehingga file ekspor terdahulu tetap dapat dipulihkan.
4. **Backend Node.js menyimpan data di `DATA_DIR`.** Folder ini berisi database JSON, secret sesi, backup, dan unggahan. Nama folder data aktual dikendalikan konfigurasi dan tidak perlu diganti untuk rebranding. Panduan menegaskan agar instalasi lama mempertahankan `DATA_DIR` beserta seluruh isinya.
5. **Identifier autentikasi dan API.** Cookie sesi `ps_session`, endpoint API, skema data, package workspace `risetku`/`@risetku/*`, serta rute aplikasi dipertahankan karena bukan label produk dan berpotensi menjadi kontrak internal.
6. **Penyimpanan komunitas versi awal.** Key `pojok-statistik:community:v1` hanya tersisa pada catatan historis; tidak ada referensi runtime aktif. Komunitas versi saat ini memakai API/backend, sehingga data localStorage versi awal tidak otomatis dimigrasikan.

## Perubahan yang diterapkan

- Memastikan brand pada judul dokumen, deskripsi meta, manifest PWA, nama singkat aplikasi, ikon, teks navigasi, footer, autentikasi, onboarding, sertifikat, dashboard, komunitas, halaman video/modul, proposal, dan pesan aplikasi konsisten menggunakan Ruang Riset. Wordmark bersama diperbaiki menjadi “Ruang Riset” dengan sublabel “PLATFORM RISET DIGITAL”; komponen yang sama digunakan di sidebar desktop, header mobile, dan footer. Ukuran wordmark juga disesuaikan untuk layar ponsel yang sempit.
- Memperbarui empat PDF modul bawaan (masing-masing 5 halaman): sampul, header halaman isi, footer sampul, serta metadata Author. Ukuran berkas ditampilkan secara akurat pada katalog, yaitu 69 KB untuk modul pertama dan 70 KB untuk tiga modul lainnya. Tata letak dan konten pembelajaran selain label brand dipertahankan.
- Mengganti nama berkas ekspor portofolio menjadi `ruang-riset-portofolio-YYYY-MM-DD.json`.
- Mengganti label aplikasi dalam metadata ekspor portofolio menjadi `Ruang Riset`.
- Menambahkan kompatibilitas impor untuk portofolio berlabel lama.
- Mengganti nama administrator default dan email demo untuk instalasi baru menjadi `Administrator Ruang Riset` dan `admin@ruangriset.local`. Akun administrator yang sudah ada tetap diprioritaskan oleh mekanisme bootstrap server.
- Memperbarui dokumentasi dan contoh konfigurasi, termasuk instruksi agar folder data instalasi lama tidak dipindahkan atau dihapus tanpa migrasi utuh.

## Bagian yang sengaja tidak diubah

| Identifier | Alasan |
|---|---|
| Database IndexedDB `risetku` | Menjaga data browser yang sudah ada |
| Package/workspace `risetku` dan `@risetku/*` | Identifier build internal, bukan nama tampilan |
| Cookie `ps_session`, endpoint API, rute, skema data | Menjaga kompatibilitas autentikasi dan integrasi |
| `DATA_DIR` aktual dan isi folder data | Menghindari database/unggahan dianggap hilang |
| Key lokal komunitas versi lama | Hanya dicatat sebagai referensi historis; tidak dipakai kode aktif |

## Verifikasi dan batasan

- Pemindaian ulang sumber runtime UI/HTML setelah perbaikan tidak menemukan lagi wordmark atau label tampilan Pojok Statistik. Sisa teks literal nama lama dipertahankan hanya untuk kompatibilitas impor portofolio versi terdahulu, fixture pengujian, dan validasi agar email demo lama tidak dipakai sebagai email admin produksi.
- Keempat PDF dirender ulang dan diperiksa secara visual pada sampul serta halaman isi. Ekstraksi teks dan metadata PDF memastikan label dan Author telah berubah menjadi Ruang Riset.
- Perubahan tidak mengganti database IndexedDB, cookie, endpoint API, skema data, package/workspace, atau folder data server. Karena itu data dan integrasi instalasi lama tetap memakai identifier yang sama.
- `node --check` berhasil untuk berkas JavaScript server dan skrip. `node --test server/tests/*.test.mjs` lulus: 2 tes, 0 gagal.
- `npm run build` belum dapat diselesaikan karena paket lokal tidak memiliki dependensi frontend lengkap (tipe `vite/client` dan `vite-plugin-pwa/client` tidak tersedia). `npm test` juga belum berjalan karena executable Vitest tidak tersedia. Percobaan `npm ci` terhenti saat registry npm gagal diakses dengan `EAI_AGAIN` (DNS/network). Jalankan `npm ci`, `npm run typecheck`, `npm test`, dan `npm run build` pada komputer pengembangan dengan akses registry npm sebelum deployment.
- Rebranding nama tidak dengan sendirinya merupakan pendapat hukum atau jaminan bebas pelanggaran hak cipta/merek. Pastikan aset visual, teks, modul, dan materi pihak ketiga memiliki izin atau lisensi penggunaan yang sesuai.

## Langkah verifikasi setelah mengunduh

```bash
npm ci
npm run typecheck
npm test
npm run test:server
npm run build
npm run dev
```

Uji manual yang disarankan: login akun lama, buat akun baru, buka dashboard admin, buat/balas diskusi, ekspor portofolio baru, impor file portofolio lama, cek sertifikat, dan pastikan proyek/dataset lokal lama tetap tersedia. Untuk deployment existing, jalankan dengan `DATA_DIR` lama yang sama.
