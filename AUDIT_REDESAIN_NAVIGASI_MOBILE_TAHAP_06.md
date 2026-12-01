# Audit dan Penyempurnaan Navigasi Mobile — Ruang Riset

**Tanggal:** 1 Desember 2026  
**Cakupan:** Navigasi global, menu semua fitur, dock bawah, header mobile, dan penanganan safe area PWA.  
**File utama:** `apps/web/src/components/AppShell.tsx`, `apps/web/src/components/ui.tsx`, `apps/web/src/styles/index.css`.

## 1. Ringkasan eksekutif

Fondasi responsif aplikasi sudah tersedia: sidebar desktop, header untuk layar lebih kecil, dock bawah, dialog menu, serta `viewport-fit=cover` pada dokumen PWA. Masalah utama yang terlihat pada navigasi ponsel bukan ketiadaan mekanisme responsif, tetapi kepadatan informasi dan kurangnya konsistensi konteks.

Menu sebelumnya langsung menampilkan hampir seluruh tujuan navigasi beserta deskripsi panjang. Pada layar 360–390 px, pola ini menghasilkan daftar vertikal yang panjang dan membuat semua fitur tampak memiliki tingkat prioritas yang sama. Selain itu, beberapa halaman sekunder seperti Profil, Komunitas, Tinjauan, dan Admin tidak selalu muncul sebagai tujuan aktif di dock bawah.

Redesign ini mempertahankan struktur rute, label menu, hak akses admin, dan fungsi halaman. Perubahan difokuskan pada cara navigasi ditampilkan dan ditemukan.

## 2. Temuan audit

| Area | Temuan | Dampak pada perangkat ponsel |
|---|---|---|
| Semua menu | Seluruh kelompok menu dan deskripsinya ditampilkan sekaligus | Daftar panjang, beban pemindaian tinggi, dan pengguna harus menggulir jauh |
| Hirarki menu | Menu inti, materi pendukung, alur praktik, dan administrasi tampil sebagai daftar serupa | Prioritas dan hubungan antarfitur kurang terbaca |
| Penemuan fitur | Belum ada pencarian menu | Pengguna harus menemukan fitur melalui gulir manual |
| Konteks halaman | Dialog tidak menunjukkan dengan jelas halaman yang sedang dibuka | Pengguna lebih sulit memahami posisi navigasinya |
| Dock bawah | Susunan item bersifat kontekstual, tetapi beberapa rute seperti Profil/Komunitas/Admin tidak selalu menjadi item dock | Indikator aktif dapat tidak muncul pada halaman tertentu |
| Dialog mobile | Dialog menggunakan pola panel bawah, tetapi tinggi dan area kontennya belum dirancang sebagai lembar navigasi tersendiri | Ruang layar dan area gulir belum dimanfaatkan secara optimal |
| Safe area | Dukungan safe area telah ada secara parsial | Perlu penegasan padding sisi dan bawah untuk perangkat dengan area sistem/notch |
| Cascade CSS | Aturan responsif dan override tersebar di beberapa bagian stylesheet | Perubahan navigasi berisiko tertimpa oleh aturan media query yang lebih akhir |

## 3. Perubahan yang diterapkan

### A. Menu semua fitur

- Mengubah dialog menjadi panel navigasi mobile yang tinggi dan dapat digulir secara mandiri pada layar kecil.
- Menampilkan konteks **Halaman Saat Ini** beserta ikon dan status aktif.
- Menambahkan pencarian menu berdasarkan nama, nama singkat, kelompok, maupun deskripsi.
- Mengelompokkan tujuan menjadi accordion. Saat menu dibuka, kelompok yang relevan dengan halaman aktif dibuka secara otomatis; kelompok lain tetap ringkas.
- Saat pencarian aktif, kelompok yang memiliki hasil akan dibuka otomatis dan jumlah hasil ditampilkan.
- Menyediakan empty state dan tombol untuk menghapus pencarian ketika tidak ada hasil.
- Menyederhanakan tampilan link pada ponsel kecil dengan menyembunyikan deskripsi sekunder, tanpa menghapus deskripsi dari aksesibilitas/title link.
- Mempertahankan penyaringan kelompok Administrasi sesuai peran pengguna.

### B. Navigasi bawah

- Merapikan jarak, indikator aktif, keterbacaan label, dan area sentuh.
- Memastikan halaman Komunitas, Profil, Pengaturan, Tinjauan, dan Admin memiliki representasi yang sesuai pada dock bawah.
- Mempertahankan pola empat pintasan kontekstual ditambah tombol Menu, sehingga dock tidak berubah menjadi deretan banyak ikon.
- Menambahkan penanganan safe area bawah dan sisi perangkat.

