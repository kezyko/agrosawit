import { Suspense } from "react";
import { notFound } from "next/navigation";
import { parsePermissions, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { RoleForm } from "@/components/dashboard/RoleForm";
import { Card, PageHeader } from "@/components/dashboard/ui";

async function EditRolePage({ params }: PageProps<"/dashboard/hak-akses/[id]">) {
  await requireAdmin();
  const role = await db.accessRole.findUnique({ where: { id: Number((await params).id) || 0 } });
  if (!role || role.isAdmin) notFound();
  return (
    <>
      <PageHeader title={`Edit ${role.name}`} description="Perubahan langsung berlaku untuk semua akun yang memakainya." back={{ href: "/dashboard/hak-akses", label: "Kembali ke daftar hak akses" }} />
      <Card><RoleForm role={{ id: role.id, name: role.name, ownWarehouse: role.ownWarehouse, permissions: parsePermissions(role.permissions) }} /></Card>
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/hak-akses/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditRolePage {...props} />
    </Suspense>
  );
}
