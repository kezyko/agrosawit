import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { listWarehouses } from "@/lib/data";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { UserForm } from "@/components/dashboard/UserForm";
import { FormLayout, Hint, PageHeader } from "@/components/dashboard/ui";
import { ROLE_OPTIONS } from "../access";

async function NewUserPage() {
  await requireRole("SUPER_ADMIN");
  const warehouses = await listWarehouses();
  return (
    <>
      <PageHeader title="Tambah pengguna" description="Buat akun baru dan tentukan hak aksesnya." back={{ href: "/dashboard/pengguna", label: "Kembali ke daftar pengguna" }} />
      <FormLayout aside={<Hint title="Memilih hak akses">Super Admin punya akses penuh. Auditor memeriksa dan memverifikasi. Pengelola Gudang hanya melihat gudangnya sendiri.</Hint>}>
        <UserForm roles={ROLE_OPTIONS} warehouses={warehouses.map((w) => ({ id: w.id, name: w.name }))} />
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
