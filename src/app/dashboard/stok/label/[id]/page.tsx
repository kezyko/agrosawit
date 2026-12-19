import { Suspense } from "react";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { canAccessWarehouse, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { num, tanggal } from "@/lib/format";
import { PrintButton } from "./PrintButton";

async function LabelPage({ params }: PageProps<"/dashboard/stok/label/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const batch = await db.batch.findUnique({ where: { id: Number(id) || 0 }, include: { product: true, warehouse: true } });
  if (!batch || !canAccessWarehouse(user, batch.warehouseId)) notFound();
  const svg = await QRCode.toString(batch.code, { type: "svg", margin: 0, errorCorrectionLevel: "M" });

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <h1 className="text-2xl font-semibold">Label batch</h1>
        <PrintButton />
      </div>
      <article className="rounded-xl border-2 border-black bg-white p-6 text-black print:rounded-none">
        <div className="mx-auto w-48" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="mt-4 text-center font-mono text-lg font-semibold">{batch.code}</p>
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          <dt className="text-neutral-600">Jenis</dt><dd className="font-semibold">{batch.product.name}</dd>
          <dt className="text-neutral-600">Bobot</dt><dd>{batch.product.bagWeightKg} kg/karung</dd>
          <dt className="text-neutral-600">Jumlah awal</dt><dd>{num(batch.initialBags)} karung</dd>
          <dt className="text-neutral-600">Masuk</dt><dd>{tanggal(batch.receivedAt)}</dd>
          <dt className="text-neutral-600">Gudang</dt><dd>{batch.warehouse.name}</dd>
          <dt className="text-neutral-600">Sumber</dt><dd>{batch.source}</dd>
        </dl>
      </article>
    </div>
  );
}

// Data dibaca per request; isi halaman mengalir di balik Suspense.
export default function Page(props: PageProps<"/dashboard/stok/label/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <LabelPage {...props} />
    </Suspense>
  );
}
