"use server";

// Edit dan hapus data yang sudah tercatat. Butuh izin ubah pada menunya, dan setiap
// perubahan jumlah ikut menyesuaikan stok serta tagihan dalam satu transaksi.

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/auth";
import type { Permission } from "@/lib/access";
import { guard, int, type ActionResult } from "@/lib/action-helpers";
import { isoDate } from "@/lib/format";
import { PO_PRODUCT_NAMES, PO_SOURCES, poLabel } from "@/lib/po";
import type { Prisma } from "@/generated/prisma/client";

type Tx = Prisma.TransactionClient;
type Handler<T> = (tx: Tx, input: T) => Promise<string>;

const id = int("Data");
const rupiahInt = (label: string) => z.coerce.number({ message: `${label} wajib angka` }).int(`${label} harus angka bulat`).min(0, `${label} tidak boleh negatif`).max(2_000_000_000, `${label} terlalu besar`);
const text = (label: string, min: number, max: number) => z.string().trim().min(min, `${label} minimal ${min} karakter`).max(max, `${label} maksimal ${max} karakter`);
const optional = (label: string, max: number) => z.string().trim().max(max, `${label} maksimal ${max} karakter`).optional().transform((v) => v || null);
const day = z.iso.date("Tanggal tidak valid");

/** Periksa hak akses, validasi isian, lalu jalankan dalam satu transaksi. Galat membatalkan semuanya. */
async function run<S extends z.ZodType>(permission: Permission, schema: S, form: FormData, handler: Handler<z.output<S>>): Promise<ActionResult> {
  return guard(async () => {
    await requirePermission(permission);
    const input = schema.parse(Object.fromEntries(form));
    const message = await db.$transaction((tx) => handler(tx, input));
    revalidatePath("/dashboard", "layout");
    return { ok: true, message };
  });
}

function found<T>(row: T | null): T {
  if (!row) throw new Error("Data tidak ditemukan, mungkin sudah dihapus. Muat ulang halaman.");
  return row;
}

/** Tanggal baru dari input; jam asli dipertahankan bila harinya tidak berubah. */
function pastDay(value: string, old: Date) {
  if (isoDate(old) === value) return old;
  const d = new Date(`${value}T00:00:00`);
  if (d > new Date()) throw new Error("Tanggal tidak boleh melewati hari ini");
  return d;
}

/** Ubah sisa batch tanpa pernah membuatnya minus. */
async function shiftBatch(tx: Tx, batchId: number, diff: number, alsoInitial = false) {
  if (diff === 0) return;
  const res = await tx.batch.updateMany({
    where: { id: batchId, currentBags: { gte: Math.max(0, -diff) } },
    data: { currentBags: { increment: diff }, ...(alsoInitial ? { initialBags: { increment: diff } } : {}) },
  });
  if (res.count === 0) throw new Error("Tidak bisa: karung dari batch ini sudah terpakai, sisa stok akan menjadi minus");
}

async function removeBatch(tx: Tx, batchId: number) {
  const batch = found(await tx.batch.findUnique({ where: { id: batchId } }));
  const used = await tx.stockMovement.count({ where: { batchId, type: { not: "MASUK" } } });
  if (used > 0) throw new Error(`Batch ${batch.code} sudah punya ${used} mutasi lain, jadi tidak bisa dihapus`);
  await tx.stockMovement.deleteMany({ where: { batchId } });
  await tx.batch.delete({ where: { id: batchId } });
  return `Batch ${batch.code} dihapus`;
}

async function removeSettlement(tx: Tx, settlementId: number) {
  // penalti dilepas supaya ikut ditagihkan lagi di setoran berikutnya
  await tx.penalty.updateMany({ where: { settlementId }, data: { settlementId: null } });
  await tx.settlement.delete({ where: { id: settlementId } });
}

async function removeSale(tx: Tx, saleId: number) {
  const sale = found(await tx.sale.findUnique({ where: { id: saleId }, include: { settlement: true, movements: true } }));
  if (sale.settlement?.status === "LUNAS" || sale.settlement?.status === "MENUNGGU_VERIFIKASI") {
    throw new Error(`Setoran ${sale.invoiceNo} sudah dibayar atau sedang diverifikasi, jadi penjualannya tidak bisa dihapus`);
  }
  if (sale.paidAt && !sale.settlement) {
    const billed = await tx.settlement.count({
      where: { warehouseId: sale.warehouseId, saleId: null, periodStart: { lte: sale.paidAt }, periodEnd: { gte: sale.paidAt } },
    });
    if (billed) throw new Error(`${sale.invoiceNo} sudah masuk tagihan termin, jadi tidak bisa dihapus`);
  }
  for (const m of sale.movements) await shiftBatch(tx, m.batchId, -m.bagsDelta);
  await tx.stockMovement.deleteMany({ where: { saleId } });
  if (sale.settlement) await removeSettlement(tx, sale.settlement.id);
  await tx.sale.delete({ where: { id: saleId } });
  return `Penjualan ${sale.invoiceNo} dihapus, ${sale.totalBags} karung kembali ke stok`;
}

