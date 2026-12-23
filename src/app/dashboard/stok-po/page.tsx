import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpFromLine, Boxes, Download, Plus } from "lucide-react";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import { listPoProducts, pagedPoEntries, poRecipients } from "@/lib/lists";
import { poFilterFrom } from "@/lib/filters";
import { countActive, paging, str, withParams } from "@/lib/params";
import { isoDate, num, tanggal } from "@/lib/format";
import { poLabel } from "@/lib/po";
import { buttonVariants } from "@/components/admin/ui/button";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { SearchSelect } from "@/components/dashboard/SearchSelect";
import { RowActions } from "@/components/dashboard/RowActions";
import { deletePoEntry, updatePoEntry } from "@/app/dashboard/manage-actions";
import { Card, Empty, Kpi, PageHeader, Table } from "@/components/dashboard/ui";
import { FilterForm, SearchField } from "@/components/dashboard/Filters";
import { DateField, PerPageField } from "@/components/dashboard/FilterFields";
import { Pagination } from "@/components/dashboard/Pagination";
import { Tabs } from "@/components/dashboard/Tabs";
import { Flash } from "@/components/dashboard/Flash";

async function PoStockPage({ searchParams }: PageProps<"/dashboard/stok-po">) {
  const user = await requirePermission("stok-po.lihat");
  const sp = await searchParams;
  const tab = str(sp, "tab") === "sisa" ? "sisa" : "riwayat";
  const canEdit = can(user, "stok-po.ubah");
  const filter = poFilterFrom(sp);
  const pg = paging(sp);
  const [{ rows, total, bags }, products, recipients] = await Promise.all([
    pagedPoEntries(filter, pg),
    listPoProducts(),
    poRecipients(),
  ]);
  const stockRows = products.filter((p) => !filter.productId || p.id === filter.productId);
  const left = stockRows.reduce((a, s) => a + s.stockBags, 0);

  const exportQs = withParams(sp, { halaman: undefined, tampil: undefined, pesan: undefined });
  const tabs = [
    { key: "riwayat", label: "Riwayat keluar", href: "/dashboard/stok-po" },
    { key: "sisa", label: "Sisa stok", href: "/dashboard/stok-po?tab=sisa" },
  ];
  const keys = ["produk", ...(tab === "riwayat" ? ["q", "dari", "sampai"] : [])];
  const productField = <SearchSelect key={filter.productId ?? "semua"} id="f-produk" name="produk" label="Produk PO" className="col-span-2" submitOnSelect placeholder="Cari produk" value={filter.productId} allLabel="Semua produk" options={products.map((p) => ({ value: p.id, label: `${poLabel(p)} · order ${num(p.orderBags)} karung` }))} />;

  return (
    <>
      <PageHeader
        title="Stok PO pupuk"
        description="Catatan pupuk PO: produk apa yang keluar, ke mana tujuannya, dan siapa penerimanya."
        actions={
          <>
            <a href={`/api/ekspor/stok-po${exportQs}`} className={buttonVariants({ variant: "outline" })}>
              <Download className="h-4 w-4" aria-hidden /> Unduh PDF
            </a>
            {can(user, "stok-po.tambah") ? (
              <Link href="/dashboard/stok-po/catat" className={buttonVariants()}>
                <Plus className="h-4 w-4" aria-hidden /> Catat keluar
              </Link>
            ) : null}
          </>
        }
      />
      <Flash sp={sp} />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4">
        <Kpi icon={<Boxes className="h-4 w-4" />} tone="good" label="Sisa stok PO" value={`${num(left)} karung`} sub={`${num(stockRows.filter((s) => s.stockBags > 0).length)} produk tersedia`} />
        <Kpi icon={<ArrowUpFromLine className="h-4 w-4" />} tone="warn" label="Keluar" value={`${num(bags)} karung`} sub={`${num(total)} catatan`} />
      </div>

      <Tabs tabs={tabs} active={tab} />

      {tab === "riwayat" ? (
        <>
          <FilterForm active={countActive(sp, keys)} resetHref="/dashboard/stok-po">
            <SearchField defaultValue={filter.q} placeholder="Penerima, tujuan, atau produk" />
            {productField}
            <DateField name="dari" label="Dari tanggal" value={str(sp, "dari")} />
            <DateField name="sampai" label="Sampai tanggal" value={str(sp, "sampai")} />
            <PerPageField value={pg.perPage} />
          </FilterForm>
          <Card title="Riwayat PO keluar" description="Terbaru di atas.">
            {rows.length === 0 ? (
              <Empty>{countActive(sp, keys) ? "Tidak ada catatan PO pada filter ini." : "Belum ada catatan PO keluar."}</Empty>
            ) : (
              <Table caption="Riwayat PO keluar" head={["Tanggal keluar", "Produk", "Tanggal order", "Diambil dari", "Karung", "Tujuan", "Penerima", "Petugas", "Catatan", ...(canEdit ? [""] : [])]}>
                {rows.map((e) => (
                  <tr key={e.id}>
                    <td className="whitespace-nowrap">{tanggal(e.entryDate)}</td>
                    <td className="whitespace-nowrap">{e.product.name}</td>
                    <td className="whitespace-nowrap">{tanggal(e.product.orderDate)}</td>
                    <td className="whitespace-nowrap">{e.product.source || "-"}</td>
                    <td className="whitespace-nowrap font-semibold tabular-nums">{num(e.bags)}</td>
                    <td className="min-w-20">{e.destination ?? "-"}</td>
                    <td className="min-w-20">{e.party}</td>
                    <td className="whitespace-nowrap">{e.user.name}</td>
                    <td className="min-w-20">{e.note ?? "-"}</td>
                    {canEdit ? (
                      <td>
                        <RowActions
                          id={e.id}
                          name={`PO keluar ${e.product.name}`}
                          edit={{
                            action: updatePoEntry,
                            fields: [
                              { name: "bags", label: "Jumlah karung", type: "number", value: e.bags, required: true, min: 1 },
                              { name: "entryDate", label: "Tanggal", type: "date", value: isoDate(e.entryDate), required: true, max: isoDate(new Date()) },
                              { name: "party", label: "Penerima", value: e.party, required: true, minLength: 3, maxLength: 120, suggestions: recipients },
                              { name: "destination", label: "Tujuan", value: e.destination, required: true, minLength: 3, maxLength: 255 },
                              { name: "note", label: "Catatan", value: e.note, maxLength: 255 },
                            ],
                          }}
                          remove={{ action: deletePoEntry, warning: `${num(e.bags)} karung kembali ke stok PO.` }}
                        />
                      </td>
                    ) : null}
                  </tr>
                ))}
              </Table>
            )}
            <Pagination sp={sp} total={total} page={pg.page} perPage={pg.perPage} unit="catatan" />
          </Card>
        </>
      ) : (
        <>
          <FilterForm hidden={{ tab: "sisa" }} active={countActive(sp, keys)} resetHref="/dashboard/stok-po?tab=sisa">
            {productField}
            <PerPageField value={pg.perPage} />
          </FilterForm>
          <Card title="Sisa stok PO">
            {stockRows.length === 0 ? (
              <Empty>Belum ada stok PO yang tercatat.</Empty>
            ) : (
              <Table caption="Sisa stok PO" head={["Produk", "Tanggal order", "Diambil dari", "Sisa karung"]}>
                {stockRows.slice(pg.skip, pg.skip + pg.take).map((s) => (
                  <tr key={s.id}>
                    <td className="font-semibold">{s.name}</td>
                    <td className="whitespace-nowrap">{tanggal(s.orderDate)}</td>
                    <td>{s.source || "-"}</td>
                    <td className="font-semibold tabular-nums">{num(s.stockBags)}</td>
                  </tr>
                ))}
              </Table>
            )}
            <Pagination sp={sp} total={stockRows.length} page={pg.page} perPage={pg.perPage} unit="baris stok" />
          </Card>
        </>
      )}
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/stok-po">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PoStockPage {...props} />
    </Suspense>
  );
}
