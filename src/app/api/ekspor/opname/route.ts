import { apiUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { pagedOpnames } from "@/lib/lists";
import { opnameFilterFrom, periodLabel } from "@/lib/filters";
import { desimal, num, tanggalJam } from "@/lib/format";
import { opnameAccuracy } from "@/lib/rules";
import { pdfReport, pdfResponse } from "@/lib/pdf";

export async function GET(req: Request) {
  const user = await apiUser("opname.lihat");
  if (user instanceof Response) return user;
  // filter sama persis dengan halaman Stock Opname
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const filter = opnameFilterFrom(user, sp);
  const [{ rows, total, pending }, warehouse] = await Promise.all([
    pagedOpnames(filter, { skip: 0, take: 20000 }),
    filter.warehouseId ? db.warehouse.findUnique({ where: { id: filter.warehouseId }, select: { name: true } }) : null,
  ]);
  const system = rows.reduce((a, o) => a + o.systemBags, 0);
  const physical = rows.reduce((a, o) => a + o.physicalBags, 0);
  const diff = physical - system;
  const signed = (n: number) => `${n > 0 ? "+" : ""}${num(n)}`;
  const avgAcc = rows.length ? rows.reduce((a, o) => a + opnameAccuracy(o.systemBags, o.physicalBags), 0) / rows.length : 100;

  return pdfResponse("stock-opname", pdfReport({
    title: "Laporan Stock Opname",
    filters: [
      ...(warehouse ? [warehouse.name] : []),
      ...(filter.status ? [filter.status === "menunggu" ? "menunggu verifikasi" : "terverifikasi"] : []),
      ...(filter.selisih ? ["hanya yang ada selisih"] : []),
      ...periodLabel(sp),
    ],
    summary: [
      { label: "Jumlah opname", value: num(total) },
      { label: "Menunggu verifikasi", value: num(pending) },
      { label: "Total selisih", value: `${signed(diff)} karung` },
      { label: "Rata-rata akurasi", value: `${desimal(avgAcc)}%` },
    ],
    columns: [
      { label: "No", width: 10 }, { label: "Waktu", width: 30 }, { label: "Gudang", width: 42 },
      { label: "Sistem", align: "right", width: 18 }, { label: "Fisik", align: "right", width: 18 }, { label: "Selisih", align: "right", width: 18 },
      { label: "Akurasi", align: "right", width: 19 }, { label: "Dihitung", width: 30 }, { label: "Catatan" }, { label: "Status", width: 36 },
    ],
    rows: rows.map((o, i) => [
      String(i + 1), tanggalJam(o.countedAt), o.warehouse.name,
      num(o.systemBags), num(o.physicalBags), signed(o.physicalBags - o.systemBags),
      `${desimal(opnameAccuracy(o.systemBags, o.physicalBags))}%`, o.countedBy.name, o.note ?? "-",
      o.verifiedAt ? `Diverifikasi ${o.verifiedBy?.name ?? ""}`.trim() : "Menunggu verifikasi",
    ]),
    total: ["", "Total", "", num(system), num(physical), signed(diff), "", "", "", ""],
    empty: "Tidak ada opname pada filter ini.",
    landscape: true,
    printedBy: user.name,
  }));
}
