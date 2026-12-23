import { Suspense } from "react";
import Link from "next/link";
import { CalendarClock, ChevronRight, CircleAlert, Clock, Download, Plus, TrendingUp } from "lucide-react";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import { cashProjection, listWarehouses, settlementTotals } from "@/lib/data";
import { pagedSettlements, pagedUnpaidSales } from "@/lib/lists";
import { SETTLEMENT_STATUS, settlementFilterFrom } from "@/lib/filters";
import { countActive, dateParam, paging, selectedWarehouse, str, withParams, type SearchParams } from "@/lib/params";
import { isoDate, num, rupiah, rupiahRingkas, tanggal } from "@/lib/format";
import { markSalePaid } from "../actions";
import type { CurrentUser } from "@/lib/auth";
import { buttonVariants } from "@/components/admin/ui/button";
import { ActionForm, Submit } from "@/components/dashboard/ActionForm";
import { CashflowChart } from "@/components/dashboard/Charts";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { RowActions } from "@/components/dashboard/RowActions";
import { deleteSale, deleteSettlement, updateSale, updateSettlement } from "@/app/dashboard/manage-actions";
import { Card, Empty, Kpi, PageHeader, StatusBadge, Table } from "@/components/dashboard/ui";
import { FilterForm, SearchField } from "@/components/dashboard/Filters";
import { DateField, PerPageField, SelectField } from "@/components/dashboard/FilterFields";
import { WarehouseSelect } from "@/components/dashboard/WarehouseSelect";
import { Pagination } from "@/components/dashboard/Pagination";
import { Tabs } from "@/components/dashboard/Tabs";
import { Flash } from "@/components/dashboard/Flash";

type Ctx = { user: CurrentUser; sp: SearchParams; central: boolean; warehouses: Awaited<ReturnType<typeof listWarehouses>> };

