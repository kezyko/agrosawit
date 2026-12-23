import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { listRoles, listWarehouses } from "@/lib/data";
import { db } from "@/lib/db";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { UserForm } from "@/components/dashboard/UserForm";
import { FormLayout, Hint, PageHeader } from "@/components/dashboard/ui";

async function EditUserPage({ params }: PageProps<"/dashboard/pengguna/[id]">) {
  const me = await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [user, warehouses, roles] = await Promise.all([
    db.user.findFirst({ where: { id, deletedAt: null }, select: { id: true, name: true, email: true, roleId: true, warehouseId: true, active: true } }),
    listWarehouses(),
    listRoles(),
  ]);
  if (!user) notFound();
  return (
    <>
      <PageHeader title={`Edit ${user.name}`} description="Ubah data login dan hak akses." back={{ href: "/dashboard/pengguna", label: "Kembali ke daftar pengguna" }} />
      <FormLayout aside={<Hint title="Mengganti hak akses">Perubahan hak akses dan status langsung berlaku, termasuk bila pengguna sedang login.</Hint>}>
        <UserForm user={user} isSelf={user.id === me.id} roles={roles} warehouses={warehouses.map((w) => ({ id: w.id, name: w.name }))} />
      </FormLayout>
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/pengguna/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditUserPage {...props} />
    </Suspense>
  );
}
