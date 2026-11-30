# StatLab UX Patch — 26 November 2026

## Masalah yang ditangani

Tangkapan layar menunjukkan `skor_pretest` dipilih sebagai outcome dan `peserta_id` sebagai variabel kelompok untuk uji Welch. Dataset contoh `Program Literasi Digital (Pre–Post)` memang berisi pengukuran sebelum dan sesudah pada peserta yang sama. Karena itu, `peserta_id` adalah pengenal pasangan, bukan faktor kelompok.

## Perubahan

- StatLab mengenali pola kolom seperti `skor_pretest`, `skor_posttest`, dan `peserta_id`.
- Jika metode independen dipilih pada struktur data pre/post, StatLab menampilkan penjelasan dan tombol penyiapan uji berpasangan.
- Tombol tersebut memasangkan kolom sebelum, sesudah, serta ID secara eksplisit; pasangan tetap dicocokkan berdasarkan ID, bukan urutan baris.
- ID responden yang dikenali tidak ditawarkan sebagai variabel kelompok. Nama yang menunjukkan grup/perlakuan seperti `group_id` atau `kelas_id` tetap boleh dipakai.
- Saran skala kolom diberikan secara konservatif. Skor tes integer disarankan sebagai numerik diskret; persentase/rasio disarankan sebagai numerik kontinu; ID dan kategori jelas disarankan sebagai nominal. Kolom yang ambigu tetap meminta konfirmasi.
- Pilihan metode independen dan berpasangan mendapat validasi kolom wajib yang lebih jelas.
- Penjelasan mengingatkan bahwa normalitas untuk uji t berpasangan dinilai pada skor selisih (sesudah − sebelum), bukan pada pretest dan posttest secara terpisah.

## Verifikasi yang dijalankan

- Pemeriksaan TypeScript strict untuk modul bantuan murni dan `analysis-preflight.ts` lulus.
- Pemeriksaan sintaks TypeScript/TSX untuk komponen dan modul bantuan lulus.
- Pemeriksaan helper pada dataset contoh 42 baris berhasil mengenali pasangan `skor_pretest`–`skor_posttest` dengan `peserta_id`, menyarankan skala skor numerik diskret, dan memisahkan ID responden dari ID kelompok.
- Vitest resmi dan production build belum dijalankan karena dependensi proyek tidak tersedia di cache lokal; `npm ci --offline` berhenti pada paket yang tidak tersedia. Jalankan `npm ci`, `npm test`, dan `npm run build` di lingkungan yang memiliki akses registry sebelum deployment.
