# Analisis dan Implementasi Redesign UI — Beranda & Pusat Praktik

Tanggal: 1 Desember 2026  
Aplikasi: Ruang Riset

## 1. Ringkasan keputusan

Redesign berangkat dari perubahan fungsi dua halaman:

- **Beranda menjadi halaman orientasi dan ringkasan aktivitas.** Pengguna harus paham dalam beberapa detik apa manfaat Ruang Riset, pekerjaan apa yang dapat dibantu, dan pintasan mana yang relevan.
- **Pusat Praktik menjadi pusat tindakan.** Pengguna memilih kondisi penelitian yang sedang dihadapi, kemudian memperoleh satu arahan utama dan tautan ke alat terkait.

Asesmen diagnostik tidak dihapus dari aplikasi. Asesmen tidak lagi ditempatkan sebagai CTA utama di Beranda karena hasil utamanya hanya merekomendasikan titik awal belajar. Fitur memulai dan mengulang asesmen tetap tersedia di Profil & Progres (`/profil`).

## 2. Audit kondisi sebelum perubahan

### Beranda

Komponen lama `features/home/Home.tsx` mengarahkan pengguna ke dua kartu pilihan. Jalur belajar menonjolkan asesmen 12 pertanyaan (sekitar 3 menit) sebelum pengguna dapat melanjutkan berdasarkan rekomendasi. Jalur penelitian mengarahkan pengguna ke Pusat Praktik. Di bawahnya baru muncul proyek, progres belajar, dan fitur pendukung.

Masalah UX yang ditemukan:

1. **Nilai produk tidak dijelaskan cukup awal.** Pengguna diminta memilih aktivitas sebelum memperoleh ringkasan yang jelas mengenai fungsi Ruang Riset secara keseluruhan.
2. **Asesmen terlalu dominan untuk fungsi yang terbatas.** Asesmen menghitung skor per keterampilan dan memetakan rekomendasi tahap. Hal ini bermanfaat bagi pengguna yang ingin belajar bertahap, tetapi bukan prasyarat untuk semua pengguna dan bukan langkah pertama bagi pengguna yang sedang mengerjakan penelitian.
3. **Dua kartu awal belum memberikan peta kemampuan aplikasi.** Keduanya belum cukup menunjukkan hubungan antara merancang penelitian, memilih metode, mengolah data, dan menyimpan hasil.
4. **Informasi progres berada di bawah orientasi awal.** Padahal ringkasan proyek aktif dan progres belajar dapat membantu pengguna kembali ke pekerjaan sebelumnya.

### Pusat Praktik

Komponen lama `features/practice/PracticeGuidePage.tsx` sudah memuat materi metodologi yang substansial. Akan tetapi, hampir semua informasi ditampilkan sebagai satu halaman panjang: navigasi jangkar, panel saran awal, empat kartu langkah yang masing-masing memiliki uraian kondisi/tugas/hasil/CTA/catatan, enam checklist mutu, tujuh catatan metode, contoh kasus, batas kemampuan alat, penjelasan fungsi menu, etika dan privasi, serta referensi.

Masalah UX yang ditemukan:

1. **Semua konten bersaing pada tingkat perhatian yang sama.** Instruksi untuk memulai bercampur dengan catatan metodologi lanjutan dan referensi.
2. **Empat kartu langkah terlalu penuh.** Setiap kartu mengulang pola uraian panjang; pengguna harus membaca banyak materi untuk menemukan tindakan yang dibutuhkan.
3. **Halaman menjelaskan banyak hal sekaligus, tetapi belum cukup memprioritaskan keputusan pertama.** Pertanyaan utama seharusnya “kondisi saya sekarang yang mana?” bukan “bagian mana dari halaman panjang ini yang harus saya baca?”.
4. **Urutan langkah dapat disalahartikan sebagai kewajiban linear.** Alur penelitian dapat berulang dan pengguna dapat masuk dari tahap berbeda, misalnya ketika sudah mempunyai dataset sekunder.
5. **Materi penting tidak perlu dihapus.** Checklist, contoh kasus, batas alat, dan sumber rujukan tetap dibutuhkan; penempatannya yang perlu diubah.

## 3. Prinsip desain yang dipakai

