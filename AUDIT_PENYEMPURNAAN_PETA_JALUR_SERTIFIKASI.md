# Audit dan Penyempurnaan Peta Jalur Sertifikasi

## 1. Ringkasan eksekutif

Fokus penyempurnaan ini adalah menjadikan **Peta Jalur Sertifikasi** sebagai alur belajar yang konsisten dari gagasan penelitian sampai menjadi **draft proposal penelitian**. Antarmuka sebelumnya memberi terlalu banyak pilihan tindakan dalam satu layar: pengguna dapat diminta melanjutkan dari panel fokus, memilih kartu tahap, membuka aktivitas dari kartu modul, berpindah melalui tombol lanjutan, atau membuka proposal melalui tautan yang berulang.

Perbaikan utama yang diterapkan:

1. Menetapkan satu **aksi utama yang direkomendasikan** pada halaman peta dan halaman tahap.
2. Mengubah ringkasan sembilan tahap menjadi panel yang dapat dibuka saat dibutuhkan, bukan sembilan kartu dengan CTA masing-masing.
3. Menghapus tombol “lanjut” atau “buka ruang kerja” yang menduplikasi navigasi utama pada kartu aktivitas pelajaran.
4. Menegaskan keluaran proposal pada setiap tahap dan menambahkan standar mutu proposal yang dapat ditelaah.
5. Memperkuat pemeriksaan keselarasan statistik agar tidak memberi peringatan yang salah atau membuat relasi antarelemen secara otomatis tanpa dasar yang memadai.
6. Menjelaskan batas makna indikator kelengkapan dan sertifikat agar pengguna tidak menganggap keduanya sebagai pengesahan mutu ilmiah.

Perbaikan ini mempertahankan peta interaktif dan akses untuk meninjau materi yang sudah selesai. Prinsipnya bukan menghilangkan seluruh tautan, melainkan **satu aksi progres utama per konteks**, sedangkan tindakan sekunder hanya dipertahankan jika punya fungsi berbeda dan jelas.

## 2. Temuan audit sebelum perbaikan

### 2.1 Navigasi dan beban CTA

Pada halaman Peta Jalur Sertifikasi, beberapa tindakan bersaing mendapatkan perhatian:

- CTA di panel tahap yang direkomendasikan.
- Peta perjalanan interaktif.
- Tautan tindakan pada kartu-kartu fase.
- Aksi individual pada ringkasan sembilan tahap.
- Akses menuju proposal yang muncul lebih dari satu kali.

Pada halaman detail tahap, tombol untuk melanjutkan dapat berulang antara panel rekomendasi, kartu modul, tautan ruang kerja, dan navigasi bawah. Pada halaman pelajaran, aktivitas juga dapat menampilkan tombol lanjut sendiri padahal navigasi bawah sudah menyediakan langkah berikutnya. Pola ini meningkatkan beban keputusan dan membuat pengguna harus menentukan sendiri jalur yang seharusnya sudah ditentukan oleh sistem.

### 2.2 Hasil belajar belum selalu terlihat sebagai bagian proposal

Struktur kurikulum sudah bergerak secara logis dari kesiapan dan perumusan masalah, pertanyaan/tujuan/hipotesis, desain dan pengukuran, sampling dan instrumen, pengelolaan data, analisis, interpretasi, sampai penyusunan naskah. Namun, hubungan antara **aktivitas pada satu tahap** dan **kontribusinya pada draft proposal** belum selalu muncul secara konsisten di dalam navigasi.

### 2.3 Indikator kesiapan berpotensi ditafsirkan terlalu jauh

Persentase proposal pada aplikasi dihitung dari ketersediaan bahan dan ambang isi minimum. Indikator tersebut berguna untuk mengukur kelengkapan awal, tetapi bukan pengujian atas kebenaran rumusan masalah, validitas instrumen, ketepatan desain, kecocokan metode, atau kebenaran interpretasi statistik. Sertifikat fase juga merupakan bukti penyelesaian pembelajaran, bukan sertifikasi profesi atau akreditasi kompetensi formal.

### 2.4 Pemeriksaan keselarasan statistik perlu lebih berhati-hati

Audit kode menemukan dua risiko pada peta keselarasan:

