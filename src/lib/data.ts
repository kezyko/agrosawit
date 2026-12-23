import "server-only";
import { autoTermin } from "./settlement";
import { db } from "./db";
import {
  achievementPct,
  classify,
  compositeScore,
  earlyWarning,
  kpiScores,
  monthKey,
  monthRange,
  opnameAccuracy,
  previousMonths,
  tonnage,
  type KpiInput,
  type KpiKey,
  type WarehouseStatus,
} from "./rules";

const DAY = 864e5;

/** Gudang yang boleh dilihat: satu untuk pengelola, semua (atau pilihan) untuk pusat. */
export async function listWarehouses(onlyId?: number) {
  return db.warehouse.findMany({
    where: onlyId ? { id: onlyId } : undefined,
    orderBy: { name: "asc" },
  });
}

export async function listProducts() {
  return db.product.findMany({ orderBy: { id: "asc" } });
}

/** Penjualan per gudang dalam rentang waktu (karung & rupiah). */
async function salesByWarehouse(from: Date, to: Date, warehouseId?: number) {
  const rows = await db.sale.groupBy({
    by: ["warehouseId"],
    where: { soldAt: { gte: from, lt: to }, ...(warehouseId ? { warehouseId } : {}) },
    _sum: { totalBags: true, amount: true },
  });
  return new Map(
    rows.map((r) => [r.warehouseId, { bags: r._sum.totalBags ?? 0, revenue: r._sum.amount ?? 0 }]),
  );
}

// ---------- Stok ----------

export async function stockSummary(warehouseId?: number) {
  const [products, warehouses, batches] = await Promise.all([
    listProducts(),
    listWarehouses(warehouseId),
    db.batch.findMany({
      where: { currentBags: { gt: 0 }, ...(warehouseId ? { warehouseId } : {}) },
      select: { warehouseId: true, productId: true, currentBags: true, condition: true, receivedAt: true, code: true, id: true },
    }),
  ]);
  const now = Date.now();
  const rows = warehouses.flatMap((w) =>
    products.map((p) => {
      const mine = batches.filter((b) => b.warehouseId === w.id && b.productId === p.id);
      const good = mine.filter((b) => b.condition !== "RUSAK").reduce((s, b) => s + b.currentBags, 0);
      const damaged = mine.filter((b) => b.condition === "RUSAK").reduce((s, b) => s + b.currentBags, 0);
      const aging = mine.filter((b) => (now - b.receivedAt.getTime()) / DAY > p.agingDays);
      return {
        warehouse: w,
        product: p,
        goodBags: good,
        damagedBags: damaged,
        tons: tonnage(good + damaged, p.bagWeightKg),
        low: good < p.lowStockBags,
        agingBags: aging.reduce((s, b) => s + b.currentBags, 0),
        oldestAgingDays: aging.length
          ? Math.floor((now - Math.min(...aging.map((b) => b.receivedAt.getTime()))) / DAY)
          : 0,
      };
    }),
  );
  return { products, warehouses, rows };
}

export async function listBatches(opts: { warehouseId?: number; productId?: number; take?: number }) {
  return db.batch.findMany({
    where: {
      currentBags: { gt: 0 },
      ...(opts.warehouseId ? { warehouseId: opts.warehouseId } : {}),
      ...(opts.productId ? { productId: opts.productId } : {}),
    },
    include: { product: true, warehouse: { select: { name: true, code: true } } },
    orderBy: { receivedAt: "asc" },
    take: opts.take ?? 200,
  });
}

