# Catatan Perbaikan Visual — Ruang Riset

Tanggal pengerjaan: 28 November 2026

## 1. Temuan audit layout

Kerangka halaman memiliki beberapa deklarasi `.app-main` dan `.app-footer .mx-auto` yang tersebar di stylesheet. Deklarasi tersebut menetapkan ulang `width`, `max-width`, `margin`, serta `padding` dengan nilai berbeda. Pada blok paling akhir sebelum perbaikan, batas `max-width` konten desktop dilepas (`max-width: none`) dan lebar mengikuti sisa ruang viewport setelah sidebar. Akibatnya, pada monitor lebar area kerja dapat menjadi terlalu panjang untuk dibaca.

Selain itu, item grid/flex tanpa `min-width: 0` dapat mempertahankan ukuran intrinsik konten—misalnya tabel, label panjang, atau visualisasi—dan mendorong lebar induknya.

## 2. Perbaikan kerangka halaman

- Menetapkan batas lebar konten desktop sebesar `90rem` dan memusatkannya pada area di sebelah sidebar.
- Menyatukan perilaku lebar halaman utama dan footer untuk desktop, tablet, serta ponsel.
- Menambahkan `min-width: 0` pada item grid/flex di area utama dan membatasi media agar tidak mendorong lebar halaman.
- Menambahkan containment horizontal pada area utama. Komponen yang memang membutuhkan gulir horizontal tetap dapat menggunakan wadah lokal `overflow-x-auto`.

## 3. Redesign menu Simulasi Statistik

### Halaman daftar simulasi
- Hero laboratorium dengan deskripsi tujuan pembelajaran dan progres penyelesaian.
- Ringkasan alur belajar: Prediksi → Observasi → Jelaskan.
- Kartu simulasi dengan ikon, kategori keterampilan, status selesai, dan aksen visual berbeda.
- Panel bantuan untuk memberi arahan awal kepada peserta.

### Halaman detail simulasi
- Header konteks laboratorium dan indikator empat tahap belajar.
- Panel kontrol dengan tampilan parameter, seed, aksi acak ulang, dan reset.
- Area visualisasi yang memiliki header dan status; sebelum prediksi, grafik memakai placeholder yang menjelaskan cara membukanya.
- Pertanyaan checkpoint, umpan balik jawaban, tahap observasi, dan ringkasan selesai ditata ulang.
- Penyesuaian responsif: panel kontrol berada di samping grafik pada layar lebar dan berpindah ke bawah pada layar lebih kecil.

## 4. Batas perubahan fungsi

Perubahan difokuskan pada JSX presentasi dan CSS. Berkas mesin simulasi di `packages/sim`, rumus statistik, parameter default, proses simulasi, mekanisme seed, interaksi geser titik, checkpoint, pencatatan progres, dan pemberian XP tidak diubah.

## 5. Validasi yang berhasil dilakukan

- Pemeriksaan sintaks TypeScript/TSX pada 82 berkas sumber: tidak ditemukan kesalahan parsing.
- Pemeriksaan layout dengan Chromium pada lebar 390, 768, 1024, 1280, 1440, dan 1920 piksel: lebar dokumen tetap sesuai viewport, tidak ditemukan horizontal overflow pada kerangka halaman simulasi.
- Pemeriksaan visual berbasis mock-up untuk halaman daftar dan detail simulasi pada desktop dan beberapa breakpoint responsif.

## 6. Validasi yang belum dapat diselesaikan di lingkungan pengerjaan

Build produksi, typecheck penuh, serta rangkaian tes Vitest belum dapat dijalankan karena dependensi proyek tidak tersedia. `npm ci` tidak berhasil menyelesaikan unduhan paket dari registry; percobaan mode offline juga menunjukkan paket `zustand` tidak tersedia di cache. Karena itu, hasil build akhir tetap perlu diverifikasi setelah dependensi terpasang di komputer pengembang.

## 7. Perintah verifikasi di komputer pengembang

Gunakan Node.js sesuai batas proyek (minimal `22.12.0`), lalu jalankan dari folder proyek:

```bash
npm ci
npm run typecheck
npm run test
npm run build
```

Jika seluruh perintah berhasil, aplikasi dapat dijalankan dengan `npm run dev`.

## 8. Penyempurnaan progres kompetensi di sidebar

Menindaklanjuti masukan pengguna, kartu `PROGRES KOMPETENSI` yang sebelumnya memakan ruang vertikal di bagian kiri bawah sidebar diubah menjadi ringkasan horizontal yang lebih kecil.

- Panel besar, latar dekoratif, dan bayangan kartu dihilangkan agar navigasi tetap menjadi fokus utama.
- Informasi disusun dalam satu baris ringkas: ikon, label progres, nama tingkat, nomor level, XP, dan indikator progres tipis.
- Komponen tetap menjadi tautan ke halaman `Profil & Progres`; tooltip dan label aksesibilitas tetap menyampaikan nama tingkat, level, XP, dan sisa poin.
- Nilai level dan persentase progres tetap memakai fungsi `levelFromXp` yang sama. Perhitungan XP, pencapaian, serta penyimpanan progres tidak diubah.

### Validasi perubahan terbaru

- Transpilasi/syntax-check TypeScript JSX pada `AppShell.tsx`: berhasil.
- Parsing stylesheet utama dengan PostCSS: berhasil.
- `npm ci` pada lingkungan pengerjaan melewati batas waktu. Akibat instalasi yang tidak lengkap, `npm run typecheck` tidak dapat menyelesaikan pemeriksaan karena beberapa deklarasi tipe dependensi (termasuk `vite/client` dan `react`) belum tersedia. Build produksi dan tes otomatis tidak diklaim berhasil; jalankan kembali setelah `npm ci` berhasil di komputer pengembang.
