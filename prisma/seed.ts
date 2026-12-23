// Data contoh 6 bulan untuk 6 gudang. Semua angka dibangkitkan dengan PRNG
// berbiji tetap sehingga hasil seed selalu sama.
// Jalankan: npx prisma db seed   (mengosongkan tabel lebih dulu)

import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client";
import {
  achievementPct,
  computePenalty,
  monthKey,
  splitRevenue,
  type Tier,
} from "../src/lib/rules";

const db = new PrismaClient({ adapter: new PrismaMariaDb(process.env.DATABASE_URL!) });

let seed = 20261219;
function rand() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
const between = (a: number, b: number) => Math.round(a + rand() * (b - a));
const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];

const DEMO_PASSWORD = "agrosawit123";
let AUDITOR_ID = 0;
const TODAY = new Date();
TODAY.setHours(17, 0, 0, 0);
const START = new Date(TODAY.getFullYear(), TODAY.getMonth() - 5, 1);

// AgroSawit hanya memproduksi satu pupuk: NPK 12-6-32 water soluble, karung 10 kg
// (spesifikasi sama dengan landing page, src/data/agrosawit.ts)
const PRODUCTS = [
  { code: "AGS-NPK", name: "AGROSAWIT NPK 12-6-32", bagWeightKg: 10, pricePerBag: 185000, lowStockBags: 300, agingDays: 120, share: 1 },
];

// perf = kekuatan penjualan terhadap target, disc = peluang setor tepat waktu,
// acc = ketelitian opname, dmg = peluang batch datang rusak/kurang berat
const WAREHOUSES = [
  { code: "GD-RIU", name: "Gudang Riau (Fitriani)", region: "Riau", address: "Riau", capacityBags: 6000, marketDemandBags: 6400, mode: "REALTIME", share: 30, perf: 1.06, disc: 0.97, acc: 0.995, dmg: 0.03 },
  { code: "GD-BLT", name: "Gudang Belitung", region: "Kepulauan Bangka Belitung", address: "Belitung, Kepulauan Bangka Belitung", capacityBags: 4500, marketDemandBags: 4100, mode: "TERMIN", schedule: "MINGGUAN", share: 30, perf: 0.97, disc: 0.92, acc: 0.99, dmg: 0.05 },
  { code: "GD-MDN", name: "Gudang Medan", region: "Sumatera Utara", address: "Jl. Gatot Subroto Km 7, Medan", capacityBags: 5500, marketDemandBags: 5200, mode: "REALTIME", share: 28, perf: 0.9, disc: 0.85, acc: 0.98, dmg: 0.08 },
  { code: "GD-JMB", name: "Gudang Jambi Sarolangun", region: "Jambi", address: "Sarolangun, Jambi", capacityBags: 4000, marketDemandBags: 2600, mode: "TERMIN", schedule: "MINGGUAN", share: 30, perf: 0.7, disc: 0.62, acc: 0.95, dmg: 0.2 },
  { code: "GD-BKT", name: "Gudang Bengkulu (Bu Titik)", region: "Bengkulu", address: "Bengkulu", capacityBags: 4500, marketDemandBags: 4700, mode: "TERMIN", schedule: "HARIAN", share: 30, perf: 1.0, disc: 0.95, acc: 0.99, dmg: 0.04 },
  { code: "GD-BKI", name: "Gudang Bengkulu (Irawan)", region: "Bengkulu", address: "Bengkulu", capacityBags: 3800, marketDemandBags: 3300, mode: "REALTIME", share: 30, perf: 0.84, disc: 0.8, acc: 0.975, dmg: 0.1 },
] as const;

const TIERS: Tier[] = [
  { label: "Peringatan", minPct: 90, maxPct: 99, fineAmount: 500000, shareCutPct: 0, escalate: false },
  { label: "Potong bagi hasil", minPct: 75, maxPct: 89, fineAmount: 0, shareCutPct: 5, escalate: false },
  { label: "Denda + eskalasi", minPct: 0, maxPct: 74, fineAmount: 5000000, shareCutPct: 5, escalate: true },
];

const WEIGHTS = [
  { key: "target", label: "Capaian target bulanan", weight: 35 },
  { key: "turnover", label: "Perputaran stok", weight: 15 },
  { key: "opname", label: "Akurasi stock opname", weight: 10 },
  { key: "setoran", label: "Ketepatan setoran", weight: 20 },
  { key: "kerusakan", label: "Rasio kerusakan karung", weight: 10 },
  { key: "pasar", label: "Potensi pasar wilayah", weight: 10 },
];

