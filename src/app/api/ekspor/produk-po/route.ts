import { getCurrentUser } from "@/lib/auth";
import { filteredPoProducts, poBagsOut } from "@/lib/lists";
import { periodLabel, poProductFilterFrom } from "@/lib/filters";
import { num, tanggal } from "@/lib/format";
import { pdfReport, pdfResponse } from "@/lib/pdf";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Harus login", { status: 401 });
  if (user.role !== "SUPER_ADMIN") return new Response("Tidak punya akses", { status: 403 });
  // filter sama persis dengan halaman Produk PO
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const filter = poProductFilterFrom(sp);
  const products = await filteredPoProducts(filter);
  const out = await poBagsOut(products.map((p) => p.id));
  const ordered = products.reduce((a, p) => a + p.orderBags, 0);
  const left = products.reduce((a, p) => a + p.stockBags, 0);

  return pdfResponse("produk-po", pdfReport({
    title: "Daftar Produk PO Pupuk",
    filters: [...(filter.name ? [`produk ${filter.name}`] : []), ...(filter.source ? [`diambil dari ${filter.source}`] : []), ...periodLabel(sp)],
    summary: [
      { label: `Total order (${num(products.length)} order)`, value: `${num(ordered)} karung` },
      { label: "Sudah keluar", value: `${num(out.bags)} karung` },
      { label: "Sisa stok", value: `${num(left)} karung` },
    ],
    columns: [
      { label: "No", width: 10 }, { label: "Nama produk" }, { label: "Tanggal order" }, { label: "Diambil dari" },
      { label: "Order (karung)", align: "right" }, { label: "Sisa (karung)", align: "right" },
    ],
    rows: products.map((p, i) => [String(i + 1), p.name, tanggal(p.orderDate), p.source || "-", num(p.orderBags), num(p.stockBags)]),
    total: ["", "Total", "", "", num(ordered), num(left)],
    empty: "Tidak ada produk PO pada filter ini.",
    printedBy: user.name,
  }));
}
