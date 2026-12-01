# Audit Konsistensi Statistik dan Penyempurnaan Pusat Praktik

**Aplikasi:** Ruang Riset  
**Cakupan:** Pusat Praktik dan kurikulum Tahap 01–05  
**Tanggal audit:** 1 Desember 2026

## 1. Ringkasan eksekutif

Audit dilakukan pada struktur navigasi Pusat Praktik, pemetaan tahap dan modul, materi pembelajaran, kuis, simulasi Teorema Limit Pusat (CLT), serta panel terkait di StatLab.

Temuan terpenting bukan sekadar masalah tampilan. Sebagian materi utama sudah menyampaikan konsep dengan hati-hati, tetapi beberapa kuis dan alat bantu masih menyederhanakan konsep secara berlebihan. Ketidakkonsistenan itu berisiko membuat mahasiswa mengingat aturan praktis sebagai hukum statistik, misalnya menganggap `n = 30` sebagai syarat mutlak CLT, memakai Slovin sebagai rumus universal ukuran sampel, atau menganggap Cronbach's alpha di atas 0,70 otomatis membuktikan instrumen valid.

Perbaikan dilakukan pada materi dan kuis agar satu konsep diajarkan dengan makna yang sama, kemudian panel StatLab dan Pusat Praktik diselaraskan dengan batas kemampuan alat yang benar-benar tersedia.

## 2. Pemetaan ruang lingkup

Pusat Praktik memiliki **empat pintasan pekerjaan** yang dapat dipilih sesuai posisi proyek. Sementara itu, kurikulum pembelajaran memiliki **sembilan tahap**. Keduanya merupakan struktur berbeda dan tidak boleh diberi label seolah-olah sama.

| Tahap kurikulum | Modul yang terhubung | Fokus pemeriksaan |
|---|---|---|
| 01 — Kesiapan Meneliti | m1 | Berpikir ilmiah, bukti, integritas, dan batas generalisasi |
| 02 — Identifikasi Topik | m2 | Topik, konteks, celah penelitian, kelayakan, dan rumusan masalah |
| 03 — Pertanyaan & Tujuan | m3 | Keselarasan pertanyaan–tujuan–hipotesis–variabel–metode |
| 04 — Merancang Metode | m4 dan m5 | Desain observasional/eksperimental, variabel, perancu, skala pengukuran |
| 05 — Mengumpulkan Data | m6 dan m7 | Populasi-sampel, CLT, ukuran sampel, instrumen, reliabilitas, dan etika |

Tahap 01–05 karena itu mencakup **tujuh modul**, bukan hanya lima modul.

## 3. Temuan dan tindakan per tahap

### Tahap 01 — Kesiapan Meneliti (m1)

**Penilaian:** Fondasi konsep sudah konsisten. Materi membedakan opini dari klaim berbasis bukti, meminta proses penelitian dapat ditelusuri, dan mengingatkan bahwa kesimpulan tidak boleh digeneralisasi melampaui populasi, waktu, serta cara pengukuran yang mendukungnya.

**Tindakan:** Tidak dilakukan perubahan substansi besar pada m1 karena audit tidak menemukan konflik statistik inti yang memerlukan koreksi. Fondasi ini dipertahankan sebagai pengantar menuju tahap berikutnya.

### Tahap 02 — Identifikasi Topik (m2)

**Penilaian:** Alur dari fenomena ke kelompok, konteks, celah penelitian, dan rumusan masalah sudah dapat diikuti oleh pemula. Contoh perlu tetap menghindari janji anonimitas yang tidak bisa dipastikan pada formulir atau platform digital.

**Tindakan:** Kuis fase A disempurnakan agar mahasiswa membedakan anonimitas dari kerahasiaan dan tidak menjanjikan anonimitas ketika metadata pengenal mungkin terekam. Contoh latihan juga dibuat lebih terukur dengan menentukan kelompok, konteks, variabel promosi media sosial, dan pendapatan bulanan secara eksplisit.

### Tahap 03 — Pertanyaan, Tujuan, dan Hipotesis (m3)

**Temuan awal:** Rumusan hipotesis perlu membedakan koefisien korelasi sampel dari parameter korelasi populasi. Selain itu, hipotesis tidak perlu dipaksakan pada setiap penelitian deskriptif atau eksploratori.

