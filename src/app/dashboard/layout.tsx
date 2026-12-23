import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { can } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = {
  title: "Dashboard Gudang | AgroSawit",
  robots: { index: false },
};

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <SessionShell>{children}</SessionShell>
    </Suspense>
  );
}

async function SessionShell({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  // lonceng notifikasi = setoran terlambat dalam lingkup gudang pengguna
  const seesSettlements = can(user, "setoran.lihat");
  const overdue = !seesSettlements ? 0 : await db.settlement.count({
    where: { status: "TERLAMBAT", ...(user.ownWarehouse ? { warehouseId: user.warehouseId ?? -1 } : {}) },
  });
  return (
    <AdminShell
      user={{ name: user.name, email: user.email, isAdmin: user.isAdmin, permissions: user.permissions, roleLabel: user.roleName, warehouseName: user.warehouseName }}
      alertCount={overdue}
      alertHref={seesSettlements ? "/dashboard/setoran?status=TERLAMBAT" : undefined}
    >
      {children}
    </AdminShell>
  );
}

function ShellSkeleton() {
  return (
    <div className="admin-shell flex h-dvh overflow-hidden">
      <div className="hidden w-[256px] shrink-0 bg-sidebar lg:block" />
      <div className="flex-1">
        <div className="h-[76px]" />
      </div>
    </div>
  );
}
