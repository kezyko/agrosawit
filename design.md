# DESIGN.md: AGROSAWIT Editorial Organic Direction

Arah desain komprehensif untuk website branding **AGROSAWIT** (Pupuk NPK 12-6-32 Water Soluble Booster, 10 kg, SNI 2803:2012), dirangkum dari riset referensi **Dribbble** dan **Awwwards** serta disesuaikan dengan kemasan asli karung AGROSAWIT.

## Dial

Dial: ENERGY 2 / RHYTHM 2 / MOTION 1

- **ENERGY 2 (Balanced):** tipografi editorial berukuran besar yang percaya diri, dipadukan dengan ruang kosong (*whitespace*) yang tenang dan kontras tinggi agar mudah dibaca di HP di bawah sinar matahari.
- **RHYTHM 2 (Consistent with deliberate breaks):** ritme bergantian antara bidang terang (*warm stone*), satu bidang gelap penuh (*full-bleed product showcase*), dan footer gelap (*obsidian*), dengan komposisi internal yang berbeda di setiap section.
- **MOTION 1 (Hover and state transitions only):** transisi hover, active, dan fokus yang tajam dan responsif; tanpa animasi melayang terus-menerus atau efek berlebihan.

---

## Referensi Kurasi (Dribbble & Awwwards)

### Referensi Dribbble
1. **Organic Fertilizer Website Design (Md. Shamsul Alam / Fibo Studio)**
   URL: https://dribbble.com/shots/25732155-Organic-Fertilizer-Website-Design
   *Dipakai untuk:* Struktur Hero 3 zona (judul besar kiri, visual produk tengah, 3 baris keunggulan kanan), grid 3x2 selang-seling foto dan kartu keunggulan, kartu produk olive melayang di atas foto gelap, accordion FAQ tipis, dan footer gelap dengan watermark raksasa.
2. **Organix, Agriculture Landing Page Design (Helal Hossain)**
   URL: https://dribbble.com/shots/23974492-Organix-Agriculture-Landing-Page-Design
   *Dipakai untuk:* Perpaduan tipografi editorial yang tegas dengan spektrum hijau organik dewasa (bukan hijau neon) dan pembagian blok cerita pertanian yang bersih.
3. **Nurtiva, Modern Agriculture & Sustainable Farming Solutions (Graphstates)**
   URL: https://dribbble.com/shots/24183850-Nurtiva-Modern-Agriculture-Sustainable-Farming-Solutions
   *Dipakai untuk:* Pendekatan minimalis editorial untuk section kemitraan B2B, hierarki label metadata teknis (nomor izin edar, SNI), dan tata letak formulir yang tenang.
4. **Agriculture & Organic Produce Website Design (Suhayel Ahmed Nasim)**
   URL: https://dribbble.com/shots/23306691-Agriculture-Organic-Produce-Website-Design
   *Dipakai untuk:* Penggunaan fotografi makro/editorial perkebunan yang imersif dengan sistem grid responsif yang rapi saat menyempit ke layar HP.

### Pola Editorial Awwwards (Organic & Sustainable Products)
- **Skala Tipografi Dramatis + Metadata Mikro:** menggabungkan headline besar dengan detail teknis presisi (rasio `N 12% / P 6% / K 32%`, `SNI 2803:2012`, `No. Pendaftaran 01.03.2025.70`) layaknya jurnal botani atau katalog agribisnis modern.
- **Palet Netral Hangat Berbasis Alam:** warna *warm stone* (`#E4E5DF`) dan *soft alabaster* (`#F6F6F2`) menggantikan putih menyilaukan, dipasangkan dengan hijau sawit tua (`#0F6A2E`) dan olive gelap (`#4E6427`).
- **Fotografi Makro & Tekstur Nyata:** menonjolkan tekstur tanah subur, proses kelarutan kristal pupuk dalam air, dan hamparan kebun sawit nyata (disiapkan sebagai slot foto/video Google Flow).
- **Watermark Footer Raksasa:** nama brand `AGROSAWIT` dalam skala lebar penuh dengan opasitas halus di dasar footer gelap sebagai jangkar identitas penutup.

---

## Sistem Warna & Tipografi

### Palet Warna (2 Warna Inti + 1 Aksen + Netral, Terverifikasi WCAG AA)

