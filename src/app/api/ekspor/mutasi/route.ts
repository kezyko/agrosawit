import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { movementWhere } from "@/lib/lists";
import { movementFilterFrom } from "@/lib/filters";
import { csvResponse, toCsv } from "@/lib/csv";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Harus login", { status: 401 });
  // filter sama persis dengan halaman Log Mutasi
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const rows = await db.stockMovement.findMany({
    where: movementWhere(movementFilterFrom(user, sp)),
    include: { product: true, batch: { select: { code: true } }, warehouse: { select: { name: true } }, user: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
    take: 20000,
  });
  const body = toCsv([
    ["Waktu", "Gudang", "Jenis", "Pupuk", "Batch", "Karung", "Ton", "Kondisi", "Catatan", "Petugas"],
    ...rows.map((m) => [
      m.createdAt.toISOString(), m.warehouse.name, m.type, m.product.name, m.batch.code,
      m.bagsDelta, ((m.bagsDelta * m.product.bagWeightKg) / 1000).toString().replace(".", ","),
      m.condition, m.note, m.user.name,
    ]),
  ]);
  return csvResponse(`mutasi-stok-${new Date().toISOString().slice(0, 10)}.csv`, body);
}
