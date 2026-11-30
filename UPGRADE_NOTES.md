# Upgrade Peta Jalur Sertifikasi — Ruang Riset

## Arah perubahan

Peta Jalur Sertifikasi ditingkatkan dari tampilan progres belajar menjadi alur kerja penelitian. Pengguna tidak hanya diminta menyelesaikan materi, tetapi dibimbing untuk membuat keputusan metodologis, menghasilkan bukti kerja, memahami kesalahan yang perlu dihindari, dan merangkai keputusan tersebut menjadi draf proposal.

## Perubahan yang diterapkan

### 1. Peta perjalanan penelitian
- Ringkasan tiga fase dan sembilan tahap dengan fokus pada keluaran penelitian.
- Kartu tahap menampilkan pertanyaan pemandu, keputusan inti, hasil tahap, kemajuan, dan estimasi waktu belajar.
- Gerbang mutu setiap fase menampilkan kriteria kesiapan dan keputusan utama yang perlu dicapai.
- Progres dihitung dari status tahapan yang sama dengan sumber data progres aplikasi; kartu tidak lagi membaca state global secara langsung.

### 2. Panduan keputusan pada setiap tahap
Setiap tahap kini memuat:
- pertanyaan penelitian yang menjadi kompas;
- daftar keputusan yang perlu ditetapkan;
- bukti/artefak yang diharapkan;
- kesalahan metodologis yang umum terjadi;
- kriteria untuk menilai kesiapan berpindah ke tahap berikutnya;
- contoh penelitian berkesinambungan untuk menghubungkan seluruh sembilan tahap.

Contoh kasus durasi tidur dan konsentrasi belajar bersifat ilustratif. Teksnya secara eksplisit tidak mengklaim sebagai temuan empiris. Contoh dipakai untuk mengajarkan batas klaim, desain, operasionalisasi, sampling, kualitas data, analisis, interpretasi, dan penulisan.

### 3. Draf proposal diperluas menjadi 17 bagian
1. Latar Belakang
2. Rumusan Masalah
3. Pertanyaan Penelitian
4. Tujuan Penelitian
5. Manfaat Penelitian
6. Tinjauan Pustaka dan Celah Penelitian
7. Landasan Teori dan Kerangka Konseptual
8. Hipotesis
9. Variabel dan Definisi Operasional
10. Desain Penelitian
11. Populasi, Sampel, dan Instrumen
12. Prosedur Pengumpulan dan Pengendalian Mutu Data
13. Etika Penelitian dan Perlindungan Data
14. Rencana Analisis Data
15. Rencana Interpretasi dan Keterbatasan
16. Jadwal Penelitian
17. Daftar Pustaka Awal

Tujuh bagian penguatan proposal dilengkapi editor dengan pertanyaan pemandu, tujuan penulisan, contoh, dan placeholder yang lebih spesifik. Bagian tersebut disimpan sebagai blok tersendiri dengan awalan `proposal-field:` di artefak `draft`.

### 4. Penanganan hipotesis yang lebih tepat
- Pilihan refleksi bahwa penelitian bersifat deskriptif/eksploratif dan tidak memerlukan hipotesis statistik akan diterjemahkan menjadi status `tidak_diperlukan`.
- Bagian hipotesis tidak dipaksa terisi hanya demi menaikkan persentase kelengkapan.
- Catatan proposal menjelaskan alasan hipotesis tidak diwajibkan.

### 5. Makna progres proposal diperjelas
- Indikator menggunakan istilah **kelengkapan bahan proposal**, bukan nilai mutu ilmiah.
- Status “lengkap” berarti ambang awal isi terpenuhi; bukan bukti validitas atau persetujuan proposal.
- Pencapaian gamifikasi diganti menjadi “Draf Proposal Terhimpun” agar tidak menyatakan proposal sudah ilmiah/final hanya dari kelengkapan isian.
- Pengguna tetap diarahkan ke pemeriksaan hubungan antarbagian untuk meninjau masalah, pertanyaan, tujuan, variabel, dan metode.

