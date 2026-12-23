import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowDownToLine, ArrowUpFromLine, CheckCircle2, Clock, OctagonAlert, QrCode, Undo2 } from "lucide-react";
import { can } from "@/lib/access";
import { canAccessWarehouse, requirePermission } from "@/lib/auth";
import { db } from "@/lib/db";
import { num, tanggal, tanggalJam, ton, umurHari } from "@/lib/format";
import { tonnage } from "@/lib/rules";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/admin/ui/button";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { Card, DetailList, Empty, PageHeader, StatusBadge, Table } from "@/components/dashboard/ui";

const MOVE_LABEL = { MASUK: "Masuk", KELUAR: "Keluar", RETUR: "Retur", OPNAME: "Opname" } as const;

async function BatchPage({ params }: PageProps<"/dashboard/stok/batch/[code]">) {
  const user = await requirePermission("stok.lihat");
  const code = decodeURIComponent((await params).code).trim().toUpperCase();
  const batch = await db.batch.findUnique({ where: { code }, include: { product: true, warehouse: true } });
  if (!batch || !canAccessWarehouse(user, batch.warehouseId)) notFound();

  const [queue, moves] = await Promise.all([
    // urutan keluar (FIFO) untuk pupuk yang sama di gudang yang sama
    db.batch.findMany({
      where: { warehouseId: batch.warehouseId, productId: batch.productId, currentBags: { gt: 0 }, condition: { not: "RUSAK" } },
      orderBy: [{ receivedAt: "asc" }, { id: "asc" }],
    }),
    db.stockMovement.findMany({ where: { batchId: batch.id }, include: { user: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 20 }),
  ]);
  const age = umurHari(batch.receivedAt);
  const aging = age > batch.product.agingDays;
  const position = queue.findIndex((b) => b.id === batch.id);
  const older = position > 0 ? queue.slice(0, position) : [];
  const canMove = can(user, "stok.tambah");
  const sellable = batch.currentBags > 0 && batch.condition !== "RUSAK";

  const verdict =
    batch.currentBags === 0
      ? { tone: "muted", Icon: Clock, title: "Batch ini sudah habis", body: "Tidak ada karung tersisa. Label boleh dilepas dari tumpukan." }
      : batch.condition === "RUSAK"
        ? { tone: "bad", Icon: OctagonAlert, title: "Rusak / basah, jangan dijual", body: "Batch ini tidak masuk urutan keluar. Pisahkan dari tumpukan yang layak jual." }
        : position === 0
          ? { tone: "good", Icon: CheckCircle2, title: "Ambil dari batch ini dulu", body: queue.length > 1 ? `Ini batch paling lama dari ${num(queue.length)} batch aktif di ${batch.warehouse.name}.` : `Ini satu-satunya batch aktif di ${batch.warehouse.name}.` }
          : { tone: "warn", Icon: AlertTriangle, title: `Belum giliran, ada ${num(older.length)} batch yang lebih lama`, body: `Keluarkan dulu ${older[0].code} (masuk ${tanggal(older[0].receivedAt)}, sisa ${num(older[0].currentBags)} karung).` };
  const toneCls = { good: "border-success/40 bg-success/10 text-success", warn: "border-warning/40 bg-warning/10 text-warning", bad: "border-destructive/40 bg-destructive/10 text-destructive", muted: "border-border bg-muted text-muted-foreground" }[verdict.tone];

  return (
    <>
      <PageHeader
        title={`Batch ${batch.code}`}
        description={`${batch.product.name} · ${batch.warehouse.name}`}
        back={{ href: "/dashboard/stok?tab=batch", label: "Kembali ke batch aktif" }}
        actions={
          <Link href={`/dashboard/stok/label/${batch.id}`} className={buttonVariants({ variant: "outline" })}>
            <QrCode className="h-4 w-4" aria-hidden /> Cetak label
          </Link>
        }
      />

      <div role="status" className={cn("mb-6 flex gap-3 rounded-xl border p-4 sm:p-5", toneCls)}>
        <verdict.Icon className="mt-0.5 h-6 w-6 shrink-0" aria-hidden />
        <div>
          <p className="text-lg font-bold">{verdict.title}</p>
          <p className="mt-1 text-sm text-foreground">{verdict.body}</p>
          {aging && sellable ? (
            <p className="mt-2 text-sm font-semibold text-destructive">Sudah {num(age)} hari di gudang, melewati batas simpan {num(batch.product.agingDays)} hari. Segera keluarkan.</p>
          ) : null}
        </div>
      </div>

      {canMove && sellable ? (
        <div className="mb-6 grid grid-cols-2 gap-2 sm:flex">
          <Link href={`/dashboard/stok/mutasi-baru?jenis=KELUAR&batch=${batch.id}`} className={buttonVariants({ size: "lg" })}>
            <ArrowUpFromLine className="h-4 w-4" aria-hidden /> Jual dari batch ini
          </Link>
          <Link href={`/dashboard/stok/mutasi-baru?jenis=RETUR&batch=${batch.id}`} className={buttonVariants({ variant: "outline", size: "lg" })}>
            <Undo2 className="h-4 w-4" aria-hidden /> Retur ke batch ini
          </Link>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Data batch">
          <DetailList
            items={[
              ["Sisa", <span key="s" className="tabular-nums">{num(batch.currentBags)} dari {num(batch.initialBags)} karung · {ton(tonnage(batch.currentBags, batch.product.bagWeightKg))}</span>],
              ["Tanggal masuk", tanggal(batch.receivedAt)],
              ["Umur", <span key="u" className={aging ? "text-destructive" : undefined}>{num(age)} hari (batas {num(batch.product.agingDays)} hari)</span>],
              ["Kondisi", <StatusBadge key="k" status={batch.condition} />],
              ["Gudang", batch.warehouse.name],
              ["Sumber", batch.source],
            ]}
          />
        </Card>

        <Card title="Urutan keluar" description={`Batch aktif ${batch.product.name} di ${batch.warehouse.name}, paling lama di atas.`}>
          {queue.length === 0 ? (
            <Empty>Tidak ada batch aktif yang layak jual.</Empty>
          ) : (
            <ol className="space-y-2">
              {queue.slice(0, 8).map((b, i) => (
                <li key={b.id}>
                  <Link
                    href={`/dashboard/stok/batch/${encodeURIComponent(b.code)}`}
                    aria-current={b.id === batch.id ? "true" : undefined}
                    className={cn("flex items-center gap-3 rounded-lg border p-3 text-sm hover:bg-muted", b.id === batch.id ? "border-primary bg-primary/5" : "border-border")}
                  >
                    <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold", i === 0 ? "bg-success text-white" : "bg-muted text-muted-foreground")}>{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-mono font-semibold">{b.code}{b.id === batch.id ? " (batch ini)" : ""}</span>
                      <span className="text-xs text-muted-foreground">Masuk {tanggal(b.receivedAt)} · {num(umurHari(b.receivedAt))} hari</span>
                    </span>
                    <span className="whitespace-nowrap font-semibold tabular-nums">{num(b.currentBags)} krg</span>
                  </Link>
                </li>
              ))}
              {queue.length > 8 ? <li className="px-1 text-xs text-muted-foreground">dan {num(queue.length - 8)} batch lain yang lebih baru</li> : null}
            </ol>
          )}
        </Card>
      </div>

      <Card title="Riwayat batch" description="20 mutasi terakhir." className="mt-6">
        {moves.length === 0 ? (
          <Empty>Belum ada mutasi.</Empty>
        ) : (
          <Table caption="Riwayat mutasi batch" head={["Waktu", "Jenis", "Karung", "Catatan", "Petugas"]}>
            {moves.map((m) => (
              <tr key={m.id}>
                <td className="whitespace-nowrap">{tanggalJam(m.createdAt)}</td>
                <td className="whitespace-nowrap font-semibold">
                  {m.type === "MASUK" ? <ArrowDownToLine className="mr-1 inline h-3.5 w-3.5" aria-hidden /> : null}
                  {MOVE_LABEL[m.type]}
                </td>
                <td className={cn("whitespace-nowrap font-semibold tabular-nums", m.bagsDelta < 0 ? "text-destructive" : "text-success")}>{m.bagsDelta > 0 ? "+" : ""}{num(m.bagsDelta)}</td>
                <td className="min-w-40">{m.note ?? "-"}</td>
                <td className="whitespace-nowrap">{m.user.name}</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/stok/batch/[code]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BatchPage {...props} />
    </Suspense>
  );
}