// ---------- Batch & mutasi ----------

export async function updateBatch(_prev: ActionResult, form: FormData) {
  return run("stok.ubah",
    z.object({ id, source: text("Sumber pasokan", 3, 120), receivedAt: day, condition: z.enum(["BAIK", "RUSAK", "KURANG_BERAT"]) }),
    form,
    async (tx, d) => {
      const old = found(await tx.batch.findUnique({ where: { id: d.id } }));
      await tx.batch.update({ where: { id: d.id }, data: { source: d.source, condition: d.condition, receivedAt: pastDay(d.receivedAt, old.receivedAt) } });
      await tx.stockMovement.updateMany({ where: { batchId: d.id, type: "MASUK" }, data: { condition: d.condition } });
      return `Batch ${old.code} diperbarui`;
    },
  );
}

export async function deleteBatch(_prev: ActionResult, form: FormData) {
  return run("stok.ubah", z.object({ id }), form, (tx, d) => removeBatch(tx, d.id));
}

export async function updateMovement(_prev: ActionResult, form: FormData) {
  return run("mutasi.ubah", z.object({ id, bags: int("Jumlah karung").max(1_000_000, "Jumlah karung terlalu besar").optional(), note: optional("Catatan", 255) }), form, async (tx, d) => {
    const m = found(await tx.stockMovement.findUnique({ where: { id: d.id } }));
    const editable = m.type === "MASUK" || m.type === "RETUR";
    const bags = editable && d.bags ? d.bags : m.bagsDelta;
    await shiftBatch(tx, m.batchId, bags - m.bagsDelta, m.type === "MASUK");
    await tx.stockMovement.update({ where: { id: m.id }, data: { bagsDelta: bags, note: d.note } });
    return "Mutasi diperbarui";
  });
}

export async function deleteMovement(_prev: ActionResult, form: FormData) {
  return run("mutasi.ubah", z.object({ id }), form, async (tx, d) => {
    const m = found(await tx.stockMovement.findUnique({ where: { id: d.id } }));
    if (m.type === "MASUK") return removeBatch(tx, m.batchId);
    if (m.saleId) return removeSale(tx, m.saleId);
    await shiftBatch(tx, m.batchId, -m.bagsDelta);
    await tx.stockMovement.delete({ where: { id: m.id } });
    return "Mutasi dihapus dan stok disesuaikan";
  });
}

// ---------- Opname ----------

export async function updateOpname(_prev: ActionResult, form: FormData) {
  return run("opname.ubah",
    z.object({ id, physicalBags: z.coerce.number().int().min(0, "Hitungan fisik tidak boleh negatif").optional(), note: optional("Catatan", 255) }),
    form,
    async (tx, d) => {
      const o = found(await tx.stockOpname.findUnique({ where: { id: d.id } }));
      // setelah diverifikasi, angka sudah dipakai menyesuaikan stok; tinggal catatannya yang boleh berubah
      await tx.stockOpname.update({ where: { id: o.id }, data: { note: d.note, physicalBags: o.verifiedAt ? o.physicalBags : d.physicalBags ?? o.physicalBags } });
      return "Opname diperbarui";
    },
  );
}

export async function deleteOpname(_prev: ActionResult, form: FormData) {
  return run("opname.ubah", z.object({ id }), form, async (tx, d) => {
    found(await tx.stockOpname.findUnique({ where: { id: d.id } }));
    await tx.stockOpname.delete({ where: { id: d.id } });
    return "Opname dihapus";
  });
}

// ---------- Setoran & penjualan ----------