**Tindakan:**
- Hipotesis statistik korelasi kini merujuk pada parameter populasi `ρ`, misalnya `H0: ρ = 0` dan `H1: ρ ≠ 0` untuk uji dua arah.
- Hipotesis satu arah hanya dicontohkan bila arah telah ditetapkan sebelum melihat hasil dan memiliki dasar teori yang layak.
- Materi membedakan hipotesis penelitian yang substantif dari H0/H1 statistik.
- Pearson dijelaskan untuk hubungan linear pada variabel numerik, dengan pemeriksaan pasangan independen, pola linear, dan pencilan berpengaruh. Spearman ditempatkan sebagai alternatif untuk hubungan monoton berbasis peringkat bila sesuai dengan tujuan.
- Normalitas tidak disebut sebagai syarat untuk sekadar menghitung koefisien `r`; asumsi inferensi p-value atau interval kepercayaan tetap perlu dinilai.
- Tugas akhir modul tidak lagi mewajibkan hipotesis bagi pertanyaan deskriptif/eksploratori yang tidak menguji dugaan komparatif atau asosiatif.

### Tahap 04 — Merancang Metode (m4 dan m5)

**Temuan awal:** Eksperimen sempat berisiko dipahami sebagai desain yang selalu memerlukan randomisasi. Istilah X/Y juga dapat dibaca sebagai hubungan sebab-akibat walaupun penelitian bersifat observasional. Pemilihan metode berdasarkan skala pengukuran saja pun terlalu sederhana.

**Tindakan:**
- Eksperimen dibedakan dari studi observasional berdasarkan adanya intervensi/perlakuan yang ditetapkan peneliti. Random assignment membedakan eksperimen acak dari rancangan intervensi tanpa randomisasi penuh seperti kuasi-eksperimen.
- Random sampling (memilih unit dari populasi/kerangka) dibedakan dari random assignment (mengalokasikan peserta ke kelompok). Randomisasi menyeimbangkan faktor secara ekspektasi dalam pengulangan; tidak menjamin semua karakteristik identik pada satu sampel tertentu.
- Materi X/Y diperjelas sebagai prediktor dan outcome, bukan bukti kausal. Perancu dibedakan dari variabel penyesuaian; pengendalian mediator atau collider yang keliru dapat menimbulkan bias.
- Empat skala NOIR tetap diajarkan, dengan penekanan bahwa kode angka kategori tetap nominal. Satu butir Likert umumnya ordinal; skor komposit perlu alasan konseptual dan pengukuran.
- Mann–Whitney tidak lagi disajikan sebagai uji median secara otomatis. ANOVA/Kruskal–Wallis dijelaskan sesuai estimand dan struktur data, dengan catatan kebutuhan uji lanjut dan pengendalian multipel.
- Kuis direvisi agar menguji konsep observasional, variabel hasil, skala Likert, dan interpretasi chi-kuadrat/Fisher secara lebih tepat.

### Tahap 05 — Mengumpulkan Data (m6 dan m7)

**A. Populasi, sampling, CLT, dan ukuran sampel (m6)**

**Temuan awal:** Kuis lama mengarah pada anggapan bahwa CLT selalu berlaku setelah `n = 30`, serta mengajarkan Slovin seolah-olah dapat menjawab seluruh kebutuhan ukuran sampel.

**Tindakan:**
- Materi menegaskan bahwa CLT membahas **distribusi sampling rata-rata**, bukan mengubah data mentah atau populasi menjadi normal.
- Kondisi dasar yang diajarkan adalah pengamatan independen dari proses/distribusi yang sama dengan varians hingga. Tidak ada ambang `n = 30` yang berlaku universal; kecepatan pendekatan dipengaruhi bentuk distribusi, ekor, pencilan, dan ketergantungan.
- Hubungan galat baku rata-rata `σ/√n` dijelaskan, sekaligus batas bahwa CLT tidak memperbaiki bias seleksi, kerangka sampel buruk, atau kesalahan pengukuran.
- Sampling probabilitas dibedakan dari nonprobabilitas; strata dibedakan dari klaster; konsekuensi bobot, efek desain, serta standard error pada desain kompleks dijelaskan.
- Perencanaan ukuran sampel dimulai dari tujuan estimasi atau pengujian hipotesis. Cochran digunakan sebagai perhitungan awal untuk estimasi satu proporsi; koreksi populasi terbatas dijelaskan untuk acak sederhana tanpa pengembalian. Uji hipotesis diarahkan ke power analysis, bukan angka Slovin.
- Contoh `N = 400`, kepercayaan 95%, galat ±5 poin persentase, dan `p = 0,5` menghasilkan `n0 ≈ 384,16`, kemudian setelah koreksi populasi terbatas `n ≈ 196,21`, dibulatkan ke atas menjadi **197 respons lengkap**. Angka tersebut dibatasi pada asumsi contoh dan bukan angka baku semua penelitian.
- Kuis CLT, sampling acak sederhana, dan latihan numerik disesuaikan dengan penjelasan materi. Latihan yang sebelumnya bergantung pada Slovin diganti dengan contoh Cochran dan koreksi populasi terbatas.
- Simulasi CLT diperjelas agar peserta melihat perbedaan data individu dan distribusi rata-rata sampel, serta tidak mencari angka `n` universal.

