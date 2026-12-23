"use client";

import { useState } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/admin/ui/button";
import { ACTION_ORDER, MENU_ACCESS, allPermissions, menuPermissions, normalizePermissions, type Permission } from "@/lib/access";
import { createRole, updateRole } from "@/app/dashboard/hak-akses/actions";
import { cn } from "@/lib/utils";
import { ActionForm, Submit } from "./ActionForm";
import { inputCls, labelCls } from "./ui";

type Values = { id: number; name: string; ownWarehouse: boolean; permissions: string[] };

export function RoleForm({ role }: { role?: Values }) {
  const [name, setName] = useState(role?.name ?? "");
  const [own, setOwn] = useState(role?.ownWarehouse ?? false);
  const [picked, setPicked] = useState<Permission[]>(() => normalizePermissions(role?.permissions ?? [], role?.ownWarehouse ?? false));

  const every = allPermissions(own);
  const toggle = (perm: Permission, on: boolean) => {
    // mematikan "Lihat" ikut mematikan izin lain di menu itu
    const next = on ? [...picked, perm] : picked.filter((p) => p !== perm && !(perm.endsWith(".lihat") && p.split(".")[0] === perm.split(".")[0]));
    setPicked(normalizePermissions(next, own));
  };

  return (
    <ActionForm action={role ? updateRole : createRole} redirectTo="/dashboard/hak-akses" keepValues className="space-y-6">
      {role ? <input type="hidden" name="id" value={role.id} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="ro-name" className={labelCls}>Nama hak akses</label>
          <input id="ro-name" name="name" value={name} onChange={(e) => setName(e.target.value)} required minLength={3} maxLength={60} autoComplete="off" placeholder="Contoh: Admin PO" className={inputCls} />
        </div>
        <div>
          <label htmlFor="ro-scope" className={labelCls}>Cakupan data</label>
          <select
            id="ro-scope"
            name="scope"
            value={own ? "gudang" : "semua"}
            onChange={(e) => {
              const v = e.target.value === "gudang";
              setOwn(v);
              setPicked(normalizePermissions(picked, v));
            }}
            className={inputCls}
          >
            <option value="semua">Semua gudang</option>
            <option value="gudang">Hanya gudang yang dikelola</option>
          </select>
        </div>
      </div>

      <fieldset>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <legend className="float-left text-base font-bold">Menu yang boleh dibuka</legend>
          <div className="flex gap-2">
            <button type="button" onClick={() => setPicked(every)} className={buttonVariants({ variant: "outline", size: "sm" })}>Centang semua</button>
            <button type="button" onClick={() => setPicked([])} className={buttonVariants({ variant: "ghost", size: "sm" })}>Kosongkan</button>
          </div>
        </div>
        <ul className="divide-y divide-border border-y border-border">
          <li className="grid gap-x-4 py-3 lg:grid-cols-[180px_1fr] lg:items-center">
            <span className="text-sm font-semibold">Dashboard</span>
            <span className="text-sm text-muted-foreground">Selalu terbuka. Isinya mengikuti menu yang dicentang.</span>
          </li>
          {MENU_ACCESS.map((m) => {
            const available = menuPermissions(m, own);
            return (
              <li key={m.key} className={cn("grid gap-x-4 gap-y-1 py-2 lg:grid-cols-[180px_1fr] lg:items-center", !available.length && "py-3")}>
                <span className="text-sm font-semibold">{m.label}</span>
                {available.length ? (
                  <div className="grid grid-cols-2 gap-x-3 xl:grid-cols-4">
                    {ACTION_ORDER.map((a) => {
                      const perm = `${m.key}.${a}` as Permission;
                      if (!available.includes(perm)) return <span key={a} className="hidden xl:block" />;
                      return (
                        <label key={a} className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
                          <input
                            type="checkbox"
                            name="izin"
                            value={perm}
                            checked={picked.includes(perm)}
                            onChange={(e) => toggle(perm, e.target.checked)}
                            aria-label={`${m.label}: ${m.actions[a]}`}
                            className="h-5 w-5 shrink-0 cursor-pointer"
                          />
                          {m.actions[a]}
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">Hanya untuk cakupan semua gudang</span>
                )}
              </li>
            );
          })}
        </ul>
      </fieldset>

      <div className="flex flex-wrap items-center gap-2">
        <Submit>{role ? "Simpan perubahan" : "Buat hak akses"}</Submit>
        <Link href="/dashboard/hak-akses" className={buttonVariants({ variant: "ghost" })}>Batal</Link>
      </div>
    </ActionForm>
  );
}
