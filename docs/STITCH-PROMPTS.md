# Prompt Google Stitch: Dashboard Gudang AgroSawit

Cara pakai:
1. Buat proyek baru di Stitch, mode **Web**.
2. Tempel **Prompt 0** lebih dulu untuk membuat layar Login sekaligus menetapkan gaya visual.
3. Untuk tiap menu berikutnya, buat layar baru di proyek yang sama lalu tempel promptnya. Setiap prompt sudah memuat ringkasan gaya, jadi tetap konsisten walau dibuat terpisah.
4. Untuk versi HP (Pengelola Gudang), pakai prompt bagian **Versi HP** dengan mode **Mobile**.

Angka di prompt diambil dari data contoh supaya mockup terasa nyata.

---

## Gaya dasar (sudah disisipkan di setiap prompt)

```
GAYA: dashboard agribisnis modern, bersih, editorial. Latar halaman warm stone #E4E5DF, kartu #F6F6F2 dengan border tipis #DADBD4, radius kartu 16px. Sidebar kiri gelap obsidian #0B0C0A lebar 256px, menu aktif berlatar hijau sawit #0F6A2E teks putih. Warna utama hijau sawit #0F6A2E, aksen emas #F5A623 dipakai hemat. Status: hijau #DDEFE2/#0B5424, kuning #FCEFD2/#7A4B00, merah #FBE1DE/#8F1C12, biru info #E3E8F4/#253A6B, selalu berupa pill dengan ikon + teks. Font judul Plus Jakarta Sans semibold, isi DM Sans. Angka tabular. Tanpa gradasi, tanpa glassmorphism, bayangan minimal. Tombol primer hijau #0F6A2E radius 12px tinggi 44px. Bahasa antarmuka: Bahasa Indonesia. Logo: lingkaran hitam berisi ikon daun sawit + wordmark "AGROSAWIT" huruf kapital renggang.
```

Menu sidebar (urutan tetap): Ringkasan, Stok & Batch, Log Mutasi, Stock Opname, Setoran Bagi Hasil, Target & Penalti, Peringkat Gudang, Pengaturan. Di bawah sidebar: nama pengguna, peran, tombol "Keluar".

---

## Prompt 0: Login

```
Buat halaman login untuk "Dashboard Monitoring Gudang Pupuk AgroSawit", web desktop.

GAYA: dashboard agribisnis modern, bersih, editorial. Latar warm stone #E4E5DF, hijau sawit #0F6A2E sebagai warna utama, hitam obsidian #0B0C0A, aksen emas #F5A623 dipakai hemat. Font judul Plus Jakarta Sans, isi DM Sans. Tanpa gradasi dan glassmorphism. Bahasa Indonesia.

TATA LETAK dua kolom (5:6):
- Kiri: panel gelap #0B0C0A dengan foto kebun kelapa sawit dari udara (opasitas 45%). Pojok kiri atas logo "AGROSAWIT" (lingkaran putih berisi ikon daun sawit). Bawah: kalimat besar "Stok, setoran, dan target setiap gudang dalam satu layar." dan teks kecil "Untuk Manajemen Pusat, Auditor/Finance, dan Pengelola Gudang jaringan pupuk AgroSawit."
- Kanan: latar #E4E5DF. Link kecil "← Kembali ke beranda" di atas. Form terpusat lebar 380px: judul "Masuk", subjudul "Dashboard Monitoring Gudang Pupuk", input "Email" (placeholder nama@agrosawit.id), input "Kata sandi" dengan tombol ikon mata untuk tampilkan sandi, area pesan error merah "Email atau kata sandi salah", tombol penuh berbentuk pil hitam "Masuk ke dashboard" yang berubah hijau saat hover.
- Di bawah form: kotak abu #ECECE7 "Akun demo (sandi: agrosawit123)" berisi daftar email dan peran: admin@agrosawit.id – Manajemen Pusat, auditor@agrosawit.id – Auditor / Finance, pku@agrosawit.id – Pengelola Pekanbaru.

Input tinggi 48px, radius 12px, border #C9CBC2, fokus berbingkai hijau.
```

---

## Prompt 1: Ringkasan

