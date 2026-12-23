import { Suspense } from "react";
import Link from "next/link";
import { ClipboardCheck, Clock, Download, Plus, Target } from "lucide-react";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import { listWarehouses } from "@/lib/data";
import { pagedOpnames } from "@/lib/lists";
import { countActive, paging, str, withParams } from "@/lib/params";
import { opnameFilterFrom } from "@/lib/filters";
import { desimal, num, tanggalJam } from "@/lib/format";
import { opnameAccuracy } from "@/lib/rules";
import { verifyOpname } from "../actions";
import { buttonVariants } from "@/components/admin/ui/button";
import { ActionForm, Submit } from "@/components/dashboard/ActionForm";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { ProofDialog } from "@/components/dashboard/ProofDialog";
import { RowActions } from "@/components/dashboard/RowActions";
import { deleteOpname, updateOpname } from "@/app/dashboard/manage-actions";
import { Card, Empty, Kpi, PageHeader, StatusBadge, Table } from "@/components/dashboard/ui";
import { FilterForm } from "@/components/dashboard/Filters";
import { DateField, PerPageField, SelectField } from "@/components/dashboard/FilterFields";
import { WarehouseSelect } from "@/components/dashboard/WarehouseSelect";
import { Pagination } from "@/components/dashboard/Pagination";
import { Flash } from "@/components/dashboard/Flash";

const FILTER_KEYS = ["gudang", "status", "selisih", "dari", "sampai"];