const SOURCES = ["Kiriman Pusat AgroSawit"];
const BUYERS = ["KUD Sawit Makmur", "Toko Tani Jaya", "PT Kebun Lestari", "Koperasi Plasma Sejahtera", "UD Saprotan Maju", "Kebun Bpk. Hasan", "CV Agro Mandiri", "Gapoktan Harapan"];

const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
const atHour = (d: Date, h: number) => {
  const x = new Date(d);
  x.setHours(h, between(0, 59), 0, 0);
  return x;
};

async function main() {
  console.log("Mengosongkan tabel...");
  // satu koneksi: SET FOREIGN_KEY_CHECKS hanya berlaku per sesi
  await db.$transaction(async (tx) => {
    await tx.$executeRawUnsafe("SET FOREIGN_KEY_CHECKS = 0");
    for (const t of ["PoEntry", "PoProduct", "TakeoverDecision", "AuditNote", "Penalty", "Settlement", "StockOpname", "SaleItem", "StockMovement", "Sale", "Batch", "MonthlyTarget", "User", "Product", "Warehouse", "PenaltyTier", "KpiWeight"]) {
      await tx.$executeRawUnsafe(`DELETE FROM \`${t}\``);
      await tx.$executeRawUnsafe(`ALTER TABLE \`${t}\` AUTO_INCREMENT = 1`);
    }
    await tx.$executeRawUnsafe("SET FOREIGN_KEY_CHECKS = 1");
  }, { timeout: 60000 });

  await db.penaltyTier.createMany({ data: TIERS });
  await db.kpiWeight.createMany({ data: WEIGHTS });

  const products = await Promise.all(
    PRODUCTS.map(({ code, name, bagWeightKg, pricePerBag, lowStockBags, agingDays }) =>
      db.product.create({ data: { code, name, bagWeightKg, pricePerBag, lowStockBags, agingDays } }),
    ),
  );

  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  // peran bawaan dibuat oleh migrasi; dibuat ulang bila sudah dihapus lewat menu Hak Akses
  const role = (name: string, permissions: string, data: { isAdmin?: boolean; ownWarehouse?: boolean } = {}) =>
    db.accessRole.upsert({ where: { name }, update: {}, create: { name, permissions, ...data } });
  const adminRole = await role("Super Admin", "", { isAdmin: true });
  const auditorRole = await role("Auditor / Finance", "stok.lihat,stok.tambah,mutasi.lihat,opname.lihat,opname.tambah,opname.verifikasi,stok-po.lihat,stok-po.tambah,setoran.lihat,setoran.tambah,setoran.verifikasi,target.lihat,target.verifikasi,peringkat.lihat,peringkat.tambah");
  const managerRole = await role("Pengelola Gudang", "stok.lihat,stok.tambah,mutasi.lihat,opname.lihat,opname.tambah,setoran.lihat,setoran.tambah,target.lihat", { ownWarehouse: true });
  const admin = await db.user.create({ data: { name: "Rina Hutapea", email: "admin@agrosawit.id", passwordHash: hash, roleId: adminRole.id } });
  const auditor = await db.user.create({ data: { name: "Dedi Kurniawan", email: "auditor@agrosawit.id", passwordHash: hash, roleId: auditorRole.id } });
  AUDITOR_ID = auditor.id;
  const managerNames = ["Fitriani", "Siti Rahma", "Bonar Simanjuntak", "Yusuf Hidayat", "Bu Titik", "Irawan"];

  // id eksplisit supaya relasi bisa disusun di memori lalu disisipkan massal
  let batchId = 1, moveId = 1, saleId = 1, itemId = 1, setId = 1;
  const batches: Prisma.BatchCreateManyInput[] = [];
  const moves: Prisma.StockMovementCreateManyInput[] = [];
  const sales: Prisma.SaleCreateManyInput[] = [];
  const items: Prisma.SaleItemCreateManyInput[] = [];
  const settlements: Prisma.SettlementCreateManyInput[] = [];
  const opnames: Prisma.StockOpnameCreateManyInput[] = [];
  const targets: Prisma.MonthlyTargetCreateManyInput[] = [];
  const penalties: Prisma.PenaltyCreateManyInput[] = [];

  for (const [wi, w] of WAREHOUSES.entries()) {
    const wh = await db.warehouse.create({
      data: {
        code: w.code, name: w.name, region: w.region, address: w.address,
        capacityBags: w.capacityBags, marketDemandBags: w.marketDemandBags,
        settlementMode: w.mode, terminSchedule: "schedule" in w ? w.schedule : null,
        centralSharePct: w.share,
      },
    });
    const manager = await db.user.create({
      data: {
        name: managerNames[wi],
        email: `${w.code.slice(3).toLowerCase()}@agrosawit.id`,
        passwordHash: hash, roleId: managerRole.id, warehouseId: wh.id,
      },
    });

    // target bulanan ≈ 80% permintaan pasar, dibagi rata harga campuran
    const avgPrice = PRODUCTS.reduce((s, p) => s + p.pricePerBag * p.share, 0);
    const monthlyTargetBags = Math.round((w.marketDemandBags * 0.8) / 50) * 50;
    const monthly: Record<string, { bags: number; revenue: number; targetBags: number; targetRevenue: number }> = {};
    for (let m = 0; m < 6; m++) {
      const key = monthKey(new Date(START.getFullYear(), START.getMonth() + m, 1));
      const targetBags = monthlyTargetBags;
      const targetRevenue = Math.round((targetBags * avgPrice) / 1e6) * 1e6;
      targets.push({ warehouseId: wh.id, month: key, targetBags, targetRevenue });
      monthly[key] = { bags: 0, revenue: 0, targetBags, targetRevenue };
    }

    // stok per batch untuk FIFO
    const live: { id: number; productIdx: number; bags: number; condition: "BAIK" | "RUSAK" | "KURANG_BERAT" }[] = [];
    const receive = (productIdx: number, bags: number, day: Date) => {
      const roll = rand();
      const condition = roll < w.dmg * 0.6 ? "RUSAK" : roll < w.dmg ? "KURANG_BERAT" : "BAIK";
      const id = batchId++;
      const code = `${w.code.slice(3)}-${PRODUCTS[productIdx].code.slice(0, 3)}-${String(id).padStart(5, "0")}`;
      const receivedAt = atHour(day, 8);
      batches.push({ id, code, warehouseId: wh.id, productId: products[productIdx].id, source: pick(SOURCES), receivedAt, initialBags: bags, currentBags: bags, condition });
      moves.push({ id: moveId++, type: "MASUK", warehouseId: wh.id, batchId: id, productId: products[productIdx].id, bagsDelta: bags, condition, note: `Penerimaan ${code}`, userId: manager.id, createdAt: receivedAt });
      live.push({ id, productIdx, bags, condition });
    };

    // stok awal: dua minggu permintaan
    PRODUCTS.forEach((p, pi) => receive(pi, Math.round((w.marketDemandBags * p.share) / 2), START));
    // Jambi menyimpan satu batch lama yang tidak laku (contoh stok mengendap)
    let stuckBatchId = -1;
    if (w.code === "GD-JMB") {
      receive(0, 420, START);
      stuckBatchId = batchId - 1;
    }

    const dailyBase = (monthlyTargetBags * w.perf) / 26;
    let periodStart = new Date(START);
    let periodRevenue = 0;

    for (let day = new Date(START); day <= TODAY; day = addDays(day, 1)) {
      const isSunday = day.getDay() === 0;
      const key = monthKey(day);

      // kiriman masuk bila stok layak jual tinggal kurang dari 7 hari permintaan
      if (!isSunday) {
        PRODUCTS.forEach((p, pi) => {
          const stock = live
            .filter((b) => b.productIdx === pi && b.condition !== "RUSAK" && b.id !== stuckBatchId)
            .reduce((s, b) => s + b.bags, 0);
          if (stock < dailyBase * p.share * 7) receive(pi, Math.round(dailyBase * p.share * between(20, 28)), day);
        });
      }

      if (!isSunday) {
        let remaining = Math.round(dailyBase * (0.7 + rand() * 0.6));
        while (remaining > 0) {
          const pi = (() => {
            const r = rand();
            let acc = 0;
            for (const [i, p] of PRODUCTS.entries()) {
              acc += p.share;
              if (r <= acc) return i;
            }
            return 0;
          })();
          const want = Math.min(remaining, between(8, 60));
          // jual dari batch layak (bukan rusak) tertua; batch lama Jambi dibiarkan mengendap
          const candidates = live.filter((b) => b.productIdx === pi && b.bags > 0 && b.condition !== "RUSAK" && b.id !== stuckBatchId);
          if (candidates.length === 0) { remaining -= want; continue; }
          const sId = saleId++;
          const soldAt = atHour(day, between(8, 16));
          let bagsSold = 0, amount = 0, need = want;
          for (const b of candidates) {
            if (need <= 0) break;
            const take = Math.min(b.bags, need);
            b.bags -= take; need -= take; bagsSold += take;
            const price = PRODUCTS[pi].pricePerBag;
            amount += take * price;
            items.push({ id: itemId++, saleId: sId, productId: products[pi].id, batchId: b.id, bags: take, unitPrice: price });
            moves.push({ id: moveId++, type: "KELUAR", warehouseId: wh.id, batchId: b.id, productId: products[pi].id, bagsDelta: -take, saleId: sId, note: `Penjualan INV-${w.code.slice(3)}-${sId}`, userId: manager.id, createdAt: soldAt });
          }
          remaining -= want;
          if (bagsSold === 0) continue;

          const daysOld = (TODAY.getTime() - soldAt.getTime()) / 864e5;
          const paidAt = daysOld > 4 || rand() < 0.6 ? addDays(soldAt, between(0, 3)) : null;
          const paid = paidAt && paidAt <= TODAY ? paidAt : null;
          sales.push({ id: sId, invoiceNo: `INV-${w.code.slice(3)}-${String(sId).padStart(6, "0")}`, warehouseId: wh.id, buyer: pick(BUYERS), soldAt, totalBags: bagsSold, amount, paidAt: paid });
          monthly[key].bags += bagsSold;
          monthly[key].revenue += amount;

          if (!paid) continue;
          if (w.mode === "REALTIME") {
            const { central } = splitRevenue(amount, w.share);
            const due = addDays(paid, 2);
            settlements.push(settleRow(setId++, wh.id, sId, paid, paid, due, amount, central, w.disc, manager.id));
          } else {
            periodRevenue += amount;
          }
        }
      }

      // tutup periode termin
      if (w.mode === "TERMIN") {
        const schedule = "schedule" in w ? w.schedule : "MINGGUAN";
        const closes = schedule === "HARIAN" ? !isSunday : day.getDay() === 6;
        if (closes && periodRevenue > 0 && day < TODAY) {
          const { central } = splitRevenue(periodRevenue, w.share);
          const due = addDays(day, schedule === "HARIAN" ? 1 : 3);
          settlements.push(settleRow(setId++, wh.id, null, periodStart, day, due, periodRevenue, central, w.disc, manager.id));
          periodRevenue = 0;
          periodStart = addDays(day, 1);
        }
      }

      // opname tiap tanggal 28
      if (day.getDate() === 28) {
        const systemBags = live.reduce((s, b) => s + b.bags, 0);
        const off = Math.round(systemBags * (1 - w.acc) * (rand() < 0.5 ? -1 : 1));
        const physicalBags = systemBags + off;
        opnames.push({ warehouseId: wh.id, countedAt: atHour(day, 15), systemBags, physicalBags, countedById: manager.id, verifiedById: auditor.id, verifiedAt: atHour(addDays(day, 1), 10), note: off === 0 ? "Sesuai" : `Selisih ${off} karung` });
        if (off !== 0) {
          const b = live.find((x) => x.bags > Math.abs(off)) ?? live[0];
          b.bags += off;
          moves.push({ id: moveId++, type: "OPNAME", warehouseId: wh.id, batchId: b.id, productId: products[b.productIdx].id, bagsDelta: off, note: "Penyesuaian stock opname", userId: auditor.id, createdAt: atHour(day, 16) });
        }
      }

      // sesekali retur dari pembeli
      if (rand() < 0.03 && !isSunday) {
        const b = pick(live.filter((x) => x.condition === "BAIK"));
        if (b) {
          const qty = between(2, 8);
          b.bags += qty;
          moves.push({ id: moveId++, type: "RETUR", warehouseId: wh.id, batchId: b.id, productId: products[b.productIdx].id, bagsDelta: qty, condition: "BAIK", note: "Retur pembeli, karung utuh", userId: manager.id, createdAt: atHour(day, 14) });
        }
      }
    }

    for (const b of live) {
      const row = batches.find((x) => x.id === b.id)!;
      row.currentBags = b.bags;
    }

    // penalti untuk bulan yang sudah tutup, ditagihkan ke setoran pertama bulan berikutnya
    const thisMonth = monthKey(TODAY);
    for (const [key, m] of Object.entries(monthly)) {
      if (key >= thisMonth) continue;
      const pct = achievementPct(m.bags, m.revenue, m.targetBags, m.targetRevenue);
      const p = computePenalty(pct, m.revenue, w.share, TIERS);
      if (!p) continue;
      const [y, mo] = key.split("-").map(Number);
      const nextStart = new Date(y, mo, 1);
      const target = settlements.find((s) => s.warehouseId === wh.id && (s.periodStart as Date) >= nextStart);
      if (target) {
        target.penaltyAmount = p.totalAmount;
        target.amountDue = (target.centralShare as number) + p.totalAmount;
      }
      penalties.push({ warehouseId: wh.id, month: key, achievementPct: pct, tierLabel: p.tier.label, fineAmount: p.fineAmount, shareCutAmount: p.shareCutAmount, totalAmount: p.totalAmount, escalate: p.tier.escalate, settlementId: target?.id as number | undefined });
    }
  }

  console.log(`Menyisipkan ${batches.length} batch, ${sales.length} penjualan, ${moves.length} mutasi, ${settlements.length} setoran...`);
  const chunk = async <T,>(rows: T[], fn: (part: T[]) => Promise<unknown>) => {
    for (let i = 0; i < rows.length; i += 1000) await fn(rows.slice(i, i + 1000));
  };
  await chunk(batches, (data) => db.batch.createMany({ data }));
  await chunk(sales, (data) => db.sale.createMany({ data }));
  await chunk(items, (data) => db.saleItem.createMany({ data }));
  await chunk(moves, (data) => db.stockMovement.createMany({ data }));
  await chunk(settlements, (data) => db.settlement.createMany({ data }));
  await db.stockOpname.createMany({ data: opnames });
  await db.monthlyTarget.createMany({ data: targets });
  await db.penalty.createMany({ data: penalties });

  const jambi = await db.warehouse.findUniqueOrThrow({ where: { code: "GD-JMB" } });
  const medan = await db.warehouse.findUniqueOrThrow({ where: { code: "GD-MDN" } });
  await db.auditNote.createMany({
    data: [
      { warehouseId: jambi.id, authorId: auditor.id, note: "Atap sisi timur bocor, 3 palet karung AGROSAWIT basah. Pengelola belum mengajukan perbaikan.", createdAt: addDays(TODAY, -40) },
      { warehouseId: jambi.id, authorId: auditor.id, note: "Setoran minggu ke-2 dan ke-3 terlambat lebih dari 5 hari. Bukti transfer diunggah tanpa nomor referensi.", createdAt: addDays(TODAY, -18) },
      { warehouseId: jambi.id, authorId: admin.id, note: "Permintaan wilayah Sarolangun turun karena replanting; satu batch 420 karung belum bergerak sejak awal periode.", createdAt: addDays(TODAY, -9) },
      { warehouseId: medan.id, authorId: auditor.id, note: "Pencatatan karung kurang berat sudah rapi, tapi tumpukan karung melebihi 12 lapis.", createdAt: addDays(TODAY, -25) },
    ],
  });
  await db.takeoverDecision.create({
    data: { warehouseId: jambi.id, decision: "RELOKASI_STOK", reason: "Pindahkan 300 karung dari batch lama ke Gudang Riau (Fitriani) yang permintaannya melebihi kapasitas.", requestedById: auditor.id, createdAt: addDays(TODAY, -5) },
  });

  console.log("Selesai. Akun demo (sandi: agrosawit123):");
  console.log("  admin@agrosawit.id   Manajemen Pusat");
  console.log("  auditor@agrosawit.id Auditor / Finance");
  WAREHOUSES.forEach((w) => console.log(`  ${w.code.slice(3).toLowerCase()}@agrosawit.id      Pengelola ${w.name}`));
}

