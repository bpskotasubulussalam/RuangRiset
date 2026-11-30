# Patch: Perbaikan `npm run dev` pada Windows

## Gejala

Pada Windows dengan instalasi Node.js di direktori yang mengandung spasi (umumnya `C:\Program Files\nodejs`), perintah `npm run dev` dapat berhenti dengan pesan:

```text
'C:\Program' is not recognized as an internal or external command
```

Script pengembang sebelumnya menjalankan `spawn()` dengan `shell: true`. Ketika `process.execPath` menunjuk ke `C:\Program Files\...\node.exe`, shell Windows dapat memecah path tersebut pada spasi. Penggunaan `shell: true` juga memunculkan peringatan deprekasi Node terkait `child_process`.

## Perbaikan

- Menjalankan API server dan Vite secara langsung melalui `process.execPath`.
- Menggunakan path file entry sebagai argumen terpisah, bukan sebagai bagian dari string perintah shell.
- Menetapkan `shell: false` secara eksplisit.
- Menentukan direktori kerja API dan Vite secara absolut berdasarkan lokasi `scripts/dev.mjs`, sehingga tidak bergantung pada direktori terminal.
- Memastikan Vite tersedia dan memberikan instruksi `npm ci` yang jelas bila dependensi belum terpasang.
- Menangani kegagalan spawn dan menghentikan proses pendamping ketika salah satu proses berhenti.

## Cara menjalankan

Dari folder utama proyek:

```bash
npm ci
npm run dev
```

API server tetap berjalan pada konfigurasi host/port proyek (default `http://127.0.0.1:8787`) dan Vite menggunakan konfigurasi aplikasi web (default `http://localhost:5173`).
