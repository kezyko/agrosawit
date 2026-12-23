import { Suspense } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Boxes,
  CalendarClock,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Layers,
  PackageX,
  Plus,
  Target,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { buttonVariants } from "@/components/admin/ui/button";
import { can } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { listWarehouses, overview, ranking } from "@/lib/data";
import { dailySales, dashboardDetail } from "@/lib/dashboard";
import { countActive, selectedWarehouse, str } from "@/lib/params";
import { bulan, desimal, num, rupiah, rupiahRingkas, tanggal, tanggalJam, ton } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Card, Empty, Kpi, PageHeader, StatusBadge, Table } from "@/components/dashboard/ui";
import {
  DailySalesChart,
  SalesTargetChart,
  SettlementDonut,
  StockByProductChart,
  WarehouseSalesChart,
  WeeklyMovementChart,
} from "@/components/dashboard/Charts";
import { FilterForm } from "@/components/dashboard/Filters";
import { SelectField } from "@/components/dashboard/FilterFields";
import { WarehouseSelect } from "@/components/dashboard/WarehouseSelect";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { Flash } from "@/components/dashboard/Flash";

const PERIODS = { "7": "7 hari terakhir", "30": "30 hari terakhir", "90": "90 hari terakhir" } as const;
const MOVE = { MASUK: "Masuk", KELUAR: "Keluar", RETUR: "Retur", OPNAME: "Opname" } as const;

const linkCls = "inline-flex h-8 items-center gap-1 rounded-lg px-2 text-sm font-medium text-primary hover:bg-primary/10";

