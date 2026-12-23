import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { MENU_ACCESS } from "@/lib/access";
import { parsePermissions, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { num } from "@/lib/format";
import { Badge } from "@/components/admin/ui/badge";
import { buttonVariants } from "@/components/admin/ui/button";
import { Flash } from "@/components/dashboard/Flash";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { RowActions } from "@/components/dashboard/RowActions";
import { Card, PageHeader, Table } from "@/components/dashboard/ui";
import { deleteRole } from "./actions";

export const metadata: Metadata = { title: "Hak Akses | AgroSawit" };

async function AccessPage({ searchParams }: PageProps<"/dashboard/hak-akses">) {
  await requireAdmin();
  const sp = await searchParams;
  const roles = await db.accessRole.findMany({
    orderBy: [{ isAdmin: "desc" }, { name: "asc" }],
    include: { _count: { select: { users: { where: { deletedAt: null } } } } },
  });

  return (
    <>
      <PageHeader
        title="Hak akses"
        description="Atur menu apa saja yang boleh dibuka. Hak akses dipasang ke akun lewat menu Pengguna."
        actions={
          <Link href="/dashboard/hak-akses/baru" className={buttonVariants()}>
            <Plus className="h-4 w-4" aria-hidden /> Tambah hak akses
          </Link>
        }
      />
      <Flash sp={sp} />
      <Card title="Daftar hak akses">
        <Table caption="Daftar hak akses" head={["Nama", "Cakupan data", "Menu yang bisa dibuka", "Dipakai", ""]}>
          {roles.map((r) => {
            const permissions = parsePermissions(r.permissions);
            const menus = MENU_ACCESS.filter((m) => permissions.includes(`${m.key}.lihat`));
            return (
              <tr key={r.id}>
                <td className="whitespace-nowrap font-semibold">{r.name}</td>
                <td className="whitespace-nowrap">{r.ownWarehouse ? "Gudang yang dikelola" : "Semua gudang"}</td>
                <td>
                  <div className="flex flex-wrap gap-1.5">
                    {r.isAdmin ? <Badge>Semua menu</Badge> : menus.map((m) => <Badge key={m.key} variant="secondary">{m.label}</Badge>)}
                  </div>
                </td>
                <td className="whitespace-nowrap tabular-nums">{num(r._count.users)} akun</td>
                <td>
                  {r.isAdmin ? (
                    <span className="block text-right text-xs text-muted-foreground">Terkunci</span>
                  ) : (
                    <div className="flex justify-end gap-2">
                      <Link href={`/dashboard/hak-akses/${r.id}`} aria-label={`Edit ${r.name}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                        <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit
                      </Link>
                      <RowActions id={r.id} name={r.name} remove={{ action: deleteRole, warning: "Hak akses yang masih dipakai akun tidak bisa dihapus." }} />
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </Table>
      </Card>
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/hak-akses">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AccessPage {...props} />
    </Suspense>
  );
}
