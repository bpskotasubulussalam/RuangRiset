# Audit dan Redesign UI Pembelajaran — Ruang Riset

**Tanggal:** 1 Desember 2026  
**Cakupan:** Beranda, Jalur Belajar, halaman Tahap, pemutar Modul, navigasi utama, dan gaya responsif untuk alur pembelajaran.

## 1. Ringkasan evaluasi UX

Masalah utama pada UI sebelumnya bukan kekurangan fitur. Justru terlalu banyak penjelasan, jalur masuk, panel progres, dan ajakan bertindak yang tampil bersamaan. Hal ini menambah beban kognitif pengguna baru: mereka harus memahami struktur aplikasi sebelum mulai belajar.

Temuan yang menjadi dasar redesign:

1. **CTA berulang pada beberapa lapisan.** AppShell menampilkan ajakan “langkah selanjutnya” pada hampir semua halaman. Halaman tahap dan pemutar modul juga memiliki navigasi tahap tersendiri. Akibatnya, arahan yang sama muncul lebih dari sekali.
2. **Beranda terlalu padat.** Pilihan awal, penjelasan jalur, statistik, fase, panduan, praktik, alat, portofolio, capaian, dan asesmen saling bersaing untuk mendapat perhatian. Pengguna baru belum memiliki konteks untuk memilahnya.
3. **Jalur belajar belum cukup menonjol sebagai titik mulai.** Jalur utama bercampur dengan media dan alat pendukung, sehingga pengguna bisa menganggap semua menu sama pentingnya.
4. **Peta pembelajaran meminta terlalu banyak keputusan sekaligus.** Keterangan tahap, capaian, kuis, sertifikat, dan berbagai panel penjelas menambah panjang halaman dan memperlambat pemindaian.
5. **Halaman tahap mengulang informasi progres.** Pengguna perlu melihat tujuan tahap, satu tindakan berikutnya, modul yang harus dikerjakan, dan refleksi. Menampilkan beberapa ringkasan dan tombol untuk semua bagian secara bersamaan membuat hirarki melemah.
6. **Pemutar modul memiliki kontrol yang terlalu tersebar.** Navigasi tahap, indikator bagian yang dapat diklik, progres, tombol sebelumnya/berikutnya, dan penyelesaian modul menciptakan banyak titik interaksi yang tidak semuanya diperlukan.

## 2. Prinsip desain yang diterapkan

- **Satu halaman, satu keputusan utama.** Satu CTA primer tampil paling menonjol; tindakan sekunder hanya muncul saat konteksnya relevan.
- **Progressive disclosure.** Detail fase, pendalaman metodologis, dan sumber bantuan dapat dibuka saat dibutuhkan, bukan semuanya ditampilkan di awal.
- **Alur bertahap yang dapat dipindai.** Pengguna melihat fase → tahap → modul → bagian materi/aktivitas → refleksi/kuis.
- **Status lebih informatif daripada tombol.** Status “Belum dimulai”, “Sedang dipelajari”, dan “Selesai” membantu pengguna memahami posisi tanpa menambah CTA.
- **Navigasi konsisten.** Jalur Belajar dibedakan dari materi pendukung dan Alur Mengerjakan Penelitian.
- **Responsif dan fokus.** Layout beralih ke satu kolom pada layar kecil; deskripsi yang tidak esensial diringkas agar konten utama tetap terbaca.

## 3. Perubahan yang dilakukan

### Beranda (`Home.tsx`)

- Menyederhanakan halaman menjadi pilihan kebutuhan utama: belajar statistik/metodologi atau mengerjakan penelitian.
- Mempertahankan asesmen awal sebagai pintu masuk bagi pengguna yang belum memiliki rekomendasi.
- Menonjolkan kelanjutan proyek/progres secara ringkas.
- Memindahkan tautan simulasi, video, modul unduhan, dan DataLab ke bagian sumber pendukung yang dapat dibuka saat diperlukan.
- Mengurangi panel berulang yang sebelumnya menjelaskan jalur dan fitur yang sama dari sudut berbeda.

### Peta Jalur Belajar (`JourneyPage.tsx`)

- Membuat kartu “Lanjutkan dari sini” sebagai satu arahan utama berdasarkan progres aktual.
- Menampilkan ringkasan progres dalam satu baris ringkas.
- Mengelompokkan sembilan tahap ke dalam tiga fase yang dapat dibuka/tutup.
- Menampilkan status tiap tahap di daftar, bukan mengubah setiap status menjadi tombol CTA.
- Menampilkan ajakan kuis atau sertifikat hanya ketika syarat fase terpenuhi.
- Mempertahankan aturan progres, kuis fase, dan tujuan sertifikasi yang bersumber dari status pengguna.

### Halaman Tahap (`StagePage.tsx`)

- Mengurangi navigasi duplikat; pengguna mendapat satu arahan “Lanjutkan” berdasarkan modul/aktivitas berikutnya.
- Menggunakan ringkasan progres tahap sebagai konteks, bukan sebagai kumpulan tombol.
- Menyusun modul sebagai daftar berurutan dengan status, estimasi waktu, jumlah bagian, dan aktivitas.
- Mempertahankan panduan keputusan metodologis serta refleksi tahap. Bagian pendalaman tetap tersedia secara disclosure.
- Tombol lanjutan mengarahkan ke modul yang belum selesai, refleksi yang perlu diisi, tahap berikutnya, atau draf proposal sesuai kondisi.

### Pemutar Modul (`LessonPlayer.tsx`)