## Kompatibilitas dan penyimpanan
- Tidak ada perubahan skema database atau tipe artefak utama.
- Artefak pembelajaran yang sudah ada tetap digunakan sebagai sumber proposal.
- Saat menyimpan bagian penguatan, blok `draft` lain yang telah ada dipertahankan; hanya blok dengan awalan `proposal-field:` yang diganti oleh isian editor terbaru.
- Blok pratinjau otomatis tetap dikecualikan dari isi proposal agar tidak terjadi penggandaan teks.

## Cara menjalankan proyek

Dari folder root proyek:

```bash
npm ci
npm run dev
```

Pemeriksaan yang disarankan sebelum deployment:

```bash
npm test
npm run typecheck
npm run build
```

## Status verifikasi pada sesi upgrade

- JSON `content/stages.json`: berhasil divalidasi; sembilan tahap memiliki seluruh field panduan baru.
- Enam berkas TypeScript/TSX yang diubah atau terkait utama: berhasil melewati pemeriksaan sintaks TypeScript.
- Instalasi dependensi (`npm ci`) tidak dapat diselesaikan karena akses registry npm gagal pada resolusi DNS (`EAI_AGAIN`). Karena itu, test Vitest dan build produksi belum dapat dijalankan pada lingkungan ini. Jalankan tiga perintah pemeriksaan di atas pada mesin pengembangan dengan akses npm registry sebelum deployment.
- Paket ini berisi source code; belum dilakukan deployment ke server/hosting.

## Perbaikan kompatibilitas build dan test (26 November 2026)

Dua perbaikan kecil diterapkan setelah validasi lokal:

1. `JourneyPage.tsx`: tipe `Phase` sekarang diimpor dari `@/lib/types`, tempat tipe tersebut memang dideklarasikan dan diekspor. `StageDef` tetap diimpor dari `@/content/types`.
2. `proposal.ts`: judul bagian ke-15 dikembalikan menjadi `Rencana Interpretasi` agar konsisten dengan kontrak ekspor Markdown dan pengujian yang sudah ada. Panduan bagian tersebut tetap mencakup pelaporan estimasi, interval kepercayaan, nilai-p bila relevan, serta batas interpretasi/kesimpulan.

Status verifikasi pada lingkungan pembuatan arsip: perubahan kode dan pemeriksaan isi arsip selesai. Eksekusi penuh `npm test` dan `npm run build` tidak dapat diulang di lingkungan ini karena instalasi dependensi tidak selesai; jalankan kedua perintah tersebut pada komputer pengembang setelah `npm ci`.

## Penyempurnaan navigasi dan kedalaman materi (26 November 2026)

### 1. Navigasi kontekstual 3 fase / 9 tahap
- Menambahkan `JourneyNavigator` yang konsisten pada halaman tahap, pemutar modul, dan draf proposal. Pada pembaruan 26 November 2026, komponen ini disederhanakan menjadi penanda posisi non-interaktif; navigasi tahap dipusatkan pada halaman Peta Jalur.
- Pengguna melihat status tahap, posisi aktif, dan progres fase tanpa deretan tautan tahap pada setiap halaman materi.
- Pada halaman tahap tersedia satu aksi utama yang mengikuti progres nyata: melanjutkan modul yang belum selesai, menuju refleksi keputusan, berpindah ke tahap berikutnya, atau membuka draf proposal.
- Pada peta utama, tampilan ponsel menggunakan kartu tahap yang mudah disentuh; diagram lebar tetap tersedia untuk layar desktop sehingga tidak perlu menggulir horizontal di ponsel.

### 2. Pendalaman metodologis untuk sembilan tahap
- Menambahkan 27 topik pendalaman (tiga per tahap) yang dapat dibuka ketika pengguna memerlukan uraian lebih dalam.
- Materi mencakup kelayakan dan fokus masalah, ragam celah penelitian, estimand dan batas klaim, desain serta ancaman validitas, populasi/kerangka sampel/ukuran sampel, kualitas instrumen dan etika, dokumentasi data dan mekanisme data hilang, desain survei kompleks, ukuran efek dan ketidakpastian, interpretasi, generalisasi, serta keterlacakan naskah.
- Pendalaman ditampilkan dalam panel yang dapat dilipat agar materi tambahan tidak membuat halaman utama terlalu panjang.