```
Buat layar "Ringkasan jaringan gudang" untuk dashboard gudang pupuk AgroSawit, web desktop 1440px.

GAYA: latar #E4E5DF, kartu #F6F6F2 border #DADBD4 radius 16px. Sidebar kiri gelap #0B0C0A lebar 256px berisi logo AGROSAWIT dan menu: Ringkasan (aktif, latar hijau #0F6A2E), Stok & Batch, Log Mutasi, Stock Opname, Setoran Bagi Hasil, Target & Penalti, Peringkat Gudang, Pengaturan; bawah sidebar "Rina Hutapea · Manajemen Pusat" dan tombol "Keluar". Hijau sawit #0F6A2E utama, status berupa pill ikon+teks (hijau/kuning/merah). Font Plus Jakarta Sans untuk judul dan angka, DM Sans untuk isi. Bahasa Indonesia.

FUNGSI: memberi gambaran cepat posisi stok hari ini dan kinerja bulan berjalan seluruh gudang, plus hal yang perlu ditindaklanjuti.

ISI:
1. Judul "Ringkasan jaringan gudang", subjudul "Posisi stok hari ini dan kinerja Desember 2026."
2. Filter dropdown "Gudang: Semua gudang".
3. Baris 4 kartu KPI dengan garis warna tipis di sisi kiri:
   - "Stok fisik" 19.693 karung, sub "619,1 t"
   - "Terjual Desember 2026" 12.929 karung, sub "Omzet Rp 4,3 M"
   - "Capaian target bulan ini" 63% (garis kuning), sub "Target 21.050 karung"
   - "Setoran belum lunas" Rp 249,1 jt (garis kuning), sub "35 tagihan"
4. Dua kolom (2:1):
   - Kiri: kartu "Karung terjual per hari", grafik batang satu warna hijau #0F6A2E untuk 30 hari terakhir, sumbu Y 0–1.000, tooltip menampilkan karung dan omzet.
   - Kanan: kartu "Perlu perhatian" berisi daftar peringatan berikon: segitiga oranye "Gudang Jambi diproyeksikan 1.473 dari 2.100 karung. Peringatan H-7: perlu 100 karung/hari selama 7 hari lagi.", ikon karung merah "Stok Kieserite di Gudang Jambi tinggal 64 karung (batas 50)", ikon jam "420 karung Dolomit di Gudang Jambi mengendap 171 hari." Link "Lihat detail stok".
5. Kartu "Peringkat gudang" dengan link "Lihat semua": daftar bernomor 1–6 berisi nama gudang, skor, dan pill status: Gudang Pekanbaru 98,5 Unggul; Gudang Pontianak 94,8 Unggul; Gudang Dumai 88,6 Unggul; Gudang Medan 80,6 Unggul; Gudang Samarinda 71,2 Perlu pembinaan (kuning); Gudang Jambi 58,3 Kritis (merah).
```

---

## Prompt 2: Stok & Batch

```
Buat layar "Stok & batch" untuk dashboard gudang pupuk AgroSawit, web desktop 1440px.

GAYA: latar #E4E5DF, kartu #F6F6F2 border #DADBD4 radius 16px. Sidebar kiri gelap #0B0C0A dengan menu (Stok & Batch aktif, latar hijau #0F6A2E). Hijau sawit #0F6A2E utama, status pill ikon+teks. Font Plus Jakarta Sans + DM Sans. Bahasa Indonesia.

FUNGSI: memantau stok per jenis pupuk per gudang dalam satuan karung (dengan konversi ton), melacak setiap batch/tumpukan ber-QR, dan mencatat mutasi karung.

ISI:
1. Judul "Stok & batch", subjudul "Stok dihitung per karung. Tonase dihitung otomatis dari bobot per karung tiap jenis pupuk."
2. Baris filter: dropdown "Gudang", dropdown "Jenis pupuk" (NPK AgroSawit 12-6-32, Urea, KCl, Dolomit, Kieserite).
3. Dua kolom (3:2):
   - Kiri: kartu "Posisi stok per jenis pupuk" berisi tabel kolom Gudang | Jenis (dengan bobot "· 50 kg") | Layak jual (tebal) | Rusak | Tonase | Status. Status berupa pill: "Aman" hijau, "Stok menipis" merah, "Mengendap 171 hr" kuning. Contoh baris: Gudang Jambi · Urea 50 kg · 305 · 382 · 34,4 t · Mengendap 171 hr.
   - Kanan: kartu "Catat mutasi karung" dengan tab segmented 3 pilihan: "Masuk" (aktif), "Keluar / jual", "Retur". Form dua kolom: Gudang, Jenis pupuk, Sumber pasokan, Jumlah karung, Kondisi karung (Baik / Rusak/basah / Kurang berat), Catatan, unggah "Foto bukti (opsional, maks 5 MB)" dengan tombol kamera, tombol hijau "Simpan mutasi". Tampilkan pesan sukses hijau kecil "120 karung Urea dicatat masuk".
4. Kartu lebar "Batch aktif", subjudul "Urut dari yang paling lama masuk (FIFO). Cetak label QR untuk ditempel di tumpukan." Tabel: Kode (font mono, mis. JMB-URE-00114) | Jenis | Gudang | Masuk (tanggal) | Umur (hari, merah tebal bila lewat batas) | Sumber | Kondisi (pill Baik/Rusak/Kurang berat) | Sisa / awal (mis. 305 / 420 dan "15,3 t" kecil di bawahnya) | link ikon QR "Label".
```

