"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { done, fail, guard, int, type ActionResult } from "@/lib/action-helpers";
import { canAccessWarehouse, requirePermission } from "@/lib/auth";
import { saveUpload } from "@/lib/uploads";
import { createSettlement, realtimeDueDate, terminDueDate } from "@/lib/settlement";
import { achievementPct, computePenalty, monthKey, monthRange } from "@/lib/rules";
import { listTiers } from "@/lib/data";
import { PO_PRODUCT_NAMES, PO_SOURCES, poLabel } from "@/lib/po";

export type ActionState = ActionResult;

// ---------- Mutasi stok ----------

const movementSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("MASUK"),
    warehouseId: int("Gudang"),
    productId: int("Produk"),
    bags: int("Jumlah karung"),
    source: z.string().trim().min(3, "Sumber pasokan wajib diisi"),
    note: z.string().trim().max(255).optional(),
  }),
  z.object({
    type: z.literal("KELUAR"),
    warehouseId: int("Gudang"),
    batchId: int("Batch"),
    bags: int("Jumlah karung"),
    buyer: z.string().trim().min(3, "Nama pembeli wajib diisi"),
    paid: z.literal("on").optional(),
    note: z.string().trim().max(255).optional(),
  }),
  z.object({
    type: z.literal("RETUR"),
    warehouseId: int("Gudang"),
    batchId: int("Batch"),
    bags: int("Jumlah karung"),
    condition: z.enum(["BAIK", "RUSAK", "KURANG_BERAT"]),
    note: z.string().trim().min(3, "Alasan retur wajib diisi").max(255),
  }),
]);

export async function recordMovement(_prev: ActionState, form: FormData): Promise<ActionState> {
  return guard(async () => {
    const user = await requirePermission("stok.tambah");
    const input = movementSchema.parse(Object.fromEntries(form));
    if (!canAccessWarehouse(user, input.warehouseId)) return fail("Anda tidak punya akses ke gudang ini");
    const photoPath = await saveUpload(form.get("photo"));
    const now = new Date();

    if (input.type === "MASUK") {
      const product = await db.product.findUniqueOrThrow({ where: { id: input.productId } });
      const wh = await db.warehouse.findUniqueOrThrow({ where: { id: input.warehouseId } });
      await db.$transaction(async (tx) => {
        const batch = await tx.batch.create({
          data: {
            code: `${wh.code.slice(3)}-${product.code.slice(0, 3)}-${Date.now().toString(36).toUpperCase()}`,
            warehouseId: wh.id,
            productId: product.id,
            source: input.source,
            receivedAt: now,
            initialBags: input.bags,
            currentBags: input.bags,
          },
        });
        await tx.stockMovement.create({
          data: {
            type: "MASUK", warehouseId: wh.id, batchId: batch.id, productId: product.id,
            bagsDelta: input.bags, note: input.note || `Penerimaan ${batch.code}`,
            photoPath, userId: user.id,
          },
        });
      });
      return done(`${input.bags} karung ${product.name} dicatat masuk`, "/dashboard/stok", "/dashboard/mutasi");
    }

    const batch = await db.batch.findUniqueOrThrow({ where: { id: input.batchId }, include: { product: true, warehouse: true } });
    if (batch.warehouseId !== input.warehouseId) return fail("Batch bukan milik gudang ini");

    if (input.type === "RETUR") {
      await db.$transaction([
        db.batch.update({ where: { id: batch.id }, data: { currentBags: { increment: input.bags } } }),
        db.stockMovement.create({
          data: {
            type: "RETUR", warehouseId: batch.warehouseId, batchId: batch.id, productId: batch.productId,
            bagsDelta: input.bags, condition: input.condition, note: input.note, photoPath, userId: user.id,
          },
        }),
      ]);
      return done(`Retur ${input.bags} karung dicatat`, "/dashboard/stok", "/dashboard/mutasi");
    }

    // KELUAR = penjualan
    if (batch.condition === "RUSAK") return fail("Batch berstatus rusak tidak boleh dijual");
    const wh = batch.warehouse;
    const result = await db.$transaction(async (tx) => {
      // kurangi stok secara atomik agar dua kasir tidak menjual karung yang sama
      const updated = await tx.batch.updateMany({
        where: { id: batch.id, currentBags: { gte: input.bags } },
        data: { currentBags: { decrement: input.bags } },
      });
      if (updated.count === 0) return null;
      const amount = input.bags * batch.product.pricePerBag;
      const sale = await tx.sale.create({
        data: {
          invoiceNo: `INV-${wh.code.slice(3)}-${Date.now().toString(36).toUpperCase()}`,
          warehouseId: wh.id, buyer: input.buyer, soldAt: now, totalBags: input.bags, amount,
          paidAt: input.paid ? now : null,
          items: { create: { productId: batch.productId, batchId: batch.id, bags: input.bags, unitPrice: batch.product.pricePerBag } },
        },
      });
      await tx.stockMovement.create({
        data: {
          type: "KELUAR", warehouseId: wh.id, batchId: batch.id, productId: batch.productId,
          bagsDelta: -input.bags, note: input.note || `Penjualan ${sale.invoiceNo}`, photoPath,
          saleId: sale.id, userId: user.id,
        },
      });
      if (input.paid && wh.settlementMode === "REALTIME") {
        await createSettlement(tx, {
          warehouseId: wh.id, centralSharePct: wh.centralSharePct, gross: amount,
          periodStart: now, periodEnd: now, dueDate: realtimeDueDate(now), saleId: sale.id,
        });
      }
      return sale;
    });
    if (!result) return fail(`Stok batch ${batch.code} tidak cukup (sisa ${batch.currentBags} karung)`);
    return done(`Penjualan ${result.invoiceNo} tersimpan`, "/dashboard/stok", "/dashboard/mutasi", "/dashboard/setoran");
  });
}

