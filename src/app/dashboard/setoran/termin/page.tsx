import { Suspense } from "react";
import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { listWarehouses } from "@/lib/data";
import { rupiah } from "@/lib/format";
import { createTerminSettlement } from "../../actions";
import { buttonVariants } from "@/components/admin/ui/button";
import { ActionForm, Submit } from "@/components/dashboard/ActionForm";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { Empty, FormLayout, Hint, PageHeader } from "@/components/dashboard/ui";

const SCHEDULE = { HARIAN: "Harian", MINGGUAN: "Mingguan", OMZET: "Per capaian omzet" } as const;

async function TerminPage() {
  await requirePermission("setoran.verifikasi");
  const termin = (await listWarehouses()).filter((w) => w.settlementMode === "TERMIN");

  return (
    <>
      <PageHeader title="Buat tagihan termin" description="Rekap penjualan lunas sejak tagihan terakhir menjadi satu kewajiban setor." back={{ href: "/dashboard/setoran", label: "Kembali ke daftar setoran" }} />
      <FormLayout
        aside={
          <>
            <Hint title="Siapa yang memakai termin">Gudang dengan skema termin di Pengaturan. Gudang per transaksi mendapat tagihan otomatis setiap penjualan lunas.</Hint>
            <Hint title="Ambang omzet">Untuk jadwal per capaian omzet, tagihan hanya dibuat bila omzet baru sudah mencapai ambang.</Hint>
          </>
        }
      >
        {termin.length === 0 ? (
          <Empty>Belum ada gudang yang memakai skema termin.</Empty>
        ) : (
          <ActionForm action={createTerminSettlement} redirectTo="/dashboard/setoran?skema=TERMIN" className="space-y-4">
            <fieldset>
              <legend className="mb-3 text-sm font-medium">Pilih gudang</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {termin.map((w, i) => (
                  <label key={w.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-input bg-card p-4 transition-colors has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                    <input type="radio" name="warehouseId" value={w.id} defaultChecked={i === 0} required className="mt-1 accent-primary" />
                    <span>
                      <span className="block font-semibold">{w.name}</span>
                      <span className="block text-sm text-muted-foreground">
                        {SCHEDULE[w.terminSchedule ?? "MINGGUAN"]} · porsi pusat {w.centralSharePct}%
                        {w.terminSchedule === "OMZET" && w.terminThreshold ? ` · ambang ${rupiah(w.terminThreshold)}` : ""}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <Submit>Buat tagihan</Submit>
              <Link href="/dashboard/setoran" className={buttonVariants({ variant: "ghost" })}>Batal</Link>
            </div>
          </ActionForm>
        )}
      </FormLayout>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TerminPage />
    </Suspense>
  );
}