### 2b: Label QR batch

```
Buat layar cetak "Label batch" untuk gudang pupuk AgroSawit, web. Latar #E4E5DF, di tengah kartu putih berbingkai hitam tebal 2px lebar 420px: kode QR besar, di bawahnya kode batch "JMB-URE-00114" font mono tebal, lalu daftar dua kolom: Jenis Urea, Bobot 50 kg/karung, Jumlah awal 420 karung, Masuk 1 Jul 2026, Gudang Gudang Jambi, Sumber Pelabuhan Belawan. Di atas kartu: judul "Label batch" dan tombol hitam "Cetak" berikon printer. Desain siap cetak, tanpa dekorasi.
```

---

## Prompt 3: Log Mutasi

```
Buat layar "Log mutasi" untuk dashboard gudang pupuk AgroSawit, web desktop 1440px.

GAYA: latar #E4E5DF, kartu #F6F6F2 border #DADBD4 radius 16px. Sidebar kiri gelap #0B0C0A (Log Mutasi aktif, latar hijau #0F6A2E). Font Plus Jakarta Sans + DM Sans. Bahasa Indonesia.

FUNGSI: jejak audit setiap karung yang masuk, keluar, diretur, atau disesuaikan lewat opname: siapa, kapan, berapa, dan foto bukti.

ISI:
1. Judul "Log mutasi", subjudul "Jejak audit setiap karung yang masuk, keluar, diretur, atau disesuaikan lewat opname." Di kanan judul tombol outline "Unduh Excel (CSV)" berikon unduh.
2. Baris filter: Gudang, Jenis (Semua/Masuk/Keluar/Retur/Opname), tanggal "Dari", tanggal "Sampai".
3. Kartu "200 mutasi terbaru" dengan tabel padat: Waktu (19 Des, 14.20) | Jenis (tebal) | Pupuk | Batch (mono) | Karung (+120 hijau / −10 merah, tabular) | Gudang | Petugas | Catatan (dengan pill kondisi bila rusak) | Bukti (link "Lihat" atau "-").
Contoh baris: Masuk +120 Urea JMB-URE-MXUHFGOK oleh Yusuf Hidayat "Penerimaan"; Keluar −10 Dolomit "Penjualan INV-JMB-..."; Opname −113 "Penyesuaian opname #31" oleh Dedi Kurniawan; Retur +5 "Retur pembeli, karung utuh".
```

---

## Prompt 4: Stock Opname

```
Buat layar "Stock opname" untuk dashboard gudang pupuk AgroSawit, web desktop 1440px.

GAYA: latar #E4E5DF, kartu #F6F6F2 border #DADBD4 radius 16px. Sidebar kiri gelap #0B0C0A (Stock Opname aktif, latar hijau #0F6A2E). Status pill ikon+teks. Font Plus Jakarta Sans + DM Sans. Bahasa Indonesia.

FUNGSI: pengelola mengirim hasil hitung fisik karung; auditor memverifikasi. Selisih baru mengubah stok setelah diverifikasi.

ISI:
1. Judul "Stock opname", subjudul "Hitung fisik karung lalu kirim. Selisih baru memengaruhi stok setelah diverifikasi auditor." Filter "Gudang".
2. Dua kolom (2:1):
   - Kiri: kartu "Riwayat opname", tabel: Waktu | Gudang | Sistem | Fisik | Selisih (merah tebal bila ≠ 0, mis. −113) | Akurasi (96,1%) | Dihitung (nama) | Status. Status: pill hijau "Diverifikasi Dedi Kurniawan", atau tombol outline "Verifikasi" untuk baris yang belum.
   - Kanan: kartu "Kirim hasil hitung fisik", subjudul "Jumlah sistem diambil otomatis saat dikirim." Form: Gudang, "Total karung terhitung" (angka), Catatan (placeholder "Contoh: 2 karung Urea basah di sisi timur"), unggah "Foto lembar hitung", tombol hijau "Kirim opname".
3. Tampilkan dialog konfirmasi kecil: "Stok akan disesuaikan −113 karung. Lanjutkan?" dengan tombol Batal / Lanjutkan.
```

