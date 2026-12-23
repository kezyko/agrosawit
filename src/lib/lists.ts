import "server-only";
import { isoDate, tanggal } from "./format";
import { db } from "./db";
import { refreshOverdue } from "./data";
import type { Prisma } from "@/generated/prisma/client";

/** Daftar berhalaman: baris halaman ini + total untuk pagination. */
type Page = { skip: number; take: number };

const range = (from?: Date, to?: Date) =>
  from || to ? { ...(from ? { gte: from } : {}), ...(to ? { lt: to } : {}) } : undefined;

// ---------- Batch ----------

export type BatchFilter = {
  warehouseId?: number;
  productId?: number;
  condition?: "BAIK" | "RUSAK" | "KURANG_BERAT";
  q?: string;
  from?: Date;
  to?: Date;
  sort?: "lama" | "baru" | "sisa";
};

export async function pagedBatches(f: BatchFilter, page: Page) {
  const where: Prisma.BatchWhereInput = {
    currentBags: { gt: 0 },
    ...(f.warehouseId ? { warehouseId: f.warehouseId } : {}),
    ...(f.productId ? { productId: f.productId } : {}),
    ...(f.condition ? { condition: f.condition } : {}),
    ...(f.q ? { OR: [{ code: { contains: f.q } }, { source: { contains: f.q } }] } : {}),
    ...(range(f.from, f.to) ? { receivedAt: range(f.from, f.to) } : {}),
  };
  const orderBy: Prisma.BatchOrderByWithRelationInput =
    f.sort === "baru" ? { receivedAt: "desc" } : f.sort === "sisa" ? { currentBags: "desc" } : { receivedAt: "asc" };
  const [rows, total] = await Promise.all([
    db.batch.findMany({
      where,
      include: { product: true, warehouse: { select: { name: true, code: true } } },
      orderBy,
      skip: page.skip,
      take: page.take,
    }),
    db.batch.count({ where }),
  ]);
  return { rows, total };
}

/** Pilihan batch untuk form keluar/retur (tanpa yang rusak). */
export async function batchOptions(warehouseId?: number) {
  const rows = await db.batch.findMany({
    where: { currentBags: { gt: 0 }, condition: { not: "RUSAK" }, ...(warehouseId ? { warehouseId } : {}) },
    include: { product: { select: { name: true } } },
    orderBy: { receivedAt: "asc" },
  });
  return rows.map((b) => ({ id: b.id, warehouseId: b.warehouseId, bags: b.currentBags, label: `${b.code} · ${b.product.name} · masuk ${tanggal(b.receivedAt)}` }));
}

// ---------- Mutasi ----------

export type MovementFilter = {
  warehouseId?: number;
  type?: "MASUK" | "KELUAR" | "RETUR" | "OPNAME";
  productId?: number;
  condition?: "BAIK" | "RUSAK" | "KURANG_BERAT";
  q?: string;
  from?: Date;
  to?: Date;
};

export function movementWhere(f: MovementFilter): Prisma.StockMovementWhereInput {
  return {
    ...(f.warehouseId ? { warehouseId: f.warehouseId } : {}),
    ...(f.type ? { type: f.type } : {}),
    ...(f.productId ? { productId: f.productId } : {}),
    ...(f.condition ? { condition: f.condition } : {}),
    ...(f.q
      ? { OR: [{ note: { contains: f.q } }, { batch: { code: { contains: f.q } } }, { user: { name: { contains: f.q } } }] }
      : {}),
    ...(range(f.from, f.to) ? { createdAt: range(f.from, f.to) } : {}),
  };
}