- **Orientasi sebelum pilihan:** jelaskan tujuan aplikasi dan jenis pekerjaan yang dibantu sebelum meminta pengguna mengambil keputusan.
- **Satu keputusan utama pada satu waktu:** tampilkan empat kondisi kerja yang dapat dipindai, kemudian detailkan hanya kondisi yang dipilih.
- **Progressive disclosure:** materi yang dibutuhkan oleh sebagian pengguna tetap tersedia, tetapi dibuka saat relevan. Kontrol buka/tutup menggunakan elemen `details/summary` native.
- **Bahasa berbasis tugas:** label menyebut pekerjaan nyata seperti “Rancang penelitian”, “Pilih metode analisis”, dan “Olah data”, bukan istilah abstrak.
- **Jalur fleksibel:** empat tahap adalah peta orientasi, bukan penguncian akses atau instruksi bahwa semua pengguna harus mulai dari tahap pertama.
- **Pertahankan data dan fungsi:** tidak mengubah skema penyimpanan, store Zustand, API, routing aplikasi, konten metodologi, data contoh, maupun algoritma asesmen.

## 4. Rancangan baru — Beranda

Struktur baru:

1. **Hero orientasi:** menjelaskan bahwa Ruang Riset mendukung pembelajaran statistik, perancangan penelitian, pemilihan metode, pengolahan data, dan penyimpanan hasil.
2. **Dua tindakan utama:** “Mulai mengerjakan penelitian” menuju `/praktik` dan “Pelajari statistik” menuju `/peta`.
3. **Peta empat kemampuan:** belajar statistik (`/peta`), merancang penelitian (`/riset`), memilih metode (`/navigator`), serta mengolah data (`/datalab`). Deskripsi singkat menjelaskan apa yang dilakukan sebelum pengguna membuka menu.
4. **Ringkasan kerja aktif:** menampilkan proyek dan artefak terakhir; tombol diarahkan ke Ruang Kerja jika proyek tersedia, atau ke Rancang Penelitian bila belum ada.
5. **Ringkasan belajar:** progres tahap, materi yang perlu ditinjau, poin/level, dan tahap belajar berikutnya. Ini bersifat pendukung, bukan mengambil alih fungsi hero.
6. **Fitur tambahan:** simulasi, video, perpustakaan modul, dan komunitas ditempatkan di bagian yang dapat dibuka.

Asesmen diagnostik tetap berada di Profil & Progres. Dengan begitu, pengguna yang membutuhkan pemetaan kemampuan tetap dapat menggunakannya, sedangkan pengguna lain tidak dipaksa menjawab asesmen sebelum memahami produk.

## 5. Rancangan baru — Pusat Praktik

Struktur baru:

1. **Hero kontekstual:** menjelaskan kegunaan halaman dengan alur ringkas Rancang → Metode → Data → Hasil.
2. **Pemilih kondisi penelitian:** empat opsi interaktif dengan label dan deskripsi pendek:
   - masih memiliki ide/topik → Rancang penelitian;
   - sudah memiliki draf → Cek konsistensi rancangan;
   - belum yakin metode → Tentukan metode analisis;
   - sudah memiliki dataset → Olah, analisis, dan laporkan data.
3. **Panel rekomendasi dinamis:** setelah satu kondisi dipilih, tampilkan kondisi yang cocok, tugas inti, hasil yang diharapkan, catatan kehati-hatian, dan satu CTA menuju alat terkait.
4. **Panduan tambahan yang dapat dibuka:**
   - mutu metode dan hasil (6 checklist + 7 catatan metode);
   - contoh kasus lintas bidang dengan filter dataset;
   - batas kemampuan alat, perbedaan fungsi menu, serta catatan etika/privasi;
   - 11 referensi metodologi dan statistik.
5. **Pengingat Ruang Kerja:** pengguna diarahkan menyimpan alasan pemilihan metode dan proses analisis.

Panel lanjutan ditutup secara default agar tidak mengganggu tugas utama. Konten tidak dihapus dan dapat dibuka kapan saja.

## 6. Dampak teknis dan kompatibilitas

Perubahan berada pada presentasi dua halaman:

- `apps/web/src/features/home/Home.tsx`
- `apps/web/src/features/practice/PracticeGuidePage.tsx`
- `apps/web/src/styles/index.css`