---

## Prompt 5: Setoran Bagi Hasil

```
Buat layar "Setoran bagi hasil" untuk dashboard gudang pupuk AgroSawit, web desktop 1440px.

GAYA: latar #E4E5DF, kartu #F6F6F2 border #DADBD4 radius 16px. Sidebar kiri gelap #0B0C0A (Setoran Bagi Hasil aktif, latar hijau #0F6A2E). Status pill: Terlambat merah, Menunggu verifikasi biru, Belum jatuh tempo abu, Lunas hijau. Font Plus Jakarta Sans + DM Sans. Bahasa Indonesia.

FUNGSI: mengelola kewajiban setor porsi pusat dari penjualan. Dua mode per gudang: "Per transaksi" (tagihan otomatis tiap penjualan lunas) dan "Termin" (direkap harian/mingguan/per capaian omzet). Pengelola mengunggah bukti transfer, finance memverifikasi, penalti bulan lalu ikut ditagihkan.

ISI:
1. Judul "Setoran bagi hasil", subjudul "Kewajiban setor porsi pusat, bukti transfer, verifikasi finance, dan proyeksi kas 30 hari." Tombol outline "Unduh Excel (CSV)". Filter: Gudang, Status.
2. 4 kartu KPI: "Terlambat" Rp 96,9 jt (garis merah, "10 tagihan"); "Menunggu verifikasi" Rp 40,8 jt ("10 bukti"); "Belum jatuh tempo" Rp 111,4 jt ("15 tagihan"); "Proyeksi kas masuk 30 hari" Rp 2,2 M (garis hijau, "Rp 249 jt pasti + Rp 1,9 M perkiraan").
3. Kartu "Proyeksi arus kas porsi pusat": grafik batang bertumpuk 30 hari, segmen bawah hijau #0F6A2E "Tagihan jatuh tempo", segmen atas emas #D4901A "Perkiraan dari laju omzet", legenda di atas grafik.
4. Kartu "Rekap termin": daftar gudang mode termin, mis. "Gudang Dumai · termin mingguan · porsi pusat 30%" dengan tombol outline "Buat tagihan termin" di kanan.
5. Kartu "Buku kewajiban setor": tabel Gudang | Referensi (no. faktur mono atau "Termin 13 Des – 19 Des 2026") | Jatuh tempo | Omzet | Porsi pusat | Penalti (merah bila ada, mis. Rp 18.816.250) | Total setor (tebal) | Status | Aksi. Kolom aksi bervariasi: link "Bukti", tombol hijau "Terima" + tombol merah outline "Tolak" (untuk Menunggu verifikasi), atau input file kecil + tombol "Kirim bukti".
6. Kartu "Penjualan belum lunas": tabel Faktur | Gudang | Pembeli | Tanggal | Karung | Nilai | tombol outline "Tandai lunas".
```

---

## Prompt 6: Target & Penalti

