import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { db } from "./db";
import { readSession } from "./session";
import { can, normalizePermissions, type Permission } from "./access";

export type CurrentUser = {
  id: number;
  name: string;
  email: string;
  roleName: string;
  /** Super Admin: semua izin, termasuk Pengguna dan Hak Akses. */
  isAdmin: boolean;
  /** Data dikunci ke gudang yang dikelola. */
  ownWarehouse: boolean;
  permissions: Permission[];
  warehouseId: number | null;
  warehouseName: string | null;
};

export const parsePermissions = (stored: string, ownWarehouse = false) => normalizePermissions(stored.split(","), ownWarehouse);

/** Pengguna yang sedang login, dibaca sekali per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const userId = await readSession();
  if (!userId) return null;
  const user = await db.user.findUnique({
    where: { id: userId },
    include: { role: true, warehouse: { select: { name: true } } },
  });
  if (!user || !user.active || !user.role) return null;
  const { role } = user;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    roleName: role.name,
    isAdmin: role.isAdmin,
    ownWarehouse: role.ownWarehouse,
    permissions: parsePermissions(role.permissions, role.ownWarehouse),
    warehouseId: role.ownWarehouse ? user.warehouseId : null,
    warehouseName: role.ownWarehouse ? (user.warehouse?.name ?? null) : null,
  };
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requirePermission(permission: Permission) {
  const user = await requireUser();
  if (!can(user, permission)) redirect("/dashboard?akses=ditolak");
  return user;
}

/** Pengguna dan Hak Akses khusus Super Admin, supaya tidak ada yang bisa menaikkan aksesnya sendiri. */
export async function requireAdmin() {
  const user = await requireUser();
  if (!user.isAdmin) redirect("/dashboard?akses=ditolak");
  return user;
}

/** Penjaga route API: mengembalikan pengguna, atau Response penolakan. */
export async function apiUser(...anyOf: Permission[]): Promise<CurrentUser | Response> {
  const user = await getCurrentUser();
  if (!user) return new Response("Harus login", { status: 401 });
  if (!anyOf.some((p) => can(user, p))) return new Response("Tidak punya akses", { status: 403 });
  return user;
}

/**
 * Filter gudang sesuai hak akses. Pengelola dikunci ke gudangnya sendiri,
 * pusat boleh memilih gudang lewat parameter (atau semua).
 */
export function warehouseFilter(user: CurrentUser, requested?: number) {
  if (user.ownWarehouse) return user.warehouseId ?? -1;
  return requested;
}

export function canAccessWarehouse(user: CurrentUser, warehouseId: number) {
  return !user.ownWarehouse || user.warehouseId === warehouseId;
}
