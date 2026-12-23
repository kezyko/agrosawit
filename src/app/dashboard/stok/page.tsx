import { Suspense } from "react";
import Link from "next/link";
import { AlertTriangle, Boxes, PackageX, Plus, QrCode, Scale } from "lucide-react";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import { listProducts, listWarehouses, stockSummary } from "@/lib/data";
import { pagedBatches } from "@/lib/lists";
import { countActive, dateParam, enumParam, intParam, paging, selectedWarehouse, str, withParams } from "@/lib/params";
import { isoDate, num, tanggal, ton, umurHari } from "@/lib/format";
import { tonnage } from "@/lib/rules";
import { buttonVariants } from "@/components/admin/ui/button";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { RowActions } from "@/components/dashboard/RowActions";
import { deleteBatch, updateBatch } from "@/app/dashboard/manage-actions";
import { Card, Empty, Kpi, PageHeader, StatusBadge, Table } from "@/components/dashboard/ui";
import { FilterForm, SearchField } from "@/components/dashboard/Filters";
import { DateField, PerPageField, SelectField } from "@/components/dashboard/FilterFields";
import { WarehouseSelect } from "@/components/dashboard/WarehouseSelect";
import { Pagination } from "@/components/dashboard/Pagination";
import { Tabs } from "@/components/dashboard/Tabs";
import { Flash } from "@/components/dashboard/Flash";

const CONDITIONS = ["BAIK", "RUSAK", "KURANG_BERAT"] as const;
const STOCK_STATUS = { menipis: "Stok menipis", mengendap: "Mengendap", aman: "Aman" } as const;

async function StockPage({ searchParams }: PageProps<"/dashboard/stok">) {
  const user = await requirePermission("stok.lihat");
  const sp = await searchParams;
  const tab = str(sp, "tab") === "batch" ? "batch" : "posisi";
  const warehouseId = selectedWarehouse(user, sp);
  const productId = intParam(sp, "produk");
  const pg = paging(sp);
  const central = !user.ownWarehouse;

  const [summary, warehouses, products] = await Promise.all([
    stockSummary(warehouseId),
    central ? listWarehouses() : Promise.resolve([]),
    listProducts(),
  ]);
  const totals = summary.rows.reduce(
    (a, r) => ({ good: a.good + r.goodBags, bad: a.bad + r.damagedBags, tons: a.tons + r.tons, low: a.low + (r.low ? 1 : 0), aging: a.aging + r.agingBags }),
    { good: 0, bad: 0, tons: 0, low: 0, aging: 0 },
  );

  const base = { tab: tab === "batch" ? "batch" : undefined, gudang: central ? str(sp, "gudang") : undefined };
  const tabs = [
    { key: "posisi", label: "Posisi stok", href: `/dashboard/stok${withParams({}, { gudang: base.gudang })}` },
    { key: "batch", label: "Batch aktif", href: `/dashboard/stok${withParams({}, { tab: "batch", gudang: base.gudang })}` },
  ];

  return (
    <>
      <PageHeader
        title="Stok & batch"
        description="Stok dihitung per karung; tonase dihitung otomatis dari bobot per karung."
        actions={can(user, "stok.tambah") ? (
          <Link href="/dashboard/stok/mutasi-baru" className={buttonVariants()}>
            <Plus className="h-4 w-4" aria-hidden /> Catat mutasi
          </Link>
        ) : null}
      />
      <Flash sp={sp} />

      <div className="kpi-grid mb-6">
        <Kpi icon={<Boxes className="h-4 w-4" />} label="Layak jual" value={`${num(totals.good)} karung`} sub={ton(totals.tons)} />
        <Kpi icon={<PackageX className="h-4 w-4" />} label="Rusak / basah" value={`${num(totals.bad)} karung`} tone={totals.bad ? "bad" : "good"} />
        <Kpi icon={<AlertTriangle className="h-4 w-4" />} label={products.length > 1 ? "Jenis stok menipis" : "Gudang stok menipis"} value={num(totals.low)} tone={totals.low ? "warn" : "good"} sub="di bawah batas minimum" />
        <Kpi icon={<Scale className="h-4 w-4" />} label="Karung mengendap" value={num(totals.aging)} tone={totals.aging ? "warn" : "good"} sub="melewati batas umur simpan" />
      </div>

      <Tabs tabs={tabs} active={tab} />

      {tab === "posisi" ? (
        <PositionTab sp={sp} central={central} warehouses={warehouses} products={products} rows={summary.rows} productId={productId} pg={pg} />
      ) : (
        <BatchTab canEdit={can(user, "stok.ubah")} sp={sp} central={central} warehouses={warehouses} products={products} warehouseId={warehouseId} productId={productId} pg={pg} />
      )}
    </>
  );
}