```
Buat layar "Target & penalti" untuk dashboard gudang pupuk AgroSawit, web desktop 1440px.

GAYA: latar #E4E5DF, kartu #F6F6F2 border #DADBD4 radius 16px. Sidebar kiri gelap #0B0C0A (Target & Penalti aktif, latar hijau #0F6A2E). Status pill ikon+teks. Font Plus Jakarta Sans + DM Sans. Bahasa Indonesia.

FUNGSI: memantau progres harian tiap gudang terhadap target bulanan (karung + omzet), memberi peringatan dini H-7/H-3, menghitung penalti berjenjang saat bulan ditutup, dan sanggahan penalti oleh pusat dengan alasan wajib.

ISI:
1. Judul "Target & penalti", subjudul "Capaian = rata-rata persentase karung dan omzet terhadap target. Penalti dihitung saat bulan ditutup." Filter: Gudang, Bulan (Desember 2026).
2. Grid 3 kolom kartu per gudang. Tiap kartu: nama gudang + wilayah, pill status kanan atas ("Peringatan H-7" merah / "Di bawah laju" kuning / "Tercapai" hijau), angka besar capaian (mis. 70%), progress bar (hijau ≥100%, kuning 90–99%, merah <90%), lalu daftar: Karung 1.473 / 2.100; Omzet Rp 470 jt / Rp 680 jt; Kurang 627 karung; Proyeksi akhir bulan 1.473 karung; Perlu per hari 100 karung · 7 hari lagi.
3. Dua kolom:
   - Kartu "Jenjang penalti": tabel Capaian | Jenjang | Denda tetap | Potong bagi hasil | Eskalasi. Baris: 90–99% Peringatan Rp 500.000; 75–89% Potong bagi hasil 5% porsi pengelola; 0–74% Denda + eskalasi Rp 5.000.000 + 5%, "Ya, masuk evaluasi". Catatan kecil rumus: "Total penalti = denda tetap + (potongan % × porsi pengelola dari omzet bulan itu). Ditambahkan ke setoran berikutnya."
   - Kartu "Kelola target": form Gudang, Bulan, Target karung, Target omzet (Rp), tombol hijau "Simpan target"; dipisah garis, dropdown "Tutup bulan & hitung penalti" (November 2026) + tombol outline "Hitung penalti".
4. Kartu "Riwayat penalti": tabel Bulan | Gudang | Capaian | Jenjang | Denda | Potongan | Total | Status (pill "Aktif" merah / "Dibatalkan" abu dengan alasan kecil di bawahnya) | Sanggahan (input "Alasan wajib" + tombol merah outline "Batalkan").
```

---

## Prompt 7: Peringkat Gudang

```
Buat layar "Peringkat gudang" untuk dashboard gudang pupuk AgroSawit, web desktop 1440px.

GAYA: latar #E4E5DF, kartu #F6F6F2 border #DADBD4 radius 16px. Sidebar kiri gelap #0B0C0A (Peringkat Gudang aktif, latar hijau #0F6A2E). Status pill ikon+teks: Hijau "Unggul", Kuning "Perlu pembinaan", Merah "Kritis". Font Plus Jakarta Sans + DM Sans. Bahasa Indonesia.

FUNGSI: leaderboard gudang berdasarkan skor komposit 0–100 dari 6 KPI berbobot, untuk menentukan gudang yang layak ekspansi, perlu pembinaan, atau direkomendasikan alih kelola.

ISI:
1. Judul "Peringkat gudang", subjudul "Skor komposit 0–100 dari enam KPI berbobot. Klik nama gudang untuk evaluasi dan keputusan alih kelola."
2. 3 kartu ringkas sejajar: pill "Hijau · layak ekspansi" + angka 4; pill "Kuning · pantauan ketat" + 1; pill "Merah · rekomendasi alih kelola" + 1.
3. Kartu "Papan peringkat": tabel # | Gudang (link hijau + wilayah kecil) | Skor (angka besar) | Status | Target (35) | Perputaran (15) | Opname (10) | Setoran tepat (20) | Kerusakan (10) | Pasar (10). Tiap sel KPI berisi skor tebal dan nilai mentah kecil di bawahnya (mis. "84" / "84%", "65" / "0,65×/bln", "50" / "5,0%", "95" / "0,95× kap.").
   Baris: 1 Gudang Pekanbaru 98,5 Unggul; 2 Gudang Pontianak 94,8; 3 Gudang Dumai 88,6; 4 Gudang Medan 80,6; 5 Gudang Samarinda 71,2 Perlu pembinaan; 6 Gudang Jambi 58,3 Kritis dengan teks merah kecil "3 eskalasi / 3 bln".
4. Catatan bawah: "Hijau ≥ 75, Kuning 55–74, Merah < 55. Dua penalti tingkat eskalasi dalam tiga bulan terakhir langsung menjadikan status Merah."
```

---

## Prompt 8: Evaluasi & Keputusan Alih Kelola

