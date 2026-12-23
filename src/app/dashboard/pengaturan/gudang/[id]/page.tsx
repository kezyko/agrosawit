import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { db } from "@/lib/db";
import { saveWarehouseScheme } from "../../../actions";
import { buttonVariants } from "@/components/admin/ui/button";
import { ActionForm, Submit } from "@/components/dashboard/ActionForm";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { FormLayout, Hint, PageHeader, inputCls, labelCls } from "@/components/dashboard/ui";

async function EditWarehousePage({ params }: PageProps<"/dashboard/pengaturan/gudang/[id]">) {
  await requirePermission("pengaturan.ubah");
  const { id } = await params;
  const w = await db.warehouse.findUnique({ where: { id: Number(id) || 0 } });
  if (!w) notFound();

  return (
    <>
      <PageHeader title={`Skema setoran ${w.name}`} description={`${w.region} · ${w.address}`} back={{ href: "/dashboard/pengaturan", label: "Kembali ke pengaturan" }} />
      <FormLayout
        aside={
          <>
            <Hint title="Per transaksi">Setiap penjualan lunas langsung membuat tagihan setor sebesar porsi pusat.</Hint>
            <Hint title="Termin">Finance membuat tagihan berkala (harian, mingguan, atau saat omzet mencapai ambang) dari halaman Setoran.</Hint>
          </>
        }
      >
        <ActionForm action={saveWarehouseScheme} redirectTo="/dashboard/pengaturan" className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="id" value={w.id} />
          <div>
            <label htmlFor="mode" className={labelCls}>Skema setoran</label>
            <select id="mode" name="settlementMode" defaultValue={w.settlementMode} className={inputCls}>
              <option value="REALTIME">Per transaksi</option>
              <option value="TERMIN">Termin</option>
            </select>
          </div>
          <div>
            <label htmlFor="share" className={labelCls}>Porsi pusat (%)</label>
            <input id="share" name="centralSharePct" type="number" min={0} max={100} required defaultValue={w.centralSharePct} className={inputCls} />
          </div>
          <div>
            <label htmlFor="sched" className={labelCls}>Jadwal termin</label>
            <select id="sched" name="terminSchedule" defaultValue={w.terminSchedule ?? ""} className={inputCls}>
              <option value="">- (hanya untuk termin)</option>
              <option value="HARIAN">Harian</option>
              <option value="MINGGUAN">Mingguan</option>
              <option value="OMZET">Per capaian omzet</option>
            </select>
          </div>
          <div>
            <label htmlFor="thr" className={labelCls}>Ambang omzet (Rp)</label>
            <input id="thr" name="terminThreshold" type="number" min={0} defaultValue={w.terminThreshold ?? ""} className={inputCls} placeholder="Untuk jadwal per capaian omzet" />
          </div>
          <div className="flex flex-wrap gap-2 border-t border-border pt-4 sm:col-span-2">
            <Submit>Simpan skema</Submit>
            <Link href="/dashboard/pengaturan" className={buttonVariants({ variant: "ghost" })}>Batal</Link>
          </div>
        </ActionForm>
      </FormLayout>
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/pengaturan/gudang/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditWarehousePage {...props} />
    </Suspense>
  );
}