### 3. Hubungan tahap dengan keluaran proposal
- Setiap kartu tahap pada ringkasan peta sekarang menjelaskan kontribusi tahap terhadap bagian draf proposal.
- Draf proposal memiliki navigasi bagian yang dikelompokkan ke empat rumpun: arah/masalah penelitian, dasar ilmiah, rancangan/pelaksanaan, serta analisis/pertanggungjawaban.
- Navigator jalur penelitian juga tersedia dari halaman proposal agar pengguna dapat kembali ke tahap yang perlu diperbaiki.

### 4. Kompatibilitas data
- Perubahan hanya menambah field opsional `advancedGuidance` pada definisi tahap dan data `stages.json`.
- Tidak ada perubahan skema penyimpanan, kunci artefak, tipe artefak, atau logika perakitan proposal yang sudah ada.
- Data progres lama tetap digunakan oleh navigator baru.

### 5. Status pemeriksaan
- Seluruh berkas TS/TSX yang diubah lolos pemeriksaan sintaks menggunakan TypeScript transpile API.
- `content/stages.json` berhasil diparse; sembilan tahap masing-masing memiliki tiga topik pendalaman.
- Pemeriksaan penuh `npm test`, `npm run typecheck`, dan `npm run build` belum dapat dijalankan karena instalasi dependensi `npm ci` tidak selesai pada lingkungan ini (proses instalasi terhenti/timeout dan paket Vite/Vitest belum tersedia). Jalankan kembali ketiga perintah pada mesin pengembangan dengan akses registry npm sebelum deployment.

## Penyederhanaan navigasi dan pendamping pengisian (26 November 2026)

### 1. Penanda posisi belajar dibuat non-interaktif
- `JourneyNavigator` kini menjadi indikator konteks, bukan menu navigasi kedua.
- Komponen menampilkan tahap aktif, nama fase, posisi tahap ke berapa dari sembilan, jumlah tahap selesai, dan status ringkas sembilan tahap.
- Seluruh penanda berupa elemen informatif non-klik. Pengguna berpindah tahap melalui Peta Jalur Sertifikasi atau aksi utama halaman, sehingga tidak ada kumpulan tautan tahap yang bersaing dengan alur belajar.
- Diagram `JourneyMap` pada halaman ringkasan utama tetap menjadi tempat untuk meninjau dan memilih tahap.

### 2. Pendamping penulisan untuk mahasiswa pemula
- Menambahkan `WritingAssist` pada aktivitas artefak/refleksi dalam pemutar modul.
- Panel bantuan dapat dibuka-tutup agar halaman tetap ringkas. Untuk isian baru yang masih kosong, panel bantuan terbuka secara awal; untuk draf yang sudah ada, panel dimulai dalam keadaan tertutup.
- Untuk rumusan masalah (Tahap 2), tersedia contoh ilustratif lintas bidang: pendidikan, kesehatan, ekonomi/manajemen, teknik/informatika, sosial/komunikasi, administrasi publik/hukum, serta pertanian/lingkungan.
- Aktivitas pertanyaan dan tujuan, desain, variabel, instrumen, hasil, serta naskah juga memiliki contoh/kerangka yang sesuai dengan tujuan masing-masing.
- Pengguna dapat menambahkan contoh ke kolom sebagai draf awal, kemudian mengubahnya. Terdapat penjelasan tentang unsur yang harus disesuaikan dan pengingat agar contoh tidak disalin mentah.
- Contoh metodologis sengaja membatasi klaim: hubungan tidak disamakan dengan sebab-akibat; butir Likert tidak otomatis diperlakukan sebagai interval; hipotesis tidak dipaksakan pada penelitian deskriptif; dan contoh hasil tidak memberikan angka signifikansi atau temuan fiktif.

### 3. Kompatibilitas dan penyimpanan
- Tidak ada perubahan skema database, tipe artefak, atau kunci progres.
- Isian contoh tetap menggunakan alur penyimpanan artefak dan penyelesaian aktivitas yang sudah ada.
- Jika pengguna sudah memiliki teks, memilih contoh akan menambahkan contoh setelah teks yang ada, bukan menghapus draf sebelumnya.
- Editor proposal yang sudah memiliki pertanyaan pemandu dan contoh spesifik tetap dipertahankan.