```
Buat layar "Evaluasi Gudang Jambi" (detail dari Peringkat Gudang) untuk dashboard gudang pupuk AgroSawit, web desktop 1440px.

GAYA: latar #E4E5DF, kartu #F6F6F2 border #DADBD4 radius 16px. Sidebar kiri gelap #0B0C0A (Peringkat Gudang aktif). Status pill ikon+teks. Font Plus Jakarta Sans + DM Sans. Bahasa Indonesia.

FUNGSI: bahan keputusan alih kelola: riwayat penalti 3–6 bulan, tren capaian, catatan audit lapangan, potensi pasar wilayah, serta alur usulan dan persetujuan (Pertahankan, Ganti Pengelola, Relokasi Stok).

ISI:
1. Link kecil "← Peringkat gudang". Judul "Evaluasi Gudang Jambi", subjudul "Jambi · Jl. Lingkar Selatan No. 3, Jambi · Pengelola: Yusuf Hidayat", pill merah "Kritis" di kanan.
2. 4 kartu KPI: "Skor komposit" 58,3 (garis merah, "Peringkat 6 dari 6"); "Penalti 6 bulan" 5 kali (garis merah, "Rp 95.869.325"); "Setoran tepat waktu" 67% (garis kuning); "Potensi pasar wilayah" 2.600 karung/bln ("1.400 di bawah kapasitas").
3. Dua kolom:
   - Kartu "Capaian target 6 bulan terakhir": grafik batang hijau Jul 71%, Agu 77%, Sep 72%, Okt 61%, Nov 63% dengan label persen di atas batang dan garis putus-putus hitam "Target" di 100%.
   - Kartu "Riwayat penalti": tabel Bulan | Capaian | Jenjang | Total | Status.
4. Dua kolom:
   - Kartu "Catatan audit lapangan": daftar catatan dengan garis kiri abu, teks catatan, lalu "Dedi Kurniawan · 1 Des, 17.00". Contoh: "Atap sisi timur bocor, 3 palet Urea basah." Di bawah: textarea "Tambah catatan" + tombol outline "Simpan catatan".
   - Kartu "Keputusan alih kelola", subjudul "Usulan dibuat Auditor atau Manajemen Pusat, lalu diputuskan Manajemen Pusat." Kotak biru muda berisi "Usulan menunggu: Relokasi stok", alasan "Pindahkan 300 karung Dolomit ke Gudang Pekanbaru yang permintaannya melebihi kapasitas.", "Diajukan Dedi Kurniawan · 14 Des 2026", tombol hijau "Setujui" dan tombol merah outline "Tolak". Di bawahnya "Riwayat keputusan" berisi pill status + jenis keputusan + nama + tanggal.
   Tambahkan juga varian kosong form usulan: 3 pilihan radio berbentuk kartu (Pertahankan pengelola / Ganti pengelola / Relokasi stok), textarea "Alasan", tombol hijau "Ajukan usulan".
```

---

## Prompt 9: Pengaturan

```
Buat layar "Pengaturan" untuk dashboard gudang pupuk AgroSawit, web desktop 1440px, khusus Manajemen Pusat.

GAYA: latar #E4E5DF, kartu #F6F6F2 border #DADBD4 radius 16px, baris form di dalam kartu berlatar putih radius 12px. Sidebar kiri gelap #0B0C0A (Pengaturan aktif, latar hijau #0F6A2E). Font Plus Jakarta Sans + DM Sans. Bahasa Indonesia.

FUNGSI: mengatur skema setoran bagi hasil per gudang, jenjang penalti target bulanan, dan bobot KPI skor peringkat.

ISI:
1. Judul "Pengaturan", subjudul "Skema bagi hasil per gudang, jenjang penalti, dan bobot KPI peringkat."
2. Kartu lebar "Skema setoran per gudang", subjudul "Per transaksi: bagi hasil dihitung tiap penjualan lunas. Termin: disetor berkala." Satu baris form per gudang (6 gudang): nama gudang tebal | dropdown "Mode" (Per transaksi / Termin) | dropdown "Jadwal termin" (Harian / Mingguan / Per capaian omzet) | input "Ambang omzet (Rp)" | input "Porsi pusat %" (30) | tombol outline "Simpan".
3. Dua kolom:
   - Kartu "Jenjang penalti", subjudul "Rentang capaian tidak boleh tumpang tindih." Tiga blok form: Nama jenjang, Capaian dari %, sampai %, Potong bagi hasil %, Denda tetap (Rp), checkbox "Eskalasi", tombol "Simpan jenjang". Isi: Peringatan 90–99, Potong bagi hasil 75–89, Denda + eskalasi 0–74.
   - Kartu "Bobot KPI peringkat", subjudul "Total harus 100." Daftar label + input angka rata kanan: Capaian target bulanan 35, Ketepatan setoran 20, Perputaran stok 15, Akurasi stock opname 10, Rasio kerusakan karung 10, Potensi pasar wilayah 10. Indikator total "Total: 100 / 100" hijau. Tombol hijau "Simpan bobot". Contoh pesan error merah: "Total bobot harus 100, sekarang 115".
```

