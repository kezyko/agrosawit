import "server-only";
import { db } from "./db";
import { refreshOverdue, stockSummary } from "./data";
import { monthKey, monthRange, previousMonths } from "./rules";

const DAY = 864e5;
const localDay = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

/** Data tambahan halaman Dashboard: tren, komposisi, dan daftar ringkas. */
export async function dashboardDetail(warehouseId?: number) {
  await refreshOverdue();
  const wh = warehouseId ? { warehouseId } : {};
  const today = new Date();
  const current = monthKey(today);
  const months = [...previousMonths(current, 5)].reverse().concat(current);
  const sixStart = monthRange(months[0]).start;
  const prev = previousMonths(current, 1)[0];
  const weeksStart = new Date(today.getTime() - 56 * DAY);
  weeksStart.setHours(0, 0, 0, 0);

  const [sales, targets, stock, settlementByStatus, movements, recent, upcoming, pendingOpname, activeBatches, warehouses, liveBatches] =
    await Promise.all([
      db.sale.findMany({ where: { soldAt: { gte: sixStart }, ...wh }, select: { soldAt: true, totalBags: true, amount: true, warehouseId: true } }),
      db.monthlyTarget.findMany({ where: { month: { in: months }, ...wh } }),
      stockSummary(warehouseId),
      db.settlement.groupBy({ by: ["status"], where: wh, _count: true, _sum: { amountDue: true } }),
      db.stockMovement.findMany({ where: { createdAt: { gte: weeksStart }, ...wh }, select: { type: true, bagsDelta: true, createdAt: true } }),
      db.stockMovement.findMany({
        where: wh,
        include: { product: { select: { name: true } }, batch: { select: { code: true } }, warehouse: { select: { name: true } }, user: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
      db.settlement.findMany({
        where: { status: { in: ["BELUM_JATUH_TEMPO", "TERLAMBAT"] }, ...wh },
        include: { warehouse: { select: { name: true } }, sale: { select: { invoiceNo: true } } },
        orderBy: { dueDate: "asc" },
        take: 6,
      }),
      db.stockOpname.count({ where: { verifiedAt: null, ...wh } }),
      db.batch.count({ where: { currentBags: { gt: 0 }, ...wh } }),
      db.warehouse.findMany({ where: warehouseId ? { id: warehouseId } : undefined, select: { id: true, name: true } }),
      db.batch.findMany({ where: { currentBags: { gt: 0 }, ...wh }, select: { receivedAt: true, currentBags: true, condition: true } }),
    ]);

  // Penjualan vs target per bulan (karung)
  const monthly = months.map((m) => {
    const { start, end } = monthRange(m);
    const inMonth = sales.filter((s) => s.soldAt >= start && s.soldAt < end);
    return {
      month: m,
      bags: inMonth.reduce((a, s) => a + s.totalBags, 0),
      revenue: inMonth.reduce((a, s) => a + s.amount, 0),
      target: targets.filter((t) => t.month === m).reduce((a, t) => a + t.targetBags, 0),
    };
  });
  const thisMonth = monthly[monthly.length - 1];
  const lastMonth = monthly.find((m) => m.month === prev) ?? { revenue: 0, bags: 0 };
  // banding sampai tanggal yang sama bulan lalu agar adil
  const dayOfMonth = today.getDate();
  const lastSameDay = sales
    .filter((s) => monthKey(s.soldAt) === prev && s.soldAt.getDate() <= dayOfMonth)
    .reduce((a, s) => a + s.amount, 0);
  const revenueDelta = lastSameDay ? ((thisMonth.revenue - lastSameDay) / lastSameDay) * 100 : null;

  // Komposisi stok: per gudang (semua gudang), per jenis pupuk (bila produk > 1),
  // atau per umur batch (satu gudang, satu produk)
  type StockBar = { name: string; good: number; damaged: number };
  const sumRows = (rows: typeof stock.rows) => ({
    good: rows.reduce((a, r) => a + r.goodBags, 0),
    damaged: rows.reduce((a, r) => a + r.damagedBags, 0),
  });
  let stockChart: { title: string; description: string; data: StockBar[] };
  if (!warehouseId) {
    stockChart = {
      title: "Stok per gudang",
      description: "Posisi saat ini, layak jual dan rusak.",
      data: warehouses
        .map((w) => ({ name: w.name.replace(/^Gudang /, ""), ...sumRows(stock.rows.filter((r) => r.warehouse.id === w.id)) }))
        .sort((a, b) => b.good + b.damaged - (a.good + a.damaged)),
    };
  } else if (stock.products.length > 1) {
    stockChart = {
      title: "Stok per jenis pupuk",
      description: "Posisi saat ini, layak jual dan rusak.",
      data: stock.products.map((p) => ({ name: p.name, ...sumRows(stock.rows.filter((r) => r.product.id === p.id)) })),
    };
  } else {
    const buckets = [
      { name: "0–30 hari", max: 30 },
      { name: "31–60 hari", max: 60 },
      { name: "61–90 hari", max: 90 },
      { name: "91–120 hari", max: 120 },
      { name: "> 120 hari", max: Infinity },
    ].map((b) => ({ ...b, good: 0, damaged: 0 }));
    for (const b of liveBatches) {
      const age = Math.floor((today.getTime() - b.receivedAt.getTime()) / DAY);
      const bucket = buckets.find((x) => age <= x.max)!;
      if (b.condition === "RUSAK") bucket.damaged += b.currentBags;
      else bucket.good += b.currentBags;
    }
    stockChart = {
      title: "Umur stok",
      description: "Karung tersisa menurut umur batch. Jual yang paling lama lebih dulu.",
      data: buckets.map(({ name, good, damaged }) => ({ name, good, damaged })),
    };
  }

  // Penjualan bulan berjalan per gudang
  const { start: monthStart } = monthRange(current);
  const byWarehouse = warehouses
    .map((w) => ({
      name: w.name.replace(/^Gudang /, ""),
      bags: sales.filter((s) => s.warehouseId === w.id && s.soldAt >= monthStart).reduce((a, s) => a + s.totalBags, 0),
    }))
    .sort((a, b) => b.bags - a.bags);

  // Mutasi masuk vs keluar per minggu, 8 minggu terakhir
  const weekly = Array.from({ length: 8 }, (_, i) => {
    const from = new Date(weeksStart.getTime() + i * 7 * DAY);
    const to = new Date(from.getTime() + 7 * DAY);
    const inWeek = movements.filter((m) => m.createdAt >= from && m.createdAt < to);
    return {
      week: localDay(from),
      masuk: inWeek.filter((m) => m.type === "MASUK" || m.type === "RETUR").reduce((a, m) => a + Math.max(0, m.bagsDelta), 0),
      keluar: inWeek.filter((m) => m.type === "KELUAR").reduce((a, m) => a + Math.abs(m.bagsDelta), 0),
    };
  });

  const settlements = (["LUNAS", "MENUNGGU_VERIFIKASI", "BELUM_JATUH_TEMPO", "TERLAMBAT"] as const).map((s) => {
    const row = settlementByStatus.find((r) => r.status === s);
    return { status: s, count: row?._count ?? 0, amount: row?._sum.amountDue ?? 0 };
  });

  const daysSoFar = Math.max(1, dayOfMonth);
  return {
    monthly,
    revenueThisMonth: thisMonth.revenue,
    revenueLastMonth: lastMonth.revenue,
    revenueDelta,
    avgBagsPerDay: thisMonth.bags / daysSoFar,
    stockChart,
    byWarehouse,
    weekly,
    settlements,
    recent,
    upcoming,
    pendingOpname,
    activeBatches,
  };
}

/** Penjualan harian untuk periode 7/30/90 hari. */
export async function dailySales(days: number, warehouseId?: number) {
  const today = new Date();
  const since = new Date(today.getTime() - (days - 1) * DAY);
  since.setHours(0, 0, 0, 0);
  const rows = await db.sale.findMany({
    where: { soldAt: { gte: since }, ...(warehouseId ? { warehouseId } : {}) },
    select: { soldAt: true, totalBags: true, amount: true },
  });
  const perDay = new Map<string, { bags: number; revenue: number }>();
  for (let d = new Date(since); d <= today; d = new Date(d.getTime() + DAY)) perDay.set(localDay(d), { bags: 0, revenue: 0 });
  for (const s of rows) {
    const r = perDay.get(localDay(s.soldAt));
    if (r) {
      r.bags += s.totalBags;
      r.revenue += s.amount;
    }
  }
  return [...perDay.entries()].map(([date, v]) => ({ date, ...v }));
}
