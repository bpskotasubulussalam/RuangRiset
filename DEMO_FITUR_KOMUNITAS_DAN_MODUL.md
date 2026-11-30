# Catatan Demo — Komunitas dan Modul Pembelajaran

## 1. Menu Komunitas

- Alamat halaman: `/komunitas`
- Menyediakan diskusi contoh, pencarian, filter kategori, pengurutan, jumlah dukungan, dan jumlah tanggapan.
- Pengguna dapat membuat pertanyaan, membuka detail diskusi, memberikan dukungan, menambahkan tanggapan, serta menandai pertanyaan miliknya sebagai terjawab.
- Nama penanya mengikuti nama profil aplikasi. Jika nama profil belum tersedia, aplikasi menggunakan label `Peserta Demo`.
- Data awal merupakan data dummy untuk presentasi prototipe.

### Batasan penyimpanan pada versi demo

**Catatan historis versi awal:** sebelum backend komunitas tersedia, pertanyaan dan tanggapan pernah disimpan di `localStorage` browser dengan key `pojok-statistik:community:v1`. Implementasi saat ini menggunakan API/backend komunitas; key lama tersebut tidak lagi dirujuk oleh kode aktif dan data `localStorage` lama tidak otomatis dimigrasikan ke server. Jika data komunitas versi awal masih diperlukan, lakukan ekspor/penyelamatan manual dari browser lama sebelum menghapus data situs.

## 2. Modul Pembelajaran

Halaman pustaka modul diperbarui dengan ringkasan koleksi, materi pilihan, sampul PDF visual, ringkasan kompetensi, filter kategori, pratinjau PDF, dan unduh berkas.

Empat berkas PDF contoh berada di `apps/web/public/modul-pembelajaran/`:

1. `01-pengantar-metode-penelitian.pdf`
2. `02-rumusan-masalah-tujuan-hipotesis.pdf`
3. `03-teknik-sampling-populasi-sampel.pdf`
4. `04-analisis-statistik-deskriptif.pdf`

Masing-masing PDF berisi lima halaman. Materi diberi penanda simulasi/demo dan bukan pedoman resmi. Untuk mengganti materi, ganti berkas PDF pada folder tersebut lalu sesuaikan metadata dan path pada `apps/web/src/features/resources/resourceData.ts`.

## 3. Cara mencoba saat presentasi

1. Buka **Komunitas** dari menu navigasi.
2. Buka salah satu diskusi contoh, lihat tanggapan, lalu coba tombol dukungan.
3. Buat pertanyaan baru dan tambahkan tanggapan pada diskusi tersebut.
4. Muat ulang halaman untuk memperlihatkan bahwa data demo tetap tersimpan di browser yang sama.
5. Buka **Modul Pembelajaran**, pilih kategori, buka PDF, lalu coba unduh salah satu materi.

## 4. Menjalankan aplikasi

Dari direktori proyek:

```bash
npm install
npm run dev
```
