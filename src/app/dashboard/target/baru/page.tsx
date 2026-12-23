import { Suspense } from "react";
import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { db } from "@/lib/db";
import { listWarehouses } from "@/lib/data";
import { intParam, str } from "@/lib/params";
import { monthKey } from "@/lib/rules";
import { saveTarget } from "../../actions";
import { buttonVariants } from "@/components/admin/ui/button";
import { ActionForm, Submit } from "@/components/dashboard/ActionForm";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { FormLayout, Hint, PageHeader, inputCls, labelCls } from "@/components/dashboard/ui";

async function NewTargetPage({ searchParams }: PageProps<"/dashboard/target/baru">) {
  await requirePermission("target.tambah");
  const sp = await searchParams;
  const warehouseId = intParam(sp, "gudang");
  const month = /^\d{4}-\d{2}$/.test(str(sp, "bulan") ?? "") ? str(sp, "bulan")! : monthKey(new Date());
  const [warehouses, existing] = await Promise.all([
    listWarehouses(),
    warehouseId ? db.monthlyTarget.findUnique({ where: { warehouseId_month: { warehouseId, month } } }) : null,
  ]);

  return (
    <>
      <PageHeader
        title={existing ? "Ubah target bulanan" : "Tetapkan target bulanan"}
        description="Target karung dan omzet per gudang per bulan. Menyimpan ulang bulan yang sama akan menimpa target sebelumnya."
        back={{ href: "/dashboard/target", label: "Kembali ke target" }}
      />
      <FormLayout
        aside={
          <>
            <Hint title="Cara capaian dihitung">Rata-rata dari persentase karung terjual dan persentase omzet terhadap target. Isi omzet 0 bila hanya memakai target karung.</Hint>
            <Hint title="Peringatan dini">Sistem memberi peringatan H-7 dan H-3 sebelum akhir bulan bila proyeksi di bawah target.</Hint>
          </>
        }
      >
        <ActionForm action={saveTarget} redirectTo={`/dashboard/target?bulan=${month}`} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="t-wh" className={labelCls}>Gudang</label>
            <select id="t-wh" name="warehouseId" required defaultValue={warehouseId ?? ""} className={inputCls}>
              <option value="">Pilih gudang</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="t-month" className={labelCls}>Bulan</label>
            <input id="t-month" name="month" type="month" required defaultValue={month} className={inputCls} />
          </div>
          <div>
            <label htmlFor="t-bags" className={labelCls}>Target karung</label>
            <input id="t-bags" name="targetBags" type="number" inputMode="numeric" min={1} required defaultValue={existing?.targetBags} className={inputCls} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="t-rev" className={labelCls}>Target omzet (Rp)</label>
            <input id="t-rev" name="targetRevenue" type="number" inputMode="numeric" min={0} required defaultValue={existing?.targetRevenue ?? 0} className={inputCls} />
          </div>
          <div className="flex flex-wrap gap-2 border-t border-border pt-4 sm:col-span-2">
            <Submit>Simpan target</Submit>
            <Link href="/dashboard/target" className={buttonVariants({ variant: "ghost" })}>Batal</Link>
          </div>
        </ActionForm>
      </FormLayout>
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/target/baru">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewTargetPage {...props} />
    </Suspense>
  );
}
