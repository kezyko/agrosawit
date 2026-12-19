import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { ROLE_LABEL, requireUser } from "@/lib/auth";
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
  const overdue = await db.settlement.count({
    where: { status: "TERLAMBAT", ...(user.role === "PENGELOLA" ? { warehouseId: user.warehouseId ?? -1 } : {}) },
  });
  return (
    <AdminShell
      user={{ name: user.name, email: user.email, role: user.role, roleLabel: ROLE_LABEL[user.role], warehouseName: user.warehouseName }}
      alertCount={overdue}
      alertHref="/dashboard/setoran?status=TERLAMBAT"
    >
      {children}
    </AdminShell>
  );
}

function ShellSkeleton() {
  return (
    <div className="admin-shell flex h-dvh overflow-hidden">
      <div className="hidden w-[252px] shrink-0 border-r border-sidebar-border bg-sidebar lg:block" />
      <div className="flex-1">
        <div className="h-[68px] border-b border-border bg-card" />
      </div>
    </div>
  );
}