export async function updateSettlement(_prev: ActionResult, form: FormData) {
  return run("setoran.ubah", z.object({ id, dueDate: day, centralShare: rupiahInt("Porsi pusat") }), form, async (tx, d) => {
    const s = found(await tx.settlement.findUnique({ where: { id: d.id } }));
    if (s.status === "LUNAS" || s.status === "MENUNGGU_VERIFIKASI") throw new Error("Setoran yang sudah dibayar tidak bisa diubah");
    if (d.centralShare > s.grossRevenue) throw new Error("Porsi pusat tidak boleh melebihi omzet");
    const dueDate = isoDate(s.dueDate) === d.dueDate ? s.dueDate : new Date(`${d.dueDate}T23:59:59`);
    await tx.settlement.update({
      where: { id: s.id },
      data: { dueDate, centralShare: d.centralShare, amountDue: d.centralShare + s.penaltyAmount, status: dueDate < new Date() ? "TERLAMBAT" : "BELUM_JATUH_TEMPO" },
    });
    return "Tagihan setoran diperbarui";
  });
}

export async function deleteSettlement(_prev: ActionResult, form: FormData) {
  return run("setoran.ubah", z.object({ id }), form, async (tx, d) => {
    const s = found(await tx.settlement.findUnique({ where: { id: d.id } }));
    if (s.status === "LUNAS" || s.status === "MENUNGGU_VERIFIKASI") throw new Error("Setoran yang sudah dibayar tidak bisa dihapus");
    if (s.saleId) {
      await removeSettlement(tx, s.id);
      await tx.sale.update({ where: { id: s.saleId }, data: { paidAt: null } });
      return "Tagihan dihapus, penjualannya kembali ke daftar belum lunas";
    }
    // tagihan termin berikutnya dihitung sejak tagihan terakhir; menghapus yang di tengah membuat omzetnya hilang
    const later = await tx.settlement.count({ where: { warehouseId: s.warehouseId, saleId: null, periodEnd: { gt: s.periodEnd } } });
    if (later) throw new Error("Hanya tagihan termin terbaru yang bisa dihapus, supaya omzetnya bisa ditagihkan ulang");
    await removeSettlement(tx, s.id);
    return "Tagihan termin dihapus, omzetnya masuk ke tagihan berikutnya";
  });
}

export async function updateSale(_prev: ActionResult, form: FormData) {
  return run("setoran.ubah", z.object({ id, buyer: text("Nama pembeli", 3, 120), soldAt: day }), form, async (tx, d) => {
    const s = found(await tx.sale.findUnique({ where: { id: d.id } }));
    await tx.sale.update({ where: { id: s.id }, data: { buyer: d.buyer, soldAt: pastDay(d.soldAt, s.soldAt) } });
    return `Penjualan ${s.invoiceNo} diperbarui`;
  });
}

export async function deleteSale(_prev: ActionResult, form: FormData) {
  return run("setoran.ubah", z.object({ id }), form, (tx, d) => removeSale(tx, d.id));
}

// ---------- Target, penalti, jenjang ----------

export async function deleteTarget(_prev: ActionResult, form: FormData) {
  return run("target.ubah", z.object({ id }), form, async (tx, d) => {
    found(await tx.monthlyTarget.findUnique({ where: { id: d.id } }));
    await tx.monthlyTarget.delete({ where: { id: d.id } });
    return "Target dihapus";
  });
}

async function openPenalty(tx: Tx, penaltyId: number) {
  const p = found(await tx.penalty.findUnique({ where: { id: penaltyId }, include: { settlement: true } }));
  if (p.settlement?.status === "LUNAS" || p.settlement?.status === "MENUNGGU_VERIFIKASI") throw new Error("Penalti ini sudah dibayar lewat setoran, jadi tidak bisa diubah atau dihapus");
  return p;
}

async function shiftPenaltyBill(tx: Tx, settlementId: number | null, diff: number) {
  if (!settlementId || diff === 0) return;
  await tx.settlement.update({ where: { id: settlementId }, data: { penaltyAmount: { increment: diff }, amountDue: { increment: diff } } });
}

export async function updatePenalty(_prev: ActionResult, form: FormData) {
  return run("target.ubah", z.object({ id, fineAmount: rupiahInt("Denda"), shareCutAmount: rupiahInt("Potongan") }), form, async (tx, d) => {
    const p = await openPenalty(tx, d.id);
    if (p.status !== "AKTIF") throw new Error("Penalti yang sudah dibatalkan tidak bisa diubah");
    const totalAmount = d.fineAmount + d.shareCutAmount;
    await tx.penalty.update({ where: { id: p.id }, data: { fineAmount: d.fineAmount, shareCutAmount: d.shareCutAmount, totalAmount } });
    await shiftPenaltyBill(tx, p.settlementId, totalAmount - p.totalAmount);
    return "Penalti dan tagihannya diperbarui";
  });
}

