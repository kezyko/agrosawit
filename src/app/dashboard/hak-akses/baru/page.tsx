import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { RoleForm } from "@/components/dashboard/RoleForm";
import { Card, PageHeader } from "@/components/dashboard/ui";

async function NewRolePage() {
  await requireAdmin();
  return (
    <>
      <PageHeader title="Tambah hak akses" description="Beri nama, lalu centang menu dan tindakan yang diizinkan." back={{ href: "/dashboard/hak-akses", label: "Kembali ke daftar hak akses" }} />
      <Card><RoleForm /></Card>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewRolePage />
    </Suspense>
  );
}
