import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { db } from "@/lib/db";
import { saveTier } from "../../../actions";
import { buttonVariants } from "@/components/admin/ui/button";
import { ActionForm, Submit } from "@/components/dashboard/ActionForm";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { FormLayout, Hint, PageHeader, inputCls, labelCls } from "@/components/dashboard/ui";

async function EditTierPage({ params }: PageProps<"/dashboard/pengaturan/jenjang/[id]">) {
  await requirePermission("pengaturan.ubah");
  const { id } = await params;
  const t = await db.penaltyTier.findUnique({ where: { id: Number(id) || 0 } });
  if (!t) notFound();

  return (
    <>
      <PageHeader title={`Ubah jenjang "${t.label}"`} description="Perubahan berlaku untuk bulan yang ditutup setelah ini; penalti lama tidak dihitung ulang." back={{ href: "/dashboard/pengaturan?tab=jenjang", label: "Kembali ke jenjang penalti" }} />
      <FormLayout aside={<Hint title="Rumus penalti">Denda tetap + (potongan % × porsi pengelola dari omzet bulan itu). Eskalasi memasukkan gudang ke evaluasi alih kelola.</Hint>}>
        <ActionForm action={saveTier} redirectTo="/dashboard/pengaturan?tab=jenjang" className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="id" value={t.id} />
          <div className="sm:col-span-2">
            <label htmlFor="label" className={labelCls}>Nama jenjang</label>
            <input id="label" name="label" defaultValue={t.label} required className={inputCls} />
          </div>
          <div>
            <label htmlFor="min" className={labelCls}>Capaian dari (%)</label>
            <input id="min" name="minPct" type="number" min={0} max={100} defaultValue={t.minPct} className={inputCls} />
          </div>
          <div>
            <label htmlFor="max" className={labelCls}>Capaian sampai (%)</label>
            <input id="max" name="maxPct" type="number" min={0} max={100} defaultValue={t.maxPct} className={inputCls} />
          </div>
          <div>
            <label htmlFor="fine" className={labelCls}>Denda tetap (Rp)</label>
            <input id="fine" name="fineAmount" type="number" min={0} defaultValue={t.fineAmount} className={inputCls} />
          </div>
          <div>
            <label htmlFor="cut" className={labelCls}>Potong bagi hasil (%)</label>
            <input id="cut" name="shareCutPct" type="number" min={0} max={100} defaultValue={t.shareCutPct} className={inputCls} />
          </div>
          <label className="flex h-10 items-center gap-2 text-sm font-medium sm:col-span-2">
            <input type="checkbox" name="escalate" defaultChecked={t.escalate} className="h-5 w-5 accent-primary" /> Eskalasi ke evaluasi alih kelola
          </label>
          <div className="flex flex-wrap gap-2 border-t border-border pt-4 sm:col-span-2">
            <Submit>Simpan jenjang</Submit>
            <Link href="/dashboard/pengaturan?tab=jenjang" className={buttonVariants({ variant: "ghost" })}>Batal</Link>
          </div>
        </ActionForm>
      </FormLayout>
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/pengaturan/jenjang/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditTierPage {...props} />
    </Suspense>
  );
}
