import { Suspense } from "react";
import Link from "next/link";
import { ArrowDownToLine, ArrowUpFromLine, Download, Plus, Undo2 } from "lucide-react";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import { listProducts, listWarehouses } from "@/lib/data";
import { pagedMovements } from "@/lib/lists";
import { MOVEMENT_TYPES, movementFilterFrom } from "@/lib/filters";
import { countActive, paging, str, withParams } from "@/lib/params";
import { num, tanggalJam } from "@/lib/format";
import { buttonVariants } from "@/components/admin/ui/button";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { ProofDialog } from "@/components/dashboard/ProofDialog";
import { RowActions } from "@/components/dashboard/RowActions";
import { deleteMovement, updateMovement } from "@/app/dashboard/manage-actions";
import { Card, Empty, Kpi, PageHeader, StatusBadge, Table } from "@/components/dashboard/ui";
import { FilterForm, SearchField } from "@/components/dashboard/Filters";
import { DateField, PerPageField, SelectField } from "@/components/dashboard/FilterFields";
import { WarehouseSelect } from "@/components/dashboard/WarehouseSelect";
import { Pagination } from "@/components/dashboard/Pagination";
import { Flash } from "@/components/dashboard/Flash";

const FILTER_KEYS = ["gudang", "jenis", "produk", "kondisi", "q", "dari", "sampai"];