export async function listMovements(opts: {
  warehouseId?: number;
  type?: "MASUK" | "KELUAR" | "RETUR" | "OPNAME";
  from?: Date;
  to?: Date;
  take?: number;
}) {
  return db.stockMovement.findMany({
    where: {
      ...(opts.warehouseId ? { warehouseId: opts.warehouseId } : {}),
      ...(opts.type ? { type: opts.type } : {}),
      createdAt: { ...(opts.from ? { gte: opts.from } : {}), ...(opts.to ? { lt: opts.to } : {}) },
    },
    include: {
      product: { select: { name: true, bagWeightKg: true } },
      batch: { select: { code: true } },
      warehouse: { select: { name: true } },
      user: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: opts.take ?? 100,
  });
}

export async function listOpnames(warehouseId?: number) {
  return db.stockOpname.findMany({
    where: warehouseId ? { warehouseId } : undefined,
    include: {
      warehouse: { select: { name: true } },
      countedBy: { select: { name: true } },
      verifiedBy: { select: { name: true } },
    },
    orderBy: { countedAt: "desc" },
    take: 60,
  });
}

// ---------- Dashboard ----------

export async function overview(warehouseId?: number) {
  const today = new Date();
  const key = monthKey(today);
  const { start, end } = monthRange(key);
  const since = new Date(today.getTime() - 30 * DAY);
  since.setHours(0, 0, 0, 0);

  const [stock, monthSales, targets, openSettlements, daily] = await Promise.all([
    stockSummary(warehouseId),
    salesByWarehouse(start, end, warehouseId),
    db.monthlyTarget.findMany({ where: { month: key, ...(warehouseId ? { warehouseId } : {}) } }),
    db.settlement.aggregate({
      where: { status: { not: "LUNAS" }, ...(warehouseId ? { warehouseId } : {}) },
      _sum: { amountDue: true },
      _count: true,
    }),
    db.sale.findMany({
      where: { soldAt: { gte: since }, ...(warehouseId ? { warehouseId } : {}) },
      select: { soldAt: true, totalBags: true, amount: true },
    }),
  ]);

  const totalBags = stock.rows.reduce((s, r) => s + r.goodBags + r.damagedBags, 0);
  const totalTons = stock.rows.reduce((s, r) => s + r.tons, 0);
  let soldBags = 0, revenue = 0, targetBags = 0, targetRevenue = 0;
  for (const t of targets) {
    const s = monthSales.get(t.warehouseId) ?? { bags: 0, revenue: 0 };
    soldBags += s.bags;
    revenue += s.revenue;
    targetBags += t.targetBags;
    targetRevenue += t.targetRevenue;
  }

  const perDay = new Map<string, { bags: number; revenue: number }>();
  for (let d = new Date(since); d <= today; d = new Date(d.getTime() + DAY)) {
    perDay.set(d.toISOString().slice(0, 10), { bags: 0, revenue: 0 });
  }
  for (const s of daily) {
    const k = new Date(s.soldAt.getTime() - s.soldAt.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const row = perDay.get(k);
    if (row) {
      row.bags += s.totalBags;
      row.revenue += s.amount;
    }
  }

  const warnings = targets
    .map((t) => {
      const s = monthSales.get(t.warehouseId) ?? { bags: 0, revenue: 0 };
      const w = stock.warehouses.find((x) => x.id === t.warehouseId);
      return { warehouse: w!, ...earlyWarning(s.bags, t.targetBags, today), soldBags: s.bags, targetBags: t.targetBags };
    })
    .filter((w) => w.warehouse && !w.onTrack);

  return {
    month: key,
    totalBags,
    totalTons,
    soldBags,
    revenue,
    achievement: achievementPct(soldBags, revenue, targetBags, targetRevenue),
    targetBags,
    openSettlementAmount: openSettlements._sum.amountDue ?? 0,
    openSettlementCount: openSettlements._count,
    daily: [...perDay.entries()].map(([date, v]) => ({ date, ...v })),
    lowStock: stock.rows.filter((r) => r.low),
    aging: stock.rows.filter((r) => r.agingBags > 0),
    warnings,
  };
}

// ---------- Setoran ----------

/** Tandai setoran yang lewat jatuh tempo tanpa bukti sebagai TERLAMBAT. */
export async function refreshOverdue() {
  // tagihan termin terjadwal dibuat dulu supaya status terlambatnya ikut dihitung
  await autoTermin();
  await db.settlement.updateMany({
    where: { status: "BELUM_JATUH_TEMPO", dueDate: { lt: new Date() } },
    data: { status: "TERLAMBAT" },
  });
}

export async function listSettlements(opts: {
  warehouseId?: number;
  status?: "BELUM_JATUH_TEMPO" | "MENUNGGU_VERIFIKASI" | "LUNAS" | "TERLAMBAT";
  take?: number;
}) {
  await refreshOverdue();
  return db.settlement.findMany({
    where: {
      ...(opts.warehouseId ? { warehouseId: opts.warehouseId } : {}),
      ...(opts.status ? { status: opts.status } : {}),
    },
    include: {
      warehouse: { select: { name: true, settlementMode: true } },
      sale: { select: { invoiceNo: true } },
      verifiedBy: { select: { name: true } },
    },
    orderBy: { dueDate: "desc" },
    take: opts.take ?? 40,
  });
}

export async function settlementTotals(warehouseId?: number) {
  const rows = await db.settlement.groupBy({
    by: ["status"],
    where: warehouseId ? { warehouseId } : undefined,
    _sum: { amountDue: true },
    _count: true,
  });
  return Object.fromEntries(rows.map((r) => [r.status, { amount: r._sum.amountDue ?? 0, count: r._count }]));
}

export async function unpaidSales(warehouseId?: number) {
  return db.sale.findMany({
    where: { paidAt: null, ...(warehouseId ? { warehouseId } : {}) },
    include: { warehouse: { select: { name: true } } },
    orderBy: { soldAt: "asc" },
    take: 20,
  });
}

/**
 * Proyeksi kas masuk pusat 30 hari: kewajiban terbuka sesuai jatuh tempo,
 * ditambah perkiraan porsi pusat dari rata-rata omzet harian 30 hari terakhir.
 */
export async function cashProjection(warehouseId?: number) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const since = new Date(today.getTime() - 30 * DAY);
  const [open, warehouses, recent] = await Promise.all([
    db.settlement.findMany({
      where: { status: { in: ["BELUM_JATUH_TEMPO", "TERLAMBAT", "MENUNGGU_VERIFIKASI"] }, ...(warehouseId ? { warehouseId } : {}) },
      select: { dueDate: true, amountDue: true, status: true },
    }),
    listWarehouses(warehouseId),
    salesByWarehouse(since, today, warehouseId),
  ]);
  let dailyCentral = 0;
  for (const w of warehouses) {
    dailyCentral += ((recent.get(w.id)?.revenue ?? 0) / 30) * (w.centralSharePct / 100);
  }
  const days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(today.getTime() + i * DAY);
    return { date: d.toISOString().slice(0, 10), committed: 0, estimated: Math.round(dailyCentral) };
  });
  for (const s of open) {
    // yang sudah terlambat dianggap masuk hari ini
    const idx = Math.max(0, Math.floor((s.dueDate.getTime() - today.getTime()) / DAY));
    if (idx < 30) days[idx].committed += s.amountDue;
  }
  return {
    days,
    committedTotal: days.reduce((s, d) => s + d.committed, 0),
    estimatedTotal: days.reduce((s, d) => s + d.estimated, 0),
  };
}