// ---------- PO pupuk ----------

export async function addPoProduct(_prev: ActionState, form: FormData): Promise<ActionState> {
  return guard(async () => {
    const user = await requirePermission("produk-po.tambah");
    const d = z
      .object({
        name: z.enum(PO_PRODUCT_NAMES, "Pilih nama produk"),
        orderDate: z.iso.date("Tanggal order tidak valid"),
        orderBags: int("Jumlah order").max(1_000_000, "Jumlah order terlalu besar"),
        source: z.enum(PO_SOURCES, "Pilih kantor asal pengambilan"),
      })
      .parse(Object.fromEntries(form));
    const entryDate = new Date(`${d.orderDate}T00:00:00`);
    if (entryDate > new Date()) return fail("Tanggal order tidak boleh melewati hari ini");
    const data = { name: d.name, orderDate: new Date(d.orderDate), source: d.source };
    await db.poProduct.create({
      data: {
        ...data,
        orderBags: d.orderBags,
        stockBags: d.orderBags,
        entries: { create: { type: "MASUK", fromOrder: true, bags: d.orderBags, party: d.source, entryDate, userId: user.id } },
      },
    });
    return done(`${poLabel(data)}: ${d.orderBags} karung masuk ke stok PO`, "/dashboard/produk-po", "/dashboard/stok-po", "/dashboard/stok-po/catat");
  });
}

// Karung masuk hanya lewat addPoProduct, jadi di sini cukup karung keluar.
export async function recordPoOut(_prev: ActionState, form: FormData): Promise<ActionState> {
  return guard(async () => {
    const user = await requirePermission("stok-po.tambah");
    const { productId, bags, party, destination, ...d } = z
      .object({
        productId: int("Produk PO"),
        bags: int("Jumlah karung").max(1_000_000, "Jumlah karung terlalu besar"),
        party: z.string().trim().min(3, "Nama penerima minimal 3 karakter").max(120, "Nama penerima maksimal 120 karakter"),
        destination: z.string().trim().min(3, "Tujuan minimal 3 karakter").max(255, "Tujuan maksimal 255 karakter"),
        entryDate: z.iso.date("Tanggal tidak valid"),
        note: z.string().trim().max(255, "Catatan maksimal 255 karakter").optional(),
      })
      .parse(Object.fromEntries(form));
    const entryDate = new Date(`${d.entryDate}T00:00:00`);
    if (entryDate > new Date()) return fail("Tanggal tidak boleh melewati hari ini");
    const product = await db.poProduct.findUnique({ where: { id: productId } });
    if (!product) return fail("Produk PO tidak ditemukan");

    const saved = await db.$transaction(async (tx) => {
      // syarat stok ikut di where agar dua pencatatan bersamaan tidak membuat stok minus
      const updated = await tx.poProduct.updateMany({
        where: { id: productId, stockBags: { gte: bags } },
        data: { stockBags: { decrement: bags } },
      });
      if (updated.count === 0) return false;
      await tx.poEntry.create({ data: { type: "KELUAR", productId, bags, party, destination, note: d.note || null, entryDate, userId: user.id } });
      return true;
    });
    if (!saved) return fail(`Stok ${poLabel(product)} tidak cukup, sisa ${product.stockBags} karung`);
    return done(`${bags} karung ${product.name} dicatat keluar untuk ${party}`, "/dashboard/stok-po", "/dashboard/stok-po/catat", "/dashboard/produk-po");
  });
}

