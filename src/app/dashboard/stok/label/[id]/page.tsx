import { Suspense } from "react";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import Link from "next/link";
import { buttonVariants } from "@/components/admin/ui/button";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { canAccessWarehouse, requirePermission } from "@/lib/auth";
import { db } from "@/lib/db";
import { num, tanggal } from "@/lib/format";
import { appUrl, batchPath } from "@/lib/app-url";
import { PrintButton } from "./PrintButton";

async function LabelPage({ params }: PageProps<"/dashboard/stok/label/[id]">) {
  const user = await requirePermission("stok.lihat");
  const { id } = await params;
  const batch = await db.batch.findUnique({ where: { id: Number(id) || 0 }, include: { product: true, warehouse: true } });
  if (!batch || !canAccessWarehouse(user, batch.warehouseId)) notFound();
  const base = await appUrl();
  const link = base.url + batchPath(batch.code);
  const svg = await QRCode.toString(link, { type: "svg", margin: 0, errorCorrectionLevel: "M" });

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <h1 className="text-2xl font-semibold">Label batch</h1>
        <div className="flex gap-2">
          <Link href={batchPath(batch.code)} className={buttonVariants({ variant: "outline" })}>Lihat batch</Link>
          <PrintButton />
        </div>
      </div>
      <p className="mb-4 text-sm text-muted-foreground print:hidden">
        Tempel label ini di tumpukan karung. Scan QR-nya dengan kamera HP untuk melihat apakah batch ini yang harus dikeluarkan lebih dulu.
      </p>
      {base.reachable ? null : (
        <p role="alert" className="mb-4 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm print:hidden">
          QR ini mengarah ke {base.url}, yang tidak bisa dibuka dari HP. Isi APP_URL di .env dengan alamat aplikasi yang bisa dibuka dari HP.
        </p>
      )}
      <article className="rounded-xl border-2 border-black bg-white p-6 text-black print:rounded-none">
        <div className="mx-auto w-48" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="mt-4 text-center font-mono text-lg font-semibold">{batch.code}</p>
        <p className="text-center text-xs text-neutral-600">Scan untuk cek urutan keluar</p>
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
