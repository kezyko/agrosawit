import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { listWarehouses } from "@/lib/data";
import { db } from "@/lib/db";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { UserForm } from "@/components/dashboard/UserForm";
import { FormLayout, Hint, PageHeader } from "@/components/dashboard/ui";
import { ROLE_OPTIONS } from "../access";

async function EditUserPage({ params }: PageProps<"/dashboard/pengguna/[id]">) {
  const me = await requireRole("SUPER_ADMIN");
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [user, warehouses] = await Promise.all([
    db.user.findFirst({ where: { id, deletedAt: null }, select: { id: true, name: true, email: true, role: true, warehouseId: true, active: true } }),
    listWarehouses(),
  ]);
  if (!user) notFound();
  return (
    <>
      <PageHeader title={`Edit ${user.name}`} description="Ubah data login dan hak akses." back={{ href: "/dashboard/pengguna", label: "Kembali ke daftar pengguna" }} />
      <FormLayout aside={<Hint title="Mengganti hak akses">Perubahan hak akses dan status langsung berlaku, termasuk bila pengguna sedang login.</Hint>}>
        <UserForm user={user} isSelf={user.id === me.id} roles={ROLE_OPTIONS} warehouses={warehouses.map((w) => ({ id: w.id, name: w.name }))} />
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
