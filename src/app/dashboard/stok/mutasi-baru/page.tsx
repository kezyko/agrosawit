import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { listProducts, listWarehouses } from "@/lib/data";
import { batchOptions } from "@/lib/lists";
import { enumParam } from "@/lib/params";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { FormLayout, Hint, PageHeader } from "@/components/dashboard/ui";
import { MovementForm } from "@/components/dashboard/MovementForm";

async function NewMovementPage({ searchParams }: PageProps<"/dashboard/stok/mutasi-baru">) {
  const user = await requireUser();
  const sp = await searchParams;
  const locked = user.role === "PENGELOLA" ? user.warehouseId ?? -1 : undefined;
  const [warehouses, products, batches] = await Promise.all([listWarehouses(locked), listProducts(), batchOptions(locked)]);

  return (
    <>
      <PageHeader title="Catat mutasi karung" description="Masuk, keluar/penjualan, atau retur. Setiap mutasi tercatat dengan nama Anda dan waktunya." back={{ href: "/dashboard/stok", label: "Kembali ke stok" }} />
      <FormLayout
        aside={
          <>
            <Hint title="Masuk">Membuat batch baru beserta kode QR. Isi sumber pasokan dan kondisi karung saat diterima.</Hint>
            <Hint title="Keluar / jual">Mengurangi batch yang dipilih dan membuat faktur. Bila sudah lunas, bagi hasil langsung dihitung untuk gudang mode per transaksi.</Hint>
            <Hint title="Retur">Mengembalikan karung ke batch. Alasan retur wajib diisi.</Hint>
          </>
        }
      >
        <MovementForm
          initialType={enumParam(sp, "jenis", ["MASUK", "KELUAR", "RETUR"] as const)}
          warehouses={warehouses.map((w) => ({ id: w.id, name: w.name }))}
          products={products.map((p) => ({ id: p.id, name: `${p.name} (${p.bagWeightKg} kg)` }))}
          batches={batches}
          lockedWarehouseId={user.role === "PENGELOLA" ? user.warehouseId ?? undefined : undefined}
        />
      </FormLayout>
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/stok/mutasi-baru">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewMovementPage {...props} />
    </Suspense>
  );
}
