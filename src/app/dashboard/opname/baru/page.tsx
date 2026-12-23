import { Suspense } from "react";
import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { listWarehouses } from "@/lib/data";
import { recordOpname } from "../../actions";
import { buttonVariants } from "@/components/admin/ui/button";
import { ActionForm, Submit } from "@/components/dashboard/ActionForm";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { FormLayout, Hint, PageHeader, inputCls, labelCls } from "@/components/dashboard/ui";

async function NewOpnamePage() {
  const user = await requirePermission("opname.tambah");
  const warehouses = user.ownWarehouse ? [] : await listWarehouses();

  return (
    <>
      <PageHeader title="Input stock opname" description="Kirim hasil hitung fisik karung. Jumlah sistem diambil otomatis saat dikirim." back={{ href: "/dashboard/opname", label: "Kembali ke daftar opname" }} />
      <FormLayout
        aside={
          <>
            <Hint title="Cara menghitung">Hitung semua karung di gudang, termasuk yang rusak atau basah. Tulis kondisi khusus di catatan.</Hint>
            <Hint title="Setelah dikirim">Auditor memeriksa hasilnya. Selisih baru menyesuaikan stok setelah diverifikasi.</Hint>
          </>
        }
      >
        <ActionForm action={recordOpname} redirectTo="/dashboard/opname" className="grid gap-4 sm:grid-cols-2">
          {user.ownWarehouse ? (
            <input type="hidden" name="warehouseId" value={user.warehouseId ?? ""} />
          ) : (
            <div className="sm:col-span-2">
              <label htmlFor="op-wh" className={labelCls}>Gudang</label>
              <select id="op-wh" name="warehouseId" required className={inputCls} defaultValue="">
                <option value="">Pilih gudang</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
          )}
          <div>
            <label htmlFor="op-phys" className={labelCls}>Total karung terhitung</label>
            <input id="op-phys" name="physicalBags" type="number" inputMode="numeric" min={0} required className={inputCls} />
          </div>
          <div>
            <label htmlFor="op-note" className={labelCls}>Catatan</label>
            <input id="op-note" name="note" className={inputCls} placeholder="Contoh: 2 karung basah di sisi timur" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="op-photo" className={labelCls}>Foto lembar hitung (opsional, maks 5 MB)</label>
            <input id="op-photo" name="photo" type="file" accept="image/*,application/pdf" capture="environment" className="block w-full text-sm text-muted-foreground file:mr-3 file:h-10 file:cursor-pointer file:rounded-lg file:border-0 file:bg-primary/10 file:px-4 file:text-sm file:font-medium file:text-primary hover:file:bg-primary/15" />
          </div>
          <div className="flex flex-wrap gap-2 border-t border-border pt-4 sm:col-span-2">
            <Submit>Kirim opname</Submit>
            <Link href="/dashboard/opname" className={buttonVariants({ variant: "ghost" })}>Batal</Link>
          </div>
        </ActionForm>
      </FormLayout>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewOpnamePage />
    </Suspense>
  );
}