// ---------- Target & penalti ----------

export async function targetProgress(month: string, warehouseId?: number) {
  const { start, end } = monthRange(month);
  const [warehouses, targets, sales] = await Promise.all([
    listWarehouses(warehouseId),
    db.monthlyTarget.findMany({ where: { month, ...(warehouseId ? { warehouseId } : {}) } }),
    salesByWarehouse(start, end, warehouseId),
  ]);
  const today = new Date();
  const isCurrent = month === monthKey(today);
  return warehouses.map((w) => {
    const t = targets.find((x) => x.warehouseId === w.id);
    const s = sales.get(w.id) ?? { bags: 0, revenue: 0 };
    const pct = t ? achievementPct(s.bags, s.revenue, t.targetBags, t.targetRevenue) : null;
    return {
      warehouse: w,
      target: t ?? null,
      soldBags: s.bags,
      revenue: s.revenue,
      pct,
      warning: t && isCurrent ? earlyWarning(s.bags, t.targetBags, today) : null,
    };
  });
}

export async function listPenalties(warehouseId?: number, months?: string[]) {
  return db.penalty.findMany({
    where: {
      ...(warehouseId ? { warehouseId } : {}),
      ...(months ? { month: { in: months } } : {}),
    },
    include: { warehouse: { select: { name: true } }, overrideBy: { select: { name: true } } },
    orderBy: [{ month: "desc" }, { warehouseId: "asc" }],
  });
}

export async function listTiers() {
  return db.penaltyTier.findMany({ orderBy: { minPct: "desc" } });
}

// ---------- Peringkat ----------

export type RankingRow = {
  warehouse: Awaited<ReturnType<typeof listWarehouses>>[number];
  input: KpiInput;
  scores: Record<KpiKey, number>;
  score: number;
  status: WarehouseStatus;
  escalations: number;
};

export async function listWeights() {
  return db.kpiWeight.findMany({ orderBy: { weight: "desc" } });
}

