import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { db } from "./db";
import { readSession } from "./session";
import type { Role } from "@/generated/prisma/enums";

export type CurrentUser = {
  id: number;
  name: string;
  email: string;
  role: Role;
  warehouseId: number | null;
  warehouseName: string | null;
};

export const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: "Manajemen Pusat",
  AUDITOR: "Auditor / Finance",
  PENGELOLA: "Pengelola Gudang",
};

/** Pengguna yang sedang login, dibaca sekali per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const userId = await readSession();
  if (!userId) return null;
  const user = await db.user.findUnique({
    where: { id: userId },
    include: { warehouse: { select: { name: true } } },
  });
  if (!user || !user.active) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    warehouseId: user.warehouseId,
    warehouseName: user.warehouse?.name ?? null,
  };
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireRole(...roles: Role[]) {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect("/dashboard?akses=ditolak");
  return user;
}

/**
 * Filter gudang sesuai hak akses. Pengelola dikunci ke gudangnya sendiri,
 * pusat boleh memilih gudang lewat parameter (atau semua).
 */
export function warehouseFilter(user: CurrentUser, requested?: number) {
  if (user.role === "PENGELOLA") return user.warehouseId ?? -1;
  return requested;
}

export function canAccessWarehouse(user: CurrentUser, warehouseId: number) {
  return user.role !== "PENGELOLA" || user.warehouseId === warehouseId;
}