export async function deletePenalty(_prev: ActionResult, form: FormData) {
  return run("target.ubah", z.object({ id }), form, async (tx, d) => {
    const p = await openPenalty(tx, d.id);
    if (p.status === "AKTIF") await shiftPenaltyBill(tx, p.settlementId, -p.totalAmount);
    await tx.penalty.delete({ where: { id: p.id } });
    return "Penalti dihapus dan tagihannya disesuaikan";
  });
}

export async function deleteTier(_prev: ActionResult, form: FormData) {
  return run("pengaturan.ubah", z.object({ id }), form, async (tx, d) => {
    const t = found(await tx.penaltyTier.findUnique({ where: { id: d.id } }));
    if ((await tx.penaltyTier.count()) <= 1) throw new Error("Minimal harus ada satu jenjang penalti");
    await tx.penaltyTier.delete({ where: { id: t.id } });
    return `Jenjang "${t.label}" dihapus`;
  });
}

// ---------- Gudang ----------

export async function updateWarehouse(_prev: ActionResult, form: FormData) {
  return run("pengaturan.ubah",
    z.object({
      id,
      name: text("Nama gudang", 3, 120),
      region: text("Wilayah", 2, 80),
      address: text("Alamat", 3, 255),
      capacityBags: int("Kapasitas"),
      marketDemandBags: int("Permintaan pasar"),
    }),
    form,
    async (tx, { id: warehouseId, ...data }) => {
      found(await tx.warehouse.findUnique({ where: { id: warehouseId } }));
      await tx.warehouse.update({ where: { id: warehouseId }, data });
      return `${data.name} diperbarui`;
    },
  );
}

export async function deleteWarehouse(_prev: ActionResult, form: FormData) {
  return run("pengaturan.ubah", z.object({ id }), form, async (tx, d) => {
    const w = found(
      await tx.warehouse.findUnique({
        where: { id: d.id },
        include: { _count: { select: { batches: true, movements: true, sales: true, opnames: true, settlements: true, penalties: true, auditNotes: true, decisions: true } } },
      }),
    );
    if (Object.values(w._count).some((n) => n > 0)) throw new Error(`${w.name} masih punya riwayat stok atau transaksi, jadi tidak bisa dihapus`);
    await tx.user.updateMany({ where: { warehouseId: w.id }, data: { warehouseId: null, active: false } });
    await tx.monthlyTarget.deleteMany({ where: { warehouseId: w.id } });
    await tx.warehouse.delete({ where: { id: w.id } });
    return `${w.name} dihapus`;
  });
}

// ---------- Evaluasi ----------

export async function updateAuditNote(_prev: ActionResult, form: FormData) {
  return run("peringkat.ubah", z.object({ id, note: text("Catatan", 10, 2000) }), form, async (tx, d) => {
    found(await tx.auditNote.findUnique({ where: { id: d.id } }));
    await tx.auditNote.update({ where: { id: d.id }, data: { note: d.note } });
    return "Catatan audit diperbarui";
  });
}

export async function deleteAuditNote(_prev: ActionResult, form: FormData) {
  return run("peringkat.ubah", z.object({ id }), form, async (tx, d) => {
    found(await tx.auditNote.findUnique({ where: { id: d.id } }));
    await tx.auditNote.delete({ where: { id: d.id } });
    return "Catatan audit dihapus";
  });
}

async function pendingDecision(tx: Tx, decisionId: number) {
  const row = found(await tx.takeoverDecision.findUnique({ where: { id: decisionId } }));
  if (row.status !== "DIAJUKAN") throw new Error("Usulan yang sudah diputuskan tidak bisa diubah atau dihapus");
  return row;
}

export async function updateDecision(_prev: ActionResult, form: FormData) {
  return run("peringkat.ubah", z.object({ id, decision: z.enum(["PERTAHANKAN", "GANTI_PENGELOLA", "RELOKASI_STOK"]), reason: text("Alasan", 15, 2000) }), form, async (tx, d) => {
    await pendingDecision(tx, d.id);
    await tx.takeoverDecision.update({ where: { id: d.id }, data: { decision: d.decision, reason: d.reason } });
    return "Usulan diperbarui";
  });
}