// ---------- Stock opname ----------

export async function recordOpname(_prev: ActionState, form: FormData): Promise<ActionState> {
  return guard(async () => {
    const user = await requirePermission("opname.tambah");
    const data = z
      .object({
        warehouseId: int("Gudang"),
        physicalBags: z.coerce.number().int().min(0, "Hitungan fisik tidak boleh negatif"),
        note: z.string().trim().max(255).optional(),
      })
      .parse(Object.fromEntries(form));
    if (!canAccessWarehouse(user, data.warehouseId)) return fail("Anda tidak punya akses ke gudang ini");
    const photoPath = await saveUpload(form.get("photo"));
    const system = await db.batch.aggregate({ where: { warehouseId: data.warehouseId }, _sum: { currentBags: true } });
    await db.stockOpname.create({
      data: {
        warehouseId: data.warehouseId, countedAt: new Date(), systemBags: system._sum.currentBags ?? 0,
        physicalBags: data.physicalBags, note: data.note, photoPath, countedById: user.id,
      },
    });
    return done("Hasil opname terkirim, menunggu verifikasi auditor", "/dashboard/opname");
  });
}

export async function verifyOpname(_prev: ActionState, form: FormData): Promise<ActionState> {
  return guard(async () => {
    const user = await requirePermission("opname.verifikasi");
    const id = int("Opname").parse(form.get("id"));
    const op = await db.stockOpname.findUniqueOrThrow({ where: { id } });
    if (op.verifiedAt) return fail("Opname ini sudah diverifikasi");
    const diff = op.physicalBags - op.systemBags;
    await db.$transaction(async (tx) => {
      await tx.stockOpname.update({ where: { id }, data: { verifiedById: user.id, verifiedAt: new Date() } });
      if (diff === 0) return;
      // selisih dibebankan ke batch terbesar; detail per batch dicatat di catatan opname
      const batch = await tx.batch.findFirst({
        where: { warehouseId: op.warehouseId, currentBags: { gte: Math.max(0, -diff) } },
        orderBy: { currentBags: "desc" },
      });
      if (!batch) return;
      await tx.batch.update({ where: { id: batch.id }, data: { currentBags: { increment: diff } } });
      await tx.stockMovement.create({
        data: {
          type: "OPNAME", warehouseId: op.warehouseId, batchId: batch.id, productId: batch.productId,
          bagsDelta: diff, note: `Penyesuaian opname #${op.id}`, userId: user.id,
        },
      });
    });
    return done(diff === 0 ? "Opname sesuai, terverifikasi" : `Terverifikasi, stok disesuaikan ${diff > 0 ? "+" : ""}${diff} karung`, "/dashboard/opname", "/dashboard/stok");
  });
}

// ---------- Setoran bagi hasil ----------

export async function markSalePaid(_prev: ActionState, form: FormData): Promise<ActionState> {
  return guard(async () => {
    const user = await requirePermission("setoran.tambah");
    const id = int("Penjualan").parse(form.get("saleId"));
    const sale = await db.sale.findUniqueOrThrow({ where: { id }, include: { warehouse: true } });
    if (!canAccessWarehouse(user, sale.warehouseId)) return fail("Anda tidak punya akses ke gudang ini");
    if (sale.paidAt) return fail("Penjualan ini sudah lunas");
    const now = new Date();
    await db.$transaction(async (tx) => {
      await tx.sale.update({ where: { id }, data: { paidAt: now } });
      if (sale.warehouse.settlementMode === "REALTIME") {
        await createSettlement(tx, {
          warehouseId: sale.warehouseId, centralSharePct: sale.warehouse.centralSharePct, gross: sale.amount,
          periodStart: now, periodEnd: now, dueDate: realtimeDueDate(now), saleId: sale.id,
        });
      }
    });
    return done(`${sale.invoiceNo} ditandai lunas`, "/dashboard/setoran");
  });
}

