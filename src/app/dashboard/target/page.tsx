import { Suspense } from "react";
import Link from "next/link";
import { CalendarCheck, ChevronRight, Pencil, Plus } from "lucide-react";
import { can } from "@/lib/access";
import { requirePermission, type CurrentUser } from "@/lib/auth";
import { listTiers, listWarehouses, targetProgress } from "@/lib/data";
import { pagedPenalties } from "@/lib/lists";
import { countActive, enumParam, paging, selectedWarehouse, str, withParams, type SearchParams } from "@/lib/params";
import { bulan, num, rupiah, rupiahRingkas } from "@/lib/format";
import { monthKey, previousMonths } from "@/lib/rules";
import { buttonVariants } from "@/components/admin/ui/button";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { RowActions } from "@/components/dashboard/RowActions";
import { deletePenalty, deleteTarget, updatePenalty } from "@/app/dashboard/manage-actions";
import { Card, Empty, PageHeader, Progress, StatusBadge, Table } from "@/components/dashboard/ui";
import { FilterForm } from "@/components/dashboard/Filters";
import { PerPageField, SelectField } from "@/components/dashboard/FilterFields";
import { WarehouseSelect } from "@/components/dashboard/WarehouseSelect";
import { Pagination } from "@/components/dashboard/Pagination";
import { Tabs } from "@/components/dashboard/Tabs";
import { Flash } from "@/components/dashboard/Flash";

type Ctx = { user: CurrentUser; sp: SearchParams; central: boolean; canEdit: boolean; warehouses: Awaited<ReturnType<typeof listWarehouses>>; months: string[] };

const PROGRESS_STATUS = { tercapai: "Tercapai", peringatan: "Ada peringatan H-7/H-3", lambat: "Di bawah laju", kosong: "Target belum ditetapkan" } as const;

async function TargetPage({ searchParams }: PageProps<"/dashboard/target">) {
  const user = await requirePermission("target.lihat");
  const sp = await searchParams;
  const central = !user.ownWarehouse;
  const canEdit = can(user, "target.ubah");
  const tab = ({ penalti: "penalti", jenjang: "jenjang" } as const)[str(sp, "tab") ?? ""] ?? "capaian";
  const current = monthKey(new Date());
  const months = [current, ...previousMonths(current, 11)];
  const warehouses = central ? await listWarehouses() : [];
  const gudang = central ? str(sp, "gudang") : undefined;
  const ctx: Ctx = { user, sp, central, canEdit, warehouses, months };

  return (
    <>
      <PageHeader
        title="Target & penalti"
        description="Capaian = rata-rata persentase karung dan omzet terhadap target. Penalti dihitung saat bulan ditutup."
        actions={
          <>
            {can(user, "target.verifikasi") ? (
              <Link href="/dashboard/target/tutup-bulan" className={buttonVariants({ variant: "outline" })}>
                <CalendarCheck className="h-4 w-4" aria-hidden /> Tutup bulan
              </Link>
            ) : null}
            {can(user, "target.tambah") ? (
              <Link href="/dashboard/target/baru" className={buttonVariants()}>
                <Plus className="h-4 w-4" aria-hidden /> Tetapkan target
              </Link>
            ) : null}
          </>
        }
      />
      <Flash sp={sp} />
      <Tabs
        active={tab}
        tabs={[
          { key: "capaian", label: "Capaian bulanan", href: `/dashboard/target${withParams({}, { gudang })}` },
          { key: "penalti", label: "Riwayat penalti", href: `/dashboard/target${withParams({}, { tab: "penalti", gudang })}` },
          { key: "jenjang", label: "Jenjang penalti", href: "/dashboard/target?tab=jenjang" },
        ]}
      />
      {tab === "capaian" ? <ProgressTab {...ctx} /> : null}
      {tab === "penalti" ? <PenaltyTab {...ctx} /> : null}
      {tab === "jenjang" ? <TierTab canEdit={can(user, "pengaturan.lihat")} /> : null}
    </>
  );
}

