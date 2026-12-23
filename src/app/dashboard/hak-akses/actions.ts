"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { normalizePermissions } from "@/lib/access";
import { done, guard, int, type ActionResult } from "@/lib/action-helpers";

const PATHS = ["/dashboard/hak-akses", "/dashboard/pengguna"];

const schema = z.object({
  name: z.string().trim().min(3, "Nama hak akses minimal 3 karakter").max(60, "Nama hak akses maksimal 60 karakter"),
  scope: z.enum(["semua", "gudang"], "Pilih cakupan data"),
});

async function readForm(form: FormData, exceptId?: number) {
  const d = schema.parse(Object.fromEntries(form));
  const ownWarehouse = d.scope === "gudang";
  const permissions = normalizePermissions(form.getAll("izin").map(String), ownWarehouse);
  if (permissions.length === 0) throw new Error("Centang minimal satu menu");
  const taken = await db.accessRole.findUnique({ where: { name: d.name }, select: { id: true } });
  if (taken && taken.id !== exceptId) throw new Error("Nama hak akses sudah dipakai");
  return { name: d.name, ownWarehouse, permissions: permissions.join(",") };
}

async function editable(id: number) {
  const role = await db.accessRole.findUnique({ where: { id }, include: { _count: { select: { users: { where: { deletedAt: null } } } } } });
  if (!role) throw new Error("Hak akses tidak ditemukan, mungkin sudah dihapus");
  if (role.isAdmin) throw new Error("Super Admin selalu punya akses penuh dan tidak bisa diubah");
  return role;
}

export async function createRole(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin();
    const data = await readForm(form);
    await db.accessRole.create({ data });
    return done(`Hak akses ${data.name} dibuat`, ...PATHS);
  });
}

export async function updateRole(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin();
    const role = await editable(int("Hak akses").parse(form.get("id")));
    const data = await readForm(form, role.id);
    if (data.ownWarehouse && !role.ownWarehouse && role._count.users) {
      throw new Error(`Cakupan tidak bisa dibatasi ke satu gudang karena masih dipakai ${role._count.users} akun yang belum punya gudang`);
    }
    await db.accessRole.update({ where: { id: role.id }, data });
    return done(`Hak akses ${data.name} diperbarui`, ...PATHS);
  });
}

export async function deleteRole(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin();
    const role = await editable(int("Hak akses").parse(form.get("id")));
    if (role._count.users) throw new Error(`Masih dipakai ${role._count.users} akun. Ganti dulu hak akses akunnya di menu Pengguna.`);
    await db.accessRole.delete({ where: { id: role.id } });
    return done(`Hak akses ${role.name} dihapus`, ...PATHS);
  });
}
