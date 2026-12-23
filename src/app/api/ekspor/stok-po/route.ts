import { getCurrentUser } from "@/lib/auth";
import { listPoProducts, pagedPoEntries } from "@/lib/lists";
import { periodLabel, poFilterFrom } from "@/lib/filters";
import { str } from "@/lib/params";
import { num, tanggal } from "@/lib/format";
import { poLabel } from "@/lib/po";
import { pdfReport, pdfResponse } from "@/lib/pdf";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Harus login", { status: 401 });
  if (user.role === "PENGELOLA") return new Response("Tidak punya akses", { status: 403 });
  // filter sama persis dengan halaman Stok PO Pupuk
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const filter = poFilterFrom(sp);
  const products = (await listPoProducts()).filter((p) => !filter.productId || p.id === filter.productId);
  const left = products.reduce((a, p) => a + p.stockBags, 0);
  const productFilter = filter.productId ? [`produk ${products[0] ? poLabel(products[0]) : "tidak ditemukan"}`] : [];

  if (str(sp, "tab") === "sisa") {
    return pdfResponse("sisa-stok-po", pdfReport({
      title: "Sisa Stok PO Pupuk",
      filters: productFilter,
      summary: [
        { label: "Sisa stok PO", value: `${num(left)} karung` },
        { label: "Produk tersedia", value: `${num(products.filter((p) => p.stockBags > 0).length)} dari ${num(products.length)} order` },
      ],
      columns: [{ label: "No", width: 10 }, { label: "Produk" }, { label: "Tanggal order" }, { label: "Diambil dari" }, { label: "Sisa (karung)", align: "right" }],
      rows: products.map((p, i) => [String(i + 1), p.name, tanggal(p.orderDate), p.source || "-", num(p.stockBags)]),
      total: ["", "Total", "", "", num(left)],
      empty: "Tidak ada stok PO pada filter ini.",
      printedBy: user.name,
    }));
  }

  const { rows, total, bags } = await pagedPoEntries(filter, { skip: 0, take: 20000 });
  return pdfResponse("riwayat-po-keluar", pdfReport({
    title: "Riwayat PO Pupuk Keluar",
    filters: [...productFilter, ...periodLabel(sp), ...(filter.q ? [`pencarian "${filter.q}"`] : [])],
    summary: [
      { label: "Karung keluar", value: `${num(bags)} karung` },
      { label: "Jumlah catatan", value: `${num(total)} catatan` },
      { label: "Sisa stok PO saat ini", value: `${num(left)} karung` },
    ],
    columns: [
      { label: "No", width: 10 }, { label: "Tanggal keluar", width: 25 }, { label: "Produk", width: 31 }, { label: "Tanggal order", width: 24 }, { label: "Diambil dari", width: 36 },
      { label: "Karung", align: "right", width: 18 }, { label: "Tujuan" }, { label: "Penerima" }, { label: "Petugas", width: 28 }, { label: "Catatan" },
    ],
    rows: rows.map((e, i) => [
      String(i + 1), tanggal(e.entryDate), e.product.name, tanggal(e.product.orderDate), e.product.source || "-",
      num(e.bags), e.destination ?? "-", e.party, e.user.name, e.note ?? "-",
    ]),
    total: ["", "Total", "", "", "", num(bags), "", "", "", ""],
    empty: "Tidak ada catatan PO keluar pada filter ini.",
    landscape: true,
    printedBy: user.name,
  }));
}
