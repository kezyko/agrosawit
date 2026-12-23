import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { can } from "@/lib/access";
import { canAccessWarehouse, requirePermission } from "@/lib/auth";
import { penaltyDetail } from "@/lib/lists";
import { bulan, rupiah, tanggal, tanggalJam } from "@/lib/format";
import { overridePenalty } from "../../../actions";
import { buttonVariants } from "@/components/admin/ui/button";
import { ActionForm, Submit } from "@/components/dashboard/ActionForm";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { DetailList, FormLayout, Hint, PageHeader, StatusBadge, inputCls, labelCls } from "@/components/dashboard/ui";

async function PenaltyPage({ params }: PageProps<"/dashboard/target/penalti/[id]">) {
  const user = await requirePermission("target.lihat");
  const { id } = await params;
  const p = await penaltyDetail(Number(id) || 0);
  if (!p || !canAccessWarehouse(user, p.warehouseId)) notFound();
  const canOverride = can(user, "target.ubah") && p.status === "AKTIF" && p.settlement?.status !== "LUNAS";

  return (
    <>
      <PageHeader
        title={`Penalti ${p.warehouse.name} · ${bulan(p.month)}`}
        description={`Capaian ${p.achievementPct}% · jenjang ${p.tierLabel}${p.escalate ? " (eskalasi)" : ""}`}
        back={{ href: "/dashboard/target?tab=penalti", label: "Kembali ke riwayat penalti" }}
        actions={<StatusBadge status={p.status} />}
      />
      <FormLayout
        aside={
          <Hint title="Sanggahan penalti">
            Penalti hanya bisa dibatalkan akun yang diberi izin, dengan alasan minimal 10 karakter. Bila penalti sudah masuk tagihan yang belum lunas, nilai tagihan ikut dikurangi.
          </Hint>
        }
      >
        <div className="space-y-6">
          <DetailList
            items={[
              ["Denda tetap", p.fineAmount ? rupiah(p.fineAmount) : "-"],
              ["Potongan bagi hasil", p.shareCutAmount ? rupiah(p.shareCutAmount) : "-"],
              ["Total penalti", <span key="t" className="text-base font-bold">{rupiah(p.totalAmount)}</span>],
              ["Dihitung", tanggalJam(p.createdAt)],
              [
                "Masuk tagihan",
                p.settlement && !can(user, "setoran.lihat") ? (
                  `Jatuh tempo ${tanggal(p.settlement.dueDate)}`
                ) : p.settlement ? (
                  <Link key="s" href={`/dashboard/setoran/${p.settlement.id}`} className="text-primary hover:underline">
                    Jatuh tempo {tanggal(p.settlement.dueDate)}
                  </Link>
                ) : (
                  "Belum, ditambahkan ke setoran berikutnya"
                ),
              ],
              ["Dibatalkan oleh", p.overrideBy ? `${p.overrideBy.name}: ${p.overrideReason}` : "-"],
            ]}
          />
          {canOverride ? (
            <ActionForm action={overridePenalty} redirectTo="/dashboard/target?tab=penalti" confirm={{ title: "Batalkan penalti ini?", tone: "danger", confirmLabel: "Ya, batalkan penalti", message: "Tagihan setoran yang memuat penalti ini ikut dikurangi. Pembatalan dan alasannya dicatat permanen." }} className="space-y-4 border-t border-border pt-6">
              <input type="hidden" name="id" value={p.id} />
              <div>
                <label htmlFor="reason" className={labelCls}>Alasan pembatalan</label>
                <textarea id="reason" name="reason" rows={3} required minLength={10} maxLength={255} className={`${inputCls} h-auto py-2`} placeholder="Contoh: gudang tutup 10 hari karena banjir, ada surat keterangan desa" />
              </div>
              <div className="flex flex-wrap gap-2">
                <Submit variant="danger">Batalkan penalti</Submit>
                <Link href="/dashboard/target?tab=penalti" className={buttonVariants({ variant: "ghost" })}>Kembali</Link>
              </div>
            </ActionForm>
          ) : can(user, "target.ubah") && p.status === "AKTIF" ? (
            <p className="rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
              Penalti ini sudah dibayar lewat tagihan yang lunas, jadi tidak bisa dibatalkan di sini. Buat kredit manual pada setoran berikutnya bila perlu.
            </p>
          ) : null}
        </div>
      </FormLayout>
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/target/penalti/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PenaltyPage {...props} />
    </Suspense>
  );
}