- Aturan skala asosiasi terlalu umum sehingga variabel kategorik dapat diperingatkan meskipun metode yang dipilih adalah chi-kuadrat, dan data ordinal dapat diperingatkan meskipun metode yang dipilih adalah Spearman.
- Relasi otomatis dapat dipasangkan berdasarkan urutan/fallback, termasuk menghubungkan variabel yang tidak disebut pada pertanyaan dan metode ke semua variabel. Peta dapat tampak lengkap meskipun keterkaitan konseptualnya belum didukung.

## 3. Perubahan yang diterapkan

### 3.1 Halaman Peta Jalur Sertifikasi

File: `apps/web/src/features/learn/JourneyPage.tsx`

- CTA utama ditentukan oleh tahap yang direkomendasikan/berikutnya; jika seluruh tahap selesai, CTA utama berubah menjadi peninjauan proposal.
- Peta perjalanan diposisikan secara eksplisit sebagai navigasi utama.
- Ringkasan sembilan tahap menjadi panel buka-tutup. Setiap tahap menampilkan pertanyaan pengarah, keluaran untuk proposal, gerbang mutu mandiri, dan bukti kerja yang diharapkan.
- Keluaran proposal diperjelas per tahap, dari arah topik hingga draft utuh dan daftar revisi.
- Ditambahkan enam standar mutu draft proposal: arah masalah, desain/unit analisis, pengukuran, sampling/ukuran sampel, keterlacakan rencana analisis, serta pelaporan/etika.
- Tautan menuju draft proposal tetap tersedia sebagai akses ke produk akhir, tetapi tidak lagi diulang pada setiap kartu tahap.
- Penjelasan eksplisit ditambahkan bahwa persentase merupakan kelengkapan bahan, sedangkan sertifikat menandai penyelesaian pembelajaran.

### 3.2 Halaman detail tahap

File: `apps/web/src/features/learn/StagePage.tsx`

- Panel “Langkah berikutnya yang disarankan” menjadi satu titik kendali progres.
- Tombol aksi individual pada setiap kartu modul dihapus. Kartu kini berfungsi sebagai informasi status, progres, dan aktivitas.
- Tautan “Tinjau ulang materi” dipertahankan hanya untuk modul yang telah selesai; ini merupakan kebutuhan berbeda dari CTA progres.
- Tautan proposal yang berulang pada bagian refleksi dihilangkan.
- Penjelasan mutu menegaskan bahwa refleksi adalah alat bantu telaah, bukan validator ilmiah otomatis.
- Penyelesaian tahap tidak diposisikan sebagai bukti otomatis bahwa isi penelitian sudah benar.

### 3.3 Halaman pelajaran/modul

File: `apps/web/src/features/learn/LessonPlayer.tsx`

- Tombol “Lanjut” pada kartu aktivitas dihapus karena navigasi bawah sudah mengendalikan perpindahan ke bagian pelajaran berikutnya.
- CTA “Buka Ruang Kerja” yang mengulang tindakan pada aktivitas teks dihapus.
- Tombol “Mulai sekarang” tetap dipertahankan untuk membuka alat yang memang harus dijalankan pengguna, seperti simulasi, laboratorium data, atau navigator analisis.
- Aksi menyimpan hasil kerja tetap ada karena merupakan tindakan inti, bukan duplikasi navigasi.

### 3.4 Draft proposal

File: `apps/web/src/features/proposal/ProposalPreviewPage.tsx`

- Ditambahkan telaah statistik dan metodologi dengan delapan aspek: masalah/tujuan, unit analisis dan estimand, desain/struktur pengamatan, populasi dan sampling, pengukuran/instrumen, rencana analisis/diagnostik, estimasi/ketidakpastian, serta etika/keamanan/keterlacakan.
- Pemeriksaan kesiapan proposal secara eksplisit dibatasi sebagai pemeriksaan ketersediaan bahan dan ambang teks, bukan validasi ilmiah.
- Tautan “Buka” berulang di daftar pemeriksaan mutu dihapus karena pengguna sudah memiliki navigasi bagian proposal.
- Akses ke pemeriksaan hubungan antarbagian tetap tersedia karena merupakan alat telaah yang berbeda.

### 3.5 Pemeriksaan keselarasan statistik dan metodologi

File: `apps/web/src/lib/alignment.ts`, `apps/web/src/lib/alignment.test.ts`, `apps/web/src/features/workspace/AlignmentBuilder.tsx`