### 4. Pemeriksaan
- Perubahan visual ditujukan untuk mengurangi kepadatan navigasi di halaman modul, tahap, dan proposal.
- Jalankan `npm ci`, `npm test`, `npm run typecheck`, dan `npm run build` dari root proyek pada komputer pengembangan untuk verifikasi penuh sebelum deployment.


### Status verifikasi perubahan 26 November 2026

- Pemeriksaan sintaks TSX melalui TypeScript `transpileModule` berhasil untuk `JourneyNavigator.tsx`, `WritingAssist.tsx`, dan `LessonPlayer.tsx`.
- Instalasi dependensi dengan `npm ci` tidak selesai dalam batas waktu lingkungan ini. Karena paket Vite dan tipe `vite/client` belum tersedia, pemeriksaan penuh `npm run typecheck`, `npm test`, dan `npm run build` belum dapat diselesaikan.
- Sebelum aplikasi digunakan di komputer server, jalankan `npm ci`, `npm test`, `npm run typecheck`, dan `npm run build` dari folder root proyek.

## Penambahan menu Video Pembelajaran dan Modul Pembelajaran (26 November 2026)

### 1. Navigasi dan titik masuk
- Menambahkan menu **Video Pembelajaran** dan **Modul Pembelajaran** di kelompok **PENGUATAN KONSEP** pada sidebar desktop dan menu navigasi seluler.
- Menambahkan kedua pintasan pada area Penguatan Konsep di Beranda, berdampingan dengan Simulasi Statistik.
- Menambahkan route `/video-pembelajaran` dan `/modul-pembelajaran` dengan lazy loading. Route modul yang sudah ada (`/modul/:moduleId`) tidak diubah.

### 2. Video Pembelajaran
- Halaman menampilkan video YouTube melalui pemutar embed, tautan untuk membuka video di YouTube, daftar video, pencarian, dan filter kategori.
- Tiga tautan uji coba disertakan: jenis penelitian (kualitatif/kuantitatif/mixed methods), teknik pengumpulan data dan instrumen, serta metode penelitian data kualitatif.
- Konten video dikelola melalui array `LEARNING_VIDEOS` di `apps/web/src/features/resources/resourceData.ts`.

### 3. Modul Pembelajaran
- Halaman pustaka menyediakan pencarian, filter topik, pratinjau PDF di tab baru, metadata ringkas, dan tombol unduh.
- Satu berkas PDF contoh lima halaman, `01-pengantar-metode-penelitian.pdf`, disertakan untuk menguji alur pratinjau dan unduh.
- Konten PDF dikelola melalui array `LEARNING_MODULES` pada file konfigurasi konten yang sama. Instruksi menambah video dan PDF tersedia di `RESOURCE_CONTENT_GUIDE.md`.

### 4. Batasan implementasi
- Halaman membaca daftar konten statis dari source code dan berkas di folder `public`; fitur unggah/admin dan sinkronisasi backend belum dibuat karena aplikasi yang diberikan belum menyediakan alur manajemen konten tersebut.
- Pengelola tetap mengunggah video ke channel YouTube secara terpisah, kemudian memasukkan ID video ke konfigurasi aplikasi.

### 5. Pemeriksaan perubahan
- Seluruh berkas TS/TSX yang diubah lolos pemeriksaan sintaks melalui TypeScript `transpileModule`.
- PDF contoh berhasil dibuat dan dirender menjadi lima halaman untuk inspeksi visual.
- `npm ci` tidak dapat diselesaikan karena permintaan ke registry npm gagal dengan `EAI_AGAIN` pada lingkungan ini. Oleh sebab itu `npm test`, `npm run typecheck`, dan `npm run build` belum dapat dijalankan pada sesi ini. Lakukan verifikasi penuh pada komputer pengembangan dengan akses registry npm sebelum deployment.

## Penyempurnaan Pusat Praktik Penelitian dan dataset latihan (26 November 2026)

