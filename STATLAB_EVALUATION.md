# Evaluasi dan Penyempurnaan StatLab

## Ringkasan

StatLab memiliki fondasi yang baik dan tidak perlu dibangun ulang. Perbaikan difokuskan pada ketepatan penyiapan data, pencegahan hasil inferensial yang menyesatkan, keterbacaan interpretasi, pemisahan fungsi panel, dan transparansi batas metode.

StatLab tetap merupakan alat bantu pembelajaran dan analisis awal. Hasilnya harus ditinjau terhadap rancangan penelitian, definisi variabel, asumsi model, kualitas instrumen, dan rencana sampling yang sebenarnya.

## Cakupan pemeriksaan

- `apps/web/src/features/datalab/StatLab.tsx`: panduan pemilihan metode, pemetaan kolom, eksekusi uji, hasil, diagnostik, instrumen, dan perencanaan sampel.
- `apps/web/src/features/datalab/DataLabPage.tsx`: urutan DataLab dari unggah hingga StatLab, panel analisis, tab, dan penyimpanan pilihan pengguna.
- `apps/web/src/features/datalab/analysis-preflight.ts`: parsing angka, complete-case selection, audit eksklusi, pasangan berulang, dan pemeriksaan desain sampling.
- `apps/web/src/lib/stats.ts`: rumus inti, distribusi probabilitas, uji parametrik/nonparametrik, regresi, diagnostik, serta reliabilitas instrumen.
- Dataset contoh dan pengujian yang berkaitan dengan alur DataLab/StatLab.

## Temuan utama dan tindakan

### 1. Keselarasan observasi dan data hilang

**Risiko awal:** data butir kuesioner diproses per kolom. Jika nilai kosong muncul pada responden yang berbeda, pemotongan berdasarkan panjang kolom dapat memasangkan jawaban dari responden yang berbeda. Hal yang sama dapat terjadi pada data sebelum–sesudah bila hanya mengandalkan posisi baris.

**Perbaikan:**
- Instrumen menggunakan complete-case rows yang sama untuk seluruh butir terpilih. Audit menunjukkan jumlah baris awal, jumlah yang dianalisis, serta jumlah yang dikeluarkan.
- Analisis berpasangan menggunakan ID subjek eksplisit, bukan urutan baris.
- ID kosong, ID duplikat, pasangan tidak lengkap, dan nilai nonnumerik ditangani sebagai masalah yang terlihat; duplikasi ID menghentikan analisis, bukan memilih salah satu baris secara diam-diam.
- Parsing mendukung koma desimal umum pada data Indonesia, tetapi tidak menafsirkan ulang teks atau pemisah ribuan secara otomatis.

### 2. Reliabilitas dan validitas butir

**Risiko awal:** korelasi butir dengan total yang masih memasukkan butir itu sendiri cenderung menaikkan korelasi secara mekanis.

**Perbaikan:**
- Korelasi butir-total menjadi *corrected item-total correlation*: butir yang diuji dikeluarkan dari skor total pembanding.
- Butir berkorelasi negatif tidak otomatis dinyatakan lolos; pengguna diberi petunjuk untuk memeriksa *reverse coding*.
- Alpha jika butir dibuang tetap ditampilkan sebagai bahan evaluasi, bukan perintah otomatis menghapus butir.
- Panel menjelaskan bahwa Cronbach's Alpha dan korelasi item-total bukan pengganti validitas konstruk, analisis faktor eksploratori/konfirmatori, atau evaluasi validitas isi.
- Perhitungan menggunakan responden lengkap yang sejajar; jumlah minimum teknis pada panel tidak diklaim sebagai bukti ukuran sampel memadai.

### 3. Validasi perhitungan statistik dan kasus degenerat

**Perbaikan pada pustaka statistik:**
- Memperketat validasi panjang sampel, nilai hingga (*finite*), pasangan sampel, skala, dan frekuensi kategorik.
- Menangani data konstan dan varians nol dengan pesan yang jelas daripada membiarkan hasil NaN/Infinity masuk ke interpretasi.
- ANOVA satu arah kini menghentikan inferensi jika jumlah kuadrat galat dalam kelompok nol. Dalam situasi tersebut penyebut statistik F tidak dapat diestimasi; menampilkan p = 0 akan memberi kepastian palsu.
- Regresi linear/berganda tidak lagi membuat standard error, nilai-p, atau interval kepercayaan ketika kecocokan model sempurna atau nyaris sempurna dan varians residual tidak dapat diestimasi.
- Breusch–Pagan menandai model yang residualnya nol/nyaris nol atau kuadrat residual hampir konstan sebagai tidak informatif.
- Durbin–Watson memvalidasi panjang residual dan menandai residual nol sebagai tidak terdefinisi.
- Peluang ekor distribusi chi-kuadrat, normal, dan F ditangani dengan formulasi yang lebih stabil untuk mengurangi *cancellation* numerik pada nilai-p ekstrem.
- Batas numerik Levene tidak lagi memakai ambang absolut yang dapat salah menganggap data berskala sangat kecil sebagai varians nol.

