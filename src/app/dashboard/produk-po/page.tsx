import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpFromLine, Boxes, Download, PackagePlus, Plus } from "lucide-react";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import { filteredPoProducts, poBagsOut } from "@/lib/lists";
import { poProductFilterFrom } from "@/lib/filters";
import { countActive, paging, withParams } from "@/lib/params";
import { isoDate, num, tanggal } from "@/lib/format";
import { PO_PRODUCT_NAMES, PO_SOURCES, poLabel } from "@/lib/po";
import { buttonVariants } from "@/components/admin/ui/button";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { FilterForm } from "@/components/dashboard/Filters";
import { DateField, PerPageField, SelectField } from "@/components/dashboard/FilterFields";
import { Flash } from "@/components/dashboard/Flash";
import { Pagination } from "@/components/dashboard/Pagination";
import { RowActions } from "@/components/dashboard/RowActions";
import { deletePoProduct, updatePoProduct } from "@/app/dashboard/manage-actions";
import { Card, Empty, Kpi, PageHeader, Table } from "@/components/dashboard/ui";

const FILTER_KEYS = ["produk", "asal", "dari", "sampai"];

async function PoProductPage({ searchParams }: PageProps<"/dashboard/produk-po">) {
  const user = await requirePermission("produk-po.lihat");
  const canEdit = can(user, "produk-po.ubah");
  const sp = await searchParams;
  const pg = paging(sp);
  const { name, source, from, to } = poProductFilterFrom(sp);
  const products = await filteredPoProducts({ name, source, from, to });
  const out = await poBagsOut(products.map((p) => p.id));
  const ordered = products.reduce((a, p) => a + p.orderBags, 0);
  const left = products.reduce((a, p) => a + p.stockBags, 0);
  const active = countActive(sp, FILTER_KEYS);
  const exportQs = withParams(sp, { halaman: undefined, tampil: undefined, pesan: undefined });

  return (
    <>
      <PageHeader
        title="Produk PO pupuk"
        description="Daftar order pupuk PO yang masuk. Jumlah order langsung menjadi stok PO."
        actions={
          <>
            <a href={`/api/ekspor/produk-po${exportQs}`} className={buttonVariants({ variant: "outline" })}>
              <Download className="h-4 w-4" aria-hidden /> Unduh PDF
            </a>
            {can(user, "produk-po.tambah") ? (
              <Link href="/dashboard/produk-po/baru" className={buttonVariants()}>
                <Plus className="h-4 w-4" aria-hidden /> Tambah produk
              </Link>
            ) : null}
          </>
        }
      />
      <Flash sp={sp} />

      <div className="kpi-grid kpi-grid-3 mb-6">
        <Kpi icon={<PackagePlus className="h-4 w-4" />} label="Total order" value={`${num(ordered)} karung`} sub={`${num(products.length)} order`} />
        <Kpi icon={<ArrowUpFromLine className="h-4 w-4" />} tone="warn" label="Sudah keluar" value={`${num(out.bags)} karung`} sub={`${num(out.count)} catatan`} />
        <Kpi icon={<Boxes className="h-4 w-4" />} tone="good" label="Sisa stok" value={`${num(left)} karung`} sub={`${num(products.filter((p) => p.stockBags > 0).length)} order masih tersedia`} />
      </div>

      <FilterForm active={active} resetHref="/dashboard/produk-po">
        <SelectField name="produk" label="Nama produk" value={name} allLabel="Semua produk" options={PO_PRODUCT_NAMES.map((n) => ({ value: n, label: n }))} />
        <SelectField name="asal" label="Diambil dari" value={source} allLabel="Semua kantor" options={PO_SOURCES.map((o) => ({ value: o, label: o }))} />
        <DateField name="dari" label="Dari tanggal" value={from} />
        <DateField name="sampai" label="Sampai tanggal" value={to} />
        <PerPageField value={pg.perPage} />
      </FilterForm>

      <Card title="Daftar produk PO">
        {products.length === 0 ? (
          <Empty>{active ? "Tidak ada produk PO pada filter ini." : "Belum ada produk PO. Klik Tambah produk untuk mencatat order pertama."}</Empty>
        ) : (
          <Table caption="Daftar produk PO" head={["Nama produk", "Tanggal order", "Jumlah order", "Diambil dari", "Sisa stok", ...(canEdit ? [""] : [])]}>
            {products.slice(pg.skip, pg.skip + pg.take).map((p) => (
              <tr key={p.id}>
                <td className="font-semibold">{p.name}</td>
                <td className="whitespace-nowrap">{tanggal(p.orderDate)}</td>
                <td className="whitespace-nowrap tabular-nums">{num(p.orderBags)} karung</td>
                <td>{p.source || <span className="text-muted-foreground">Belum dipilih</span>}</td>
                <td className="whitespace-nowrap font-semibold tabular-nums">{num(p.stockBags)} karung</td>
                {canEdit ? (
                  <td>
                    <RowActions
                      id={p.id}
                      name={poLabel(p)}
                      edit={{
                        action: updatePoProduct,
                        fields: [
                          { name: "name", label: "Nama produk", type: "select", value: p.name, options: PO_PRODUCT_NAMES.map((n) => ({ value: n, label: n })) },
                          { name: "orderDate", label: "Tanggal order", type: "date", value: isoDate(p.orderDate), required: true, max: isoDate(new Date()) },
                          { name: "orderBags", label: "Jumlah order (karung)", type: "number", value: p.orderBags, required: true, min: 1, max: 1000000 },
                          { name: "source", label: "Diambil dari", type: "select", value: p.source, required: true, options: [...(p.source ? [] : [{ value: "", label: "Pilih kantor" }]), ...PO_SOURCES.map((o) => ({ value: o, label: o }))] },
                        ],
                      }}
                      remove={{ action: deletePoProduct, warning: "Produk hilang dari pilihan PO. Stok dari ordernya ikut dihapus. Produk yang sudah punya catatan keluar tidak bisa dihapus." }}
                    />
                  </td>
                ) : null}
              </tr>
            ))}
          </Table>
        )}
        <Pagination sp={sp} total={products.length} page={pg.page} perPage={pg.perPage} unit="order" />
      </Card>
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/produk-po">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PoProductPage {...props} />
    </Suspense>
  );
}
