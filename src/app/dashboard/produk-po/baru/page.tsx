import { Suspense } from "react";
import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { isoDate } from "@/lib/format";
import { PO_PRODUCT_NAMES, PO_SOURCES } from "@/lib/po";
import { addPoProduct } from "../../actions";
import { buttonVariants } from "@/components/admin/ui/button";
import { ActionForm, Submit } from "@/components/dashboard/ActionForm";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { FormLayout, Hint, PageHeader, inputCls, labelCls } from "@/components/dashboard/ui";

async function NewPoProductPage() {
  await requirePermission("produk-po.tambah");
  const today = isoDate(new Date());

  return (
    <>
      <PageHeader title="Tambah produk PO" description="Catat order pupuk PO yang masuk beserta jumlah dan kantor asalnya." back={{ href: "/dashboard/produk-po", label: "Kembali ke daftar produk PO" }} />
      <FormLayout
        aside={<Hint title="Setelah produk ditambahkan">Jumlah order langsung menjadi stok PO. Saat karungnya dikirim, catat tujuan dan penerimanya di Stok PO Pupuk.</Hint>}
      >
        <ActionForm action={addPoProduct} redirectTo="/dashboard/produk-po" className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pp-name" className={labelCls}>Nama produk</label>
            <select id="pp-name" name="name" required defaultValue="" className={inputCls}>
              <option value="">Pilih produk</option>
              {PO_PRODUCT_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="pp-bags" className={labelCls}>Jumlah order (karung)</label>
            <input id="pp-bags" name="orderBags" type="number" inputMode="numeric" min={1} max={1000000} required className={inputCls} />
          </div>
          <div>
            <label htmlFor="pp-date" className={labelCls}>Tanggal order</label>
            <input id="pp-date" name="orderDate" type="date" required max={today} defaultValue={today} className={inputCls} />
          </div>
          <div>
            <label htmlFor="pp-source" className={labelCls}>Diambil dari</label>
            <select id="pp-source" name="source" required defaultValue="" className={inputCls}>
              <option value="">Pilih kantor</option>
              {PO_SOURCES.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-border pt-4 sm:col-span-2">
            <Submit>Simpan produk</Submit>
            <Link href="/dashboard/produk-po" className={buttonVariants({ variant: "ghost" })}>Batal</Link>
          </div>
        </ActionForm>
      </FormLayout>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewPoProductPage />
    </Suspense>
  );
}
