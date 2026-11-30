# Panduan Mengelola Konten Video dan Modul Pembelajaran

Dua menu baru berada pada kelompok **PENGUATAN KONSEP**:

- `/video-pembelajaran` — video YouTube yang dapat diputar langsung di aplikasi.
- `/modul-pembelajaran` — daftar berkas PDF dengan fitur pratinjau dan unduh.

## Menambah atau mengganti video YouTube

1. Buka `apps/web/src/features/resources/resourceData.ts`.
2. Tambahkan objek pada array `LEARNING_VIDEOS`.
3. Isi `id` unik, `title`, `creator`, `category`, `description`, `youtubeId`, dan `tags`.
4. `youtubeId` adalah bagian setelah `v=` pada URL YouTube. Contoh untuk `https://www.youtube.com/watch?v=MNxd8w3Dgk0`, isi `youtubeId` dengan `MNxd8w3Dgk0`.
5. Simpan, build ulang aplikasi, lalu deploy versi terbaru.

Video contoh yang disertakan di versi ini:

- https://www.youtube.com/watch?v=MNxd8w3Dgk0
- https://www.youtube.com/watch?v=sW1SlUSfnS0
- https://www.youtube.com/watch?v=-suudNQ9X34

Aplikasi menampilkan video yang sudah tersedia di YouTube; proses mengunggah video ke channel YouTube tetap dilakukan melalui akun/channel YouTube pengelola. Setelah video terunggah, tambahkan ID videonya pada daftar `LEARNING_VIDEOS`.

## Menambah modul PDF

1. Letakkan file PDF di `apps/web/public/modul-pembelajaran/`.
2. Buka `apps/web/src/features/resources/resourceData.ts`.
3. Tambahkan objek ke array `LEARNING_MODULES` dengan metadata: `id`, `title`, `description`, `topic`, `file`, `fileSize`, `pages`, dan `level`.
4. Isi `file` dengan path publik, misalnya `/modul-pembelajaran/02-desain-penelitian.pdf`.
5. Jika diperlukan, tambahkan `badge` seperti `Materi baru` atau `Lembar kerja`.
6. Build ulang dan deploy aplikasi.

Contoh metadata:

```ts
{
  id: 'desain-penelitian',
  title: 'Desain Penelitian',
  description: 'Ringkasan materi tentang pemilihan desain penelitian.',
  topic: 'Desain Penelitian',
  file: '/modul-pembelajaran/02-desain-penelitian.pdf',
  fileSize: '420 KB',
  pages: 18,
  level: 'Menengah',
}
```

## Catatan teknis

- Konten video dan PDF saat ini bersifat statis dalam source code, mengikuti arsitektur aplikasi yang sudah ada. Belum ada panel admin atau backend unggah konten.
- File dalam `public/` akan ikut disertakan saat build dan dapat diakses melalui path publiknya.
- Video YouTube memerlukan koneksi internet dan dapat tidak bisa diputar apabila pemilik video membatasi embedding.
- PDF contoh `01-pengantar-metode-penelitian.pdf` disertakan untuk demonstrasi. Ganti atau lengkapi dengan bahan resmi yang telah ditinjau oleh pengelola pembelajaran.
