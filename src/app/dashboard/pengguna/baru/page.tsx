import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { listRoles, listWarehouses } from "@/lib/data";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { UserForm } from "@/components/dashboard/UserForm";
import { FormLayout, Hint, PageHeader } from "@/components/dashboard/ui";

async function NewUserPage() {
  await requireAdmin();
  const [warehouses, roles] = await Promise.all([listWarehouses(), listRoles()]);
  return (
    <>
      <PageHeader title="Tambah pengguna" description="Buat akun baru dan tentukan hak aksesnya." back={{ href: "/dashboard/pengguna", label: "Kembali ke daftar pengguna" }} />
      <FormLayout aside={<Hint title="Memilih hak akses">Pilihannya mengikuti daftar di menu Hak Akses. Buat dulu di sana bila yang cocok belum ada.</Hint>}>
        <UserForm roles={roles} warehouses={warehouses.map((w) => ({ id: w.id, name: w.name }))} />
      </FormLayout>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewUserPage />
    </Suspense>
  );
}
