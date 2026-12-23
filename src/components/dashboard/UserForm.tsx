"use client";

import { useState } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/admin/ui/button";
import { createUser, updateUser } from "@/app/dashboard/pengguna/actions";
import { ActionForm, Submit } from "./ActionForm";
import { inputCls, labelCls } from "./ui";

type Values = { id: number; name: string; email: string; roleId: number | null; warehouseId: number | null; active: boolean };

export function UserForm({ user, isSelf = false, roles, warehouses }: { user?: Values; isSelf?: boolean; roles: { id: number; name: string; ownWarehouse: boolean }[]; warehouses: { id: number; name: string }[] }) {
  // isian dikendalikan state agar tidak hilang saat server menolak
  const [v, setV] = useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    roleId: String(user?.roleId ?? ""),
    warehouseId: String(user?.warehouseId ?? ""),
    active: user && !user.active ? "0" : "1",
    password: "",
  });
  const bind = (key: keyof typeof v) => ({
    id: `us-${key}`,
    name: key,
    value: v[key],
    className: inputCls,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV((old) => ({ ...old, [key]: e.target.value })),
  });

  return (
    <ActionForm action={user ? updateUser : createUser} redirectTo="/dashboard/pengguna" keepValues className="grid gap-4 sm:grid-cols-2">
      {user ? <input type="hidden" name="id" value={user.id} /> : null}
      <div>
        <label htmlFor="us-name" className={labelCls}>Nama</label>
        <input {...bind("name")} required minLength={3} maxLength={120} autoComplete="off" />
      </div>
      <div>
        <label htmlFor="us-email" className={labelCls}>Email untuk login</label>
        <input {...bind("email")} type="email" required maxLength={160} autoComplete="off" />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="us-password" className={labelCls}>{user ? "Kata sandi baru (kosongkan bila tidak diganti)" : "Kata sandi"}</label>
        <input {...bind("password")} type="password" required={!user} minLength={8} maxLength={72} autoComplete="new-password" placeholder="Minimal 8 karakter" />
      </div>

      {isSelf ? (
        <>
          <input type="hidden" name="roleId" value={v.roleId} />
          <p className="text-sm text-muted-foreground sm:col-span-2">Hak akses dan status akun Anda sendiri tidak bisa diubah, supaya selalu ada satu Super Admin aktif.</p>
        </>
      ) : (
        <>
          <div>
            <label htmlFor="us-roleId" className={labelCls}>Hak akses</label>
            <select {...bind("roleId")} required>
              <option value="">Pilih hak akses</option>
              {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="us-active" className={labelCls}>Status</label>
            <select {...bind("active")}>
              <option value="1">Aktif</option>
              <option value="0">Nonaktif, tidak bisa login</option>
            </select>
          </div>
          {roles.find((r) => String(r.id) === v.roleId)?.ownWarehouse ? (
            <div className="sm:col-span-2">
              <label htmlFor="us-warehouseId" className={labelCls}>Gudang yang dikelola</label>
              <select {...bind("warehouseId")} required>
                <option value="">Pilih gudang</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
          ) : null}
        </>
      )}

      <div className="flex flex-wrap gap-2 border-t border-border pt-4 sm:col-span-2">
        <Submit>{user ? "Simpan perubahan" : "Buat akun"}</Submit>
        <Link href="/dashboard/pengguna" className={buttonVariants({ variant: "ghost" })}>Batal</Link>
      </div>
    </ActionForm>
  );
}