async function MovementsPage({ searchParams }: PageProps<"/dashboard/mutasi">) {
  const user = await requirePermission("mutasi.lihat");
  const sp = await searchParams;
  const central = !user.ownWarehouse;
  const canEdit = can(user, "mutasi.ubah");
  const filter = movementFilterFrom(user, sp);
  const pg = paging(sp);
  const [{ rows, total, byType }, warehouses, products] = await Promise.all([
    pagedMovements(filter, pg),
    central ? listWarehouses() : Promise.resolve([]),
    listProducts(),
  ]);
  const t = (k: keyof typeof MOVEMENT_TYPES) => byType[k] ?? { bags: 0, count: 0 };
  const exportQs = withParams(sp, { halaman: undefined, tampil: undefined, pesan: undefined });

  return (
    <>
      <PageHeader
        title="Log mutasi"
        description="Jejak audit setiap karung yang masuk, keluar, diretur, atau disesuaikan lewat opname."
        actions={
          <>
            <a href={`/api/ekspor/mutasi${exportQs}`} className={buttonVariants({ variant: "outline" })}>
              <Download className="h-4 w-4" aria-hidden /> Unduh CSV
            </a>
            {can(user, "stok.tambah") ? (
              <Link href="/dashboard/stok/mutasi-baru" className={buttonVariants()}>
                <Plus className="h-4 w-4" aria-hidden /> Catat mutasi
              </Link>
            ) : null}
          </>
        }
      />
      <Flash sp={sp} />

      <div className="kpi-grid kpi-grid-3 mb-6">
        <Kpi icon={<ArrowDownToLine className="h-4 w-4" />} tone="good" label="Masuk" value={`${num(t("MASUK").bags)} karung`} sub={`${num(t("MASUK").count)} transaksi`} />
        <Kpi icon={<ArrowUpFromLine className="h-4 w-4" />} tone="warn" label="Keluar" value={`${num(Math.abs(t("KELUAR").bags))} karung`} sub={`${num(t("KELUAR").count)} transaksi`} />
        <Kpi icon={<Undo2 className="h-4 w-4" />} label="Retur & opname" value={`${num(t("RETUR").bags + t("OPNAME").bags)} karung`} sub={`${num(t("RETUR").count + t("OPNAME").count)} transaksi`} />
      </div>

      <FilterForm active={countActive(sp, central ? FILTER_KEYS : FILTER_KEYS.slice(1))} resetHref="/dashboard/mutasi">
        <SearchField defaultValue={filter.q} placeholder="Kode batch, catatan, atau nama petugas" />
        {central ? <WarehouseSelect warehouses={warehouses} value={filter.warehouseId} /> : null}
        <SelectField name="jenis" label="Jenis mutasi" value={filter.type} options={Object.entries(MOVEMENT_TYPES).map(([value, label]) => ({ value, label }))} />
        {products.length > 1 ? <SelectField name="produk" label="Jenis pupuk" value={filter.productId} allLabel="Semua jenis" options={products.map((p) => ({ value: p.id, label: p.name }))} /> : null}
        <SelectField name="kondisi" label="Kondisi" value={filter.condition} options={[{ value: "BAIK", label: "Baik" }, { value: "RUSAK", label: "Rusak / basah" }, { value: "KURANG_BERAT", label: "Kurang berat" }]} />
        <DateField name="dari" label="Dari tanggal" value={str(sp, "dari")} />
        <DateField name="sampai" label="Sampai tanggal" value={str(sp, "sampai")} />
        <PerPageField value={pg.perPage} />
      </FilterForm>

      <Card title="Riwayat mutasi" description="Terbaru di atas. Angka ringkasan di atas mengikuti filter yang aktif.">
        {rows.length === 0 ? (
          <Empty>Tidak ada mutasi pada filter ini.</Empty>
        ) : (
          <Table caption="Log mutasi" head={products.length > 1 ? ["Waktu", "Jenis", "Pupuk", "Batch", "Karung", "Gudang", "Petugas", "Catatan", "Bukti", ...(canEdit ? [""] : [])] : ["Waktu", "Jenis", "Batch", "Karung", "Gudang", "Petugas", "Catatan", "Bukti", ...(canEdit ? [""] : [])]}>
            {rows.map((m) => (
              <tr key={m.id}>
                <td className="whitespace-nowrap">{tanggalJam(m.createdAt)}</td>
                <td className="whitespace-nowrap font-semibold">{MOVEMENT_TYPES[m.type]}</td>
                {products.length > 1 ? <td className="whitespace-nowrap">{m.product.name}</td> : null}
                <td className="whitespace-nowrap font-mono text-xs">{m.batch.code}</td>
                <td className={`whitespace-nowrap font-semibold tabular-nums ${m.bagsDelta < 0 ? "text-destructive" : "text-success"}`}>
                  {m.bagsDelta > 0 ? "+" : ""}{num(m.bagsDelta)}
                </td>
                <td className="whitespace-nowrap">{m.warehouse.name}</td>
                <td className="whitespace-nowrap">{m.user.name}</td>
                <td className="min-w-48">
                  {m.condition !== "BAIK" ? <StatusBadge status={m.condition} /> : null} {m.note}
                </td>
                <td>{m.photoPath ? <ProofDialog file={m.photoPath} title={`Bukti mutasi ${m.batch.code}`} /> : "-"}</td>
                {canEdit ? (
                  <td>
                    <RowActions
                      id={m.id}
                      name={`mutasi ${MOVEMENT_TYPES[m.type].toLowerCase()} ${m.batch.code}`}
                      edit={{
                        action: updateMovement,
                        note: m.type === "KELUAR" ? "Jumlah penjualan terikat faktur dan setoran. Bila salah jumlah, hapus lalu catat ulang." : m.type === "OPNAME" ? "Jumlah penyesuaian mengikuti hasil opname." : undefined,
                        fields: [
                          ...(m.type === "MASUK" || m.type === "RETUR" ? [{ name: "bags", label: "Jumlah karung", type: "number" as const, value: m.bagsDelta, required: true, min: 1 }] : []),
                          { name: "note", label: "Catatan", value: m.note, maxLength: 255 },
                        ],
                      }}
                      remove={{
                        action: deleteMovement,
                        warning: {
                          MASUK: "Batch ini ikut dihapus. Batch yang sudah pernah terjual atau diretur tidak bisa dihapus.",
                          KELUAR: "Seluruh faktur penjualannya ikut dihapus dan karungnya kembali ke stok. Tagihan setoran yang belum dibayar juga dihapus.",
                          RETUR: "Karung retur ini dikurangkan lagi dari stok.",
                          OPNAME: "Penyesuaian stok dari opname ini dibatalkan.",
                        }[m.type]}}
                    />
                  </td>
                ) : null}
              </tr>
            ))}
          </Table>
        )}
        <Pagination sp={sp} total={total} page={pg.page} perPage={pg.perPage} unit="mutasi" />
      </Card>
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/mutasi">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MovementsPage {...props} />
    </Suspense>
  );
}
