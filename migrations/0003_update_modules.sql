-- Migration 0003: isi judul, topik, dan deskripsi modul

UPDATE modules SET title = 'Mengenal Penelitian Ilmiah: Memahami Cara Kerja Penelitian dari Awal hingga Akhir', topic = 'Dasar Penelitian', description = 'Memahami cara kerja penelitian ilmiah dari awal hingga akhir.' WHERE id = 'tahap-1-mengenal-penelitian-ilmiah-memahami-cara-kerja-penel';

UPDATE modules SET title = 'Menemukan Masalah Penelitian: Dari Fenomena Menjadi Topik Skripsi', topic = 'Dasar Penelitian', description = 'Mengubah fenomena yang diamati menjadi masalah penelitian dan topik skripsi.' WHERE id = 'tahap-1-menemukan-masalah-penelitian-dari-fenomena-menjadi-t';

UPDATE modules SET title = 'Literature Review', topic = 'Dasar Penelitian', description = 'Panduan melakukan tinjauan pustaka untuk penelitian.' WHERE id = 'modul-1-literature-review-2';

UPDATE modules SET title = 'Kerangka Berpikir dan Hipotesis Penelitian', topic = 'Desain Penelitian', description = 'Menyusun kerangka berpikir dan merumuskan hipotesis penelitian.' WHERE id = 'modul-2-kerangka-berpikir-hipotesis-penelitian';

UPDATE modules SET title = 'Desain Penelitian dan Sampling', topic = 'Desain Penelitian', description = 'Memilih desain penelitian dan teknik pengambilan sampel.' WHERE id = 'modul-2-desain-penelitian-dan-sampling';

UPDATE modules SET title = 'Variabel dan Pengukuran', topic = 'Instrumen dan Pengukuran', description = 'Mengenal variabel penelitian dan cara mengukurnya.' WHERE id = 'modul-1-variabel-dan-pengukuran';

UPDATE modules SET title = 'Menyusun Instrumen Penelitian: Kuesioner, Wawancara, dan Observasi', topic = 'Instrumen dan Pengukuran', description = 'Menyusun instrumen penelitian berupa kuesioner, wawancara, dan observasi.' WHERE id = 'menyusun-instrumen-penelitian-kuesioner-wawancara-dan-observ';

UPDATE modules SET title = 'Validitas dan Reliabilitas: Memastikan Kualitas Alat Ukur Penelitian', topic = 'Instrumen dan Pengukuran', description = 'Memastikan kualitas alat ukur penelitian melalui uji validitas dan reliabilitas.' WHERE id = 'validitas-dan-reliabilitas-memastikan-kualitas-alat-ukur-pen';

UPDATE modules SET title = 'Mengenal Data dan Data Cleaning: Menyiapkan Data Sebelum Analisis', topic = 'Analisis Data', description = 'Mengenal jenis data dan membersihkannya sebelum dianalisis.' WHERE id = '10-modul-mengenal-data-dan-data-cleaning-menyiapkan-data-seb';

UPDATE modules SET title = 'Statistik Deskriptif: Membaca dan Memahami Karakteristik Data', topic = 'Analisis Data', description = 'Membaca dan memahami karakteristik data dengan statistik deskriptif.' WHERE id = '11-modul-statistik-deskriptif-membaca-dan-memahami-karakteri';

UPDATE modules SET title = 'Analisis Hubungan dan Perbedaan', topic = 'Analisis Data', description = 'Menganalisis hubungan antarvariabel dan perbedaan antarkelompok.' WHERE id = '14-modul-analisis-hubungan-dan-perbedaan';

UPDATE modules SET title = 'Analisis Regresi', topic = 'Analisis Data', description = 'Pengantar analisis regresi untuk penelitian.' WHERE id = '15-modul-analisis-regresi';