**B. Instrumen, reliabilitas, dan etika (m7)**

**Temuan awal:** Ambang `alpha ≥ 0,70` berpotensi dianggap sebagai aturan lulus dan bukti validitas. Kuis juga perlu membedakan konsistensi internal, validitas, struktur dimensi, dan etika data.

**Tindakan:**
- Validitas dijelaskan sebagai bukti yang mendukung interpretasi dan penggunaan skor dalam konteks tertentu, bukan satu angka korelasi.
- Cronbach's alpha diposisikan sebagai informasi konsistensi internal untuk butir yang memang dimaksudkan mengukur satu konstruk/subskala. Angka 0,70 atau 0,80 bukan ambang lulus universal dan alpha bukan bukti validitas atau unidimensionalitas.
- Materi memuat reverse coding, korelasi butir-total terkoreksi, kemungkinan redundansi butir, dan larangan menghapus butir hanya demi menaikkan alpha.
- Alpha konvensional pada butir ordinal dengan sedikit kategori perlu ditafsirkan hati-hati. Koefisien ordinal berbasis korelasi polikorik atau omega dapat dipertimbangkan bila model dan asumsi mendukung, tetapi tidak diklaim tersedia dalam StatLab.
- Kuis direvisi agar interpretasi alpha 0,82 tetap kontekstual, hak mengundurkan diri memperhatikan protokol dan data yang sudah dikumpulkan, serta anonimisasi dibedakan dari pseudonimisasi.

## 4. Penyempurnaan antarmuka dan alat

### Pusat Praktik

- Menambahkan kartu tautan langsung ke **Tahap 01–05** berdasarkan data kurikulum aplikasi.
- Menyediakan tautan ke seluruh sembilan tahap.
- Menyatakan secara eksplisit bahwa lima kartu adalah jalur belajar, sedangkan empat pilihan di bawahnya adalah pintasan pekerjaan.
- Mempertahankan empat pintasan pekerjaan yang memang sudah ada—tidak membuat tahap kelima palsu.
- Memperjelas label dan nama aksesibilitas pada pemilih alur praktik.

### StatLab — panel instrumen

- Nama panel diubah menjadi **Konsistensi internal & pemeriksaan butir** agar tidak menyiratkan validitas penuh.
- Menjelaskan bahwa panel menghitung raw-score Cronbach's alpha dan corrected item-total correlation, bukan analisis faktor, ordinal alpha, atau omega.
- Kolom ID numerik yang dikenali dari namanya disembunyikan otomatis. Kode kategori numerik dan variabel angka lain tetap harus ditinjau manual karena bentuk angka saja tidak membuktikan bahwa variabel merupakan butir skala.
- Penghitungan memakai baris responden lengkap yang sama untuk semua butir agar pasangan antarbutir tidak bergeser.
- Batas minimum teknis tiga pasangan hanya dipakai karena panel juga menjalankan korelasi butir-total; pesan UI menegaskan bahwa jumlah sekecil itu bukan bukti reliabilitas dan tidak ada ambang kecukupan sampel universal.
- Status butir diubah dari bahasa yang terdengar seperti keputusan valid/tidak valid menjadi **screening korelasi positif signifikan** atau **belum terdukung/perlu ditinjau**. Pengguna tetap diingatkan bahwa keputusan instrumen perlu bukti isi, proses respons, dan struktur konstruk.

### StatLab — perencana ukuran sampel

