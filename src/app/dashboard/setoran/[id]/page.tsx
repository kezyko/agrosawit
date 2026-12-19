import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { canAccessWarehouse, requireUser } from "@/lib/auth";
import { refreshOverdue } from "@/lib/data";
import { settlementDetail } from "@/lib/lists";
import { bulan, num, rupiah, tanggal, tanggalJam } from "@/lib/format";
import { uploadSettlementProof, verifySettlement } from "../../actions";
import { buttonVariants } from "@/components/admin/ui/button";
import { ActionForm, Submit } from "@/components/dashboard/ActionForm";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { Card, DetailList, FormLayout, Hint, PageHeader, StatusBadge, Table, labelCls } from "@/components/dashboard/ui";

async function SettlementDetailPage({ params }: PageProps<"/dashboard/setoran/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  await refreshOverdue();
  const s = await settlementDetail(Number(id) || 0);
  if (!s || !canAccessWarehouse(user, s.warehouseId)) notFound();
  const central = user.role !== "PENGELOLA";
  const canUpload = !central && (s.status === "BELUM_JATUH_TEMPO" || s.status === "TERLAMBAT");
  const canVerify = central && s.status === "MENUNGGU_VERIFIKASI";
  const ref = s.sale ? s.sale.invoiceNo : `Termin ${tanggal(s.periodStart)} – ${tanggal(s.periodEnd)}`;

  return (
    <>
      <PageHeader
        title={`Setoran ${ref}`}
        description={`${s.warehouse.name} · jatuh tempo ${tanggal(s.dueDate)}`}
        back={{ href: "/dashboard/setoran", label: "Kembali ke daftar setoran" }}
        actions={<StatusBadge status={s.status} />}
      />
      <FormLayout
        aside={
          <>
            <Card title="Rincian">
              <DetailList
                items={[
                  ["Omzet", rupiah(s.grossRevenue)],
                  [`Porsi pusat (${s.warehouse.centralSharePct}%)`, rupiah(s.centralShare)],
                  ["Penalti ditambahkan", s.penaltyAmount ? rupiah(s.penaltyAmount) : "-"],
                  ["Total setor", <span key="t" className="text-base font-bold">{rupiah(s.amountDue)}</span>],
                ]}
              />
              {s.penalties.length ? (
                <p className="mt-3 text-xs text-muted-foreground">Penalti dari bulan {s.penalties.map((p) => bulan(p.month)).join(", ")}.</p>
              ) : null}
            </Card>
            <Hint title="Alur setoran">Pengelola mengirim bukti transfer, lalu finance memeriksa. Bila bukti ditolak, status kembali dan bukti perlu dikirim ulang.</Hint>
          </>
        }
      >
        <div className="space-y-6">
          <DetailList
            items={[
              ["Gudang", s.warehouse.name],
              ["Skema", s.sale ? "Per transaksi" : "Termin"],
              ["Periode", `${tanggal(s.periodStart)} – ${tanggal(s.periodEnd)}`],
              ["Jatuh tempo", tanggal(s.dueDate)],
              ["Dibayar", s.paidAt ? `${tanggalJam(s.paidAt)} · ${s.paidBy?.name ?? "-"}` : "-"],
              ["Diverifikasi", s.verifiedAt ? `${tanggalJam(s.verifiedAt)} · ${s.verifiedBy?.name ?? "-"}` : "-"],
            ]}
          />

          {s.sale ? (
            <div>
              <h2 className="mb-2 text-sm font-semibold">Isi faktur {s.sale.invoiceNo} · {s.sale.buyer}</h2>
              <Table caption="Isi faktur" head={["Batch", "Pupuk", "Karung", "Harga/karung", "Subtotal"]}>
                {s.sale.items.map((it) => (
                  <tr key={it.id}>
                    <td className="font-mono text-xs">{it.batch.code}</td>
                    <td>{it.product.name}</td>
                    <td className="tabular-nums">{num(it.bags)}</td>
                    <td className="tabular-nums">{rupiah(it.unitPrice)}</td>
                    <td className="tabular-nums">{rupiah(it.bags * it.unitPrice)}</td>
                  </tr>
                ))}
              </Table>
            </div>
          ) : null}

          {s.proofPath ? (
            <a href={`/api/berkas/${s.proofPath}`} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline" })}>
              <ExternalLink className="h-4 w-4" aria-hidden /> Lihat bukti transfer
            </a>
          ) : null}

          {canUpload ? (
            <ActionForm action={uploadSettlementProof} redirectTo="/dashboard/setoran" className="space-y-4 border-t border-border pt-6">
              <input type="hidden" name="id" value={s.id} />
              <div>
                <label htmlFor="proof" className={labelCls}>Bukti transfer (foto atau PDF, maks 5 MB)</label>
                <input id="proof" name="proof" type="file" required accept="image/*,application/pdf" className="block w-full text-sm text-muted-foreground file:mr-3 file:h-10 file:cursor-pointer file:rounded-lg file:border-0 file:bg-primary/10 file:px-4 file:text-sm file:font-medium file:text-primary hover:file:bg-primary/15" />
              </div>
              <div className="flex flex-wrap gap-2">
                <Submit>Kirim bukti {rupiah(s.amountDue)}</Submit>
                <Link href="/dashboard/setoran" className={buttonVariants({ variant: "ghost" })}>Batal</Link>
              </div>
            </ActionForm>
          ) : null}

          {canVerify ? (
            <ActionForm action={verifySettlement} redirectTo="/dashboard/setoran?status=MENUNGGU_VERIFIKASI" className="space-y-3 border-t border-border pt-6">
              <input type="hidden" name="id" value={s.id} />
              <p className="text-sm text-muted-foreground">Cocokkan nominal pada bukti dengan total setor {rupiah(s.amountDue)} sebelum menerima.</p>
              <div className="flex flex-wrap gap-2">
                <Submit name="decision" value="terima">Terima, tandai lunas</Submit>
                <Submit name="decision" value="tolak" variant="danger">Tolak bukti</Submit>
              </div>
            </ActionForm>
          ) : null}
        </div>
      </FormLayout>
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/setoran/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SettlementDetailPage {...props} />
    </Suspense>
  );
}