/** Rekap penjualan lunas yang belum masuk tagihan termin menjadi satu kewajiban setor. */
export async function createTerminSettlement(_prev: ActionState, form: FormData): Promise<ActionState> {
  return guard(async () => {
    await requirePermission("setoran.verifikasi");
    const warehouseId = int("Gudang").parse(form.get("warehouseId"));
    const wh = await db.warehouse.findUniqueOrThrow({ where: { id: warehouseId } });
    if (wh.settlementMode !== "TERMIN") return fail("Gudang ini memakai setoran per transaksi");
    const last = await db.settlement.findFirst({ where: { warehouseId, saleId: null }, orderBy: { periodEnd: "desc" } });
    const periodStart = last ? new Date(last.periodEnd.getTime() + 1) : new Date(0);
    const now = new Date();
    const agg = await db.sale.aggregate({
      where: { warehouseId, paidAt: { gt: periodStart, lte: now } },
      _sum: { amount: true },
      _min: { paidAt: true },
    });
    const gross = agg._sum.amount ?? 0;
    if (gross === 0) return fail("Belum ada penjualan lunas baru sejak tagihan terakhir");
    if (wh.terminSchedule === "OMZET" && wh.terminThreshold && gross < wh.terminThreshold) {
      return fail(`Omzet baru ${gross.toLocaleString("id-ID")} belum mencapai ambang termin`);
    }
    await db.$transaction((tx) =>
      createSettlement(tx, {
        warehouseId, centralSharePct: wh.centralSharePct, gross,
        periodStart: agg._min.paidAt ?? periodStart, periodEnd: now,
        dueDate: terminDueDate(now, wh.terminSchedule ?? "MINGGUAN"),
      }),
    );
    return done(`Tagihan termin ${wh.name} dibuat`, "/dashboard/setoran");
  });
}

export async function uploadSettlementProof(_prev: ActionState, form: FormData): Promise<ActionState> {
  return guard(async () => {
    const user = await requirePermission("setoran.tambah");
    const id = int("Setoran").parse(form.get("id"));
    const s = await db.settlement.findUniqueOrThrow({ where: { id } });
    if (!canAccessWarehouse(user, s.warehouseId)) return fail("Anda tidak punya akses ke gudang ini");
    if (s.status === "LUNAS") return fail("Setoran ini sudah lunas");
    const proofPath = await saveUpload(form.get("proof"));
    if (!proofPath) return fail("Pilih foto atau PDF bukti transfer");
    await db.settlement.update({
      where: { id },
      data: { proofPath, paidAt: new Date(), paidById: user.id, status: "MENUNGGU_VERIFIKASI" },
    });
    return done("Bukti transfer terkirim, menunggu verifikasi finance", "/dashboard/setoran");
  });
}

export async function verifySettlement(_prev: ActionState, form: FormData): Promise<ActionState> {
  return guard(async () => {
    const user = await requirePermission("setoran.verifikasi");
    const id = int("Setoran").parse(form.get("id"));
    const approve = form.get("decision") === "terima";
    const s = await db.settlement.findUniqueOrThrow({ where: { id } });
    if (s.status !== "MENUNGGU_VERIFIKASI") return fail("Setoran ini tidak sedang menunggu verifikasi");
    await db.settlement.update({
      where: { id },
      data: approve
        ? { status: "LUNAS", verifiedById: user.id, verifiedAt: new Date() }
        : // bukti ditolak: kembali ke status sesuai jatuh tempo, bukti lama dibuang
          { status: s.dueDate < new Date() ? "TERLAMBAT" : "BELUM_JATUH_TEMPO", paidAt: null, proofPath: null },
    });
    return done(approve ? "Setoran diverifikasi lunas" : "Bukti ditolak, pengelola perlu mengunggah ulang", "/dashboard/setoran");
  });
}

// ---------- Target & penalti ----------

export async function saveTarget(_prev: ActionState, form: FormData): Promise<ActionState> {
  return guard(async () => {
    await requirePermission("target.tambah");
    const data = z
      .object({
        warehouseId: int("Gudang"),
        month: z.string().regex(/^\d{4}-\d{2}$/, "Format bulan YYYY-MM"),
        targetBags: int("Target karung"),
        targetRevenue: z.coerce.number().int().min(0),
      })
      .parse(Object.fromEntries(form));
    await db.monthlyTarget.upsert({
      where: { warehouseId_month: { warehouseId: data.warehouseId, month: data.month } },
      create: data,
      update: { targetBags: data.targetBags, targetRevenue: data.targetRevenue },
    });
    return done("Target tersimpan", "/dashboard/target");
  });
}

