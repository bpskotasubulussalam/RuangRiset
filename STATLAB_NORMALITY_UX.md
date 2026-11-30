# StatLab — Penyederhanaan Output Uji Normalitas

## Masalah yang ditemukan

Panel diagnostik sebelumnya menampilkan satu `ResultCard` dan satu grafik Q–Q untuk setiap kelompok, lalu menambahkan hasil homogenitas varians dan diagnostik regresi pada daftar yang sama. `ResultCard` juga mengulang informasi nilai-p dan interpretasinya pada beberapa lokasi. Akibatnya, mahasiswa harus membaca terlalu banyak elemen sekaligus dan sulit mengenali kesimpulan utama.

## Perubahan

1. Hasil Shapiro–Wilk sekarang diringkas dalam kartu normalitas khusus.
2. Tampilan utama hanya memuat kesimpulan, jumlah observasi, nilai-p, dan status sederhana.
3. Statistik W, catatan teknis, serta grafik Q–Q dipindahkan ke bagian `Lihat detail teknis dan grafik Q–Q` yang tertutup secara default.
4. Uji homogenitas, heteroskedastisitas, VIF, dan audit model dipindahkan ke bagian `Pemeriksaan tambahan`.
5. Kolom yang dikenali sebagai ID responden tidak ditawarkan sebagai variabel kelompok.
6. Kategori kelompok lebih dari 20 ditahan dengan pesan pemeriksaan agar kolom identitas tidak keliru digunakan sebagai faktor kelompok.
7. Untuk pola kolom sebelum–sesudah dengan ID subjek, tersedia pemeriksaan normalitas selisih (`sesudah − sebelum`). Pengguna diberi pengingat untuk memastikan setiap ID benar-benar mewakili subjek yang sama pada dua pengukuran.
8. Pesan ketika ukuran kelompok atau data model tidak mencukupi ditampilkan langsung, tidak disembunyikan dalam pemeriksaan tambahan.

## Prinsip interpretasi statistik

- `p < 0,05`: terdapat bukti statistik terhadap penyimpangan dari normalitas.
- `p ≥ 0,05`: bukti penyimpangan belum cukup; ini bukan bukti bahwa data pasti normal.
- Untuk desain sebelum–sesudah berpasangan, normalitas yang relevan untuk uji-t berpasangan adalah distribusi skor selisih, bukan pretest dan posttest secara terpisah.
- Untuk regresi, yang diperiksa adalah residual model, bukan keharusan agar setiap prediktor dan outcome mentah normal.
- Nilai-p dan grafik Q–Q perlu dibaca bersama desain penelitian, ukuran sampel, serta pencilan; uji normalitas bukan sakelar otomatis untuk menentukan metode.

## Pemeriksaan yang dilakukan

- TSX berhasil diparse dan ditranspilasi menggunakan TypeScript.
- Modul inti `stats.ts`, `analysis-preflight.ts`, dan `statlab-guidance.ts` lulus strict typecheck secara terpisah.
- Dataset contoh `pendidikan-literasi.csv` berhasil dipasangkan berdasarkan `peserta_id`: 42 baris, 42 pasangan lengkap, 0 baris dikeluarkan.
- Shapiro–Wilk pada selisih `skor_posttest − skor_pretest` menghasilkan `W = 0,926352` dan `p = 0,009777`.

## Batas verifikasi

Vitest dan production build belum dapat dijalankan karena instalasi dependensi tidak selesai di lingkungan pengerjaan. Karena itu, catatan ini tidak menyatakan bahwa production build atau seluruh test suite resmi telah lulus. Pemeriksaan sintaks TSX, strict typecheck modul inti, dan uji manual atas dataset contoh telah dilakukan.
