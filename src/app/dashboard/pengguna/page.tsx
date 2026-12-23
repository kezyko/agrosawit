import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Check, Minus, Pencil, Plus, ShieldCheck, UserX, Users } from "lucide-react";
import { ROLE_LABEL, requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { countActive, enumParam, paging, str } from "@/lib/params";
import { num, tanggal } from "@/lib/format";
import { Badge } from "@/components/admin/ui/badge";
import { buttonVariants } from "@/components/admin/ui/button";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { FilterForm, SearchField } from "@/components/dashboard/Filters";
import { PerPageField, SelectField } from "@/components/dashboard/FilterFields";
import { Flash } from "@/components/dashboard/Flash";
import { Pagination } from "@/components/dashboard/Pagination";
import { RowActions } from "@/components/dashboard/RowActions";
import { Tabs } from "@/components/dashboard/Tabs";
import { Card, Empty, Kpi, PageHeader, Table } from "@/components/dashboard/ui";
import { ACCESS, ROLES, ROLE_OPTIONS } from "./access";
import { deleteUser } from "./actions";

export const metadata: Metadata = { title: "Pengguna & Hak Akses | AgroSawit" };

const FILTER_KEYS = ["q", "role", "status"];

async function UsersPage({ searchParams }: PageProps<"/dashboard/pengguna">) {
  const me = await requireRole("SUPER_ADMIN");
  const sp = await searchParams;
  const tab = str(sp, "tab") === "akses" ? "akses" : "akun";
  const all = await db.user.findMany({
    where: { deletedAt: null },
    orderBy: [{ role: "asc" }, { name: "asc" }],
    select: { id: true, name: true, email: true, role: true, active: true, createdAt: true, warehouse: { select: { name: true } } },
  });

  const pg = paging(sp);
  const q = str(sp, "q")?.toLowerCase();
  const role = enumParam(sp, "role", ROLES);
  const status = enumParam(sp, "status", ["aktif", "nonaktif"] as const);
  const rows = all.filter(
    (u) => (!q || `${u.name} ${u.email}`.toLowerCase().includes(q)) && (!role || u.role === role) && (!status || u.active === (status === "aktif")),
  );
  const activeCount = all.filter((u) => u.active).length;

  return (
    <>
      <PageHeader
        title="Pengguna & hak akses"
        description="Akun yang bisa masuk ke dashboard dan apa saja yang boleh dilakukannya."
        actions={
          <Link href="/dashboard/pengguna/baru" className={buttonVariants()}>
            <Plus className="h-4 w-4" aria-hidden /> Tambah pengguna
          </Link>
        }
      />
      <Flash sp={sp} />

      <div className="kpi-grid kpi-grid-3 mb-6">
        <Kpi icon={<Users className="h-4 w-4" />} label="Akun aktif" value={num(activeCount)} sub={`dari ${num(all.length)} akun`} />
        <Kpi icon={<ShieldCheck className="h-4 w-4" />} tone="good" label="Super Admin" value={num(all.filter((u) => u.role === "SUPER_ADMIN").length)} sub="akses penuh" />
        <Kpi icon={<UserX className="h-4 w-4" />} tone="warn" label="Nonaktif" value={num(all.length - activeCount)} sub="tidak bisa login" />
      </div>

      <Tabs
        active={tab}
        tabs={[
          { key: "akun", label: "Daftar pengguna", href: "/dashboard/pengguna", count: all.length },
          { key: "akses", label: "Hak akses", href: "/dashboard/pengguna?tab=akses" },
        ]}
      />

      {tab === "akses" ? (
        <Card title="Hak akses per peran" description="Hak akses mengikuti peran yang dipilih pada akun.">
          <Table caption="Hak akses per peran" head={["Kemampuan", ...ROLES.map((r) => ROLE_LABEL[r])]}>
            {ACCESS.map((a) => (
              <tr key={a.label}>
                <td className="font-medium">{a.label}</td>
                {ROLES.map((r) => (
                  <td key={r} className="whitespace-nowrap">
                    {a.access[r] === "no" ? (
                      <span className="inline-flex items-center gap-1 text-muted-foreground"><Minus className="h-4 w-4" aria-hidden /> Tidak</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-success"><Check className="h-4 w-4" aria-hidden /> {a.access[r] === "own" ? "Gudang sendiri" : "Ya"}</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </Table>
        </Card>
      ) : (
        <>
          <FilterForm active={countActive(sp, FILTER_KEYS)} resetHref="/dashboard/pengguna">
            <SearchField defaultValue={str(sp, "q")} placeholder="Nama atau email" />
            <SelectField name="role" label="Hak akses" value={role} options={ROLE_OPTIONS} />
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
                    <td><Badge variant={u.role === "SUPER_ADMIN" ? "default" : "secondary"}>{ROLE_LABEL[u.role]}</Badge></td>
                    <td>{u.warehouse?.name ?? (u.role === "PENGELOLA" ? "Belum dipilih" : "Semua gudang")}</td>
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
      )}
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
