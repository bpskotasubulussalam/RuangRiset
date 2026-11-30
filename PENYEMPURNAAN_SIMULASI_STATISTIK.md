# Evaluasi dan Penyempurnaan Menu Simulasi Statistik

## 1. Kesalahan yang diperbaiki

| No | Simulasi | Masalah pada versi awal | Perbaikan |
|---|---|---|---|
| 1 | Metode Sampling | Sampling sistematis gagal (error) saat n = 100 karena interval 2,4 menghasilkan indeks pecahan | Interval pecahan: awal acak pecahan lalu dibulatkan ke bawah |
| 2 | Regresi | Nilai y dipotong pada −2..12; pada kemiringan ±2 rata-rata estimasi hanya sekitar ±1,77 | Pemotongan y dihapus, sumbu mengikuti data |
| 3 | Distribusi Normal | Sumbu mengikuti μ dan σ sehingga bentuk kurva tampak tidak berubah | Sumbu tetap |
| 4 | Teorema Limit Pusat | Sumbu menyempit mengikuti n; sebagian rata-rata di luar sumbu tidak digambar; kurva teoretis dapat melewati batas atas | Sumbu tetap per populasi, nilai tepi ditumpuk, batas atas disesuaikan |
| 5 | Selang Kepercayaan | Sumbu otomatis menyamarkan perubahan lebar selang | Sumbu tetap 20..80 |
| 6 | Korelasi | Permainan tebak r menampilkan nilai r pada layar yang sama | Mode tebak terpisah dengan data dan nilai tersembunyi |
| 7 | Regresi | Keterangan menyebut OLS memperkecil "selisih" | OLS meminimalkan jumlah kuadrat residual |
| 8 | Teorema Limit Pusat | Penjelasan jawaban tentang kenaikan n tidak sejalan dengan pertanyaan (5 ke 50); n = 5 disebut sudah mendekati normal | Penjelasan disesuaikan |

## 2. Penyempurnaan

- Setiap simulasi: pertanyaan yang dijawab, kegunaan dalam penelitian, cara membaca grafik, rumus, tombol eksperimen terpandu, dan kotak "Artinya apa?".
- Urutan LAB mengikuti alur belajar. Pertanyaan prediksi tampil di atas grafik.
- Distribusi Normal: luas satu sisi dan skor z.
- Teorema Limit Pusat: bawaan 500 sampel (maksimum 2.000), ukuran kemiringan.
- Selang Kepercayaan: pilihan z, t, dan cara keliru (s dengan z), serta cakupan jangka panjang.
- Nilai-p: uji satu ekor kiri.
- Korelasi: Spearman, r², selang kepercayaan, nilai-p, pola pencilan dan melengkung.
- Regresi: tantangan garis sendiri, prediksi dan peringatan ekstrapolasi, selang kemiringan, plot residual.
- Sampling: efek desain dan kesimpulan otomatis.

## 3. Simulasi baru

1. Pemusatan & Penyebaran Data.
2. Galat Uji & Kuasa Uji (uji z satu sampel).

## 4. Verifikasi

- `npm run typecheck`, `npm test`, dan `npm run build`.
- Distribusi t, normal, nilai-p, kuasa, korelasi, dan regresi dibandingkan dengan SciPy.
- Alur kesembilan simulasi dijalankan di Chrome pada lebar 1360 px dan 390 px.

## 5. Batasan

- Data bersifat sintetis untuk pembelajaran.
- Simulasi kuasa hanya untuk uji z satu sampel (σ diketahui).
- Peserta yang sudah menyelesaikan 7 simulasi akan melihat progres 7 dari 9.