### 1. Alur menu diperjelas
- Menu pusat diubah menjadi **Pusat Praktik Penelitian**.
- Empat langkah utama diberi penjelasan terstruktur: kapan digunakan, pekerjaan yang dilakukan, hasil yang diharapkan, dan langkah berikutnya.
- Nama menu kedua diselaraskan menjadi **Cek Konsistensi Rancangan** pada navigasi, halaman Ruang Kerja, dan pintasan dari Simulasi Penelitian.
- Pusat Praktik membedakan fungsi Peta Jalur Sertifikasi, Navigator Metode, Simulasi Statistik, Laboratorium Data, Ruang Kerja, dan Proposal agar pengguna tidak menganggap semuanya alat yang sama.

### 2. Contoh kasus lintas jurusan
- Ditambahkan galeri kasus Pendidikan, Kesehatan, Ekonomi & Bisnis, Administrasi Publik, Psikologi, Teknik & Informatika, Pertanian, Ilmu Komunikasi, Ilmu Sosial, dan Ilmu Hukum.
- Setiap kasus memiliki pertanyaan penelitian, variabel utama, metode yang dapat dipelajari, serta catatan metodologis.
- Tombol pada tiap kasus membuka Laboratorium Data dan memuat dataset yang sesuai melalui parameter `?dataset=`.

### 3. Dataset latihan
- Katalog Laboratorium Data bertambah menjadi 12 dataset (termasuk dua dataset lama) dan memiliki filter bidang.
- Pengguna dapat langsung memuat atau mengunduh setiap contoh dalam format CSV.
- Dataset tambahan mencakup pretest–posttest berpasangan, tidur/aktivitas dan kelelahan, UMKM digital, layanan publik, item skala psikologi, usability dua antarmuka, perlakuan pupuk, literasi media, partisipasi sosial, dan literasi hukum.
- Seluruh dataset baru dibuat secara sintetis untuk latihan; bukan data survei atau temuan empiris.
- Dataset psikologi menyertakan item per konstruk serta skor komposit agar pengguna dapat berlatih reliabilitas instrumen secara lebih tepat.

### 4. Dokumentasi dan pengujian
- Panduan fungsi menu dan cara menambah dataset tersedia pada `PANDUAN_PRAKTIK_PENELITIAN.md`.
- Ditambahkan pengujian katalog untuk keunikan ID, jumlah baris/kolom, kelengkapan metadata, dan daftar bidang.
- Pemeriksaan sintaks TS/TSX untuk seluruh file yang disentuh berhasil.
- Seluruh 12 file CSV diperiksa secara terprogram; jumlah baris/kolom sesuai katalog dan seluruh berkas dapat dibaca sebagai CSV.
- `npm run typecheck`, `npm test`, dan `npm run build` belum dapat dijalankan penuh di lingkungan pembuatan arsip karena dependensi proyek (`node_modules`, termasuk `vite/client` dan `vite-plugin-pwa/client`) tidak tersedia. Jalankan perintah tersebut setelah `npm ci` pada komputer pengembangan sebelum deployment.

## Penyesuaian deteksi data pribadi pada dataset latihan (26 November 2026)

- Seluruh dataset bawaan pada katalog dinyatakan sebagai data sintetis untuk pembelajaran. Temuan heuristik PII pada dataset contoh tidak lagi ditampilkan sebagai peringatan/error dan tidak meminta pengguna menghapus kolom latihan.
- Bila dataset contoh memang memuat kolom yang menyerupai identitas (misalnya pada dataset latihan deteksi data pribadi), halaman Profil menampilkan informasi netral bahwa data tersebut sintetis dan pengguna boleh melanjutkan.
- Deteksi PII untuk CSV yang diunggah pengguna tetap aktif. Peringatan tampil di tahap Profil dan StatLab bila kolom yang berpotensi mengidentifikasi responden terdeteksi.
- Notifikasi toast PII juga hanya muncul untuk berkas unggahan, bukan dataset contoh.
- Aturan tampilan dipisahkan ke `getPiiNoticeMode` dan ditambahkan pengujian untuk memastikan dataset contoh tidak mendapat peringatan sedangkan unggahan pengguna tetap mendapat peringatan.
- Tidak ada perubahan skema penyimpanan, format dataset, atau rumus analisis.
- Pemeriksaan sintaks TypeScript/TSX dilakukan setelah perubahan. Pemeriksaan Vitest/build penuh tetap perlu dijalankan pada mesin pengembangan setelah dependensi terpasang (`npm ci`).