export async function deleteDecision(_prev: ActionResult, form: FormData) {
  return run("peringkat.ubah", z.object({ id }), form, async (tx, d) => {
    await pendingDecision(tx, d.id);
    await tx.takeoverDecision.delete({ where: { id: d.id } });
    return "Usulan dihapus";
  });
}

// ---------- PO pupuk ----------

async function shiftPoStock(tx: Tx, productId: number, diff: number) {
  if (diff === 0) return;
  const res = await tx.poProduct.updateMany({
    where: { id: productId, stockBags: { gte: Math.max(0, -diff) } },
    data: { stockBags: { increment: diff } },
  });
  if (res.count === 0) throw new Error("Tidak bisa: sisa stok PO akan menjadi minus");
}

async function outgoingEntry(tx: Tx, entryId: number) {
  const e = found(await tx.poEntry.findUnique({ where: { id: entryId } }));
  if (e.type !== "KELUAR") throw new Error("Karung masuk diubah lewat menu Tambah Produk PO");
  return e;
}

export async function updatePoEntry(_prev: ActionResult, form: FormData) {
  return run("stok-po.ubah",
    z.object({
      id,
      bags: int("Jumlah karung").max(1_000_000, "Jumlah karung terlalu besar"),
      party: text("Nama penerima", 3, 120),
      destination: text("Tujuan", 3, 255),
      entryDate: day,
      note: optional("Catatan", 255),
    }),
    form,
    async (tx, d) => {
      const e = await outgoingEntry(tx, d.id);
      await shiftPoStock(tx, e.productId, e.bags - d.bags);
      await tx.poEntry.update({
        where: { id: e.id },
        data: { bags: d.bags, party: d.party, destination: d.destination, note: d.note, entryDate: pastDay(d.entryDate, e.entryDate) },
      });
      return "Catatan PO diperbarui";
    },
  );
}

export async function deletePoEntry(_prev: ActionResult, form: FormData) {
  return run("stok-po.ubah", z.object({ id }), form, async (tx, d) => {
    const e = await outgoingEntry(tx, d.id);
    await shiftPoStock(tx, e.productId, e.bags);
    await tx.poEntry.delete({ where: { id: e.id } });
    return "Catatan PO dihapus dan stok disesuaikan";
  });
}

export async function updatePoProduct(_prev: ActionResult, form: FormData) {
  return run("produk-po.ubah",
    z.object({
      id,
      name: z.enum(PO_PRODUCT_NAMES, "Pilih nama produk"),
      orderDate: day,
      orderBags: int("Jumlah order").max(1_000_000, "Jumlah order terlalu besar"),
      source: z.enum(PO_SOURCES, "Pilih kantor asal pengambilan"),
    }),
    form,
    async (tx, d) => {
      const old = found(await tx.poProduct.findUnique({ where: { id: d.id }, include: { entries: { where: { fromOrder: true } } } }));
      const entryDate = pastDay(d.orderDate, old.orderDate);
      const data = { name: d.name, orderDate: new Date(d.orderDate), source: d.source };
      await tx.poProduct.update({ where: { id: d.id }, data: { ...data, orderBags: d.orderBags } });

      // stok dan catatan masuk dari order ikut menyesuaikan
      const entry = old.entries[0];
      if (entry) {
        await shiftPoStock(tx, d.id, d.orderBags - entry.bags);
        await tx.poEntry.update({ where: { id: entry.id }, data: { bags: d.orderBags, party: d.source, entryDate } });
      } else {
        // catatan masuknya pernah terhapus: buat ulang supaya stok kembali sesuai jumlah order
        const user = await requirePermission("produk-po.ubah");
        await shiftPoStock(tx, d.id, d.orderBags);
        await tx.poEntry.create({ data: { type: "MASUK", fromOrder: true, productId: d.id, bags: d.orderBags, party: d.source, entryDate, userId: user.id } });
      }
      return `${poLabel(data)} diperbarui`;
    },
  );
}

export async function deletePoProduct(_prev: ActionResult, form: FormData) {
  return run("produk-po.ubah", z.object({ id }), form, async (tx, d) => {
    const p = found(await tx.poProduct.findUnique({ where: { id: d.id } }));
    const used = await tx.poEntry.count({ where: { productId: d.id, fromOrder: false } });
    if (used) throw new Error(`Produk ini masih punya ${used} catatan keluar. Hapus catatannya dulu di Stok PO Pupuk.`);
    await tx.poEntry.deleteMany({ where: { productId: d.id } });
    await tx.poProduct.delete({ where: { id: d.id } });
    return `${poLabel(p)} dihapus`;
  });
}