- Pemeriksaan skala dibuat spesifik terhadap metode yang tertulis:
  - Pearson: memeriksa skala kuantitatif dan memberi catatan tentang point-biserial, linearitas, serta pencilan.
  - Spearman: menerima skala ordinal atau numerik yang dapat diperingkat; skala nominal kategorik meminta telaah.
  - Chi-kuadrat: menerima variabel kategorik, dengan pengingat untuk memeriksa frekuensi harapan.
  - Nama metode yang masih generik menghasilkan peringatan untuk telaah manual, bukan kesimpulan otomatis.
- Variabel hanya dihubungkan ke pertanyaan ketika nama variabel terdeteksi dalam teks pertanyaan. Fallback ke variabel pertama dihapus.
- Metode tidak lagi dihubungkan ke seluruh variabel secara paksa. Variabel yang dianalisis ditelusuri melalui pertanyaan/hipotesis terkait.
- Relasi berbasis urutan untuk masalah, tujuan, hipotesis, dan metode dibatasi pada situasi yang tidak ambigu (satu induk atau jumlah pasangan yang sama). Jika jumlah elemen tidak seimbang, pengguna diminta mengonfirmasi relasi.
- Antarmuka memberi keterangan bahwa relasi otomatis adalah usulan berbasis teks dan perlu diverifikasi.
- Batas pemeriksaan otomatis dijelaskan: peran outcome/prediktor, pengkodean variabel, asumsi model, dan desain survei kompleks belum dapat divalidasi penuh.
- Pengujian unit ditambah untuk kombinasi metode-skala dan untuk memastikan sistem tidak membuat relasi semu.

## 4. Penilaian kualitas materi dan kesesuaian dengan tujuan akhir

### 4.1 Kekuatan materi yang sudah tersedia

Kurikulum yang ditelaah terdiri dari **3 fase, 9 tahap, dan 14 modul**. Cakupan materi kuantitatif sudah memiliki fondasi yang baik, termasuk:

- Kesiapan penelitian, perumusan topik/masalah, gap bukti, pertanyaan, tujuan, dan hipotesis.
- Desain observasional dan eksperimental serta ancaman validitas.
- Variabel, konstruk, definisi operasional, dan skala pengukuran.
- Populasi, sampel, probability dan non-probability sampling, serta dasar ukuran sampel.
- Instrumen, validitas, reliabilitas, dan etika.
- Pembersihan data, nilai hilang, pencilan, dokumentasi perubahan, dan keterlacakan proses.
- Statistik deskriptif, pemilihan metode, diagnostik, korelasi/regresi, nilai-p, interval kepercayaan, ukuran efek, dan interpretasi hasil.
- Penggabungan hasil kerja menjadi naskah penelitian.

Materi praktik juga memuat beberapa kehati-hatian yang baik, misalnya pembedaan Welch dan Mann–Whitney, analisis berpasangan pada skor selisih, pemeriksaan residual ANOVA, kebutuhan post-hoc pada Kruskal–Wallis, serta pembedaan konsistensi internal dan validitas instrumen.

### 4.2 Penguatan yang dilakukan pada penyampaian materi

Alih-alih menambah tombol atau menjejalkan materi di halaman peta, penyampaian diperkuat melalui urutan yang konsisten:

1. **Pertanyaan pengarah**: masalah atau keputusan apa yang perlu dijawab pada tahap ini?
2. **Hasil kerja**: artefak atau keputusan apa yang perlu disimpan?
3. **Kontribusi terhadap proposal**: bagian proposal apa yang dibangun oleh hasil tersebut?
4. **Gerbang mutu mandiri**: bukti apa yang harus tersedia sebelum beranjak?
5. **Langkah berikutnya**: satu tindakan utama yang paling masuk akal.

Pola ini membuat materi bertindak sebagai proses pengambilan keputusan penelitian, bukan sekadar kumpulan pelajaran dan kuis.

### 4.3 Batas cakupan yang perlu diketahui