| Peran | Kode Hex | Penggunaan & Rasio Kontras |
|---|---|---|
| **Netral Dasar (Warm Stone)** | `#E4E5DF` | Kanvas utama halaman (teks `#111210` = 14.83:1, `#42453E` = 7.70:1) |
| **Netral Permukaan (Soft Stone)** | `#ECECE7` / `#F6F6F2` | Kartu keunggulan, panel FAQ aktif, wadah form B2B |
| **Netral Gelap (Ink & Obsidian)** | `#111210` / `#0B0C0A` | Teks utama, tombol CTA primer, latar footer |
| **Inti 1: Deep Palm Green** | `#0F6A2E` | Identitas asli karung AGROSAWIT, link teks (5.31:1 di `#E4E5DF`), fokus ring |
| **Inti 2: Editorial Olive** | `#4E6427` / `#384A1B` | Kartu kalkulator dosis melayang (putih 6.61:1, emas muda `#FDE08B` 5.10:1) |
| **Aksen: Harvest Gold** | `#F5A623` / `#FDE08B` | Dipakai selektif pada tombol bulat panah Hero dan tab tanaman terpilih (teks `#111210` di `#F5A623` = 9.27:1) |

### Tipografi
- **Heading / Display:** `Plus Jakarta Sans` (600, 700, 800) untuk proporsi geometris yang modern dan sangat jelas saat menampilkan angka formula `NPK 12-6-32` dan `SNI 2803:2012`.
- **Body / UI:** `DM Sans` (400, 500, 600, 700) untuk keterbacaan optimal di layar HP dengan ukuran responsif `clamp()`.

---

## Konteks Produk AGROSAWIT (Hasil Riset Web & Kemasan Resmi)

- **Formula Utama:** NPK 12-6-32 (*Water Soluble Fertilizer* / Booster Buah), netto 10 kg, standar mutu SNI 2803:2012 (No. Pendaftaran `01.03.2025.70`, NPB `1-105-003-242790-5`, masa edar 5 tahun).
- **Kandungan Pendukung:** Diperkaya unsur makro sekunder (`MgO` untuk fotosintesis dan kehijauan pelepah), unsur mikro lengkap (`B, Cu, Zn, Fe, Mo, Mn`), serta asam amino dan *humic acid* sebagai pembenah tanah dan perangsang akar.
- **Keselarasan Lahan & Komoditas:** Cocok untuk lahan mineral maupun lahan gambut; fokus utama pada kelapa sawit (meningkatkan ukuran, kepadatan, dan bobot Tandan Buah Segar / TBS serta mencegah buah rontok), serta mendukung tanaman perkebunan keras lainnya.

## Blueprint Desain Per Blok (7 Blok Halaman)

### 1. Header / Navbar
- **Inspirasi:** Fibo Studio (Dribbble) + Nurtiva.
- **Komposisi:** Bar lengket (*sticky*) ringkas dengan satu-satunya efek `backdrop-blur` di halaman. Kiri: emblem sawit + wordmark `AGROSAWIT`; tengah: 4 anchor nyata (`Tentang`, `Produk & Dosis`, `Kemitraan`, `FAQ`); kanan: tombol CTA tunggal (tanpa ikon keranjang/Cart).
- **Mobile:** Tombol berlabel `"Menu"` (minimal 44x44 px), drawer penuh yang menutup dengan tombol `Escape`.

### 2. Section 1: Hero Editorial (Tanpa Visual Karung Pupuk di Awal)
- **Inspirasi:** Fibo Studio (Dribbble) + Awwwards Provenance Metadata.
- **Prinsip Pembuka:** Bagian paling atas TIDAK langsung menampilkan karung pupuk, melainkan fokus pada **tunas/bibit kelapa sawit sehat yang tumbuh dari tanah subur gelap** (atau video sinematik Google Flow tunas sawit), sehingga pengunjung langsung merasakan kualitas hasil panen dan kesehatan tanah terlebih dahulu.
- **Komposisi 3 Zona:**
  - *Kiri:* Judul besar `Nutrisi Agrosawit` tanpa eyebrow pill dekoratif di atas H1, diikuti deskripsi singkat tentang nutrisi larut air untuk lahan mineral dan gambut, serta CTA primer (`Lihat Spesifikasi` + lingkaran panah emas `#F5A623` + tombol sekunder `Jadi Distributor`).
  - *Tengah:* Visual bibit/tunas kelapa sawit tumbuh dari tanah gelap di latar *warm stone* `#E4E5DF` (slot gambar atau video Google Flow Scene 1), `fetchPriority="high"`, statis tanpa animasi melayang.
  - *Kanan:* 3 baris highlight teknis dengan garis pemisah tipis (`NPK 12-6-32 Booster`, `100% Water Soluble`, `2x Double Absorption`).