type Common = {
  sp: Awaited<PageProps<"/dashboard/stok">["searchParams"]>;
  central: boolean;
  warehouses: Awaited<ReturnType<typeof listWarehouses>>;
  products: Awaited<ReturnType<typeof listProducts>>;
  productId?: number;
  pg: ReturnType<typeof paging>;
};

function PositionTab({ sp, central, warehouses, products, rows, productId, pg }: Common & { rows: Awaited<ReturnType<typeof stockSummary>>["rows"] }) {
  const status = enumParam(sp, "status", Object.keys(STOCK_STATUS) as (keyof typeof STOCK_STATUS)[]);
  const filtered = rows.filter(
    (r) =>
      (!productId || r.product.id === productId) &&
      (!status || (status === "menipis" ? r.low : status === "mengendap" ? r.agingBags > 0 : !r.low && !r.agingBags)),
  );
  const pageRows = filtered.slice(pg.skip, pg.skip + pg.take);
  const keys = ["gudang", "produk", "status"];

  return (
    <>
      <FilterForm active={countActive(sp, central ? keys : keys.slice(1))} resetHref="/dashboard/stok">
        {central ? <WarehouseSelect warehouses={warehouses} value={Number(str(sp, "gudang")) || undefined} /> : null}
        {products.length > 1 ? <SelectField name="produk" label="Jenis pupuk" value={productId} allLabel="Semua jenis" options={products.map((p) => ({ value: p.id, label: p.name }))} /> : null}
        <SelectField name="status" label="Status stok" value={status} options={Object.entries(STOCK_STATUS).map(([value, label]) => ({ value, label }))} />
        <PerPageField value={pg.perPage} />
      </FilterForm>
      <Card title={products.length > 1 ? "Posisi stok per jenis pupuk" : "Posisi stok per gudang"} description={products.length > 1 ? "Layak jual tidak termasuk karung rusak/basah." : `${products[0]?.name ?? "Pupuk"} · ${products[0]?.bagWeightKg ?? 0} kg/karung. Layak jual tidak termasuk karung rusak/basah.`}>
        {pageRows.length === 0 ? (
          <Empty>Tidak ada stok yang cocok dengan filter.</Empty>
        ) : (
          <Table caption="Posisi stok" head={products.length > 1 ? ["Gudang", "Jenis", "Layak jual", "Rusak", "Tonase", "Status"] : ["Gudang", "Layak jual", "Rusak", "Tonase", "Status"]}>
            {pageRows.map((r) => (
              <tr key={`${r.warehouse.id}-${r.product.id}`}>
                <td className="whitespace-nowrap">{r.warehouse.name}</td>
                {products.length > 1 ? <td className="whitespace-nowrap">{r.product.name} <span className="text-muted-foreground">· {r.product.bagWeightKg} kg</span></td> : null}
                <td className="font-semibold tabular-nums">{num(r.goodBags)}</td>
                <td className="tabular-nums">{r.damagedBags ? num(r.damagedBags) : "-"}</td>
                <td className="tabular-nums">{ton(r.tons)}</td>
                <td className="space-x-1 whitespace-nowrap">
                  {r.low ? <StatusBadge status="RUSAK" label="Stok menipis" /> : null}
                  {r.agingBags ? <StatusBadge status="KURANG_BERAT" label={`Mengendap ${r.oldestAgingDays} hr`} /> : null}
                  {!r.low && !r.agingBags ? <StatusBadge status="BAIK" label="Aman" /> : null}
                </td>
              </tr>
            ))}
          </Table>
        )}
        <Pagination sp={sp} total={filtered.length} page={pg.page} perPage={pg.perPage} unit="baris stok" />
      </Card>
    </>
  );
}