async function SettlementPage({ searchParams }: PageProps<"/dashboard/setoran">) {
  const user = await requirePermission("setoran.lihat");
  const sp = await searchParams;
  const central = !user.ownWarehouse;
  const tab = ({ belum: "belum", proyeksi: "proyeksi" } as const)[str(sp, "tab") ?? ""] ?? "kewajiban";
  const warehouseId = selectedWarehouse(user, sp);

  const [totals, projection, warehouses, unpaidCount] = await Promise.all([
    settlementTotals(warehouseId),
    cashProjection(warehouseId),
    central ? listWarehouses() : Promise.resolve([]),
    pagedUnpaidSales({ warehouseId }, { skip: 0, take: 0 }).then((r) => r.total),
  ]);
  const t = (k: keyof typeof SETTLEMENT_STATUS) => totals[k] ?? { amount: 0, count: 0 };
  const gudang = central ? str(sp, "gudang") : undefined;
  const ctx: Ctx = { user, sp, central, warehouses };

  return (
    <>
      <PageHeader
        title="Setoran bagi hasil"
        description="Kewajiban setor porsi pusat, bukti transfer, verifikasi finance, dan proyeksi kas 30 hari."
        actions={
          <>
            <a href={`/api/ekspor/setoran${withParams(sp, { tab: undefined, halaman: undefined, tampil: undefined, pesan: undefined })}`} className={buttonVariants({ variant: "outline" })}>
              <Download className="h-4 w-4" aria-hidden /> Unduh CSV
            </a>
            {can(user, "setoran.verifikasi") ? (
              <Link href="/dashboard/setoran/termin" className={buttonVariants()}>
                <Plus className="h-4 w-4" aria-hidden /> Tagih termin sekarang
              </Link>
            ) : null}
          </>
        }
      />
      <Flash sp={sp} />

      <div className="kpi-grid mb-6">
        <Kpi icon={<CircleAlert className="h-4 w-4" />} label="Terlambat" value={rupiahRingkas(t("TERLAMBAT").amount)} tone={t("TERLAMBAT").count ? "bad" : "good"} sub={`${t("TERLAMBAT").count} tagihan`} />
        <Kpi icon={<Clock className="h-4 w-4" />} label="Menunggu verifikasi" tone="info" value={rupiahRingkas(t("MENUNGGU_VERIFIKASI").amount)} sub={`${t("MENUNGGU_VERIFIKASI").count} bukti`} />
        <Kpi icon={<CalendarClock className="h-4 w-4" />} label="Belum jatuh tempo" value={rupiahRingkas(t("BELUM_JATUH_TEMPO").amount)} tone="warn" sub={`${t("BELUM_JATUH_TEMPO").count} tagihan`} />
        <Kpi icon={<TrendingUp className="h-4 w-4" />} label="Proyeksi kas 30 hari" value={rupiahRingkas(projection.committedTotal + projection.estimatedTotal)} tone="good" sub={`${rupiahRingkas(projection.committedTotal)} pasti + ${rupiahRingkas(projection.estimatedTotal)} perkiraan`} />
      </div>

      <Tabs
        active={tab}
        tabs={[
          { key: "kewajiban", label: "Kewajiban setor", href: `/dashboard/setoran${withParams({}, { gudang })}` },
          { key: "belum", label: "Penjualan belum lunas", href: `/dashboard/setoran${withParams({}, { tab: "belum", gudang })}`, count: unpaidCount },
          { key: "proyeksi", label: "Proyeksi kas", href: `/dashboard/setoran${withParams({}, { tab: "proyeksi", gudang })}` },
        ]}
      />

      {tab === "kewajiban" ? <ObligationTab {...ctx} /> : null}
      {tab === "belum" ? <UnpaidTab {...ctx} /> : null}
      {tab === "proyeksi" ? (
        <>
          {central ? (
            <FilterForm hidden={{ tab: "proyeksi" }} active={countActive(sp, ["gudang"])} resetHref="/dashboard/setoran?tab=proyeksi">
              <WarehouseSelect warehouses={warehouses} value={warehouseId} />
            </FilterForm>
          ) : null}
          <Card title="Proyeksi arus kas porsi pusat" description="Tagihan terbuka menurut jatuh tempo (yang terlambat dihitung hari ini), ditambah perkiraan dari rata-rata omzet 30 hari terakhir.">
            <CashflowChart data={projection.days} />
          </Card>
        </>
      ) : null}
    </>
  );
}

const OBLIGATION_KEYS = ["gudang", "status", "skema", "q", "penalti", "dari", "sampai"];