async function OpnamePage({ searchParams }: PageProps<"/dashboard/opname">) {
  const user = await requirePermission("opname.lihat");
  const sp = await searchParams;
  const filter = opnameFilterFrom(user, sp);
  const warehouseId = filter.warehouseId;
  const central = !user.ownWarehouse;
  const canVerify = can(user, "opname.verifikasi");
  const canEdit = can(user, "opname.ubah");
  const pg = paging(sp);
  const [{ rows, total, pending }, warehouses] = await Promise.all([
    pagedOpnames(filter, pg),
    central ? listWarehouses() : Promise.resolve([]),
  ]);
  const avgAcc = rows.length ? rows.reduce((s, o) => s + opnameAccuracy(o.systemBags, o.physicalBags), 0) / rows.length : 100;

  return (
    <>
      <PageHeader
        title="Stock opname"
        description="Hitung fisik karung lalu kirim. Selisih baru memengaruhi stok setelah diverifikasi auditor."
        actions={
          <>
            <a href={`/api/ekspor/opname${withParams(sp, { halaman: undefined, tampil: undefined, pesan: undefined })}`} className={buttonVariants({ variant: "outline" })}>
              <Download className="h-4 w-4" aria-hidden /> Unduh PDF
            </a>
            {can(user, "opname.tambah") ? (
              <Link href="/dashboard/opname/baru" className={buttonVariants()}>
                <Plus className="h-4 w-4" aria-hidden /> Input opname
              </Link>
            ) : null}
          </>
        }
      />
      <Flash sp={sp} />

      <div className="kpi-grid kpi-grid-3 mb-6">
        <Kpi icon={<Clock className="h-4 w-4" />} label="Menunggu verifikasi" value={num(pending)} tone={pending ? "warn" : "good"} sub="opname belum diperiksa auditor" />
        <Kpi icon={<ClipboardCheck className="h-4 w-4" />} tone="info" label="Opname sesuai filter" value={num(total)} />
        <Kpi icon={<Target className="h-4 w-4" />} label="Rata-rata akurasi (halaman ini)" value={`${desimal(avgAcc)}%`} tone={avgAcc >= 99 ? "good" : "warn"} />
      </div>

      <FilterForm active={countActive(sp, central ? FILTER_KEYS : FILTER_KEYS.slice(1))} resetHref="/dashboard/opname">
        {central ? <WarehouseSelect warehouses={warehouses} value={warehouseId} /> : null}
        <SelectField name="status" label="Status" value={str(sp, "status")} options={[{ value: "menunggu", label: "Menunggu verifikasi" }, { value: "terverifikasi", label: "Terverifikasi" }]} />
        <SelectField name="selisih" label="Selisih" value={str(sp, "selisih")} options={[{ value: "ya", label: "Hanya yang ada selisih" }]} />
        <DateField name="dari" label="Dari tanggal" value={str(sp, "dari")} />
        <DateField name="sampai" label="Sampai tanggal" value={str(sp, "sampai")} />
        <PerPageField value={pg.perPage} />
      </FilterForm>

      <Card title="Riwayat opname">
        {rows.length === 0 ? (
          <Empty>Tidak ada opname pada filter ini.</Empty>
        ) : (
          <Table caption="Riwayat opname" head={["Waktu", "Gudang", "Sistem", "Fisik", "Selisih", "Akurasi", "Dihitung", "Catatan", "Status", ...(canEdit ? [""] : [])]}>
            {rows.map((o) => {
              const diff = o.physicalBags - o.systemBags;
              return (
                <tr key={o.id}>
                  <td className="whitespace-nowrap">{tanggalJam(o.countedAt)}</td>
                  <td className="whitespace-nowrap">{o.warehouse.name}</td>
                  <td className="tabular-nums">{num(o.systemBags)}</td>
                  <td className="tabular-nums">{num(o.physicalBags)}</td>
                  <td className={`font-semibold tabular-nums ${diff ? "text-destructive" : ""}`}>{diff > 0 ? "+" : ""}{num(diff)}</td>
                  <td className="tabular-nums">{desimal(opnameAccuracy(o.systemBags, o.physicalBags))}%</td>
                  <td className="whitespace-nowrap">{o.countedBy.name}</td>
                  <td className="min-w-40 text-muted-foreground">
                    {o.note ?? "-"}
                    {o.photoPath ? <div className="mt-1.5"><ProofDialog file={o.photoPath} title={`Bukti opname ${o.warehouse.name}`} label="Lihat bukti" /></div> : null}
                  </td>
                  <td className="whitespace-nowrap">
                    {o.verifiedAt ? (
                      <StatusBadge status="LUNAS" label={`Diverifikasi ${o.verifiedBy?.name ?? ""}`} />
                    ) : canVerify ? (
                      <ActionForm action={verifyOpname} redirectTo="/dashboard/opname" confirm={diff ? {
                        title: "Verifikasi opname?",
                        tone: "primary",
                        confirmLabel: "Ya, verifikasi",
                        message: <>Stok {o.warehouse.name} di sistem akan disesuaikan <b className="text-foreground">{diff > 0 ? "+" : ""}{num(diff)} karung</b> sesuai hitungan fisik ({num(o.physicalBags)} karung).</>,
                      } : undefined}>
                        <input type="hidden" name="id" value={o.id} />
                        <Submit variant="secondary" size="sm">Verifikasi</Submit>
                      </ActionForm>
                    ) : (
                      <StatusBadge status="MENUNGGU_VERIFIKASI" />
                    )}
                  </td>
                  {canEdit ? (
                    <td>
                      <RowActions
                        id={o.id}
                        name={`opname ${o.warehouse.name}`}
                        edit={{
                          action: updateOpname,
                          note: o.verifiedAt ? "Hitungan fisik terkunci karena sudah dipakai menyesuaikan stok." : undefined,
                          fields: [
                            ...(o.verifiedAt ? [] : [{ name: "physicalBags", label: "Total karung terhitung", type: "number" as const, value: o.physicalBags, required: true, min: 0 }]),
                            { name: "note", label: "Catatan", value: o.note, maxLength: 255 },
                          ],
                        }}
                        remove={{ action: deleteOpname, warning: o.verifiedAt ? "Hanya catatan opname yang dihapus. Penyesuaian stoknya tetap ada di Log Mutasi." : "Hasil hitung ini dihapus sebelum diverifikasi." }}
                      />
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </Table>
        )}
        <Pagination sp={sp} total={total} page={pg.page} perPage={pg.perPage} unit="opname" />
      </Card>
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/opname">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <OpnamePage {...props} />
    </Suspense>
  );
}
