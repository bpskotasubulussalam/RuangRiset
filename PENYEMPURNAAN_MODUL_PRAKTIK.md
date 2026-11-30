# Audit dan Penyempurnaan Modul Praktik Penelitian

## Ruang lingkup

Audit ini berfokus pada Pusat Praktik Penelitian (`/praktik`), katalog dataset latihan yang ditautkan dari halaman tersebut, serta konsistensi penjelasan dengan alur Navigator dan StatLab yang menjadi tujuan navigasi. Audit ini bukan sertifikasi bahwa seluruh implementasi rumus di `src/lib/stats.ts` telah divalidasi ulang terhadap seluruh kasus numerik.

## Temuan pada versi sebelum perbaikan

1. **Halaman lebih berfungsi sebagai direktori tautan.** Empat langkah sudah ada, tetapi penjelasan belum cukup mengarahkan pengguna tentang apa yang harus diputuskan, hasil yang harus dibawa ke tahap berikutnya, dan kapan pengguna perlu mengulang tahap sebelumnya.
2. **Kendali mutu statistik belum terlihat sebagai bagian dari alur.** Pengguna belum mendapat pengingat terstruktur tentang estimand/pertanyaan, unit analisis, independensi/pasangan, skala pengukuran, diagnostik yang tepat, serta pelaporan estimasi dan ketidakpastian.
3. **Keterbatasan StatLab belum dinyatakan di Pusat Praktik.** Hal ini berisiko membuat pengguna menganggap bahwa semua metode yang dipelajari dapat dijalankan atau bahwa rekomendasi Navigator merupakan validasi otomatis.
4. **Contoh dataset sudah memiliki catatan metodologis, tetapi beberapa catatan dapat dibuat lebih spesifik.** Nuansa tentang selisih pada data berpasangan, interpretasi uji berbasis peringkat, asumsi ANOVA, frekuensi harapan chi-kuadrat, dan syarat interpretasi alpha perlu ditampilkan lebih jelas.
5. **Navigasi internal halaman belum menyediakan jalan pintas ke bagian penting.** Pengguna harus menggulir seluruh konten untuk berpindah antara alur, kasus, batas alat, dan rujukan.

## Perbaikan yang diterapkan

### 1. Navigasi dan struktur belajar

- Menambahkan navigasi jangkar yang tetap terlihat saat halaman digulir: Alur Kerja, Cek Mutu Statistik, Kasus Latihan, Batas Alat, dan Rujukan.
- Menambahkan pintasan berdasarkan kondisi pengguna: belum memiliki rancangan, ragu memilih metode, atau sudah memiliki dataset.
- Memperjelas empat tahapan utama agar selaras dengan kelompok navigasi aplikasi:
  1. Rancang penelitian.
  2. Cek konsistensi rancangan.
  3. Tentukan metode analisis.
  4. Olah, analisis, interpretasikan, dan laporkan data.
- Menyebutkan bahwa alur dapat diulang ketika audit data atau diagnostik menunjukkan keputusan sebelumnya perlu ditinjau ulang.
- Menambahkan filter bidang pada katalog 11 kasus latihan. Dataset deteksi informasi pribadi (`survei-kontak`) tidak ditampilkan sebagai kasus analisis, tetapi tetap tersedia di katalog dataset untuk latihan privasi.

### 2. Penguatan materi statistik

- **Data berpasangan:** uji t berpasangan berfokus pada distribusi selisih pasangan, bukan normalitas setiap kolom secara terpisah. Wilcoxon signed-rank perlu memperhatikan simetri selisih untuk interpretasi lokasi tertentu.
- **Dua kelompok independen:** uji t Welch membandingkan rerata tanpa mengasumsikan varians sama. Mann–Whitney membandingkan distribusi/peringkat dan tidak otomatis berarti median berbeda jika bentuk distribusi tidak sebanding.
- **Tiga kelompok independen atau lebih:** ANOVA klasik perlu didukung desain independen dan diagnostik residual/varians. Kruskal–Wallis membandingkan peringkat/distribusi; uji omnibus tidak mengidentifikasi pasangan kelompok yang berbeda.
- **Korelasi dan regresi:** Pearson merangkum hubungan linear, Spearman hubungan monoton berbasis peringkat. Regresi memerlukan pemeriksaan bentuk hubungan, residual, pengamatan berpengaruh, dan multikolinearitas; R² tidak cukup sebagai bukti kecocokan atau kausalitas.
- **Chi-kuadrat/Fisher:** menegaskan unit independen, frekuensi harapan yang memadai, dan batas implementasi Fisher exact di StatLab untuk tabel 2×2.
- **Reliabilitas:** menegaskan bahwa Cronbach alpha adalah ukuran konsistensi internal, bukan bukti tunggal validitas atau unidimensionalitas; interpretasi perlu mempertimbangkan struktur konstruk/subskala.
- Menambahkan checklist mutu yang mencakup pertanyaan/estimand, desain, skala, asumsi, pelaporan ukuran efek dan interval kepercayaan, transparansi keputusan analisis, serta pengendalian pengujian multipel.
- Menjelaskan bahwa normalitas tidak boleh dijadikan sakelar otomatis untuk mengganti uji; pemeriksaan harus diarahkan ke selisih pasangan atau residual sesuai model, lalu dibaca bersama grafik, pencilan, ukuran sampel, dan desain.
- Memperjelas panel reliabilitas instrumen: StatLab menghitung Cronbach alpha dan korelasi butir–total terkoreksi, tetapi tidak menjalankan analisis faktor atau membuktikan validitas konstruk/unidimensionalitas. Ambang alpha 0,70/0,80 bukan aturan lulus universal.