async function ProgressTab({ user, sp, central, canEdit, warehouses, months }: Ctx) {
  const warehouseId = selectedWarehouse(user, sp);
  const month = months.find((m) => m === str(sp, "bulan")) ?? months[0];
  const status = enumParam(sp, "status", Object.keys(PROGRESS_STATUS) as (keyof typeof PROGRESS_STATUS)[]);
  const pg = paging(sp, 25);
  const all = await targetProgress(month, warehouseId);
  const rows = all.filter((p) => {
    if (!status) return true;
    if (status === "kosong") return !p.target;
    if (status === "tercapai") return (p.pct ?? 0) >= 100;
    if (status === "peringatan") return !!p.warning && p.warning.level !== "aman";
    return !!p.warning && !p.warning.onTrack;
  });
  const pageRows = rows.slice(pg.skip, pg.skip + pg.take);
  const canSet = can(user, "target.tambah");
  const keys = ["gudang", "bulan", "status"];

  return (
    <>
      <FilterForm active={countActive(sp, central ? keys : keys.slice(1))} resetHref="/dashboard/target">
        {central ? <WarehouseSelect warehouses={warehouses} value={warehouseId} /> : null}
        <SelectField name="bulan" label="Bulan" value={month} allLabel={null} options={months.map((m) => ({ value: m, label: bulan(m) }))} />
        <SelectField name="status" label="Status capaian" value={status} options={Object.entries(PROGRESS_STATUS).map(([value, label]) => ({ value, label }))} />
        <PerPageField value={pg.perPage} />
      </FilterForm>

      {pageRows.length === 0 ? (
        <Card><Empty>Tidak ada gudang yang cocok dengan filter.</Empty></Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {pageRows.map((p) => (
            <Card key={p.warehouse.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold">{p.warehouse.name}</h2>
                  <p className="text-sm text-muted-foreground">{p.warehouse.region}</p>
                </div>
                {p.warning && p.warning.level !== "aman" ? (
                  <StatusBadge status="TERLAMBAT" label={`Peringatan ${p.warning.level}`} />
                ) : p.warning && !p.warning.onTrack ? (
                  <StatusBadge status="KURANG_BERAT" label="Di bawah laju" />
                ) : p.pct !== null && p.pct >= 100 ? (
                  <StatusBadge status="BAIK" label="Tercapai" />
                ) : null}
              </div>
              {p.target ? (
                <>
                  <p className="mt-4 text-3xl font-bold tabular-nums">{p.pct}%</p>
                  <div className="mt-2"><Progress value={p.pct ?? 0} /></div>
                  <dl className="mt-4 grid grid-cols-2 gap-y-1 text-sm">
                    <dt className="text-muted-foreground">Karung</dt>
                    <dd className="text-right tabular-nums">{num(p.soldBags)} / {num(p.target.targetBags)}</dd>
                    <dt className="text-muted-foreground">Omzet</dt>
                    <dd className="text-right tabular-nums">{rupiahRingkas(p.revenue)} / {rupiahRingkas(p.target.targetRevenue)}</dd>
                    {p.warning ? (
                      <>
                        <dt className="text-muted-foreground">Proyeksi akhir bulan</dt>
                        <dd className="text-right tabular-nums">{num(p.warning.projected)} karung</dd>
                        <dt className="text-muted-foreground">Perlu per hari</dt>
                        <dd className="text-right font-semibold tabular-nums">{num(p.warning.neededPerDay)} karung · {p.warning.daysLeft} hr</dd>
                      </>
                    ) : null}
                  </dl>
                </>
              ) : (
                <p className="mt-4 text-sm text-muted-foreground">Target {bulan(month)} belum ditetapkan.</p>
              )}
              {canSet || canEdit ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {canSet ? (
                  <Link href={`/dashboard/target/baru?gudang=${p.warehouse.id}&bulan=${month}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                    <Pencil className="h-3.5 w-3.5" aria-hidden /> {p.target ? "Edit" : "Tetapkan target"}
                  </Link>
                  ) : null}
                  {canEdit && p.target ? (
                    <RowActions id={p.target.id} name={`target ${p.warehouse.name}`} remove={{ action: deleteTarget, warning: `Target ${bulan(month)} dihapus. Penalti yang sudah dihitung untuk bulan itu tidak berubah.` }} />
                  ) : null}
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      )}
      <div className="rounded-card bg-card px-5 pb-4 sm:px-6">
        <Pagination sp={sp} total={rows.length} page={pg.page} perPage={pg.perPage} unit="gudang" />
      </div>
    </>
  );
}

const PENALTY_KEYS = ["gudang", "bulan", "status", "eskalasi"];

async function PenaltyTab({ user, sp, central, canEdit, warehouses, months }: Ctx) {
  const pg = paging(sp);
  const month = months.find((m) => m === str(sp, "bulan"));
  const { rows, total, activeAmount } = await pagedPenalties(
    {
      warehouseId: selectedWarehouse(user, sp),
      month,
      status: enumParam(sp, "status", ["AKTIF", "DIBATALKAN"] as const),
      escalate: str(sp, "eskalasi") === "ya",
    },
    pg,
  );
  return (
    <>
      <FilterForm hidden={{ tab: "penalti" }} active={countActive(sp, central ? PENALTY_KEYS : PENALTY_KEYS.slice(1))} resetHref="/dashboard/target?tab=penalti">
        {central ? <WarehouseSelect warehouses={warehouses} value={selectedWarehouse(user, sp)} /> : null}
        <SelectField name="bulan" label="Bulan" value={month} allLabel="Semua bulan" options={months.slice(1).map((m) => ({ value: m, label: bulan(m) }))} />
        <SelectField name="status" label="Status" value={str(sp, "status")} options={[{ value: "AKTIF", label: "Aktif" }, { value: "DIBATALKAN", label: "Dibatalkan" }]} />
        <SelectField name="eskalasi" label="Eskalasi" value={str(sp, "eskalasi")} options={[{ value: "ya", label: "Hanya tingkat eskalasi" }]} />
        <PerPageField value={pg.perPage} />
      </FilterForm>
      <Card title="Riwayat penalti" description={`Total penalti aktif sesuai filter: ${rupiah(activeAmount)}.`}>
        {rows.length === 0 ? (
          <Empty>Tidak ada penalti pada filter ini.</Empty>
        ) : (
          <Table caption="Riwayat penalti" head={["Bulan", "Gudang", "Capaian", "Jenjang", "Denda", "Potongan", "Total", "Status", "", ...(canEdit ? [""] : [])]}>
            {rows.map((p) => (
              <tr key={p.id}>
                <td className="whitespace-nowrap">{bulan(p.month)}</td>
                <td className="whitespace-nowrap">{p.warehouse.name}</td>
                <td className="tabular-nums">{p.achievementPct}%</td>
                <td className="whitespace-nowrap">{p.tierLabel}{p.escalate ? " · eskalasi" : ""}</td>
                <td className="whitespace-nowrap tabular-nums">{p.fineAmount ? rupiah(p.fineAmount) : "-"}</td>
                <td className="whitespace-nowrap tabular-nums">{p.shareCutAmount ? rupiah(p.shareCutAmount) : "-"}</td>
                <td className="whitespace-nowrap font-semibold tabular-nums">{rupiah(p.totalAmount)}</td>
                <td><StatusBadge status={p.status} /></td>
                <td className="text-right">
                  <Link href={`/dashboard/target/penalti/${p.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                    Detail <ChevronRight className="h-4 w-4" aria-hidden />
                  </Link>
                </td>
                {canEdit ? (
                  <td>
                    {p.settlement?.status === "LUNAS" || p.settlement?.status === "MENUNGGU_VERIFIKASI" ? (
                      <span className="text-xs text-muted-foreground">Terkunci, sudah dibayar</span>
                    ) : (
                      <RowActions
                        id={p.id}
                        name={`penalti ${p.warehouse.name} ${bulan(p.month)}`}
                        edit={p.status === "AKTIF" ? {
                          action: updatePenalty,
                          fields: [
                            { name: "fineAmount", label: "Denda (Rp)", type: "number", value: p.fineAmount, required: true, min: 0 },
                            { name: "shareCutAmount", label: "Potongan bagi hasil (Rp)", type: "number", value: p.shareCutAmount, required: true, min: 0 },
                          ],
                        } : undefined}
                        remove={{ action: deletePenalty, warning: "Nilai tagihannya ikut dikurangi. Penalti akan dihitung lagi bila bulan ini ditutup ulang." }}
                      />
                    )}
                  </td>
                ) : null}
              </tr>
            ))}
          </Table>
        )}
        <Pagination sp={sp} total={total} page={pg.page} perPage={pg.perPage} unit="penalti" />
      </Card>
    </>
  );
}

async function TierTab({ canEdit }: { canEdit: boolean }) {
  const tiers = await listTiers();
  return (
    <Card
      title="Jenjang penalti"
      description="Total penalti = denda tetap + (potongan % × porsi pengelola dari omzet bulan itu), ditambahkan ke setoran berikutnya."
      actions={canEdit ? <Link href="/dashboard/pengaturan?tab=jenjang" className={buttonVariants({ variant: "outline", size: "sm" })}>Buka di Pengaturan</Link> : null}
    >
      <Table caption="Jenjang penalti" head={["Capaian", "Jenjang", "Denda tetap", "Potong bagi hasil", "Eskalasi"]}>
        {tiers.map((t) => (
          <tr key={t.id}>
            <td className="whitespace-nowrap tabular-nums">{t.minPct}–{t.maxPct}%</td>
            <td className="whitespace-nowrap font-semibold">{t.label}</td>
            <td className="whitespace-nowrap tabular-nums">{t.fineAmount ? rupiah(t.fineAmount) : "-"}</td>
            <td className="tabular-nums">{t.shareCutPct ? `${t.shareCutPct}% porsi pengelola` : "-"}</td>
            <td>{t.escalate ? "Ya, masuk evaluasi" : "-"}</td>
          </tr>
        ))}
      </Table>
    </Card>
  );
}

export default function Page(props: PageProps<"/dashboard/target">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TargetPage {...props} />
    </Suspense>
  );
}