### 4. Pelaporan hasil dan angka

**Perbaikan:**
- Nilai-p diformat terpisah dari angka biasa; nilai-p sangat kecil ditampilkan sebagai `p < 0,001`, sedangkan koefisien kecil tetap ditampilkan dalam notasi ilmiah dan tidak berubah menjadi nol.
- Label pelaporan disesuaikan dengan statistik yang dihitung: misalnya r untuk Pearson, rho untuk Spearman, chi-kuadrat, U, T, H, F, DW, JB, W, dan LM.
- Ukuran efek tidak ditampilkan dua kali bila labelnya identik dengan statistik uji (misalnya korelasi r).
- Kalimat hasil tidak menyebut hasil tidak signifikan sebagai bukti bahwa hipotesis nol benar. Keterangan hasil tetap harus dibaca bersama ukuran efek, interval kepercayaan, desain, dan kualitas data.

### 5. Alur, tampilan, dan navigasi

**Perbaikan:**
- Area StatLab memiliki peta alur empat langkah: tentukan tujuan, petakan data, jalankan uji, lalu interpretasikan.
- Mode panduan dan mode manual dijelaskan sesuai fungsi. Mode manual tetap tunduk pada pemeriksaan desain sampling, skala, dan data; ia bukan jalan pintas untuk melewati validasi.
- Ruang analisis DataLab memiliki empat panel yang diberi fungsi secara eksplisit: Uji utama, Diagnostik & asumsi, Instrumen kuesioner, serta Perencanaan sampel.
- Tab mendukung tombol panah, Home, End, dan *roving tabindex*.
- Panel yang tidak aktif tetap dipertahankan di DOM dalam keadaan tersembunyi sehingga pemilihan metode/kolom dan jawaban pengguna tidak hilang saat berpindah panel.
- Penjelasan pada tiap panel menekankan kapan fitur digunakan dan apa yang tidak bisa disimpulkan dari hasilnya.

### 6. Perencanaan ukuran sampel

**Perbaikan:**
- Perhitungan Slovin/Taro Yamane dan Cochran dipindahkan ke fungsi murni terpisah sehingga dapat diuji unit.
- Setiap kalkulator memiliki input galat sendiri. Mengubah galat pada satu kalkulator tidak mengubah kalkulator yang lain.
- Hasil dibulatkan ke atas dan input yang tidak sah ditolak.
- Cochran mendukung koreksi populasi terbatas (*finite-population correction*) bila ukuran populasi diketahui.
- Panel menyatakan bahwa p = 50% memberi kebutuhan terbesar saat proporsi belum diketahui.
- Teks menegaskan asumsi FPC (sampling acak sederhana tanpa pengembalian dari populasi yang diketahui) serta bahwa *design effect*, nonrespons, dan *power analysis* untuk uji beda/korelasi/regresi belum dihitung.

## Batas kemampuan yang perlu dipahami pengguna

Versi ini belum menyediakan:

1. Welch ANOVA untuk perbandingan lebih dari dua kelompok ketika varians tidak homogen.
2. Uji *post-hoc* multiperbandingan setelah ANOVA atau Kruskal–Wallis. Uji omnibus hanya memberi sinyal bahwa setidaknya ada perbedaan, bukan pasangan kelompok mana yang berbeda.
3. Standard error regresi robust (HC/White), regresi logistik, model campuran, GEE, dan model untuk data bertingkat/panel.
4. Penanganan desain survei kompleks berbobot/berstrata/berklaster. Alur standar memblokir inferensi untuk desain kompleks yang telah dinyatakan.
5. Imputasi data hilang. StatLab menggunakan baris lengkap pada variabel yang diperlukan dan menunjukkan audit eksklusi; pengguna perlu menilai potensi bias akibat eksklusi tersebut.
6. Analisis faktor EFA/CFA, IRT, validitas konvergen/diskriminan, atau penilaian validitas konstruk menyeluruh.
7. Kalkulator *power analysis* berbasis ukuran efek, alpha, power, dan model untuk uji beda, korelasi, atau regresi. Dua kalkulator yang tersedia adalah estimasi awal ukuran sampel survei proporsi/pendekatan populasi terbatas.
8. Nilai-p atau batas kritis formal untuk Durbin–Watson. Interpretasi ambang pada panel merupakan heuristik dan hanya relevan ketika urutan observasi bermakna.
9. Inferensi sensus otomatis. Bila data adalah sensus populasi sasaran, inferensi membutuhkan definisi superpopulasi/model yang eksplisit.