### 3. Transparansi kemampuan dan batas alat

Halaman kini menjelaskan metode yang tersedia di runner StatLab saat ini serta batas berikut:

- Desain survei kompleks berbobot/berklaster belum ditangani sebagai analisis desain survei.
- Welch ANOVA dan uji lanjut pasangan/post-hoc belum tersedia sebagai alur otomatis.
- Regresi linear di runner hanya menerima prediktor numerik; variabel kategorik memerlukan pengkodean yang dirancang secara eksplisit dan belum ditangani otomatis.
- Panel ukuran sampel memberi estimasi awal untuk survei proporsi, bukan analisis power universal untuk uji beda, korelasi, atau regresi.
- Navigator/StatLab membantu proses belajar dan komputasi, bukan validasi otomatis atas kualitas rancangan, instrumen, data, atau kesimpulan.

### 4. Perbaikan catatan dataset latihan

Catatan pada dataset pretest–posttest, layanan publik, psikologi, usability, pertanian, komunikasi, dan hukum diperjelas untuk mencegah salah tafsir metode. Jumlah baris dan kolom katalog juga diperiksa terhadap CSV yang disertakan; seluruh nilai katalog cocok dengan jumlah aktual pada berkas latihan.

## Rujukan yang dipakai untuk penguatan materi

- AAPOR — Best Practices for Survey Research dan Disclosure Standards.
- American Statistical Association — Statement on Statistical Significance and P-Values.
- NIST/SEMATECH — One-Way ANOVA Model and Assumptions serta Regression/ANOVA Assumption Checks.
- Penn State Statistics — Hypothesis Testing for Paired Means.
- Fay & Proschan (2010), *Statistics Surveys* — Wilcoxon–Mann–Whitney or t-test? On assumptions for hypothesis tests.
- COSMIN — Manual, bagian Internal Consistency.
- U.S. HHS — The Belmont Report.
- NIH OBSSR — Best Practices for Mixed Methods Research in the Health Sciences.
- JAMA Network — Statistical Reporting guidance.

Tautan langsung disediakan pada bagian **Rujukan metodologi dan statistik** di dalam aplikasi.

## Batas audit dan rekomendasi lanjutan

- Isi materi dan panduan keputusan pada modul praktik telah diperbaiki. Audit ini tidak melakukan pembuktian menyeluruh terhadap setiap algoritma statistik, setiap kondisi batas, dan seluruh keluaran numerik di `src/lib/stats.ts`.
- Untuk peningkatan berikutnya, validasi algoritma sebaiknya dilakukan dengan dataset pembanding yang hasilnya diketahui (misalnya R, jamovi, atau perangkat statistik lain), uji kasus batas, dan verifikasi interval kepercayaan/ukuran efek pada tiap metode.
- Pedoman komite etik, perlindungan data, dan format skripsi tetap harus mengikuti ketentuan institusi di Indonesia serta bidang penelitian masing-masing.

## Validasi teknis yang dilakukan

- Sintaks TypeScript/JSX pada `PracticeGuidePage.tsx`, `sampleDatasets.ts`, dan `practice-content.test.ts` berhasil diperiksa menggunakan transpiler TypeScript. Ini merupakan pemeriksaan sintaks, bukan pengganti typecheck penuh.
- Jumlah baris dan kolom metadata cocok dengan seluruh 12 CSV dataset latihan.
- Pengujian backend yang dapat dijalankan tanpa dependensi tambahan (`node --test server/tests/*.test.mjs`) lulus: 2 assertion, 0 gagal.
- Instalasi dependensi npm tidak selesai dalam batas waktu eksekusi; akibatnya, build Vite, Vitest, dan typecheck penuh aplikasi web belum dapat dijalankan pada lingkungan ini. File test khusus untuk katalog praktik telah ditambahkan agar dapat dijalankan di lingkungan proyek yang dependensinya sudah terpasang.
