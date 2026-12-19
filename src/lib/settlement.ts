import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { splitRevenue, terminDueDate } from "./rules";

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
