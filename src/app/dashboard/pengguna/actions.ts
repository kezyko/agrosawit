"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { done, guard, int, type ActionResult } from "@/lib/action-helpers";
import { removeUser } from "@/lib/users";

const PATH = "/dashboard/pengguna";

const password = z
  .string()
  .min(8, "Kata sandi minimal 8 karakter")
  // bcrypt hanya membaca 72 byte pertama
  .refine((v) => new TextEncoder().encode(v).length <= 72, "Kata sandi maksimal 72 karakter");

const base = z.object({
  name: z.string().trim().min(3, "Nama minimal 3 karakter").max(120, "Nama maksimal 120 karakter"),
  email: z.string().trim().toLowerCase().max(160, "Email maksimal 160 karakter").pipe(z.email("Format email tidak valid")),
  roleId: z.coerce.number().int().positive("Pilih hak akses"),
  warehouseId: z.string().optional(),
  active: z.enum(["1", "0"]).default("1"),
});

async function toData(d: z.output<typeof base>, exceptId?: number) {
  const taken = await db.user.findUnique({ where: { email: d.email }, select: { id: true } });
  if (taken && taken.id !== exceptId) throw new Error("Email sudah dipakai akun lain");

  const role = await db.accessRole.findUnique({ where: { id: d.roleId } });
  if (!role) throw new Error("Pilih hak akses");

  let warehouseId: number | null = null;
  if (role.ownWarehouse) {
    warehouseId = Number(d.warehouseId) || null;
    if (!warehouseId || !(await db.warehouse.findUnique({ where: { id: warehouseId } }))) throw new Error(`Pilih gudang untuk ${role.name}`);
  }
  return { name: d.name, email: d.email, roleId: role.id, warehouseId, active: d.active === "1" };
}

export async function createUser(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin();
    const d = base.extend({ password }).parse(Object.fromEntries(form));
    const data = await toData(d);
    await db.user.create({ data: { ...data, passwordHash: await bcrypt.hash(d.password, 10) } });
    return done(`Akun ${d.name} dibuat`, PATH);
  });
}

export async function updateUser(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  return guard(async () => {
    const me = await requireAdmin();
    const d = base.extend({ id: int("Akun"), password: z.literal("").or(password) }).parse(Object.fromEntries(form));
    const old = await db.user.findFirst({ where: { id: d.id, deletedAt: null } });
    if (!old) throw new Error("Akun tidak ditemukan, mungkin sudah dihapus");
    // menjaga agar selalu ada satu Super Admin aktif
    if (d.id === me.id && (d.roleId !== old.roleId || d.active !== "1")) throw new Error("Hak akses dan status akun Anda sendiri tidak bisa diubah");
    const data = await toData(d, d.id);
    await db.user.update({ where: { id: d.id }, data: { ...data, ...(d.password ? { passwordHash: await bcrypt.hash(d.password, 10) } : {}) } });
    return done(`Akun ${d.name} diperbarui`, PATH);
  });
}

export async function deleteUser(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  return guard(async () => {
    const me = await requireAdmin();
    const id = int("Akun").parse(form.get("id"));
    if (id === me.id) throw new Error("Akun Anda sendiri tidak bisa dihapus");
    const user = await db.user.findFirst({ where: { id, deletedAt: null } });
    if (!user) throw new Error("Akun tidak ditemukan, mungkin sudah dihapus");
    await db.$transaction((tx) => removeUser(tx, id));
    return done(`Akun ${user.name} dihapus`, PATH);
  });
}