- Jalur yang tersedia saat ini lebih kuat pada penelitian **kuantitatif**. Beberapa refleksi telah mengakui bahwa cakupan desain, sampling, analisis, dan validitas untuk pendekatan kualitatif/campuran belum lengkap. Jalur tersebut belum boleh diperlakukan seolah-olah sudah setara kedalamannya.
- Kalkulator ukuran sampel berbasis proporsi survei tidak dapat dianggap sebagai kalkulator power untuk semua jenis uji atau desain.
- Fitur StatLab memiliki batas pada beberapa analisis, antara lain desain survei kompleks berbobot/berklaster, Welch ANOVA, uji lanjut tertentu, dan regresi dengan prediktor kategorik yang memerlukan dummy coding. Kesesuaian prosedur perlu diperiksa sebelum pengguna mengandalkan keluaran alat.
- Peta keselarasan saat ini memodelkan masalah, pertanyaan, tujuan, hipotesis, variabel, dan metode. Unit analisis, estimand, desain, strategi sampling, asumsi, dan keluaran pelaporan belum seluruhnya menjadi node/relasi yang dapat diperiksa otomatis. Karena itu, daftar telaah proposal tetap penting dan penilaian manusia tetap diperlukan.

## 5. Rekomendasi lanjutan agar draft mencapai standar ilmiah yang lebih tinggi

Perubahan pada paket ini memperbaiki alur dan mengurangi risiko validasi otomatis yang menyesatkan. Untuk iterasi berikutnya, prioritas pengembangan yang paling berdampak adalah:

1. **Matriks keterlacakan proposal**: satu tabel per pertanyaan penelitian yang menghubungkan unit analisis, variabel/indikator, estimand atau parameter, desain, teknik sampling, metode analisis, asumsi/diagnostik, serta bentuk tabel/grafik pelaporan.
2. **Gerbang mutu berbasis bukti**: setiap keputusan penting tidak hanya diberi status “selesai”, tetapi meminta bukti singkat (misalnya alasan pemilihan desain, sumber kerangka sampel, rumus/asumsi ukuran sampel, sumber instrumen, atau rencana penanganan missing data).
3. **Pemisahan jalur metode**: sediakan jalur kualitatif dan mixed-methods yang setara kedalamannya sebelum aplikasi mengklaim mendukung penyusunan proposal lintas pendekatan.
4. **Penyempurnaan kalkulator dan StatLab**: jelaskan asumsi dan ruang lingkup setiap alat pada titik penggunaan, lalu tambahkan dukungan untuk desain survei kompleks dan metode yang belum tersedia bila memang menjadi target produk.
5. **Validasi sebelum ekspor final**: tampilkan daftar butir yang belum ditelaah dan minta konfirmasi pengguna/pembimbing. Hindari menyebut draft “valid” atau “siap disetujui” hanya karena indikator kelengkapan mencapai 100 persen.

## 6. Validasi teknis

Pemeriksaan yang berhasil dilakukan pada paket hasil penyempurnaan:

- Transpilasi sintaks TypeScript/TSX terhadap file yang diubah.
- Parsing JSON untuk `content/stages.json` dan seluruh 14 file modul.
- Uji terarah menggunakan harness Node terisolasi untuk memeriksa perilaku metode-skala dan relasi otomatis: Pearson/numerik, Pearson/kategorik, Spearman/ordinal, chi-kuadrat/kategorik, nama metode generik, relasi ambigu, serta pencegahan relasi metode–variabel yang dipaksakan.

**Batas validasi:** pemasangan dependensi melalui `npm ci` tidak berhasil diselesaikan dalam sesi ini karena proses instalasi melewati batas waktu. Oleh karena itu, `npm run build` dan rangkaian Vitest penuh belum dijalankan. Transpilasi sintaks dan uji terarah di atas bukan pengganti build, pemeriksaan tipe penuh, maupun seluruh tes otomatis.

## 7. File utama yang disentuh

- `apps/web/src/features/learn/JourneyPage.tsx`
- `apps/web/src/features/learn/StagePage.tsx`
- `apps/web/src/features/learn/LessonPlayer.tsx`
- `apps/web/src/features/proposal/ProposalPreviewPage.tsx`
- `apps/web/src/features/workspace/AlignmentBuilder.tsx`
- `apps/web/src/lib/alignment.ts`
- `apps/web/src/lib/alignment.test.ts`

File kurikulum `content/stages.json` dan `content/modules/m1.json`–`m14.json` ditelaah untuk memahami urutan dan mutu materi; isinya tidak diubah pada tahap ini.