/** Hitung penalti semua gudang untuk satu bulan yang sudah lewat. Aman dijalankan ulang. */
export async function closeMonth(_prev: ActionState, form: FormData): Promise<ActionState> {
  return guard(async () => {
    await requirePermission("target.verifikasi");
    const month = z.string().regex(/^\d{4}-\d{2}$/).parse(form.get("month"));
    if (month >= monthKey(new Date())) return fail("Bulan berjalan belum bisa ditutup");
    const { start, end } = monthRange(month);
    const [tiers, targets] = await Promise.all([listTiers(), db.monthlyTarget.findMany({ where: { month }, include: { warehouse: true } })]);
    let created = 0;
    for (const t of targets) {
      const exists = await db.penalty.findUnique({ where: { warehouseId_month: { warehouseId: t.warehouseId, month } } });
      if (exists) continue;
      const agg = await db.sale.aggregate({
        where: { warehouseId: t.warehouseId, soldAt: { gte: start, lt: end } },
        _sum: { totalBags: true, amount: true },
      });
      const bags = agg._sum.totalBags ?? 0;
      const revenue = agg._sum.amount ?? 0;
      const pct = achievementPct(bags, revenue, t.targetBags, t.targetRevenue);
      const p = computePenalty(pct, revenue, t.warehouse.centralSharePct, tiers);
      if (!p) continue;
      await db.penalty.create({
        data: {
          warehouseId: t.warehouseId, month, achievementPct: pct, tierLabel: p.tier.label,
          fineAmount: p.fineAmount, shareCutAmount: p.shareCutAmount, totalAmount: p.totalAmount, escalate: p.tier.escalate,
        },
      });
      created++;
    }
    return done(created ? `${created} penalti baru dihitung untuk ${month}` : `Tidak ada penalti baru untuk ${month}`, "/dashboard/target");
  });
}

export async function overridePenalty(_prev: ActionState, form: FormData): Promise<ActionState> {
  return guard(async () => {
    const user = await requirePermission("target.ubah");
    const data = z
      .object({ id: int("Penalti"), reason: z.string().trim().min(10, "Alasan pembatalan minimal 10 karakter").max(255) })
      .parse(Object.fromEntries(form));
    const p = await db.penalty.findUniqueOrThrow({ where: { id: data.id }, include: { settlement: true } });
    if (p.status === "DIBATALKAN") return fail("Penalti sudah dibatalkan");
    if (p.settlement?.status === "LUNAS") return fail("Tagihan penalti sudah lunas; buat kredit manual di setoran berikutnya");
    await db.$transaction(async (tx) => {
      await tx.penalty.update({
        where: { id: p.id },
        data: { status: "DIBATALKAN", overrideReason: data.reason, overrideById: user.id },
      });
      if (p.settlementId) {
        await tx.settlement.update({
          where: { id: p.settlementId },
          data: { penaltyAmount: { decrement: p.totalAmount }, amountDue: { decrement: p.totalAmount } },
        });
      }
    });
    return done("Penalti dibatalkan dan tagihan disesuaikan", "/dashboard/target", "/dashboard/setoran");
  });
}

// ---------- Pengaturan ----------

export async function saveWeights(_prev: ActionState, form: FormData): Promise<ActionState> {
  return guard(async () => {
    await requirePermission("pengaturan.ubah");
    const weights = await db.kpiWeight.findMany();
    const values = weights.map((w) => ({ key: w.key, weight: z.coerce.number().int().min(0).max(100).parse(form.get(w.key)) }));
    const total = values.reduce((s, v) => s + v.weight, 0);
    if (total !== 100) return fail(`Total bobot harus 100, sekarang ${total}`);
    await db.$transaction(values.map((v) => db.kpiWeight.update({ where: { key: v.key }, data: { weight: v.weight } })));
    return done("Bobot KPI disimpan", "/dashboard/peringkat", "/dashboard/pengaturan");
  });
}