### C. Dialog dan interaksi

- Menambahkan properti `panelClassName` opsional pada komponen Dialog agar tampilan menu dapat disesuaikan tanpa mengubah dialog lain.
- Menstabilkan callback buka/tutup menu agar perubahan teks pencarian tidak memicu ulang efek fokus dialog.
- Menambahkan atribut `aria-expanded`, `aria-controls`, `aria-current`, dan label pencarian untuk mendukung pembaca layar dan navigasi keyboard.

### D. Konsistensi visual lintas ukuran

- Menegaskan batas tinggi panel berdasarkan viewport dinamis (`dvh`) agar lebih sesuai pada browser mobile dan mode PWA standalone.
- Mengatur area gulir menu agar isi menu yang panjang tidak menggeser halaman di belakangnya.
- Menyesuaikan dock dan padding konten terhadap safe area perangkat.
- Mengurangi kepadatan header pada layar sangat kecil dengan menyembunyikan chip poin pada lebar di bawah 380 px; informasi progres tetap tersedia melalui Profil.

## 4. Hal yang sengaja tidak diubah

- Tidak mengubah URL/rute dan logika navigasi halaman.
- Tidak mengubah urutan kurikulum, isi materi, mesin statistik, DataLab, StatLab, komunitas, fitur proposal, maupun dashboard admin.
- Tidak mengubah hak akses administrator.
- Tidak menghapus deskripsi fitur dari data navigasi.
- Tidak mengubah konfigurasi instalasi PWA atau mengganti fondasi React/Vite.

## 5. Hasil validasi yang dapat dilakukan

| Pemeriksaan | Hasil |
|---|---|
| Transpilasi sintaks TypeScript/TSX pada 97 file frontend | Lulus — 0 diagnostic sintaks |
| Parsing `apps/web/src/styles/index.css` menggunakan PostCSS | Lulus |
| `npm run test:server` | Lulus — 3 tes, 0 gagal |
| `npm ci` | Tidak selesai pada lingkungan pengerjaan karena proses pengambilan paket terhenti/timeout |
| `npm run typecheck` dan `npm run build` frontend | Belum dapat diverifikasi karena dependensi frontend belum tersedia |
| Pengujian visual browser pada 360/390/768/1440 px | Belum dilakukan di browser aktual |
| Pengujian instalasi PWA dan safe area pada perangkat Android/iOS | Belum dilakukan pada perangkat fisik |

## 6. Checklist verifikasi setelah dependensi tersedia

Jalankan dari direktori root proyek:

```bash
npm ci
npm run typecheck
npm test
npm run test:server
npm run build
```

Lakukan pemeriksaan visual pada ukuran berikut:

| Viewport | Fokus pemeriksaan |
|---|---|
| 360 × 800 | Header tidak terpotong, dock tidak bertumpuk dengan konten, menu satu kolom dan tetap mudah digunakan |
| 390 × 844 | Pencarian, accordion, indikator aktif, dan gulir panel menu |
| 768 × 1024 | Panel menu tetap proporsional dan tidak menutupi konten secara tidak wajar |
| 1440 × 900 | Sidebar, header desktop, dan menu desktop tidak berubah akibat style mobile |

Skenario interaksi yang perlu dicoba:

1. Buka menu dari Beranda, Jalur Belajar, StatLab, Komunitas, Profil, dan Dashboard Admin.
2. Pastikan kelompok yang sesuai dengan halaman aktif terbuka saat menu pertama kali dibuka.
3. Cari kata `data`, `proposal`, `modul`, dan `profil`; pastikan hasil dan empty state bekerja.
4. Buka satu tujuan, pastikan dialog tertutup dan rute yang dipilih benar.
5. Tutup dengan tombol X, tombol Tutup menu, klik backdrop, dan tombol Escape.
6. Uji mode terang/gelap, orientasi portrait/landscape, serta browser dan mode PWA standalone.

## 7. Batasan hasil

Paket ini telah melewati pemeriksaan sintaks dan pengujian backend yang tersedia, tetapi belum dapat diklaim lolos build frontend maupun validasi visual lintas perangkat. Pemeriksaan pada perangkat nyata tetap penting, terutama untuk tinggi panel dinamis, area sistem Android/iOS, dan perilaku keyboard virtual ketika kolom pencarian digunakan.
