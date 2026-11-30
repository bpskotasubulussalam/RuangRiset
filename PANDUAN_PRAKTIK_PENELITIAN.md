# Panduan Praktik Penelitian dan Dataset Latihan

## Peta fungsi menu

| Menu | Kapan digunakan | Hasil utama | Bukan untuk |
|---|---|---|---|
| Pusat Praktik Penelitian (`/praktik`) | Saat pengguna perlu menentukan titik mulai dan memahami fungsi alat | Peta alur dan contoh kasus lintas bidang | Mengolah data secara langsung |
| Rancang Penelitian (`/riset`) | Saat topik, masalah, pertanyaan, desain, sampel/informan, instrumen, atau rencana analisis belum terstruktur | Draf rancangan penelitian | Menjalankan uji statistik |
| Cek Konsistensi Rancangan (`/workspace?tab=keselarasan`) | Setelah beberapa bagian rancangan tersedia | Peta hubungan dan indikator bagian yang perlu ditinjau | Skor otomatis mutu ilmiah atau pengganti pembimbing |
| Pilih Metode Analisis (`/navigator`) | Sebelum analisis ketika metode belum dipastikan | Rekomendasi metode, alasan, asumsi, dan batas penggunaan | Mesin hitung statistik |
| Olah & Analisis Data (`/datalab`) | Saat dataset sudah tersedia | Profil data, jejak pembersihan, eksplorasi, dan hasil StatLab | Bukti kausalitas atau validasi ilmiah otomatis |

### Menu pendukung yang berbeda fungsi

- **Peta Jalur Sertifikasi** adalah alur belajar kurikuler, bukan alur kerja satu proyek.
- **Simulasi Statistik** membantu memahami konsep dengan parameter/skenario buatan; tidak menggantikan analisis dataset penelitian.
- **Ruang Kerja** menyimpan artefak dan catatan proses.
- **Proposal Penelitian** merangkai artefak yang tersedia menjadi draf yang tetap perlu diperiksa.

## Dataset latihan

Semua dataset dalam folder `content/datasets/` merupakan data sintetis yang dibuat untuk pembelajaran. Dataset tidak boleh dikutip sebagai hasil empiris atau digunakan sebagai pengganti data penelitian.

| Berkas | Bidang | Baris | Fokus latihan utama |
|---|---|---:|---|
| `nilai-siswa.csv` | Pendidikan | 40 | Profil data, missing value, duplikasi, pencilan, korelasi |
| `pendidikan-literasi.csv` | Pendidikan | 42 | Data berpasangan pretest–posttest |
| `kesehatan-mahasiswa.csv` | Kesehatan | 60 | Korelasi tidur, aktivitas fisik, kelelahan, dan stres |
| `umkm-digital.csv` | Ekonomi & Bisnis | 60 | Regresi linear berganda dengan prediktor numerik |
| `layanan-publik.csv` | Administrasi Publik | 72 | Chi-kuadrat untuk asosiasi kategori dan perbandingan waktu tunggu |
| `psikologi-kesejahteraan.csv` | Psikologi | 64 | Korelasi/regresi menggunakan skor komposit sintetis |
| `teknik-usability.csv` | Teknik & Informatika | 60 | Dua kelompok independen: waktu tugas dan usability |
| `pertanian-pupuk.csv` | Pertanian | 60 | Perbandingan tiga perlakuan independen |
| `komunikasi-literasi-media.csv` | Ilmu Komunikasi | 72 | Asosiasi platform dan perilaku cek fakta |
| `sosial-partisipasi.csv` | Ilmu Sosial | 60 | Korelasi/regresi skor sosial komposit |
| `hukum-literasi.csv` | Ilmu Hukum | 60 | Perbandingan sosialisasi, pemahaman, dan asosiasi kategori |
| `survei-kontak.csv` | Etika & Kualitas Data | 24 | Deteksi kolom identitas dan perlindungan data pribadi; kontak seluruhnya fiktif |

## Menambah dataset baru

1. Simpan CSV UTF-8 dengan baris pertama sebagai header di `content/datasets/`.
2. Gunakan nama kolom yang informatif dan konsisten. Hindari identitas langsung pada dataset yang ditujukan untuk analisis.
3. Tambahkan import `?raw` dan satu entri metadata ke `apps/web/src/features/datalab/sampleDatasets.ts`.
4. Lengkapi bidang, jumlah baris/kolom, pertanyaan penelitian, variabel, analisis latihan, dan catatan metodologis.
5. Pastikan rekomendasi metode memang didukung oleh implementasi StatLab dan cocok dengan skala data/desain yang dijelaskan.
6. Perbarui pengujian atau jalankan `npm test`, `npm run typecheck`, dan `npm run build`.

Dataset yang dipilih dari Pusat Praktik dapat dibuka langsung melalui tautan `/datalab?dataset=[id]`. ID tersebut harus sama dengan properti `name` pada katalog.

## Catatan metodologis

- Uji berpasangan hanya digunakan jika pengamatan berasal dari unit/subjek yang sama atau pasangan yang dibentuk secara eksplisit.
- Skor ordinal satu butir (misalnya kepuasan 1–5) tidak otomatis diperlakukan sebagai data interval.
- Regresi yang tersedia pada runner StatLab menggunakan prediktor numerik; kategori tidak boleh dimasukkan seolah-olah angka kontinu tanpa pengkodean yang direncanakan.
- ANOVA dan uji parametrik memerlukan pemeriksaan desain, asumsi, ukuran sampel, dan konteks. Alternatif nonparametrik juga memiliki asumsi dan batas interpretasi.
- Hubungan/asosiasi dalam data observasional tidak dengan sendirinya menunjukkan sebab-akibat.
- Dataset latihan berukuran kecil tidak menjamin kecukupan power atau keterwakilan populasi.