Tidak ada perubahan pada `App.tsx`, deklarasi route, tipe data, IndexedDB, endpoint, store, maupun backend. Rute yang dipakai tetap rute yang sudah ada: `/peta`, `/praktik`, `/riset`, `/navigator`, `/datalab`, `/workspace`, `/proposal`, `/playground`, `/video-pembelajaran`, `/modul-pembelajaran`, `/komunitas`, dan `/profil`.

Asesmen tetap di `/profil` dan fungsi `finishDiagnostic` tidak diubah. Konten `STEPS`, `QUALITY_CHECKS`, `METHOD_NOTES`, `CASES`, `TOOL_LIMITS`, dan `REFERENCES` tetap digunakan.

## 7. Prinsip responsif dan aksesibilitas

- Grid kemampuan Beranda berubah dari empat kolom menjadi dua kolom dan satu kolom pada layar kecil.
- Pemilih tahap Pusat Praktik berubah menjadi daftar vertikal pada layar ponsel.
- Panel tindakan berubah menjadi satu kolom agar CTA tetap mudah dijangkau.
- Pemilih tahap menggunakan tombol native dengan `aria-pressed`.
- Panel detail menggunakan `aria-live="polite"` agar perubahan rekomendasi dapat diumumkan oleh pembaca layar.
- Materi lanjutan memakai `details/summary` native, dapat dijalankan dengan keyboard, dan tidak memerlukan JavaScript tambahan.
- Warna, border, dan surface memiliki penyesuaian mode gelap.

## 8. Validasi yang dilakukan dan keterbatasan

- Kedua file TSX diperiksa dengan transpiler TypeScript: **tidak ditemukan kesalahan sintaks JSX/TypeScript**.
- Perubahan route dan penyimpanan tidak dilakukan; tautan mengarah ke rute yang sebelumnya sudah digunakan aplikasi.
- Proses `npm ci` tidak berhasil karena registry npm tidak dapat dijangkau dari lingkungan pemeriksaan (`EAI_AGAIN`); mode offline juga tidak bisa memenuhi seluruh cache paket (`ENOTCACHED`). Oleh karena itu build Vite, typecheck penuh, test suite, dan pemeriksaan browser end-to-end belum dapat dijalankan dalam lingkungan ini.
- Sebelum deploy, jalankan `npm ci`, `npm run typecheck`, `npm test`, dan `npm run build` pada lingkungan pengembangan yang memiliki akses registry npm. Setelah itu lakukan pemeriksaan visual desktop dan ponsel, terutama ukuran 360 px, 768 px, dan 1366 px.

## 9. Dasar referensi UX

1. Nielsen Norman Group — *113 Design Guidelines for Homepage Usability*: homepage perlu menjelaskan identitas/nilai layanan dan membantu pengguna menemukan tujuan navigasi utama. https://www.nngroup.com/articles/113-design-guidelines-homepage-usability/
2. Nielsen Norman Group — *Minimize Cognitive Load to Maximize Usability*: hindari clutter, gunakan mental model yang familier, dan kurangi keputusan/ingatan yang tidak perlu. https://www.nngroup.com/articles/minimize-cognitive-load/
3. Nielsen Norman Group — *Progressive Disclosure*: tampilkan fungsi yang paling sering dibutuhkan di lapisan awal dan beri label yang jelas untuk membuka informasi sekunder. https://www.nngroup.com/articles/progressive-disclosure/
4. GOV.UK Design System — *Step by step navigation*: langkah sebaiknya disusun sesuai kebutuhan pengguna; deskripsi singkat dan tindakan yang jelas membantu pengguna memahami apa yang harus dilakukan. https://design-system.service.gov.uk/patterns/step-by-step-navigation/
5. GOV.UK Design System — *Navigate a service*: jika layanan berisi banyak tugas tanpa urutan end-to-end yang wajib, navigasi harus membantu pengguna menemukan tugas tanpa memaksakan satu jalur. https://design-system.service.gov.uk/patterns/navigate-a-service/

Prinsip ini merupakan dasar rancangan, bukan bukti bahwa UI telah tervalidasi dengan pengguna. Tahap berikutnya yang disarankan adalah uji tugas singkat kepada 5–8 mahasiswa/peneliti: minta mereka (a) menjelaskan fungsi Ruang Riset setelah melihat Beranda selama 10 detik, (b) memilih alat ketika baru punya ide, dan (c) menemukan alat pengolahan data ketika dataset sudah tersedia. Catat keberhasilan tanpa bantuan, waktu, dan titik kebingungan.