- Menghapus navigasi tahap yang berulang di dalam pemutar.
- Menghilangkan deretan indikator bagian yang sebelumnya bertindak seperti banyak tombol kecil.
- Menggabungkan progres menjadi label “Bagian X dari Y”, persentase, dan satu progress bar.
- Memusatkan perpindahan konten pada tombol Sebelumnya/Berikutnya.
- Menyediakan catatan pribadi melalui toggle yang tidak mendominasi tampilan.
- Mempertahankan validasi aktivitas dan aksi penyelesaian modul.

### Navigasi global (`AppShell.tsx`)

- Memisahkan “Jalur Belajar” sebagai menu inti dari “Materi Pendukung” (simulasi, video, dan modul pendukung).
- Menghapus strip “Langkah Selanjutnya” global yang sebelumnya menambah CTA pada hampir setiap halaman.
- Mempertahankan menu Alur Mengerjakan Penelitian, hasil/administrasi, komunitas, dan navigasi mobile.

### Gaya visual dan responsif (`styles/index.css`)

- Menambahkan sistem gaya untuk hierarki halaman belajar, kartu lanjutkan, daftar fase/tahap/modul, dan footer navigasi modul.
- Menetapkan perilaku satu kolom di perangkat kecil, memperkecil elemen sekunder, serta menjaga tombol utama mudah dijangkau.
- Membersihkan aturan CSS lama untuk strip CTA global yang sudah tidak digunakan.

## 4. Alur penggunaan setelah redesign

1. Pengguna membuka Beranda dan memilih kebutuhan: **Belajar** atau **Mengerjakan Penelitian**.
2. Untuk belajar, pengguna masuk ke **Jalur Belajar**. Sistem menampilkan satu langkah rekomendasi berdasarkan progres atau hasil asesmen.
3. Pengguna membuka fase, memilih tahap, lalu mengikuti modul dari urutan yang disarankan.
4. Di pemutar modul, pengguna membaca materi, mengerjakan aktivitas, dan menuntaskan modul dengan navigasi sebelumnya/berikutnya.
5. Pengguna kembali ke tahap untuk menyimpan refleksi jika diwajibkan, kemudian mengikuti tahap berikutnya.
6. Setelah semua tahap di suatu fase selesai, kuis fase muncul. Sertifikat dapat dibuka setelah kuis dinyatakan lulus sesuai status yang tersimpan.

## 5. Bagian yang sengaja tidak diubah

Redesign ini berfokus pada presentasi dan navigasi, bukan mengubah kurikulum atau mesin penelitian. Karena itu, implementasi mempertahankan:

- struktur tiga fase dan sembilan tahap;
- konten materi, aktivitas, latihan, refleksi, dan panduan metodologis;
- asesmen awal dan rekomendasi titik mulai;
- penyimpanan progres, posisi modul, artefak, dan catatan;
- validasi aktivitas, XP/capaian, kuis fase, dan alur sertifikat;
- fitur praktik, simulasi, DataLab, proposal, komunitas, serta administrasi.

## 6. Hasil pemeriksaan teknis

| Pemeriksaan | Hasil |
|---|---|
| Transpilasi sintaks lima file TSX yang diubah (AppShell, Home, JourneyPage, StagePage, LessonPlayer) | Lulus |
| Parsing keseluruhan `apps/web/src/styles/index.css` dengan PostCSS | Lulus |
| `npm run test:server` pada sesi redesign | Lulus — 3 tes, 0 gagal |
| `npm test` pada komputer pengguna | Lulus — 23 file tes, 404 tes, 0 gagal (hasil terminal yang dibagikan pengguna) |
| Build pertama pada komputer pengguna | Menemukan bug import `useState` yang belum ada di `StagePage.tsx` |
| Patch `useState` | Diterapkan pada `apps/web/src/features/learn/StagePage.tsx` dengan `import { useState } from 'react';` |
| Build ulang di sesi pengerjaan patch | Belum terverifikasi; instalasi dependensi lokal terhenti dan paket Vite belum lengkap |
| Uji visual browser lintas perangkat | Belum dilakukan pada sesi ini |

Setelah memakai paket patch ini dan dependensi tersedia, jalankan dari root proyek:

```bash
npm ci
npm run build
npm test
```

Catatan: error `implicit any` pada parameter `current` dan `id` di laporan build awal merupakan error lanjutan karena `useState` belum dikenali. Setelah import diperbaiki, seharusnya inferensi tipe callback mengikuti tipe state yang sudah dideklarasikan. Hasil build ulang pengguna tetap diperlukan untuk memastikan seluruh proyek lolos typecheck dan Vite build.

Lakukan pemeriksaan visual pada lebar desktop sekitar 1440 px, tablet 768 px, dan ponsel 390/360 px. Periksa khususnya pemutar modul, refleksi tahap yang panjang, dan navigasi mobile.

## 7. Catatan evaluasi lanjutan

Redesign ini mengurangi keputusan yang harus dibuat pengguna pada saat pertama masuk, tetapi keberhasilan UX tetap perlu divalidasi dengan pengguna mahasiswa. Uji tugas yang disarankan: (1) menemukan materi pertama dalam 30 detik, (2) melanjutkan modul yang belum selesai, (3) memahami syarat kuis dan sertifikat fase, dan (4) menemukan kembali catatan/progres. Catat waktu penyelesaian, titik kebingungan, serta salah klik sebelum menyempurnakan microcopy atau urutan menu lebih lanjut.
