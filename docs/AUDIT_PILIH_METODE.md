# Audit menu "Pilih Metode Analisis"

Cakupan: hanya menu Pilih Metode Analisis (`/navigator`), yaitu paket aturan `packages/navigator-rules`
dan folder `apps/web/src/features/navigator`. `lib/stats.ts`, StatLab, dan menu lain tidak diubah.
Catatan: StatLab membaca paket aturan yang sama pada mode terpandu, sehingga pertanyaan yang sudah
diperbaiki ikut tampil di sana; ID pertanyaan `sampling_design` dan metode yang dapat dijalankan tidak berubah.

## Temuan statistik dan perbaikannya
| # | Temuan (versi 3) | Perbaikan (versi 4) |
|---|---|---|
| 1 | 62 dari 105 jalur jawaban yang sah (59%) berakhir "tidak ada rekomendasi" tanpa penjelasan | Tersisa 6 jalur, seluruhnya diberi pengarahan khusus; ada tes yang menjaga ini |
| 2 | Opsi "berpasangan/berulang" ditawarkan untuk satu kelompok, dan "berulang" untuk 2 kelompok | Satu pertanyaan `observation_design` (independen / berpasangan-berulang) hanya muncul untuk ≥ 2 kelompok |
| 3 | McNemar, Cochran Q, dan regresi logistik direkomendasikan tanpa memastikan outcome biner | Pertanyaan `nominal_levels` (biner / ≥ 3 kategori); multikategori diarahkan ke chi-kuadrat, Stuart–Maxwell, logistik multinomial |
| 4 | Satu kelompok: hanya data kontinu; hitungan dan proporsi tidak punya jalur | Ditambah uji t/Wilcoxon satu sampel untuk hitungan, uji binomial eksak untuk proporsi |
| 5 | Pengukuran berulang pada outcome hitungan buntu | Mengikuti jalur numerik (ANOVA berulang / Friedman) |
| 6 | Kesesuaian (GOF) menanyakan skala outcome, jawaban non-nominal buntu | Pertanyaan skala dilewati untuk GOF |
| 7 | Asosiasi: pilihan "asosiasi kategorik" muncul untuk skala numerik; kombinasi nominal–numerik buntu | Bentuk hubungan hanya ditanya bila kedua variabel numerik; nominal×numerik/ordinal diarahkan ke Perbandingan atau Prediksi |
| 8 | Bentuk hubungan "belum diketahui" tanpa rekomendasi | Spearman/Pearson dengan peringatan buat scatterplot dulu |
| 9 | Wilcoxon dinyatakan cocok untuk selisih "sangat miring", padahal mensyaratkan simetri | Teks diperbaiki (simetri, uji tanda/transformasi bila miring) |
| 10 | Tiga kelompok hanya ANOVA klasik/Kruskal | Ditambah Welch ANOVA (aman bila varians/ukuran tidak seimbang), konsisten dengan t Welch |
| 11 | Ordinal×ordinal hanya Spearman | Ditambah Kendall τ-b (n kecil, banyak ties) |
| 12 | Outcome hitungan hanya regresi linear | Ditambah regresi Poisson/binomial negatif |
| 13 | `predictor_type` ditanyakan untuk outcome nominal/ordinal padahal tak berpengaruh | Hanya untuk outcome numerik |
| 14 | Catatan internal "Batch 4" pada GOF, asumsi chi-kuadrat/logistik kurang tepat (aturan ≥ 80% sel, EPV) | Teks diperbaiki |

Metode baru (belum dapat dijalankan di StatLab): Welch ANOVA, uji binomial, Kendall τ-b, Poisson,
logistik multinomial, Stuart–Maxwell.

## Contoh praktik
Setiap metode punya tombol "Coba contoh praktik": data sintetis yang bisa diedit, hasil dihitung otomatis
(ringkasan, grafik, pemeriksaan asumsi, cara membaca, contoh kalimat laporan) dan kode Python/R.
Metode yang sudah ada di `lib/stats` memakai fungsi yang sama dengan StatLab. 48 angka kunci dicocokkan
dengan scipy/statsmodels pada tes otomatis. Dua metode (regresi logistik ordinal dan multinomial) hanya menyediakan data + kode karena belum dihitung di aplikasi.
