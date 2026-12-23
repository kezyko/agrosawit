import { Suspense } from "react";
import Link from "next/link";
import { Pencil, Wallet } from "lucide-react";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import { listTiers, listWarehouses, listWeights } from "@/lib/data";
import { countActive, enumParam, paging, str } from "@/lib/params";
import { num, rupiah } from "@/lib/format";
import { buttonVariants } from "@/components/admin/ui/button";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { RowActions } from "@/components/dashboard/RowActions";
import { deleteTier, deleteWarehouse, updateWarehouse } from "@/app/dashboard/manage-actions";
import { Card, Empty, PageHeader, Table } from "@/components/dashboard/ui";
import { FilterForm, SearchField } from "@/components/dashboard/Filters";
import { PerPageField, SelectField } from "@/components/dashboard/FilterFields";
import { Pagination } from "@/components/dashboard/Pagination";
import { Tabs } from "@/components/dashboard/Tabs";
import { Flash } from "@/components/dashboard/Flash";

const SCHEDULE = { HARIAN: "Harian", MINGGUAN: "Mingguan", OMZET: "Per capaian omzet" } as const;

async function SettingsPage({ searchParams }: PageProps<"/dashboard/pengaturan">) {
  const user = await requirePermission("pengaturan.lihat");
  const canEdit = can(user, "pengaturan.ubah");
  const sp = await searchParams;
  const tab = ({ jenjang: "jenjang", bobot: "bobot" } as const)[str(sp, "tab") ?? ""] ?? "gudang";

  return (
    <>
      <PageHeader title="Pengaturan" description="Skema bagi hasil per gudang, jenjang penalti, dan bobot KPI peringkat." />
      <Flash sp={sp} />
      <Tabs
        active={tab}
        tabs={[
          { key: "gudang", label: "Skema setoran gudang", href: "/dashboard/pengaturan" },
          { key: "jenjang", label: "Jenjang penalti", href: "/dashboard/pengaturan?tab=jenjang" },
          { key: "bobot", label: "Bobot KPI", href: "/dashboard/pengaturan?tab=bobot" },
        ]}
      />
      {tab === "gudang" ? <WarehouseTab sp={sp} canEdit={canEdit} /> : null}
      {tab === "jenjang" ? <TierTab canEdit={canEdit} /> : null}
      {tab === "bobot" ? <WeightTab canEdit={canEdit} /> : null}
    </>
  );
}