export async function pagedMovements(f: MovementFilter, page: Page) {
  const where = movementWhere(f);
  const [rows, total, sums] = await Promise.all([
    db.stockMovement.findMany({
      where,
      include: {
        product: { select: { name: true } },
        batch: { select: { code: true } },
        warehouse: { select: { name: true } },
        user: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: page.skip,
      take: page.take,
    }),
    db.stockMovement.count({ where }),
    db.stockMovement.groupBy({ by: ["type"], where, _sum: { bagsDelta: true }, _count: true }),
  ]);
  const byType = Object.fromEntries(sums.map((s) => [s.type, { bags: s._sum.bagsDelta ?? 0, count: s._count }]));
  return { rows, total, byType };
}

// ---------- PO pupuk ----------

export type PoFilter = {
  productId?: number;
  q?: string;
  from?: Date;
  to?: Date;
};

/** Riwayat karung keluar. Karung masuk tampil sebagai order di daftar produk PO. */
export async function pagedPoEntries(f: PoFilter, page: Page) {
  const where: Prisma.PoEntryWhereInput = {
    type: "KELUAR",
    ...(f.productId ? { productId: f.productId } : {}),
    ...(f.q
      ? { OR: [{ party: { contains: f.q } }, { destination: { contains: f.q } }, { product: { name: { contains: f.q } } }] }
      : {}),
    ...(range(f.from, f.to) ? { entryDate: range(f.from, f.to) } : {}),
  };
  const [rows, total, sum] = await Promise.all([
    db.poEntry.findMany({
      where,
      include: {
        product: { select: { name: true, orderDate: true, source: true } },
        user: { select: { name: true } },
      },
      orderBy: [{ entryDate: "desc" }, { id: "desc" }],
      skip: page.skip,
      take: page.take,
    }),
    db.poEntry.count({ where }),
    db.poEntry.aggregate({ where, _sum: { bags: true } }),
  ]);
  return { rows, total, bags: sum._sum.bags ?? 0 };
}

export async function listPoProducts() {
  return db.poProduct.findMany({ orderBy: [{ orderDate: "desc" }, { name: "asc" }, { id: "desc" }] });
}

/** Tanggal berformat YYYY-MM-DD, sama dengan isi input type=date. */
export type PoProductFilter = { name?: string; source?: string; from?: string; to?: string };

export async function filteredPoProducts(f: PoProductFilter) {
  return (await listPoProducts()).filter((p) => {
    const date = isoDate(p.orderDate);
    return (!f.name || p.name === f.name) && (!f.source || p.source === f.source) && (!f.from || date >= f.from) && (!f.to || date <= f.to);
  });
}

/** Total karung keluar untuk sekumpulan produk PO. */
export async function poBagsOut(productIds: number[]) {
  const r = await db.poEntry.aggregate({ where: { type: "KELUAR", productId: { in: productIds } }, _sum: { bags: true }, _count: true });
  return { bags: r._sum.bags ?? 0, count: r._count };
}

/** Nama penerima yang pernah diisi, untuk saran di kolom Penerima. */
export async function poRecipients() {
  const rows = await db.poEntry.findMany({ where: { type: "KELUAR" }, distinct: ["party"], select: { party: true } });
  const names = new Map(rows.map((r) => [r.party.toLowerCase(), r.party]));
  return [...names.values()].sort((a, b) => a.localeCompare(b, "id"));
}

// ---------- Opname ----------

export type OpnameFilter = {
  warehouseId?: number;
  status?: "menunggu" | "terverifikasi";
  selisih?: boolean;
  from?: Date;
  to?: Date;
};

export async function pagedOpnames(f: OpnameFilter, page: Page) {
  const where: Prisma.StockOpnameWhereInput = {
    ...(f.warehouseId ? { warehouseId: f.warehouseId } : {}),
    ...(f.status === "menunggu" ? { verifiedAt: null } : f.status === "terverifikasi" ? { verifiedAt: { not: null } } : {}),
    ...(range(f.from, f.to) ? { countedAt: range(f.from, f.to) } : {}),
  };
  // selisih ≠ 0 tidak bisa diekspresikan di where Prisma; saring id lewat kolom terpilih
  if (f.selisih) {
    const all = await db.stockOpname.findMany({ where, select: { id: true, systemBags: true, physicalBags: true } });
    where.id = { in: all.filter((o) => o.systemBags !== o.physicalBags).map((o) => o.id) };
  }
  const [rows, total, pending] = await Promise.all([
    db.stockOpname.findMany({
      where,
      include: {
        warehouse: { select: { name: true } },
        countedBy: { select: { name: true } },
        verifiedBy: { select: { name: true } },
      },
      orderBy: { countedAt: "desc" },
      skip: page.skip,
      take: page.take,
    }),
    db.stockOpname.count({ where }),
    db.stockOpname.count({ where: { ...(f.warehouseId ? { warehouseId: f.warehouseId } : {}), verifiedAt: null } }),
  ]);
  return { rows, total, pending };
}

// ---------- Setoran ----------

export type SettlementFilter = {
  warehouseId?: number;
  status?: "BELUM_JATUH_TEMPO" | "MENUNGGU_VERIFIKASI" | "LUNAS" | "TERLAMBAT";
  mode?: "REALTIME" | "TERMIN";
  q?: string;
  from?: Date;
  to?: Date;
  penalti?: boolean;
};

export async function pagedSettlements(f: SettlementFilter, page: Page) {
  await refreshOverdue();
  const where: Prisma.SettlementWhereInput = {
    ...(f.warehouseId ? { warehouseId: f.warehouseId } : {}),
    ...(f.status ? { status: f.status } : {}),
    ...(f.mode ? (f.mode === "TERMIN" ? { saleId: null } : { saleId: { not: null } }) : {}),
    ...(f.q ? { sale: { invoiceNo: { contains: f.q } } } : {}),
    ...(f.penalti ? { penaltyAmount: { gt: 0 } } : {}),
    ...(range(f.from, f.to) ? { dueDate: range(f.from, f.to) } : {}),
  };
  const [rows, total, sum] = await Promise.all([
    db.settlement.findMany({
      where,
      include: {
        warehouse: { select: { name: true, settlementMode: true } },
        sale: { select: { invoiceNo: true } },
        verifiedBy: { select: { name: true } },
      },
      orderBy: { dueDate: "desc" },
      skip: page.skip,
      take: page.take,
    }),
    db.settlement.count({ where }),
    db.settlement.aggregate({ where, _sum: { amountDue: true } }),
  ]);
  return { rows, total, amount: sum._sum.amountDue ?? 0 };
}

export async function settlementDetail(id: number) {
  return db.settlement.findUnique({
    where: { id },
    include: {
      warehouse: true,
      sale: { include: { items: { include: { product: { select: { name: true } }, batch: { select: { code: true } } } } } },
      paidBy: { select: { name: true } },
      verifiedBy: { select: { name: true } },
      penalties: true,
    },
  });
}

export type SaleFilter = { warehouseId?: number; q?: string; from?: Date; to?: Date };

export async function pagedUnpaidSales(f: SaleFilter, page: Page) {
  const where: Prisma.SaleWhereInput = {
    paidAt: null,
    ...(f.warehouseId ? { warehouseId: f.warehouseId } : {}),
    ...(f.q ? { OR: [{ invoiceNo: { contains: f.q } }, { buyer: { contains: f.q } }] } : {}),
    ...(range(f.from, f.to) ? { soldAt: range(f.from, f.to) } : {}),
  };
  const [rows, total, sum] = await Promise.all([
    db.sale.findMany({ where, include: { warehouse: { select: { name: true } } }, orderBy: { soldAt: "asc" }, skip: page.skip, take: page.take }),
    db.sale.count({ where }),
    db.sale.aggregate({ where, _sum: { amount: true } }),
  ]);
  return { rows, total, amount: sum._sum.amount ?? 0 };
}

// ---------- Penalti ----------

export type PenaltyFilter = {
  warehouseId?: number;
  month?: string;
  status?: "AKTIF" | "DIBATALKAN";
  escalate?: boolean;
};

export async function pagedPenalties(f: PenaltyFilter, page: Page) {
  const where: Prisma.PenaltyWhereInput = {
    ...(f.warehouseId ? { warehouseId: f.warehouseId } : {}),
    ...(f.month ? { month: f.month } : {}),
    ...(f.status ? { status: f.status } : {}),
    ...(f.escalate ? { escalate: true } : {}),
  };
  const [rows, total, sum] = await Promise.all([
    db.penalty.findMany({
      where,
      include: { warehouse: { select: { name: true } }, overrideBy: { select: { name: true } }, settlement: { select: { status: true } } },
      orderBy: [{ month: "desc" }, { warehouseId: "asc" }],
      skip: page.skip,
      take: page.take,
    }),
    db.penalty.count({ where }),
    db.penalty.aggregate({ where: { ...where, status: "AKTIF" }, _sum: { totalAmount: true } }),
  ]);
  return { rows, total, activeAmount: sum._sum.totalAmount ?? 0 };
}

export async function penaltyDetail(id: number) {
  return db.penalty.findUnique({
    where: { id },
    include: { warehouse: true, overrideBy: { select: { name: true } }, settlement: { select: { id: true, status: true, dueDate: true } } },
  });
}