async function ObligationTab({ user, sp, central, warehouses }: Ctx) {
  const canEdit = can(user, "setoran.ubah");
  const filter = settlementFilterFrom(user, sp);
  const pg = paging(sp);
  const { rows, total, amount } = await pagedSettlements(filter, pg);

  return (
    <>
      <FilterForm active={countActive(sp, central ? OBLIGATION_KEYS : OBLIGATION_KEYS.slice(1))} resetHref="/dashboard/setoran">
        <SearchField defaultValue={filter.q} placeholder="Nomor faktur" />
        {central ? <WarehouseSelect warehouses={warehouses} value={filter.warehouseId} /> : null}
        <SelectField name="status" label="Status" value={filter.status} allLabel="Semua status" options={Object.entries(SETTLEMENT_STATUS).map(([value, label]) => ({ value, label }))} />
        <SelectField name="skema" label="Skema" value={filter.mode} options={[{ value: "REALTIME", label: "Per transaksi" }, { value: "TERMIN", label: "Termin" }]} />
        <SelectField name="penalti" label="Penalti" value={str(sp, "penalti")} options={[{ value: "ya", label: "Hanya yang kena penalti" }]} />
        <DateField name="dari" label="Jatuh tempo dari" value={str(sp, "dari")} />
        <DateField name="sampai" label="Jatuh tempo sampai" value={str(sp, "sampai")} />
        <PerPageField value={pg.perPage} />
      </FilterForm>
      <Card title="Buku kewajiban setor" description={`Total sesuai filter: ${rupiah(amount)}. Klik baris untuk kirim bukti atau verifikasi.`}>
        {rows.length === 0 ? (
          <Empty>Tidak ada tagihan pada filter ini.</Empty>
        ) : (
          <Table caption="Buku kewajiban setor" head={["Gudang", "Referensi", "Jatuh tempo", "Omzet", "Porsi pusat", "Penalti", "Total setor", "Status", "", ...(canEdit ? [""] : [])]}>
            {rows.map((s) => {
              const canCheck = can(user, "setoran.verifikasi") && s.status === "MENUNGGU_VERIFIKASI";
              const canPay = can(user, "setoran.tambah") && (s.status === "BELUM_JATUH_TEMPO" || s.status === "TERLAMBAT");
              return (
                <tr key={s.id}>
                  <td className="whitespace-nowrap">{s.warehouse.name}</td>
                  <td className="whitespace-nowrap text-xs">
                    {s.sale ? <span className="font-mono">{s.sale.invoiceNo}</span> : `Termin ${tanggal(s.periodStart)} – ${tanggal(s.periodEnd)}`}
                  </td>
                  <td className="whitespace-nowrap">{tanggal(s.dueDate)}</td>
                  <td className="whitespace-nowrap tabular-nums">{rupiah(s.grossRevenue)}</td>
                  <td className="whitespace-nowrap tabular-nums">{rupiah(s.centralShare)}</td>
                  <td className={`whitespace-nowrap tabular-nums ${s.penaltyAmount ? "font-semibold text-destructive" : ""}`}>{s.penaltyAmount ? rupiah(s.penaltyAmount) : "-"}</td>
                  <td className="whitespace-nowrap font-semibold tabular-nums">{rupiah(s.amountDue)}</td>
                  <td><StatusBadge status={s.status} /></td>
                  <td className="text-right">
                    <Link href={`/dashboard/setoran/${s.id}`} className={buttonVariants({ variant: canCheck || canPay ? "default" : "outline", size: "sm" })}>
                      {canCheck ? "Periksa bukti" : canPay ? "Kirim bukti" : "Detail"}
                      <ChevronRight className="h-4 w-4" aria-hidden />
                    </Link>
                  </td>
                  {canEdit ? (
                    <td>
                      {s.status === "BELUM_JATUH_TEMPO" || s.status === "TERLAMBAT" ? (
                        <RowActions
                          id={s.id}
                          name={`tagihan ${s.sale?.invoiceNo ?? s.warehouse.name}`}
                          edit={{
                            action: updateSettlement,
                            fields: [
                              { name: "dueDate", label: "Jatuh tempo", type: "date", value: isoDate(s.dueDate), required: true },
                              { name: "centralShare", label: "Porsi pusat (Rp)", type: "number", value: s.centralShare, required: true, min: 0, max: s.grossRevenue },
                            ],
                          }}
                          remove={{ action: deleteSettlement, warning: s.sale ? "Penjualannya kembali ke daftar belum lunas." : "Omzetnya masuk ke tagihan termin berikutnya. Hanya tagihan termin terbaru yang bisa dihapus." }}
                        />
                      ) : (
                        <span className="text-xs text-muted-foreground">Terkunci, sudah dibayar</span>
                      )}
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </Table>
        )}
        <Pagination sp={sp} total={total} page={pg.page} perPage={pg.perPage} unit="tagihan" />
      </Card>
    </>
  );
}

const UNPAID_KEYS = ["gudang", "q", "dari", "sampai"];

async function UnpaidTab({ user, sp, central, warehouses }: Ctx) {
  const canEdit = can(user, "setoran.ubah");
  const pg = paging(sp);
  const q = str(sp, "q");
  const { rows, total, amount } = await pagedUnpaidSales(
    { warehouseId: selectedWarehouse(user, sp), q, from: dateParam(sp, "dari"), to: dateParam(sp, "sampai", true) },
    pg,
  );
  return (
    <>
      <FilterForm hidden={{ tab: "belum" }} active={countActive(sp, central ? UNPAID_KEYS : UNPAID_KEYS.slice(1))} resetHref="/dashboard/setoran?tab=belum">
        <SearchField defaultValue={q} placeholder="Nomor faktur atau nama pembeli" />
        {central ? <WarehouseSelect warehouses={warehouses} value={selectedWarehouse(user, sp)} /> : null}
        <DateField name="dari" label="Terjual dari" value={str(sp, "dari")} />
        <DateField name="sampai" label="Terjual sampai" value={str(sp, "sampai")} />
        <PerPageField value={pg.perPage} />
      </FilterForm>
      <Card title="Penjualan belum lunas" description={`Bagi hasil baru dihitung setelah penjualan lunas. Total piutang sesuai filter: ${rupiah(amount)}.`}>
        {rows.length === 0 ? (
          <Empty>Tidak ada penjualan belum lunas pada filter ini.</Empty>
        ) : (
          <Table caption="Penjualan belum lunas" head={["Faktur", "Gudang", "Pembeli", "Tanggal", "Karung", "Nilai", "", ...(canEdit ? [""] : [])]}>
            {rows.map((s) => (
              <tr key={s.id}>
                <td className="whitespace-nowrap font-mono text-xs">{s.invoiceNo}</td>
                <td className="whitespace-nowrap">{s.warehouse.name}</td>
                <td className="whitespace-nowrap">{s.buyer}</td>
                <td className="whitespace-nowrap">{tanggal(s.soldAt)}</td>
                <td className="tabular-nums">{num(s.totalBags)}</td>
                <td className="whitespace-nowrap tabular-nums">{rupiah(s.amount)}</td>
                <td className="text-right">
                  {can(user, "setoran.tambah") ? (
                    <ActionForm action={markSalePaid} redirectTo="/dashboard/setoran?tab=belum" confirm={{
                        title: "Tandai sudah lunas?",
                        tone: "success",
                        confirmLabel: "Ya, sudah lunas",
                        message: (
                          <>
                            <span className="mt-2 block rounded-lg bg-muted px-3 py-2.5 text-foreground">
                              <span className="block font-mono text-xs text-muted-foreground">{s.invoiceNo}</span>
                              <span className="block font-semibold">{s.buyer} · {num(s.totalBags)} karung</span>
                              <span className="block text-lg font-bold tabular-nums">{rupiah(s.amount)}</span>
                            </span>
                            <span className="mt-2 block">Pastikan uangnya sudah diterima. Setelah lunas, bagi hasil untuk pusat mulai dihitung.</span>
                          </>
                        ),
                      }}>
                      <input type="hidden" name="saleId" value={s.id} />
                      <Submit variant="secondary" size="sm">Tandai lunas</Submit>
                    </ActionForm>
                  ) : null}
                </td>
                {canEdit ? (
                  <td>
                    <RowActions
                      id={s.id}
                      name={`penjualan ${s.invoiceNo}`}
                      edit={{
                        action: updateSale,
                        note: "Bila salah jumlah karung, hapus lalu catat ulang agar stoknya benar.",
                        fields: [
                          { name: "buyer", label: "Pembeli", value: s.buyer, required: true, minLength: 3, maxLength: 120 },
                          { name: "soldAt", label: "Tanggal penjualan", type: "date", value: isoDate(s.soldAt), required: true, max: isoDate(new Date()) },
                        ],
                      }}
                      remove={{ action: deleteSale, warning: `${num(s.totalBags)} karung kembali ke stok dan mutasi keluarnya ikut dihapus.` }}
                    />
                  </td>
                ) : null}
              </tr>
            ))}
          </Table>
        )}
        <Pagination sp={sp} total={total} page={pg.page} perPage={pg.perPage} unit="penjualan" />
      </Card>
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/setoran">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SettlementPage {...props} />
    </Suspense>
  );
}