- **Baris Bawah:** Ringkasan dosis `2 sampai 5 kg/ha` untuk lahan mineral dan gambut di kiri, dan blok legalitas resmi `SNI 2803:2012` + `No. Pendaftaran 01.03.2025.70` di kanan.

### 3. Section 2: Mengapa AGROSAWIT (Grid 3x2 Bergantian)
- **Inspirasi:** Fibo Studio + Suhayel Ahmed Nasim (Dribbble).
- **Komposisi:** Header tengah + grid responsif 3 tahap (`1 kolom` HP -> `2 kolom` tablet -> `3 kolom` desktop) berisi 3 slot media foto/video Google Flow (kebun sawit aerial, makro kelarutan kristal air, tangan dan bibit sawit) berselang-seling dengan 3 kartu teks keunggulan di permukaan `#ECECE7`.

### 4. Section 3: Product Spotlight & Kalkulator Dosis Interaktif
- **Inspirasi:** Fibo Studio (kartu olive melayang di atas foto gelap) + Awwwards interactive utility.
- **Komposisi 2 Kolom di Atas Latar Penuh Gelap:**
  - *Kiri:* Rincian visual rasio `N 12%`, `P 6%`, `K 32%` (highlight Kalium sebagai Booster TBS) serta detail kemasan resmi (`Netto 10 kg`, `No. Pendaftaran`, `NPB`).
  - *Kanan:* Kartu melayang warna olive `#4E6427` (solid, tanpa blur berlapis) berisi tab pilihan tanaman (`Kelapa Sawit`, `Tanaman Perkebunan`, `Hortikultura`), stepper luas lahan (Ha) dengan tombol `44x44px`, perhitungan otomatis total kg dan jumlah karung `@10 kg`, serta tombol aksi WhatsApp/penawaran.

### 5. Section 4: Kemitraan B2B & Konsultasi
- **Inspirasi:** Nurtiva (Dribbble).
- **Komposisi Split Asimetris (5:7):**
  - *Kiri:* Penjelasan program distributor, toko saprotan, koperasi sawit, dan kebun besar, didukung 3 poin faktual berdasar legalitas kemasan.
  - *Kanan:* Formulir pengajuan 4 kolom isian dengan label terlihat jelas, placeholder generik jujur, dan blok status konfirmasi inline + tombol `Salin Ringkasan` (atau buka WhatsApp otomatis jika nomor resmi sudah diisi).

### 6. Section 5: FAQ Accordion
- **Inspirasi:** Fibo Studio (Dribbble).
- **Komposisi:** Kolom sempit terpusat (`max-w-3xl`) berisi 5 pertanyaan spesifik produk AGROSAWIT dengan tombol buka-tutup minimal tinggi 56 px, border olive aktif `#4E6427`, dan ikon `+`/`-`.

### 7. Footer Editorial Gelap
- **Inspirasi:** Fibo Studio (Dribbble) + Awwwards Giant Watermark Footer.
- **Komposisi:** Latar obsidian `#0B0C0A` dengan 3 kolom ringkas (identitas & navigasi, kontak & legalitas resmi, alamat kantor), ditutup oleh tipografi *watermark* raksasa `AGROSAWIT` selebar layar dan baris hak cipta + `SNI 2803:2012`.

---

## Aturan Konsistensi (Radius, Elevasi, Aksesibilitas)
- **Radius:** `rounded-full` khusus untuk CTA primer dan tab tanaman; `rounded-xl` untuk tombol sekunder dan input form; `rounded-2xl` / `rounded-3xl` untuk kartu dan bingkai media.
- **Elevasi:** Flat secara default; shadow hanya digunakan pada karung Hero dan kartu kalkulator olive melayang.
- **Aksesibilitas:** `cursor: pointer` pada seluruh kontrol aktif, `:focus-visible` kontras tinggi, skip link di awal dokumen, target sentuh minimal 44x44 px, dan dukungan penuh `prefers-reduced-motion: reduce`.
