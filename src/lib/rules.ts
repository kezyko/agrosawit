// Rumus bisnis murni (tanpa akses DB) supaya mudah diuji dan dipakai ulang
// di server action, seed, maupun laporan.

export function tonnage(bags: number, bagWeightKg: number) {
  return (bags * bagWeightKg) / 1000;
}

/** Bagi hasil satu transaksi lunas. Porsi pusat dibulatkan ke rupiah terdekat. */
export function splitRevenue(amount: number, centralSharePct: number) {
  const central = Math.round((amount * centralSharePct) / 100);
  return { central, manager: amount - central };
}

/**
 * Capaian target bulanan dalam persen (bulat ke bawah).
 * Bila target karung dan omzet sama-sama diisi, capaian = rata-rata keduanya,
 * supaya gudang tidak bisa mengejar karung murah saja atau omzet saja.
 */
export function achievementPct(
  soldBags: number,
  soldRevenue: number,
  targetBags: number,
  targetRevenue: number,
) {
  const parts: number[] = [];
  if (targetBags > 0) parts.push(soldBags / targetBags);
  if (targetRevenue > 0) parts.push(soldRevenue / targetRevenue);
  if (parts.length === 0) return 100;
  return Math.floor((parts.reduce((a, b) => a + b, 0) / parts.length) * 100);
}

export type Tier = {
  label: string;
  minPct: number;
  maxPct: number;
  fineAmount: number;
  shareCutPct: number;
  escalate: boolean;
};

export function findTier(pct: number, tiers: Tier[]) {
  return tiers.find((t) => pct >= t.minPct && pct <= t.maxPct) ?? null;
}

/**
 * Penalti bulan yang meleset:
 *   total = denda tetap + (potongan% × porsi pengelola dari omzet bulan itu)
 * Nilainya ditagihkan di setoran periode berikutnya.
 */
export function computePenalty(
  pct: number,
  revenue: number,
  centralSharePct: number,
  tiers: Tier[],
) {
  const tier = findTier(pct, tiers);
  if (!tier) return null;
  const managerShare = revenue - Math.round((revenue * centralSharePct) / 100);
  const shareCutAmount = Math.round((managerShare * tier.shareCutPct) / 100);
  return {
    tier,
    fineAmount: tier.fineAmount,
    shareCutAmount,
    totalAmount: tier.fineAmount + shareCutAmount,
  };
}

/**
 * Peringatan dini menjelang tutup bulan. Proyeksi = laju harian × jumlah hari.
 * Level H-7 dan H-3 hanya muncul bila proyeksi di bawah target.
 */
export function earlyWarning(
  soldBags: number,
  targetBags: number,
  today: Date,
) {
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const day = today.getDate();
  const daysLeft = daysInMonth - day;
  const projected = Math.round((soldBags / day) * daysInMonth);
  const gapBags = Math.max(0, targetBags - soldBags);
  const onTrack = projected >= targetBags;
  let level: "aman" | "H-7" | "H-3" = "aman";
  if (!onTrack && daysLeft <= 3) level = "H-3";
  else if (!onTrack && daysLeft <= 7) level = "H-7";
  const neededPerDay = daysLeft > 0 ? Math.ceil(gapBags / daysLeft) : gapBags;
  return { daysLeft, projected, gapBags, onTrack, level, neededPerDay };
}

/** Akurasi opname: 100% bila fisik = sistem, turun sebanding selisihnya. */
export function opnameAccuracy(systemBags: number, physicalBags: number) {
  if (systemBags === 0) return physicalBags === 0 ? 100 : 0;
  const diff = Math.abs(systemBags - physicalBags) / systemBags;
  return Math.max(0, Math.round((1 - diff) * 1000) / 10);
}

export type KpiInput = {
  /** rata-rata capaian target 3 bulan terakhir, % */
  achievement: number;
  /** karung keluar 30 hari / rata-rata stok, kali per bulan */
  turnover: number;
  /** rata-rata akurasi opname, % */
  opnameAccuracy: number;
  /** setoran lunas tepat waktu / setoran yang sudah jatuh tempo, % */
  onTimeSettlement: number;
  /** karung rusak atau kurang berat / karung diterima, % */
  damageRatio: number;
  /** permintaan pasar per bulan / kapasitas gudang */
  marketRatio: number;
};

export type KpiKey =
  | "target"
  | "turnover"
  | "opname"
  | "setoran"
  | "kerusakan"
  | "pasar";

/** Ubah tiap indikator mentah ke skala 0-100. */
export function kpiScores(k: KpiInput): Record<KpiKey, number> {
  const clamp = (n: number) => Math.max(0, Math.min(100, n));
  return {
    target: clamp(k.achievement),
    // perputaran 1x per bulan dianggap penuh
    turnover: clamp(k.turnover * 100),
    opname: clamp(k.opnameAccuracy),
    setoran: clamp(k.onTimeSettlement),
    // tiap 1% kerusakan mengurangi 10 poin
    kerusakan: clamp(100 - k.damageRatio * 10),
    // permintaan setara kapasitas atau lebih = potensi penuh
    pasar: clamp(k.marketRatio * 100),
  };
}

export function compositeScore(
  scores: Record<KpiKey, number>,
  weights: Record<string, number>,
) {
  let total = 0;
  let sum = 0;
  for (const [key, w] of Object.entries(weights)) {
    if (!(key in scores)) continue;
    total += scores[key as KpiKey] * w;
    sum += w;
  }
  return sum === 0 ? 0 : Math.round((total / sum) * 10) / 10;
}

export type WarehouseStatus = "HIJAU" | "KUNING" | "MERAH";

/**
 * Klasifikasi status gudang. Selain ambang skor, dua penalti berat (eskalasi)
 * dalam tiga bulan terakhir langsung menurunkan status ke MERAH.
 */
export function classify(score: number, escalations3m: number): WarehouseStatus {
  if (escalations3m >= 2 || score < 55) return "MERAH";
  if (score < 75) return "KUNING";
  return "HIJAU";
}

/** Tanggal jatuh tempo setoran termin, dihitung dari akhir periode. */
export function terminDueDate(periodEnd: Date, schedule: "HARIAN" | "MINGGUAN" | "OMZET") {
  const due = new Date(periodEnd);
  due.setDate(due.getDate() + (schedule === "HARIAN" ? 1 : 3));
  return due;
}

/**
 * Periode tagihan termin terjadwal yang memuat waktu lunas `paidAt`:
 * HARIAN = satu hari (00.00 sampai 23.59), MINGGUAN = Senin sampai Minggu.
 * `end` adalah milidetik terakhir periode; tagihannya dibuat setelah `end` lewat.
 */
export function terminPeriod(paidAt: Date, schedule: "HARIAN" | "MINGGUAN") {
  const start = new Date(paidAt.getFullYear(), paidAt.getMonth(), paidAt.getDate());
  if (schedule === "MINGGUAN") start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const next = new Date(start);
  next.setDate(next.getDate() + (schedule === "HARIAN" ? 1 : 7));
  return { start, end: new Date(next.getTime() - 1) };
}

export function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function monthRange(key: string) {
  const [y, m] = key.split("-").map(Number);
  return { start: new Date(y, m - 1, 1), end: new Date(y, m, 1) };
}

export function previousMonths(key: string, count: number) {
  const [y, m] = key.split("-").map(Number);
  const out: string[] = [];
  for (let i = 1; i <= count; i++) out.push(monthKey(new Date(y, m - 1 - i, 1)));
  return out;
}