Batas ini perlu dipertahankan secara transparan agar pengguna tidak menganggap metode yang belum tersedia sudah dihitung oleh StatLab.

## Verifikasi yang dilakukan

- **60 pengujian terarah awal** untuk pustaka statistik, pemeriksaan kesiapan data, dan kalkulator ukuran sampel lulus. Setelah itu ditambahkan satu kasus ANOVA dengan varians galat nol; hasil final **61/61 pengujian terarah lulus** pada runner kompatibilitas lokal.
- Pemeriksaan TypeScript strict pada modul murni `stats.ts`, `analysis-preflight.ts`, dan `sample-size.ts` lulus.
- Transpilasi sintaks TSX pada `StatLab.tsx` dan `DataLabPage.tsx` lulus.
- Implementasi Shapiro–Wilk dibandingkan pada beberapa fixture terhadap SciPy 1.17.0 dan menghasilkan statistik W serta nilai-p yang sangat dekat.
- **Vitest resmi dan production build belum dapat dijalankan** karena dependensi proyek tidak tersedia di lingkungan ini: `vitest: not found`, sedangkan build berhenti pada tipe `vite`/`vite-plugin-pwa` yang belum terpasang. Jadi, lulusnya pengujian lokal bukan klaim bahwa seluruh aplikasi sudah lolos build penuh.

## Rekomendasi tahap berikutnya

Sebelum rilis produksi, jalankan `npm ci`, `npm test`, `npm run typecheck`, dan `npm run build` pada lingkungan dengan akses registry dan seluruh dependensi. Setelah itu lakukan uji UI manual pada browser untuk resolusi desktop dan mobile, impor CSV nyata (termasuk koma desimal dan nilai kosong), serta verifikasi hasil terpilih dengan perangkat lunak statistik rujukan untuk setiap metode. Prioritas pengembangan fitur berikutnya adalah *power analysis*, Welch ANOVA + post-hoc, serta standard error robust untuk regresi.

## Tambahan evaluasi UX — alur pemetaan variabel (26 November 2026)

Evaluasi berdasarkan tangkapan layar pengguna dan implementasi StatLab menemukan sumber kebingungan penting pada dataset contoh `pendidikan-literasi`:

- Dataset `Program Literasi Digital (Pre–Post)` berisi `peserta_id`, `skor_pretest`, `skor_posttest`, dan `kehadiran_persen`. Dokumentasi dataset menyatakan skor pretest dan posttest berasal dari peserta yang sama, sehingga desainnya berpasangan.
- Sebelumnya, pilihan kolom untuk uji dua kelompok independen masih mengizinkan `peserta_id` sebagai variabel kelompok. Hal itu dapat menyebabkan pengguna salah memilih Welch/independent t-test.
- Skala variabel selalu dimulai sebagai `unknown`, meskipun sebagian kolom contoh mempunyai nama dan isi yang dapat memberi saran skala yang masuk akal.

Perbaikan UX yang ditambahkan:

1. Deteksi pola kolom pretest/posttest dan ID subjek, lalu tampilkan rekomendasi khusus untuk analisis berpasangan.
2. Sediakan tindakan satu klik untuk menyiapkan uji t berpasangan atau Wilcoxon dengan pemetaan pre, post, dan ID yang benar.
3. Keluarkan ID responden yang dikenali dari opsi variabel kelompok; ID kelompok/perlakuan tetap dapat dipilih.
4. Berikan saran skala berbasis nama kolom dan isi, dengan pesan bahwa saran harus dikonfirmasi terhadap definisi operasional.
5. Tambahkan keterangan singkat pada pemilihan outcome, kelompok, pengukuran sebelum/sesudah, dan ID pasangan.
6. Berikan validasi yang lebih jelas ketika pilihan kolom wajib belum lengkap atau ID responden dipakai sebagai kelompok.

Saran skala bersifat konservatif. Kolom angka yang tidak dapat diklasifikasikan berdasarkan semantik nama tetap meminta konfirmasi; StatLab tidak menganggap semua kode angka sebagai variabel numerik interval/rasio.