async function WarehouseTab({ sp, canEdit }: { sp: Awaited<PageProps<"/dashboard/pengaturan">["searchParams"]>; canEdit: boolean }) {
  const q = str(sp, "q")?.toLowerCase();
  const mode = enumParam(sp, "skema", ["REALTIME", "TERMIN"] as const);
  const pg = paging(sp);
  const rows = (await listWarehouses()).filter(
    (w) => (!q || `${w.name} ${w.region} ${w.code}`.toLowerCase().includes(q)) && (!mode || w.settlementMode === mode),
  );
  return (
    <>
      <FilterForm active={countActive(sp, ["q", "skema"])} resetHref="/dashboard/pengaturan">
        <SearchField defaultValue={str(sp, "q")} placeholder="Nama gudang, kode, atau wilayah" />
        <SelectField name="skema" label="Skema" value={mode} options={[{ value: "REALTIME", label: "Per transaksi" }, { value: "TERMIN", label: "Termin" }]} />
        <PerPageField value={pg.perPage} />
      </FilterForm>
      <Card title="Skema setoran per gudang" description="Per transaksi: bagi hasil dihitung tiap penjualan lunas. Termin: disetor berkala.">
        {rows.length === 0 ? (
          <Empty>Tidak ada gudang yang cocok.</Empty>
        ) : (
          <Table caption="Skema setoran gudang" head={["Gudang", "Wilayah", "Kapasitas", "Skema", "Jadwal termin", "Porsi pusat", ...(canEdit ? ["", ""] : [])]}>
            {rows.slice(pg.skip, pg.skip + pg.take).map((w) => (
              <tr key={w.id}>
                <td className="whitespace-nowrap font-semibold">{w.name}<span className="block font-mono text-xs font-normal text-muted-foreground">{w.code}</span></td>
                <td className="whitespace-nowrap">{w.region}</td>
                <td className="whitespace-nowrap tabular-nums">{num(w.capacityBags)} karung</td>
                <td>{w.settlementMode === "TERMIN" ? "Termin" : "Per transaksi"}</td>
                <td className="whitespace-nowrap">
                  {w.terminSchedule ? SCHEDULE[w.terminSchedule] : "-"}
                  {w.terminSchedule === "OMZET" && w.terminThreshold ? <span className="block text-xs text-muted-foreground">ambang {rupiah(w.terminThreshold)}</span> : null}
                </td>
                <td className="tabular-nums">{w.centralSharePct}%</td>
                {canEdit ? (
                  <td className="text-right">
                    <Link href={`/dashboard/pengaturan/gudang/${w.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                      <Wallet className="h-3.5 w-3.5" aria-hidden /> Skema
                    </Link>
                  </td>
                ) : null}
                {canEdit ? (
                  <td>
                    <RowActions
                      id={w.id}
                      name={w.name}
                      edit={{
                        action: updateWarehouse,
                        fields: [
                          { name: "name", label: "Nama gudang", value: w.name, required: true, minLength: 3, maxLength: 120 },
                          { name: "region", label: "Wilayah", value: w.region, required: true, minLength: 2, maxLength: 80 },
                          { name: "address", label: "Alamat", value: w.address, required: true, minLength: 3, maxLength: 255 },
                          { name: "capacityBags", label: "Kapasitas (karung)", type: "number", value: w.capacityBags, required: true, min: 1 },
                          { name: "marketDemandBags", label: "Permintaan pasar per bulan (karung)", type: "number", value: w.marketDemandBags, required: true, min: 1 },
                        ],
                      }}
                      remove={{ action: deleteWarehouse, warning: "Akun pengelolanya dinonaktifkan. Gudang yang sudah punya riwayat stok atau transaksi tidak bisa dihapus." }}
                    />
                  </td>
                ) : null}
              </tr>
            ))}
          </Table>
        )}
        <Pagination sp={sp} total={rows.length} page={pg.page} perPage={pg.perPage} unit="gudang" />
      </Card>
    </>
  );
}

async function TierTab({ canEdit }: { canEdit: boolean }) {
  const tiers = await listTiers();
  return (
    <Card title="Jenjang penalti" description="Rentang capaian tidak boleh tumpang tindih.">
      <Table caption="Jenjang penalti" head={["Capaian", "Jenjang", "Denda tetap", "Potong bagi hasil", "Eskalasi", ...(canEdit ? ["", ""] : [])]}>
        {tiers.map((t) => (
          <tr key={t.id}>
            <td className="whitespace-nowrap tabular-nums">{t.minPct}–{t.maxPct}%</td>
            <td className="whitespace-nowrap font-semibold">{t.label}</td>
            <td className="whitespace-nowrap tabular-nums">{t.fineAmount ? rupiah(t.fineAmount) : "-"}</td>
            <td className="tabular-nums">{t.shareCutPct ? `${t.shareCutPct}%` : "-"}</td>
            <td>{t.escalate ? "Ya" : "-"}</td>
            {canEdit ? (
              <td className="text-right">
                <Link href={`/dashboard/pengaturan/jenjang/${t.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                  <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit
                </Link>
              </td>
            ) : null}
            {canEdit ? (
              <td>
                <RowActions id={t.id} name={`jenjang ${t.label}`} remove={{ action: deleteTier, warning: `Capaian ${t.minPct}–${t.maxPct}% tidak lagi kena penalti saat bulan ditutup. Penalti lama tidak berubah.` }} />
              </td>
            ) : null}
          </tr>
        ))}
      </Table>
    </Card>
  );
}

async function WeightTab({ canEdit }: { canEdit: boolean }) {
  const weights = await listWeights();
  return (
    <Card
      title="Bobot KPI peringkat"
      description="Skor komposit = jumlah skor tiap KPI × bobotnya. Total bobot 100."
      actions={canEdit ? (
        <Link href="/dashboard/pengaturan/bobot" className={buttonVariants({ size: "sm" })}>
          <Pencil className="h-3.5 w-3.5" aria-hidden /> Ubah bobot
        </Link>
      ) : null}
    >
      <ul className="space-y-4">
        {weights.map((w) => (
          <li key={w.key}>
            <div className="mb-1.5 flex justify-between text-sm">
              <span>{w.label}</span>
              <span className="font-semibold tabular-nums">{w.weight}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${w.weight}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default function Page(props: PageProps<"/dashboard/pengaturan">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SettingsPage {...props} />
    </Suspense>
  );
}
