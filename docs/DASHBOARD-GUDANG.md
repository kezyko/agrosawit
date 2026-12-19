# Dashboard Monitoring Gudang Pupuk AgroSawit

Landing page tetap di `/`. Tombol **Masuk** di navbar membuka `/login`, lalu `/dashboard`.

## Menjalankan

```bash
cp .env.example .env              # isi DATABASE_URL (MySQL/MariaDB) dan SESSION_SECRET
npx prisma migrate deploy         # buat tabel
npx prisma db seed                # data contoh 6 gudang x 6 bulan (MENGOSONGKAN tabel dulu)
npm run dev
```

Akun demo (sandi `agrosawit123`): `admin@agrosawit.id` (Manajemen Pusat), `auditor@agrosawit.id` (Auditor/Finance), `pku|dum|mdn|jmb|pnk|smd@agrosawit.id` (Pengelola tiap gudang).

Bukti foto/transfer disimpan di `storage/uploads/` (tidak di-commit) dan hanya bisa dibuka lewat `/api/berkas/<nama>` oleh pengguna yang sudah login.

## Tampilan (template DropX Admin)

UI dashboard dan login memakai kerangka **DropX Admin** karya [DataDropX](https://datadropx.net) (sidebar ciut, header dengan pencarian menu Ctrl+K, tema terang/gelap, menu akun, breadcrumb, kartu gradasi, tabel data), dengan palet diganti ke warna AgroSawit. Komponennya ada di `src/components/admin/`, token warnanya di bagian bawah `src/app/globals.css`.

Lisensi DropX Admin mewajibkan kredit **"Designed & developed by DataDropX"** beserta tautannya tetap terlihat di antarmuka (`BrandCredit` di `src/components/admin/footer.tsx`, tampil di footer dashboard dan login). Jangan dihapus. Template tidak boleh dijual ulang sebagai template; aplikasi yang dibangun dengannya boleh.

| Token | Terang | Gelap |
|---|---|---|
| primary | `#0F6A2E` hijau sawit | `#4FB874` |
| background / card | `#EEEEE9` / `#FBFBF8` warm stone | `#0C0D0B` / `#161814` obsidian |
| warning / brand | `#9A5B00` emas tua | `#F0B44C` |
| destructive | `#B42318` | `#F07A6E` |
| grafik | hijau `#0F6A2E`, emas `#D4901A`, biru `#2B5AA6`, merah `#B42318` | versi gelap di `.dark` |

## Pola halaman

Setiap menu: judul + tombol aksi utama, kartu statistik gradasi, tab (bila ada beberapa daftar), kartu filter, lalu tabel dengan pagination.

- Filter dan halaman disimpan di URL (`?gudang=&q=&dari=&sampai=&halaman=&tampil=`), jadi bisa dibagikan dan ekspor CSV memakai filter yang sama.
- Formulir tambah/ubah ada di halaman sendiri dan kembali ke daftar dengan pesan sukses (`ActionForm redirectTo`).

| Daftar | Halaman formulir |
|---|---|
| Stok & Batch, Log Mutasi | `/dashboard/stok/mutasi-baru` |
| Stock Opname | `/dashboard/opname/baru` |
| Setoran | `/dashboard/setoran/[id]` (kirim bukti, verifikasi), `/dashboard/setoran/termin` |
| Target & Penalti | `/dashboard/target/baru`, `/dashboard/target/tutup-bulan`, `/dashboard/target/penalti/[id]` |
| Peringkat | `/dashboard/peringkat/[id]/catatan`, `/dashboard/peringkat/[id]/usulan` |
| Pengaturan | `/dashboard/pengaturan/gudang/[id]`, `/jenjang/[id]`, `/bobot` |

## Struktur kode

| Lapisan | Berkas |
|---|---|
| Skema DB | `prisma/schema.prisma`, migrasi di `prisma/migrations/` |
| Data contoh | `prisma/seed.ts` |
| Rumus bisnis (murni, tanpa DB) | `src/lib/rules.ts` |
| Kueri baca | `src/lib/data.ts` |
| Aksi tulis (server action + validasi zod + cek peran) | `src/app/dashboard/actions.ts` |
| Sesi & RBAC | `src/lib/session.ts` (JWT di cookie httpOnly 12 jam), `src/lib/auth.ts`, `src/proxy.ts` |
| Ekspor | `src/app/api/ekspor/{mutasi,setoran}` (CSV `;` siap dibuka Excel) |

## ERD

```mermaid
erDiagram
  Warehouse ||--o{ User : "pengelola"
  Warehouse ||--o{ Batch : menyimpan
  Product   ||--o{ Batch : jenis
  Batch     ||--o{ StockMovement : mutasi
  Warehouse ||--o{ Sale : menjual
  Sale      ||--o{ SaleItem : rincian
  Batch     ||--o{ SaleItem : diambil
  Sale      ||--o| Settlement : "mode REALTIME"
  Warehouse ||--o{ Settlement : "kewajiban setor"
  Warehouse ||--o{ MonthlyTarget : target
  Warehouse ||--o{ Penalty : penalti
  Settlement ||--o{ Penalty : "ditagihkan di"
  Warehouse ||--o{ StockOpname : opname
  Warehouse ||--o{ AuditNote : catatan
  Warehouse ||--o{ TakeoverDecision : keputusan
  User ||--o{ StockMovement : "petugas (audit trail)"
```

Tabel pengaturan: `PenaltyTier` (jenjang penalti) dan `KpiWeight` (bobot skor). Uang disimpan sebagai rupiah bulat (`Int`).

## Halaman & hak akses

| Halaman | Pusat | Auditor | Pengelola |
|---|---|---|---|
| Ringkasan: KPI, grafik 30 hari, peringatan stok/aging/H-7 | semua gudang | semua gudang | gudangnya |
| Stok & Batch: posisi stok, batch FIFO, label QR, form mutasi | ✓ | ✓ | gudangnya |
| Log Mutasi + unduh CSV | ✓ | ✓ | gudangnya |
| Stock Opname: kirim hitungan, verifikasi | kirim + verifikasi | kirim + verifikasi | kirim |
| Setoran: buku kewajiban, bukti transfer, verifikasi, rekap termin, proyeksi kas | verifikasi | verifikasi | unggah bukti |
| Target & Penalti: progres, tutup bulan, sanggahan | atur target, batalkan penalti | tutup bulan | lihat |
| Peringkat + Evaluasi alih kelola | ✓ putuskan | ✓ usulkan | – |
| Pengaturan: skema setoran, jenjang penalti, bobot KPI | ✓ | – | – |

## Rumus (`src/lib/rules.ts`)

**Tonase** = karung × bobot per karung ÷ 1000.

**Bagi hasil** per penjualan lunas: porsi pusat = omzet × `centralSharePct`%, sisanya porsi pengelola.
- *REALTIME*: satu tagihan per penjualan lunas, jatuh tempo H+2.
- *TERMIN*: Auditor/Pusat menekan **Buat tagihan termin** untuk merekap penjualan lunas sejak tagihan terakhir; jatuh tempo H+1 (harian) atau H+3 (mingguan/omzet). Mode OMZET menolak rekap di bawah ambang.
- Tagihan yang lewat jatuh tempo tanpa bukti otomatis menjadi **Terlambat**.

**Capaian target** = rata-rata (karung terjual ÷ target karung, omzet ÷ target omzet) × 100. Target omzet 0 berarti hanya karung yang dihitung.

**Peringatan dini**: proyeksi = karung terjual ÷ hari berjalan × jumlah hari sebulan. Bila proyeksi < target: status H-7 (sisa ≤ 7 hari) atau H-3 (sisa ≤ 3 hari), beserta kebutuhan karung per hari.

**Penalti** (dihitung saat **Tutup bulan**) = denda tetap jenjang + potongan% × porsi pengelola dari omzet bulan itu. Default:

| Capaian | Jenjang | Denda | Potongan |
|---|---|---|---|
| 90–99% | Peringatan | Rp 500.000 | 0% |
| 75–89% | Potong bagi hasil | 0 | 5% |
| < 75% | Denda + eskalasi | Rp 5.000.000 | 5% |

Penalti otomatis ditambahkan ke tagihan setor berikutnya. Pembatalan oleh Pusat wajib beralasan dan mengurangi tagihan yang belum lunas.

**Skor komposit** = Σ (skor KPI × bobot) ÷ Σ bobot. Setiap KPI diubah ke skala 0–100:

| KPI | Bobot | Skor |
|---|---|---|
| Capaian target (rata-rata 3 bulan tutup) | 35 | capaian %, maks 100 |
| Perputaran stok (keluar 30 hari ÷ rata-rata stok) | 15 | perputaran × 100 (1×/bulan = 100) |
| Akurasi opname 90 hari (1 − |fisik − sistem| ÷ sistem) | 10 | akurasi % |
| Setoran tepat waktu (dibayar ≤ jatuh tempo ÷ yang sudah jatuh tempo) | 20 | % |
| Kerusakan (karung rusak/kurang berat ÷ diterima) | 10 | 100 − 10 × rasio% |
| Potensi pasar (permintaan ÷ kapasitas) | 10 | rasio × 100, maks 100 |

**Status**: Hijau ≥ 75, Kuning 55–74, Merah < 55. Dua penalti eskalasi dalam 3 bulan terakhir langsung menjadikan status Merah.

## Belum dikerjakan
- Ekspor PDF (sekarang CSV untuk Excel).
- Pemindai QR dari kamera HP (label QR sudah bisa dicetak).
- Notifikasi H-7/H-3 ke WhatsApp/email (sekarang tampil di dashboard).
- Manajemen akun pengguna dari UI (sekarang lewat seed/DB).
- Penyesuaian opname per batch (sekarang selisih dibebankan ke batch terbesar).
