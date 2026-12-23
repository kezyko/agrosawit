import { Suspense } from "react";
import { requirePermission } from "@/lib/auth";
import { listWeights } from "@/lib/data";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { FormLayout, Hint, PageHeader } from "@/components/dashboard/ui";
import { WeightForm } from "@/components/dashboard/WeightForm";

async function WeightsPage() {
  await requirePermission("pengaturan.ubah");
  const weights = await listWeights();
  return (
    <>
      <PageHeader title="Ubah bobot KPI" description="Bobot menentukan seberapa besar tiap KPI memengaruhi skor komposit peringkat." back={{ href: "/dashboard/pengaturan?tab=bobot", label: "Kembali ke bobot KPI" }} />
      <FormLayout aside={<Hint title="Total harus 100">Penghitung di bawah form menunjukkan total saat ini. Peringkat langsung dihitung ulang setelah disimpan.</Hint>}>
        <WeightForm weights={weights.map((w) => ({ key: w.key, label: w.label, weight: w.weight }))} />
      </FormLayout>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <WeightsPage />
    </Suspense>
  );
}