- Slovin/Yamane tetap dipertahankan sebagai pendekatan sederhana yang terbatas, bukan dihapus diam-diam atau dipromosikan sebagai rumus universal.
- Panel memberi penjelasan eksplisit bahwa rumus tersebut tidak memasukkan secara langsung kepercayaan, variasi/proporsi, besar efek, power, klaster, atau nonrespons.
- Cochran dibatasi sebagai estimasi satu proporsi; koreksi populasi terbatas diberi asumsi acak sederhana tanpa pengembalian.
- Hasil diberi label **perkiraan awal**, bukan ukuran sampel final yang otomatis sah.

## 5. Berkas yang diperbarui

- `apps/web/src/features/practice/PracticeGuidePage.tsx`
- `apps/web/src/styles/index.css`
- `apps/web/src/features/datalab/StatLab.tsx`
- `apps/web/src/features/playground/guides.ts`
- `apps/web/src/content/content.test.ts`
- `packages/sim/src/clt.ts`
- `content/modules/m3.json` sampai `content/modules/m7.json`
- `content/quizzes/A.json` dan `content/quizzes/B.json`

Modul m1 dan m2 dipertahankan karena fondasi utamanya sudah selaras; perubahan pada kuis fase A dilakukan untuk memperjelas pengukuran dan perlindungan identitas.

## 6. Validasi yang dilakukan

| Pemeriksaan | Hasil |
|---|---|
| Parsing `stages.json`, modul m1–m7, dan kuis A/B | Lulus |
| Urutan Tahap 01–05 dan pemetaan modul | Lulus: s1–s5; s4 memuat m4/m5; s5 memuat m6/m7 |
| Struktur kuis A/B | Lulus: 13 dan 34 soal; semua MCQ/TF memiliki tepat satu opsi benar; tidak ada field jawaban numerik warisan pada MCQ/TF |
| Contoh Cochran + koreksi populasi terbatas | Lulus: hasil dibulatkan ke atas menjadi 197 |
| Transpilasi sintaks TypeScript untuk berkas TS/TSX yang diubah | Lulus |
| Pemeriksaan tipe TypeScript pada modul simulasi CLT dan perencana sampel yang berdiri sendiri | Lulus |
| Vitest, build Vite, dan typecheck proyek penuh | **Belum dapat dijalankan** |

**Batas validasi:** dependensi proyek tidak tersedia di lingkungan audit. `vitest` tidak ditemukan; pemasangan melalui `npm ci` menggunakan lockfile berhenti karena timeout. Karena itu, hasil ini tidak mengklaim bahwa seluruh test suite, build aplikasi, atau uji browser telah lulus. Pemeriksaan sintaks dan tipe yang berhasil dilakukan bukan pengganti pengujian penuh.

Setelah dependensi berhasil dipasang pada mesin pengembangan, jalankan dari direktori proyek:

```bash
npm ci
npm run typecheck
npm test
npm run build
```

Paket proyek mensyaratkan Node.js `>=22.12.0`.

## 7. Batas kemampuan yang harus tetap diketahui pengguna

- StatLab belum mengakomodasi desain survei kompleks berbobot/berklaster sebagai alur inferensial otomatis.
- Welch ANOVA, prosedur post-hoc, dan regresi dengan prediktor kategorik melalui kontras/dummy belum tersedia sebagai runner otomatis.
- Panel instrumen tidak melakukan CFA/EFA atau analisis faktor lain, tidak menghitung ordinal alpha atau omega, dan tidak membuktikan validitas konstruk.
- Perencana Cochran hanya untuk estimasi satu proporsi dengan asumsi yang dinyatakan. Power analysis untuk uji beda, korelasi, atau regresi tetap membutuhkan perangkat/perhitungan yang sesuai.
- Navigator dan StatLab adalah alat bantu pembelajaran dan komputasi, bukan pengganti penilaian desain, kualitas data, asumsi, etika, dan interpretasi oleh peneliti.

## 8. Kesimpulan

Setelah perbaikan, alur tahap 01–05 memiliki kesinambungan yang lebih kuat: mahasiswa bergerak dari cara berpikir ilmiah, merumuskan masalah, menyelaraskan pertanyaan dan metode, menyusun desain serta variabel, hingga merencanakan sampel dan instrumen.

Prioritas perbaikan yang paling penting adalah menyamakan tingkat kehati-hatian materi, kuis, simulasi, dan alat hitung. Angka praktis sekarang diberi konteks dan asumsi; konsep inferensial tidak digeneralisasi secara berlebihan; dan batas kemampuan StatLab dijelaskan kepada pengguna. Pengujian penuh tetap perlu diselesaikan pada lingkungan yang memiliki dependensi proyek.