async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const user = await requireUser();
  const sp = await searchParams;
  const warehouseId = selectedWarehouse(user, sp);
  const isCentral = !user.ownWarehouse;
  const network = isCentral && !warehouseId;
  const period = (Object.keys(PERIODS) as (keyof typeof PERIODS)[]).find((p) => p === str(sp, "periode")) ?? "30";

  const [data, detail, daily, warehouses, rank] = await Promise.all([
    overview(warehouseId),
    dashboardDetail(warehouseId),
    dailySales(Number(period), warehouseId),
    isCentral ? listWarehouses() : Promise.resolve([]),
    network && can(user, "peringkat.lihat") ? ranking() : Promise.resolve([]),
  ]);
  // isi halaman mengikuti menu yang boleh dibuka akun ini
  const see = {
    stok: can(user, "stok.lihat"),
    mutasi: can(user, "mutasi.lihat"),
    opname: can(user, "opname.lihat"),
    setoran: can(user, "setoran.lihat"),
    target: can(user, "target.lihat"),
    peringkat: can(user, "peringkat.lihat"),
    penjualan: can(user, "setoran.lihat") || can(user, "target.lihat"),
  };
  const seesAny = Object.values(see).some(Boolean);
  const denied = sp.akses === "ditolak";
  const periodBags = daily.reduce((a, d) => a + d.bags, 0);
  const periodRevenue = daily.reduce((a, d) => a + d.revenue, 0);
  const late = detail.settlements.find((s) => s.status === "TERLAMBAT");
  

  return (
    <>
      <PageHeader
        greeting={`Hai, ${user.name}`}
        title={user.ownWarehouse ? `Dashboard ${user.warehouseName ?? "gudang"}` : "Dashboard"}
        description={`Kondisi stok, penjualan, setoran, dan kinerja gudang per ${tanggal(new Date())}.`}
        actions={
          <>
            {see.setoran ? (
              <Link href="/dashboard/setoran" className={buttonVariants({ variant: "outline" })}>
                <Wallet className="h-4 w-4" aria-hidden /> Setoran
              </Link>
            ) : null}
            {can(user, "stok.tambah") ? (
              <Link href="/dashboard/stok/mutasi-baru" className={buttonVariants()}>
                <Plus className="h-4 w-4" aria-hidden /> Catat mutasi
              </Link>
            ) : null}
          </>
        }
      />
      {denied ? (
        <p role="alert" className="mb-6 rounded-xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          Halaman tadi tidak termasuk hak akses akun Anda.
        </p>
      ) : null}
      <Flash sp={sp} />

      {!seesAny ? <Card><Empty>Pilih menu di samping untuk mulai. Ringkasan di halaman ini belum termasuk hak akses akun Anda.</Empty></Card> : null}
      {seesAny ? <FilterForm active={countActive(sp, isCentral ? ["gudang", "periode"] : ["periode"])} resetHref="/dashboard">
        {isCentral ? <WarehouseSelect warehouses={warehouses} value={warehouseId} /> : null}
        <SelectField name="periode" label="Periode tren harian" value={period} allLabel={null} options={Object.entries(PERIODS).map(([value, label]) => ({ value, label }))} />
      </FilterForm> : null}

      {/* Baris 1: posisi bulan berjalan */}
      <div className="kpi-grid empty:hidden">
        {see.stok ? (
          <Kpi label="Stok fisik" value={`${num(data.totalBags)} karung`} sub={ton(data.totalTons)} icon={<Boxes className="h-4 w-4" />} />
        ) : null}
        {see.penjualan ? (
          <Kpi label={`Terjual ${bulan(data.month)}`} value={`${num(data.soldBags)} karung`} sub={`Omzet ${rupiahRingkas(data.revenue)}`} icon={<TrendingUp className="h-4 w-4" />} />
        ) : null}
        {see.target ? (
          <Kpi
            tone={data.achievement >= 100 ? "good" : data.warnings.length ? "warn" : "info"}
            label="Capaian target bulan ini"
            value={`${data.achievement}%`}
            sub={`Target ${num(data.targetBags)} karung`}
            icon={<Target className="h-4 w-4" />}
          />
        ) : null}
        {see.setoran ? (
          <Kpi
            tone={data.openSettlementCount ? "bad" : "good"}
            label="Setoran belum lunas"
            value={rupiahRingkas(data.openSettlementAmount)}
            sub={`${num(data.openSettlementCount)} tagihan${late?.count ? ` · ${num(late.count)} terlambat` : ""}`}
            icon={<Wallet className="h-4 w-4" />}
          />
        ) : null}
      </div>

      {/* Baris 2: indikator operasional */}
      <div className="kpi-grid kpi-grid-plain mt-3 sm:mt-5">
        {see.penjualan ? (
          <Kpi
            tone={detail.revenueDelta === null || detail.revenueDelta >= 0 ? "good" : "warn"}
            icon={detail.revenueDelta !== null && detail.revenueDelta < 0 ? <TrendingDown className="h-4 w-4" /> : <TrendingUp className="h-4 w-4" />}
            label="Omzet vs bulan lalu"
            value={detail.revenueDelta === null ? "-" : `${detail.revenueDelta >= 0 ? "+" : ""}${desimal(detail.revenueDelta)}%`}
            sub={`dibanding tanggal yang sama · bulan lalu total ${rupiahRingkas(detail.revenueLastMonth)}`}
          />
        ) : null}
        {see.penjualan ? (
          <Kpi tone="info" icon={<CalendarClock className="h-4 w-4" />} label="Rata-rata terjual per hari" value={`${num(Math.round(detail.avgBagsPerDay))} karung`} sub={`${PERIODS[period]}: ${num(periodBags)} karung · ${rupiahRingkas(periodRevenue)}`} />
        ) : null}
        {see.stok ? (
          <Kpi icon={<Layers className="h-4 w-4" />} label="Batch aktif" value={num(detail.activeBatches)} sub={`${num(data.aging.reduce((a, r) => a + r.agingBags, 0))} karung mengendap`} />
        ) : null}
        {see.opname ? (
          <Kpi
            tone={detail.pendingOpname ? "warn" : "good"}
            icon={<ClipboardCheck className="h-4 w-4" />}
            label="Opname menunggu verifikasi"
            value={num(detail.pendingOpname)}
            sub={detail.pendingOpname ? "perlu diperiksa auditor" : "semua sudah diverifikasi"}
          />
        ) : null}
      </div>

      {/* Tren penjualan & status setoran */}
      <div className="mt-5 grid gap-5 empty:hidden xl:[&>:only-child]:col-span-full xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {see.penjualan ? (
          <Card title="Karung terjual per hari" description={`${PERIODS[period]}. Arahkan kursor ke grafik untuk melihat omzet hari itu.`}>
            <DailySalesChart data={daily} />
          </Card>
        ) : null}
        {see.setoran ? (
          <Card title="Status setoran" description="Seluruh tagihan bagi hasil menurut statusnya." actions={<Link href="/dashboard/setoran" className={linkCls}>Detail <ChevronRight className="h-4 w-4" aria-hidden /></Link>}>
            <SettlementDonut data={detail.settlements} />
          </Card>
        ) : null}
      </div>

      <div className="mt-5 grid gap-5 empty:hidden xl:[&>:only-child]:col-span-full xl:grid-cols-2">
        {see.penjualan ? (
          <Card title="Penjualan vs target" description="Karung terjual per bulan dibanding total target, enam bulan terakhir.">
            <SalesTargetChart data={detail.monthly} />
          </Card>
        ) : null}
        {see.mutasi ? (
          <Card title="Arus karung mingguan" description="Karung masuk (termasuk retur) dibanding keluar, delapan minggu terakhir.">
            <WeeklyMovementChart data={detail.weekly} />
          </Card>
        ) : null}
      </div>

      <div className="mt-5 grid gap-5 empty:hidden xl:[&>:only-child]:col-span-full xl:grid-cols-2">
        {see.stok ? (
          <Card title={detail.stockChart.title} description={detail.stockChart.description} actions={<Link href="/dashboard/stok" className={linkCls}>Stok <ChevronRight className="h-4 w-4" aria-hidden /></Link>}>
            <StockByProductChart data={detail.stockChart.data} />
          </Card>
        ) : null}
        {network && see.penjualan ? (
          <Card title={`Penjualan per gudang · ${bulan(data.month)}`} description="Karung terjual bulan berjalan, terbanyak di atas.">
            <WarehouseSalesChart data={detail.byWarehouse} />
          </Card>
        ) : !network && (see.stok || see.target) ? (
          <AttentionCard data={data} see={see} />
        ) : null}
      </div>

      {network ? (
        <div className="mt-5 grid gap-5 empty:hidden xl:[&>:only-child]:col-span-full xl:grid-cols-2">
          {see.stok || see.target ? <AttentionCard data={data} see={see} /> : null}
          {see.peringkat ? (
            <Card title="Peringkat gudang" description="Skor komposit dari enam KPI." actions={<Link href="/dashboard/peringkat" className={linkCls}>Semua <ChevronRight className="h-4 w-4" aria-hidden /></Link>}>
              <ol className="divide-y divide-border">
                {rank.map((r, i) => (
                  <li key={r.warehouse.id} className="flex items-center gap-3 py-2.5">
                    <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold tabular-nums", i < 3 ? "bg-gold/20 text-brand" : "bg-muted text-muted-foreground")}>{i + 1}</span>
                    <Link href={`/dashboard/peringkat/${r.warehouse.id}`} className="min-w-0 flex-1 truncate font-medium hover:text-primary">{r.warehouse.name}</Link>
                    <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-muted sm:block">
                      <div className={cn("h-full rounded-full", { HIJAU: "bg-success", KUNING: "bg-warning", MERAH: "bg-destructive" }[r.status])} style={{ width: `${r.score}%` }} />
                    </div>
                    <span className="w-10 text-right font-semibold tabular-nums">{desimal(r.score)}</span>
                    <StatusBadge status={r.status} />
                  </li>
                ))}
              </ol>
            </Card>
          ) : null}
        </div>
      ) : null}

      <div className="mt-5 grid gap-5 empty:hidden xl:[&>:only-child]:col-span-full xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {see.mutasi ? (
          <Card title="Aktivitas terbaru" description="Delapan mutasi karung terakhir." actions={<Link href="/dashboard/mutasi" className={linkCls}>Log mutasi <ChevronRight className="h-4 w-4" aria-hidden /></Link>}>
            {detail.recent.length === 0 ? (
              <Empty>Belum ada mutasi.</Empty>
            ) : (
              <Table caption="Aktivitas terbaru" head={["Waktu", "Jenis", "Batch", "Karung", "Gudang · petugas"]}>
                {detail.recent.map((m) => (
                  <tr key={m.id}>
                    <td className="whitespace-nowrap">{tanggalJam(m.createdAt)}</td>
                    <td className="whitespace-nowrap font-medium">{MOVE[m.type]}</td>
                    <td className="whitespace-nowrap font-mono text-xs">{m.batch.code}</td>
                    <td className={cn("whitespace-nowrap font-semibold tabular-nums", m.bagsDelta < 0 ? "text-destructive" : "text-success")}>{m.bagsDelta > 0 ? "+" : ""}{num(m.bagsDelta)}</td>
                    <td className="whitespace-nowrap">
                      {m.warehouse.name}
                      <span className="block text-xs text-muted-foreground">{m.user.name}</span>
                    </td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>
        ) : null}
        {see.setoran ? (
          <Card title="Setoran jatuh tempo terdekat" description="Tagihan yang belum dibayar, paling mendesak di atas.">
            {detail.upcoming.length === 0 ? (
              <Empty>Tidak ada tagihan yang menunggu pembayaran.</Empty>
            ) : (
              <ul className="divide-y divide-border">
                {detail.upcoming.map((s) => (
                  <li key={s.id}>
                    <Link href={`/dashboard/setoran/${s.id}`} className="flex items-center gap-3 py-2.5 hover:text-primary">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{s.sale ? s.sale.invoiceNo : "Tagihan termin"}</span>
                        <span className="block text-xs text-muted-foreground">{s.warehouse.name} · {tanggal(s.dueDate)}</span>
                      </span>
                      <span className="text-right">
                        <span className="block text-sm font-semibold tabular-nums">{rupiah(s.amountDue)}</span>
                        <StatusBadge status={s.status} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ) : null}
      </div>
    </>
  );
}

function AttentionCard({ data: all, see }: { data: Awaited<ReturnType<typeof overview>>; see: { stok: boolean; target: boolean } }) {
  const data = { warnings: see.target ? all.warnings : [], lowStock: see.stok ? all.lowStock : [], aging: see.stok ? all.aging : [] };
  const alerts = data.warnings.length + data.lowStock.length + data.aging.length;
  return (
    <Card title="Perlu perhatian" description={alerts ? `${num(alerts)} hal perlu ditindaklanjuti.` : undefined}>
      {alerts === 0 ? (
        <Empty>Tidak ada peringatan. Semua gudang di jalur target.</Empty>
      ) : (
        <ul className="max-h-80 space-y-3 overflow-y-auto pr-1 text-sm">
          {data.warnings.map((w) => (
            <li key={w.warehouse.id} className="flex gap-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
              <span>
                <strong>{w.warehouse.name}</strong> diproyeksikan {num(w.projected)} dari {num(w.targetBags)} karung.
                {w.level !== "aman" ? ` Peringatan ${w.level}: ` : " "}perlu {num(w.neededPerDay)} karung/hari selama {w.daysLeft} hari lagi.
              </span>
            </li>
          ))}
          {data.lowStock.map((r) => (
            <li key={`low-${r.warehouse.id}-${r.product.id}`} className="flex gap-3">
              <PackageX className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden />
              <span>Stok <strong>{r.product.name}</strong> di {r.warehouse.name} tinggal {num(r.goodBags)} karung (batas {num(r.product.lowStockBags)}).</span>
            </li>
          ))}
          {data.aging.map((r) => (
            <li key={`age-${r.warehouse.id}-${r.product.id}`} className="flex gap-3">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
              <span>{num(r.agingBags)} karung <strong>{r.product.name}</strong> di {r.warehouse.name} mengendap {r.oldestAgingDays} hari.</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function Page(props: PageProps<"/dashboard">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DashboardPage {...props} />
    </Suspense>
  );
}
