import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "./db";
import { splitRevenue, terminDueDate, terminPeriod } from "./rules";

type Tx = Prisma.TransactionClient;

/**
 * Buat kewajiban setor dan ikut tagihkan penalti yang belum ditagihkan.
 * Dipakai oleh mode REALTIME (per penjualan lunas) maupun TERMIN.
 */
export async function createSettlement(
  tx: Tx,
  args: {
    warehouseId: number;
    centralSharePct: number;
    gross: number;
    periodStart: Date;
    periodEnd: Date;
    dueDate: Date;
    saleId?: number;
  },
) {
  const pending = await tx.penalty.findMany({
    where: { warehouseId: args.warehouseId, status: "AKTIF", settlementId: null },
  });
  const penaltyAmount = pending.reduce((s, p) => s + p.totalAmount, 0);
  const { central } = splitRevenue(args.gross, args.centralSharePct);
  const settlement = await tx.settlement.create({
    data: {
      warehouseId: args.warehouseId,
      saleId: args.saleId,
      periodStart: args.periodStart,
      periodEnd: args.periodEnd,
      dueDate: args.dueDate,
      grossRevenue: args.gross,
      centralShare: central,
      penaltyAmount,
      amountDue: central + penaltyAmount,
    },
  });
  if (pending.length) {
    await tx.penalty.updateMany({
      where: { id: { in: pending.map((p) => p.id) } },
      data: { settlementId: settlement.id },
    });
  }
  return settlement;
}

export function realtimeDueDate(paidAt: Date) {
  const d = new Date(paidAt);
  d.setDate(d.getDate() + 2);
  return d;
}

export { terminDueDate };

type TerminResult = { created: number; reason?: "kosong" | "di-bawah-ambang" | "bukan-termin" };

/**
 * Tagih penjualan lunas gudang termin yang belum ditagih.
 * - `now: true` (tombol "Tagih sekarang"): semua yang belum ditagih menjadi satu tagihan saat ini.
 * - otomatis: HARIAN/MINGGUAN satu tagihan per periode yang sudah selesai, OMZET begitu ambang tercapai.
 * Baris gudang dikunci supaya dua permintaan bersamaan tidak membuat tagihan ganda.
 */
export async function billTermin(warehouseId: number, opts: { now?: boolean; at?: Date } = {}): Promise<TerminResult> {
  const at = opts.at ?? new Date();
  return db.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT id FROM Warehouse WHERE id = ${warehouseId} FOR UPDATE`;
      const wh = await tx.warehouse.findUniqueOrThrow({ where: { id: warehouseId } });
      if (wh.settlementMode !== "TERMIN") return { created: 0, reason: "bukan-termin" as const };
      const schedule = wh.terminSchedule ?? "MINGGUAN";
      const last = await tx.settlement.findFirst({ where: { warehouseId, saleId: null }, orderBy: { periodEnd: "desc" } });
      const after = last?.periodEnd ?? new Date(0);
      // penjualan yang sudah punya tagihan sendiri (saat gudang masih per transaksi) tidak ditagih lagi
      const sales = await tx.sale.findMany({
        where: { warehouseId, paidAt: { gt: after, lte: at }, settlement: { is: null } },
        select: { amount: true, paidAt: true },
        orderBy: { paidAt: "asc" },
      });
      if (sales.length === 0) return { created: 0, reason: "kosong" as const };
      const bill = (gross: number, periodStart: Date, periodEnd: Date) =>
        createSettlement(tx, { warehouseId, centralSharePct: wh.centralSharePct, gross, periodStart, periodEnd, dueDate: terminDueDate(periodEnd, schedule) });
      const total = sales.reduce((a, s) => a + s.amount, 0);

      if (opts.now || schedule === "OMZET") {
        const threshold = wh.terminThreshold ?? 0;
        if (schedule === "OMZET" && (opts.now ? total < threshold : !threshold || total < threshold)) return { created: 0, reason: "di-bawah-ambang" as const };
        await bill(total, sales[0].paidAt!, at);
        return { created: 1 };
      }

      const periods = new Map<number, { start: Date; end: Date; gross: number }>();
      for (const s of sales) {
        const p = terminPeriod(s.paidAt!, schedule);
        if (p.end >= at) break; // periode berjalan belum ditutup
        const cur = periods.get(p.end.getTime()) ?? { start: p.start > after ? p.start : new Date(after.getTime() + 1), end: p.end, gross: 0 };
        cur.gross += s.amount;
        periods.set(p.end.getTime(), cur);
      }
      for (const p of periods.values()) await bill(p.gross, p.start, p.end);
      return { created: periods.size };
    },
    { timeout: 20_000 },
  );
}

let lastAutoRun = 0;

/** Buat tagihan termin yang sudah waktunya untuk semua gudang termin. Paling sering sekali per menit. */
export async function autoTermin(force = false) {
  if (!force && Date.now() - lastAutoRun < 60_000) return 0;
  lastAutoRun = Date.now();
  const whs = await db.warehouse.findMany({ where: { settlementMode: "TERMIN" }, select: { id: true } });
  let created = 0;
  for (const w of whs) created += (await billTermin(w.id)).created;
  return created;
}