async function BatchTab({ canEdit, sp, central, warehouses, products, warehouseId, productId, pg }: Common & { canEdit: boolean; warehouseId?: number }) {
  const condition = enumParam(sp, "kondisi", CONDITIONS);
  const sort = enumParam(sp, "urut", ["lama", "baru", "sisa"] as const);
  const q = str(sp, "q");
  const { rows, total } = await pagedBatches(
    { warehouseId, productId, condition, q, sort, from: dateParam(sp, "dari"), to: dateParam(sp, "sampai", true) },
    pg,
  );
  const keys = ["gudang", "produk", "kondisi", "q", "dari", "sampai", "urut"];

  return (
    <>
      <FilterForm hidden={{ tab: "batch" }} active={countActive(sp, central ? keys : keys.slice(1))} resetHref="/dashboard/stok?tab=batch">
        <SearchField defaultValue={q} placeholder="Kode batch atau sumber pasokan" />
        {central ? <WarehouseSelect warehouses={warehouses} value={warehouseId} /> : null}
        {products.length > 1 ? <SelectField name="produk" label="Jenis pupuk" value={productId} allLabel="Semua jenis" options={products.map((p) => ({ value: p.id, label: p.name }))} /> : null}
        <SelectField name="kondisi" label="Kondisi" value={condition} options={[{ value: "BAIK", label: "Baik" }, { value: "RUSAK", label: "Rusak / basah" }, { value: "KURANG_BERAT", label: "Kurang berat" }]} />
        <DateField name="dari" label="Masuk dari" value={str(sp, "dari")} />
        <DateField name="sampai" label="Masuk sampai" value={str(sp, "sampai")} />
        <SelectField name="urut" label="Urutkan" value={sort} allLabel={null} options={[{ value: "lama", label: "Paling lama (FIFO)" }, { value: "baru", label: "Paling baru" }, { value: "sisa", label: "Sisa terbanyak" }]} />
        <PerPageField value={pg.perPage} />
      </FilterForm>
      <Card title="Batch aktif" description="Batch dengan sisa stok. Klik kode batch untuk melihat urutan keluarnya. Cetak label QR untuk ditempel di tumpukan.">
        {rows.length === 0 ? (
          <Empty>Tidak ada batch yang cocok dengan filter.</Empty>
        ) : (
          <Table caption="Batch aktif" head={products.length > 1 ? ["Kode", "Jenis", "Gudang", "Masuk", "Umur", "Sumber", "Kondisi", "Sisa / awal", "", ...(canEdit ? [""] : [])] : ["Kode", "Gudang", "Masuk", "Umur", "Sumber", "Kondisi", "Sisa / awal", "", ...(canEdit ? [""] : [])]}>
            {rows.map((b) => {
              const age = umurHari(b.receivedAt);
              return (
                <tr key={b.id}>
                  <td className="whitespace-nowrap font-mono text-xs"><Link href={`/dashboard/stok/batch/${encodeURIComponent(b.code)}`} className="font-semibold text-primary hover:underline">{b.code}</Link></td>
                  {products.length > 1 ? <td className="whitespace-nowrap">{b.product.name}</td> : null}
                  <td className="whitespace-nowrap">{b.warehouse.name}</td>
                  <td className="whitespace-nowrap">{tanggal(b.receivedAt)}</td>
                  <td className={`whitespace-nowrap tabular-nums ${age > b.product.agingDays ? "font-semibold text-destructive" : ""}`}>{age} hari</td>
                  <td className="whitespace-nowrap">{b.source}</td>
                  <td><StatusBadge status={b.condition} /></td>
                  <td className="whitespace-nowrap tabular-nums">
                    {num(b.currentBags)} / {num(b.initialBags)}
                    <span className="block text-xs text-muted-foreground">{ton(tonnage(b.currentBags, b.product.bagWeightKg))}</span>
                  </td>
                  <td>
                    <Link href={`/dashboard/stok/label/${b.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                      <QrCode className="h-4 w-4" aria-hidden /> Label
                    </Link>
                  </td>
                  {canEdit ? (
                    <td>
                      <RowActions
                        id={b.id}
                        name={`batch ${b.code}`}
                        edit={{
                          action: updateBatch,
                          note: "Jumlah karung diubah lewat mutasi Masuk di Log Mutasi.",
                          fields: [
                            { name: "source", label: "Sumber pasokan", value: b.source, required: true, minLength: 3, maxLength: 120 },
                            { name: "receivedAt", label: "Tanggal masuk", type: "date", value: isoDate(b.receivedAt), required: true, max: isoDate(new Date()) },
                            { name: "condition", label: "Kondisi", type: "select", value: b.condition, options: [{ value: "BAIK", label: "Baik" }, { value: "RUSAK", label: "Rusak / basah" }, { value: "KURANG_BERAT", label: "Kurang berat" }] },
                          ],
                        }}
                        remove={{ action: deleteBatch, warning: "Batch beserta catatan masuknya dihapus. Batch yang sudah pernah terjual atau diretur tidak bisa dihapus." }}
                      />
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </Table>
        )}
        <Pagination sp={sp} total={total} page={pg.page} perPage={pg.perPage} unit="batch" />
      </Card>
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/stok">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <StockPage {...props} />
    </Suspense>
  );
}
