import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Pencil, Plus, ShieldCheck, UserX, Users } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { listRoles } from "@/lib/data";
import { db } from "@/lib/db";
import { countActive, enumParam, intParam, paging, str } from "@/lib/params";
import { num, tanggal } from "@/lib/format";
import { Badge } from "@/components/admin/ui/badge";
import { buttonVariants } from "@/components/admin/ui/button";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { FilterForm, SearchField } from "@/components/dashboard/Filters";
import { PerPageField, SelectField } from "@/components/dashboard/FilterFields";
import { Flash } from "@/components/dashboard/Flash";
import { Pagination } from "@/components/dashboard/Pagination";
import { RowActions } from "@/components/dashboard/RowActions";
import { Card, Empty, Kpi, PageHeader, Table } from "@/components/dashboard/ui";
import { deleteUser } from "./actions";

export const metadata: Metadata = { title: "Pengguna | AgroSawit" };

const FILTER_KEYS = ["q", "role", "status"];

async function UsersPage({ searchParams }: PageProps<"/dashboard/pengguna">) {
  const me = await requireAdmin();
  const sp = await searchParams;
  const roles = await listRoles();
  const all = await db.user.findMany({
    where: { deletedAt: null },
    orderBy: [{ roleId: "asc" }, { name: "asc" }],
    select: { id: true, name: true, email: true, role: { select: { id: true, name: true, isAdmin: true, ownWarehouse: true } }, active: true, createdAt: true, warehouse: { select: { name: true } } },
  });

  const pg = paging(sp);
  const q = str(sp, "q")?.toLowerCase();
  const role = intParam(sp, "role");
  const status = enumParam(sp, "status", ["aktif", "nonaktif"] as const);
  const rows = all.filter(
    (u) => (!q || `${u.name} ${u.email}`.toLowerCase().includes(q)) && (!role || u.role?.id === role) && (!status || u.active === (status === "aktif")),
  );
  const activeCount = all.filter((u) => u.active).length;

  return (
    <>
      <PageHeader
        title="Pengguna"
        description="Akun yang bisa masuk ke dashboard beserta perannya."
        actions={
          <Link href="/dashboard/pengguna/baru" className={buttonVariants()}>
            <Plus className="h-4 w-4" aria-hidden /> Tambah pengguna
          </Link>
        }
      />
      <Flash sp={sp} />

      <div className="kpi-grid kpi-grid-3 mb-6">
        <Kpi icon={<Users className="h-4 w-4" />} label="Akun aktif" value={num(activeCount)} sub={`dari ${num(all.length)} akun`} />
        <Kpi icon={<ShieldCheck className="h-4 w-4" />} tone="good" label="Super Admin" value={num(all.filter((u) => u.role?.isAdmin).length)} sub="akses penuh" />
        <Kpi icon={<UserX className="h-4 w-4" />} tone="warn" label="Nonaktif" value={num(all.length - activeCount)} sub="tidak bisa login" />
      </div>

      <FilterForm active={countActive(sp, FILTER_KEYS)} resetHref="/dashboard/pengguna">
        <SearchField defaultValue={str(sp, "q")} placeholder="Nama atau email" />
        <SelectField name="role" label="Hak akses" value={role} options={roles.map((r) => ({ value: r.id, label: r.name }))} />
        <SelectField name="status" label="Status" value={status} options={[{ value: "aktif", label: "Aktif" }, { value: "nonaktif", label: "Nonaktif" }]} />
        <PerPageField value={pg.perPage} />
      </FilterForm>
      <Card title="Daftar pengguna">
        {rows.length === 0 ? (
          <Empty>Tidak ada pengguna pada filter ini.</Empty>
        ) : (
          <Table caption="Daftar pengguna" head={["Nama", "Email", "Hak akses", "Gudang", "Status", "Dibuat", ""]}>
            {rows.slice(pg.skip, pg.skip + pg.take).map((u) => (
              <tr key={u.id}>
                <td className="font-semibold">{u.name}{u.id === me.id ? <span className="font-normal text-muted-foreground"> (Anda)</span> : null}</td>
                <td>{u.email}</td>
                <td><Badge variant={u.role?.isAdmin ? "default" : "secondary"}>{u.role?.name ?? "-"}</Badge></td>
                <td>{u.role?.ownWarehouse ? (u.warehouse?.name ?? "Belum dipilih") : "Semua gudang"}</td>
                <td><Badge variant={u.active ? "success" : "warning"}>{u.active ? "Aktif" : "Nonaktif"}</Badge></td>
                <td className="whitespace-nowrap">{tanggal(u.createdAt)}</td>
                <td>
                  <div className="flex justify-end gap-2">
                    <Link href={`/dashboard/pengguna/${u.id}`} aria-label={`Edit ${u.name}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                      <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit
                    </Link>
                    {u.id !== me.id ? (
                      <RowActions id={u.id} name={u.name} remove={{ action: deleteUser, warning: "Akun langsung tidak bisa login. Namanya tetap tercantum pada transaksi yang pernah dicatat." }} />
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        )}
        <Pagination sp={sp} total={rows.length} page={pg.page} perPage={pg.perPage} unit="pengguna" />
      </Card>
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/pengguna">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <UsersPage {...props} />
    </Suspense>
  );
}