export async function saveTier(_prev: ActionState, form: FormData): Promise<ActionState> {
  return guard(async () => {
    await requirePermission("pengaturan.ubah");
    const d = z
      .object({
        id: int("Jenjang"),
        label: z.string().trim().min(3),
        minPct: z.coerce.number().int().min(0).max(100),
        maxPct: z.coerce.number().int().min(0).max(100),
        fineAmount: z.coerce.number().int().min(0),
        shareCutPct: z.coerce.number().int().min(0).max(100),
        escalate: z.literal("on").optional(),
      })
      .parse(Object.fromEntries(form));
    if (d.minPct > d.maxPct) return fail("Batas bawah tidak boleh di atas batas atas");
    await db.penaltyTier.update({
      where: { id: d.id },
      data: { label: d.label, minPct: d.minPct, maxPct: d.maxPct, fineAmount: d.fineAmount, shareCutPct: d.shareCutPct, escalate: !!d.escalate },
    });
    return done(`Jenjang "${d.label}" disimpan`, "/dashboard/pengaturan");
  });
}

export async function saveWarehouseScheme(_prev: ActionState, form: FormData): Promise<ActionState> {
  return guard(async () => {
    await requirePermission("pengaturan.ubah");
    const d = z
      .object({
        id: int("Gudang"),
        settlementMode: z.enum(["REALTIME", "TERMIN"]),
        terminSchedule: z.enum(["HARIAN", "MINGGUAN", "OMZET"]).optional(),
        terminThreshold: z.coerce.number().int().min(0).optional(),
        centralSharePct: z.coerce.number().int().min(0).max(100),
      })
      .parse(Object.fromEntries([...form].filter(([, v]) => v !== "")));
    if (d.settlementMode === "TERMIN" && !d.terminSchedule) return fail("Pilih jadwal termin");
    await db.warehouse.update({
      where: { id: d.id },
      data: {
        settlementMode: d.settlementMode,
        terminSchedule: d.settlementMode === "TERMIN" ? d.terminSchedule : null,
        terminThreshold: d.terminSchedule === "OMZET" ? d.terminThreshold ?? null : null,
        centralSharePct: d.centralSharePct,
      },
    });
    return done("Skema setoran gudang disimpan", "/dashboard/pengaturan", "/dashboard/setoran");
  });
}

// ---------- Evaluasi alih kelola ----------

export async function addAuditNote(_prev: ActionState, form: FormData): Promise<ActionState> {
  return guard(async () => {
    const user = await requirePermission("peringkat.tambah");
    const d = z
      .object({ warehouseId: int("Gudang"), note: z.string().trim().min(10, "Catatan minimal 10 karakter").max(2000) })
      .parse(Object.fromEntries(form));
    await db.auditNote.create({ data: { warehouseId: d.warehouseId, authorId: user.id, note: d.note } });
    return done("Catatan audit ditambahkan", `/dashboard/peringkat/${d.warehouseId}`);
  });
}

export async function requestDecision(_prev: ActionState, form: FormData): Promise<ActionState> {
  return guard(async () => {
    const user = await requirePermission("peringkat.tambah");
    const d = z
      .object({
        warehouseId: int("Gudang"),
        decision: z.enum(["PERTAHANKAN", "GANTI_PENGELOLA", "RELOKASI_STOK"]),
        reason: z.string().trim().min(15, "Alasan keputusan minimal 15 karakter"),
      })
      .parse(Object.fromEntries(form));
    const open = await db.takeoverDecision.findFirst({ where: { warehouseId: d.warehouseId, status: "DIAJUKAN" } });
    if (open) return fail("Masih ada usulan yang menunggu persetujuan");
    await db.takeoverDecision.create({ data: { ...d, requestedById: user.id } });
    return done("Usulan keputusan diajukan", `/dashboard/peringkat/${d.warehouseId}`);
  });
}

export async function decideDecision(_prev: ActionState, form: FormData): Promise<ActionState> {
  return guard(async () => {
    const user = await requirePermission("peringkat.verifikasi");
    const id = int("Usulan").parse(form.get("id"));
    const approve = form.get("decision") === "setuju";
    const d = await db.takeoverDecision.findUniqueOrThrow({ where: { id } });
    if (d.status !== "DIAJUKAN") return fail("Usulan ini sudah diputuskan");
    await db.takeoverDecision.update({
      where: { id },
      data: { status: approve ? "DISETUJUI" : "DITOLAK", approvedById: user.id, decidedAt: new Date() },
    });
    return done(approve ? "Keputusan disetujui" : "Usulan ditolak", `/dashboard/peringkat/${d.warehouseId}`);
  });
}