---

## Versi HP: Pengelola Gudang

Pengelola hanya melihat gudangnya sendiri dan tidak punya menu Peringkat Gudang dan Pengaturan. Buat di mode **Mobile** (390px).

### HP 1: Ringkasan pengelola

```
Buat layar mobile 390px "Gudang Jambi" (ringkasan untuk Pengelola Gudang) dashboard pupuk AgroSawit.

GAYA: latar #E4E5DF, kartu #F6F6F2 border #DADBD4 radius 16px, hijau sawit #0F6A2E, status pill ikon+teks, font Plus Jakarta Sans + DM Sans, Bahasa Indonesia. Target sentuh minimal 44px.

ISI: header lengket berisi logo AGROSAWIT kiri dan tombol hitam "☰ Menu" kanan. Judul "Gudang Jambi", subjudul "Posisi stok hari ini dan kinerja Desember 2026." Kartu KPI bertumpuk 1 kolom: Stok fisik 2.803 karung (98,4 t); Terjual Desember 1.002 karung (Omzet Rp 320 jt); Capaian target 48% garis merah (Target 2.100 karung); Setoran belum lunas Rp 21,3 jt. Kartu "Karung terjual per hari" grafik batang hijau 30 hari. Kartu "Perlu perhatian" dengan peringatan H-7 dan stok mengendap.

Tampilkan juga drawer menu terbuka dari kanan: latar gelap #0B0C0A, tombol tutup X, menu Ringkasan, Stok & Batch, Log Mutasi, Stock Opname, Setoran Bagi Hasil, Target & Penalti, lalu "Yusuf Hidayat · Pengelola Gudang · Gudang Jambi" dan tombol "Keluar".
```

### HP 2: Catat mutasi cepat

```
Buat layar mobile 390px "Catat mutasi karung" untuk Pengelola Gudang AgroSawit, dipakai di lantai gudang dengan satu tangan.

GAYA: latar #E4E5DF, kartu #F6F6F2 radius 16px, hijau sawit #0F6A2E, font Plus Jakarta Sans + DM Sans, Bahasa Indonesia. Semua input tinggi 48px, tombol penuh lebar.

ISI: header lengket logo + tombol Menu. Tab segmented "Masuk / Keluar / jual / Retur" (Keluar aktif). Form satu kolom: dropdown "Batch / tumpukan" berisi "JMB-URE-00114 · Urea · sisa 305", tombol sekunder "Pindai QR" berikon kamera di sebelahnya, input "Jumlah karung" dengan tombol − dan + besar, input "Pembeli", checkbox "Sudah dibayar lunas", input "Catatan", tombol unggah "Foto bukti" yang membuka kamera, tombol hijau penuh "Simpan mutasi". Pesan sukses hijau "Penjualan INV-JMB-... tersimpan".
```

### HP 3: Setor bukti transfer

```
Buat layar mobile 390px "Setoran bagi hasil" untuk Pengelola Gudang AgroSawit.

GAYA: latar #E4E5DF, kartu #F6F6F2 radius 16px, hijau sawit #0F6A2E, status pill (Terlambat merah, Menunggu verifikasi biru, Belum jatuh tempo abu, Lunas hijau), font Plus Jakarta Sans + DM Sans, Bahasa Indonesia.

ISI: header logo + Menu. Judul "Setoran bagi hasil". Dua kartu KPI kecil berdampingan: Terlambat Rp 4,2 jt, Menunggu verifikasi Rp 3,1 jt. Daftar tagihan sebagai kartu (bukan tabel): tiap kartu berisi "Termin 7 Des – 13 Des 2026", jatuh tempo 16 Des 2026, baris Omzet / Porsi pusat 30% / Penalti (merah) / Total setor tebal, pill status, lalu tombol "Unggah bukti transfer" berikon kamera dan galeri. Kartu yang sudah dikirim menampilkan pill biru "Menunggu verifikasi" dan link "Lihat bukti".
```
