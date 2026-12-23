import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { db } from "@/lib/db";
import { addAuditNote } from "../../../actions";
import { buttonVariants } from "@/components/admin/ui/button";
import { ActionForm, Submit } from "@/components/dashboard/ActionForm";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { FormLayout, Hint, PageHeader, inputCls, labelCls } from "@/components/dashboard/ui";

async function NotePage({ params }: PageProps<"/dashboard/peringkat/[id]/catatan">) {
  await requirePermission("peringkat.tambah");
  const { id } = await params;
  const w = await db.warehouse.findUnique({ where: { id: Number(id) || 0 } });
  if (!w) notFound();
  const back = `/dashboard/peringkat/${w.id}`;

  return (
    <>
      <PageHeader title={`Catatan audit ${w.name}`} description="Temuan kunjungan lapangan yang mendukung evaluasi gudang." back={{ href: back, label: "Kembali ke evaluasi" }} />
      <FormLayout aside={<Hint title="Catatan yang berguna">Tulis fakta yang bisa dicek: jumlah karung, lokasi tumpukan, kondisi fisik gudang, dan keterangan pengelola.</Hint>}>
        <ActionForm action={addAuditNote} redirectTo={back} className="space-y-4">
          <input type="hidden" name="warehouseId" value={w.id} />
          <div>
            <label htmlFor="note" className={labelCls}>Catatan</label>
            <textarea id="note" name="note" rows={6} required minLength={10} maxLength={2000} className={`${inputCls} h-auto py-2`} />
          </div>
          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            <Submit>Simpan catatan</Submit>
            <Link href={back} className={buttonVariants({ variant: "ghost" })}>Batal</Link>
          </div>
        </ActionForm>
      </FormLayout>
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/peringkat/[id]/catatan">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NotePage {...props} />
    </Suspense>
  );
}
