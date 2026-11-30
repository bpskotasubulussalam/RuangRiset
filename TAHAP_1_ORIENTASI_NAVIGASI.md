# Catatan Rilis — Tahap 1: Orientasi dan Penyederhanaan Navigasi

## Tujuan
Membantu mahasiswa pemula memilih cara menggunakan Ruang Riset berdasarkan kebutuhan saat ini, menemukan fitur utama, dan memahami perbedaan antara jalur belajar kompetensi dengan alur mengerjakan penelitian.

## Perubahan yang diterapkan

### T1-01 — Halaman “Mulai dari Sini”
- Beranda menampilkan dua pilihan utama: **Saya ingin belajar statistik** dan **Saya sedang mengerjakan penelitian**.
- Jalur belajar menyediakan asesmen diagnostik 12 soal yang menggunakan bank soal dan fungsi rekomendasi kesiapan yang sudah dipakai pada proses onboarding. Hasilnya memberi rekomendasi tahap dan modul awal; hasil asesmen tidak mengunci akses materi.
- Jalur penelitian mengarahkan pengguna ke Pusat Praktik atau langsung ke Rancang Penelitian.
- Kartu **Lanjutkan Pekerjaan** menampilkan proyek aktif dan artefak terbaru yang tersimpan.

### T1-02 — Pemetaan menu
- Navigasi dikelompokkan menjadi Ringkasan, Jalur Belajar, Alur Mengerjakan Penelitian, Hasil & Pengelolaan, Komunitas, dan Administrasi.
- Setiap menu utama memiliki keterangan tentang fungsi dan hasil yang dapat diperoleh.
- StatLab ditampilkan sebagai pintasan tersendiri, tetapi tetap menggunakan halaman dan mesin DataLab yang sama.
- Deskripsi menu juga muncul pada dialog Semua Menu di perangkat mobile.

### T1-03 — Pemisahan konsep
- Peta Sertifikasi diperjelas sebagai **Jalur Belajar & Sertifikasi**.
- Pusat Praktik dan Rancang Penelitian diperjelas sebagai bagian dari **Alur Mengerjakan Penelitian**.
- Beranda dan halaman terkait menerangkan bahwa kedua jalur tersebut berbeda dan tidak harus dijalankan sebagai satu urutan wajib.

### T1-04 — Navigasi mobile
- Dock bawah menampilkan pintasan yang berubah mengikuti area yang sedang dibuka (belajar, praktik, rancangan, Navigator, DataLab/StatLab, atau Ruang Kerja).
- Menu Semua Menu tetap tersedia sebagai akses penuh, tetapi dock tidak lagi mengulang daftar seluruh menu.

### T1-05 — Bahasa pemula
- Label utama dibuat lebih menjelaskan tujuan, misalnya **Navigator Metode**, **DataLab · Olah Data**, dan **StatLab · Uji Statistik**.
- Istilah formal tetap dijelaskan pada deskripsi sekunder halaman dan menu.

### T1-06 — Status dan orientasi
- Halaman selain beranda menampilkan kelompok navigasi, nama halaman, fungsi halaman, dan rekomendasi langkah berikutnya.
- Pada halaman dalam alur penelitian, konteks proyek aktif ditampilkan jika tersedia.
- Pada Jalur Belajar, pintasan selanjutnya mengarah ke tahap yang direkomendasikan berdasarkan diagnostik/progres saat ini.

## Batas perubahan
- Tidak mengubah rumus atau mesin perhitungan statistik.
- Tidak menambahkan metode analisis baru.
- Tidak merombak skema penyimpanan maupun mesin persistensi.
- Kartu lanjutkan pekerjaan menggunakan struktur proyek yang sudah ada (proyek aktif pertama); belum memperkenalkan pengelolaan banyak proyek.

## Pemeriksaan
- Pemeriksaan sintaks TypeScript/TSX dengan TypeScript transpile: **lulus pada enam file antarmuka yang diubah**.
- Audit navigasi: **18 tujuan navigasi diperiksa dan seluruhnya memiliki rute aplikasi**.
- Pemeriksaan deklarasi fungsi pada file yang diubah: tidak ditemukan deklarasi fungsi terduplikasi setelah perbaikan.
- Build Vite dan test suite penuh **belum dapat diverifikasi** pada lingkungan ini karena pemasangan dependensi (`npm ci`) tidak selesai dalam batas waktu eksekusi. Pemeriksaan statis di atas bukan pengganti build atau pengujian runtime.

## File antarmuka utama
- `apps/web/src/features/home/Home.tsx`
- `apps/web/src/components/AppShell.tsx`
- `apps/web/src/features/datalab/DataLabPage.tsx`
- `apps/web/src/features/learn/JourneyPage.tsx`
- `apps/web/src/features/practice/PracticeGuidePage.tsx`
- `apps/web/src/features/navigator/NavigatorPage.tsx`
- `apps/web/src/styles/index.css`
