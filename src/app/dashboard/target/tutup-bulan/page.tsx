import { Suspense } from "react";
import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { bulan } from "@/lib/format";
import { monthKey, previousMonths } from "@/lib/rules";
import { closeMonth } from "../../actions";
import { buttonVariants } from "@/components/admin/ui/button";
import { ActionForm, Submit } from "@/components/dashboard/ActionForm";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { FormLayout, Hint, PageHeader, inputCls, labelCls } from "@/components/dashboard/ui";

async function CloseMonthPage() {
  await requirePermission("target.verifikasi");
  const months = previousMonths(monthKey(new Date()), 6);

  return (
    <>
      <PageHeader title="Tutup bulan & hitung penalti" description="Hitung penalti semua gudang yang punya target pada bulan yang dipilih." back={{ href: "/dashboard/target?tab=penalti", label: "Kembali ke riwayat penalti" }} />
      <FormLayout
        aside={
          <>
            <Hint title="Aman dijalankan ulang">Gudang yang sudah punya penalti di bulan itu dilewati, jadi tidak ada penalti ganda.</Hint>
            <Hint title="Setelah dihitung">Penalti ditambahkan ke tagihan setoran berikutnya. Super Admin dapat membatalkan penalti dengan alasan tertulis.</Hint>
          </>
        }
      >
        <ActionForm action={closeMonth} redirectTo="/dashboard/target?tab=penalti" confirm={{ title: "Hitung penalti bulan ini?", tone: "primary", confirmLabel: "Ya, hitung penalti", message: "Capaian semua gudang pada bulan yang dipilih dibandingkan dengan targetnya. Gudang yang di bawah target mendapat penalti di tagihan setoran berikutnya." }} className="space-y-4">
          <div className="max-w-xs">
            <label htmlFor="c-month" className={labelCls}>Bulan yang ditutup</label>
            <select id="c-month" name="month" className={inputCls}>
              {months.map((m) => <option key={m} value={m}>{bulan(m)}</option>)}
            </select>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            <Submit>Hitung penalti</Submit>
            <Link href="/dashboard/target" className={buttonVariants({ variant: "ghost" })}>Batal</Link>
          </div>
        </ActionForm>
      </FormLayout>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CloseMonthPage />
    </Suspense>
  );
}