export async function ranking(): Promise<RankingRow[]> {
  const today = new Date();
  const closed = previousMonths(monthKey(today), 3);
  const since30 = new Date(today.getTime() - 30 * DAY);
  const since90 = new Date(today.getTime() - 90 * DAY);

  const [warehouses, weights, targets, monthlySales, out30, stockNow, opnames, settlements, batches, penalties] =
    await Promise.all([
      listWarehouses(),
      listWeights(),
      db.monthlyTarget.findMany({ where: { month: { in: closed } } }),
      Promise.all(closed.map(async (m) => [m, await salesByWarehouse(monthRange(m).start, monthRange(m).end)] as const)),
      db.stockMovement.groupBy({ by: ["warehouseId"], where: { type: "KELUAR", createdAt: { gte: since30 } }, _sum: { bagsDelta: true } }),
      db.batch.groupBy({ by: ["warehouseId"], _sum: { currentBags: true } }),
      db.stockOpname.findMany({ where: { countedAt: { gte: since90 } } }),
      db.settlement.findMany({ where: { dueDate: { lt: today } }, select: { warehouseId: true, dueDate: true, paidAt: true } }),
      db.batch.groupBy({ by: ["warehouseId", "condition"], _sum: { initialBags: true } }),
      db.penalty.findMany({ where: { month: { in: closed }, status: "AKTIF", escalate: true } }),
    ]);

  const weightMap = Object.fromEntries(weights.map((w) => [w.key, w.weight]));
  const salesMap = new Map(monthlySales);

  const rows = warehouses.map((w) => {
    const pcts = closed
      .map((m) => {
        const t = targets.find((x) => x.warehouseId === w.id && x.month === m);
        const s = salesMap.get(m)?.get(w.id) ?? { bags: 0, revenue: 0 };
        return t ? achievementPct(s.bags, s.revenue, t.targetBags, t.targetRevenue) : null;
      })
      .filter((x): x is number => x !== null);

    const out = Math.abs(out30.find((x) => x.warehouseId === w.id)?._sum.bagsDelta ?? 0);
    const stock = stockNow.find((x) => x.warehouseId === w.id)?._sum.currentBags ?? 0;
    // rata-rata stok ≈ stok kini + separuh yang keluar sebulan
    const avgStock = stock + out / 2;

    const ops = opnames.filter((o) => o.warehouseId === w.id);
    const acc = ops.length
      ? ops.reduce((s, o) => s + opnameAccuracy(o.systemBags, o.physicalBags), 0) / ops.length
      : 100;

    const due = settlements.filter((s) => s.warehouseId === w.id);
    const onTime = due.filter((s) => s.paidAt && s.paidAt <= s.dueDate).length;

    const received = batches.filter((b) => b.warehouseId === w.id);
    const totalIn = received.reduce((s, b) => s + (b._sum.initialBags ?? 0), 0);
    const bad = received.filter((b) => b.condition !== "BAIK").reduce((s, b) => s + (b._sum.initialBags ?? 0), 0);

    const input: KpiInput = {
      achievement: pcts.length ? pcts.reduce((a, b) => a + b, 0) / pcts.length : 100,
      turnover: avgStock ? out / avgStock : 0,
      opnameAccuracy: acc,
      onTimeSettlement: due.length ? (onTime / due.length) * 100 : 100,
      damageRatio: totalIn ? (bad / totalIn) * 100 : 0,
      marketRatio: w.marketDemandBags / w.capacityBags,
    };
    const scores = kpiScores(input);
    const score = compositeScore(scores, weightMap);
    const escalations = penalties.filter((p) => p.warehouseId === w.id).length;
    return { warehouse: w, input, scores, score, status: classify(score, escalations), escalations };
  });

  return rows.sort((a, b) => b.score - a.score);
}

export async function warehouseEvaluation(warehouseId: number) {
  const months = previousMonths(monthKey(new Date()), 6);
  const [warehouse, penalties, notes, decisions, rank, manager] = await Promise.all([
    db.warehouse.findUnique({ where: { id: warehouseId } }),
    listPenalties(warehouseId, months),
    db.auditNote.findMany({
      where: { warehouseId },
      include: { author: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    db.takeoverDecision.findMany({
      where: { warehouseId },
      include: { requestedBy: { select: { name: true } }, approvedBy: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    ranking(),
    db.user.findFirst({ where: { warehouseId, role: { ownWarehouse: true }, active: true } }),
  ]);
  if (!warehouse) return null;
  const history = await Promise.all(
    [...months].reverse().map(async (m) => {
      const [row] = await targetProgress(m, warehouseId);
      return { month: m, pct: row?.pct ?? null, soldBags: row?.soldBags ?? 0 };
    }),
  );
  const position = rank.findIndex((r) => r.warehouse.id === warehouseId);
  // rata-rata skor tiap KPI di seluruh jaringan, pembanding di grafik radar
  const keys = Object.keys(rank[0]?.scores ?? {}) as KpiKey[];
  const networkAvg = Object.fromEntries(
    keys.map((k) => [k, rank.reduce((s, r) => s + r.scores[k], 0) / (rank.length || 1)]),
  ) as Record<KpiKey, number>;
  return {
    networkAvg,
    warehouse,
    manager,
    penalties,
    notes,
    decisions,
    history,
    rank: rank[position],
    position: position + 1,
    total: rank.length,
  };
}

/** Pilihan hak akses untuk formulir dan filter pengguna; Super Admin di atas. */
export function listRoles() {
  return db.accessRole.findMany({ orderBy: [{ isAdmin: "desc" }, { name: "asc" }], select: { id: true, name: true, ownWarehouse: true } });
}
