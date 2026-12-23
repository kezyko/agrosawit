import { Suspense } from "react";
import Link from "next/link";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import { listPoProducts, poRecipients } from "@/lib/lists";
import { isoDate, num } from "@/lib/format";
import { poLabel } from "@/lib/po";
import { buttonVariants } from "@/components/admin/ui/button";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { Empty, FormLayout, Hint, PageHeader } from "@/components/dashboard/ui";
import { PoEntryForm } from "@/components/dashboard/PoEntryForm";

async function NewPoEntryPage() {
  const user = await requirePermission("stok-po.tambah");
  const [products, recipients] = await Promise.all([listPoProducts(), poRecipients()]);

  return (
    <>
      <PageHeader title="Catat PO keluar" description="Catat karung PO yang keluar beserta tujuan dan penerimanya." back={{ href: "/dashboard/stok-po", label: "Kembali ke stok PO" }} />
      <FormLayout
        aside={
          <>
            <Hint title="Keluar">Mengurangi stok produk PO yang dipilih. Nama penerima yang pernah diisi muncul sebagai pilihan.</Hint>
            <Hint title="Menambah stok">Karung masuk dicatat lewat menu Tambah Produk PO.</Hint>
            <Hint title="Terpisah dari stok utama">Catatan PO tidak mengubah Stok &amp; Batch, omzet, maupun setoran bagi hasil.</Hint>
          </>
        }
      >
        {products.length === 0 ? (
          <div className="space-y-4">
            <Empty>{can(user, "produk-po.tambah") ? "Belum ada produk PO. Tambahkan produknya dulu." : "Belum ada produk PO. Minta Super Admin menambahkannya."}</Empty>
            {can(user, "produk-po.tambah") ? <Link href="/dashboard/produk-po/baru" className={buttonVariants()}>Tambah produk PO</Link> : null}
          </div>
        ) : (
          <PoEntryForm
            recipients={recipients}
            products={products.map((p) => ({ id: p.id, name: `${poLabel(p)} · order ${num(p.orderBags)}`, stock: p.stockBags }))}
            today={isoDate(new Date())}
          />
        )}
      </FormLayout>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewPoEntryPage />
    </Suspense>
  );
}