function settleRow(
  id: number,
  warehouseId: number,
  saleId: number | null,
  periodStart: Date,
  periodEnd: Date,
  dueDate: Date,
  gross: number,
  central: number,
  discipline: number,
  managerId: number,
) {
  let status: "BELUM_JATUH_TEMPO" | "MENUNGGU_VERIFIKASI" | "LUNAS" | "TERLAMBAT";
  let paidAt: Date | null = null;
  let verifiedAt: Date | null = null;
  const onTime = rand() < discipline;
  const payDate = onTime
    ? addDays(dueDate, -between(0, 1))
    : addDays(dueDate, discipline < 0.7 ? between(4, 25) : between(2, 9));

  if (payDate > TODAY) {
    status = dueDate < TODAY ? "TERLAMBAT" : "BELUM_JATUH_TEMPO";
  } else {
    paidAt = payDate;
    const verifyDate = addDays(payDate, between(0, 2));
    if (verifyDate > TODAY) status = "MENUNGGU_VERIFIKASI";
    else {
      status = "LUNAS";
      verifiedAt = verifyDate;
    }
  }
  return {
    id, warehouseId, saleId, periodStart, periodEnd, dueDate,
    grossRevenue: gross, centralShare: central, penaltyAmount: 0, amountDue: central,
    status, paidAt, paidById: paidAt ? managerId : null,
    // data contoh tidak punya berkas bukti fisik
    proofPath: null,
    verifiedById: verifiedAt ? AUDITOR_ID : null, verifiedAt,
  };
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
