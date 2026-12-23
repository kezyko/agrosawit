"use client";
// Diadaptasi dari user menu DropX Admin (DataDropX, https://datadropx.net)

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Home, LogOut, ShieldCheck } from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import { logout } from "@/app/login/actions";
import { useShell } from "./shell-context";

export function UserMenu() {
  const { user } = useShell();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const itemClass =
    "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-foreground transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none";

  return (
    <div ref={rootRef} className="relative ml-1">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(!open)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Buka menu akun"
        className="flex h-10 items-center gap-2 rounded-full bg-card px-1.5 transition-colors hover:text-primary sm:px-2.5"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full gradient-venus text-2xs font-bold text-white">
          {getInitials(user.name)}
        </span>
        <span className="hidden text-left md:block">
          <span className="block text-xs font-semibold leading-none">{user.name}</span>
          <span className="mt-0.5 flex items-center gap-1 text-2xs text-muted-foreground">
            <ShieldCheck className="h-3 w-3 text-success" aria-hidden />
            {user.roleLabel}
          </span>
        </span>
        <ChevronDown className={cn("hidden h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 sm:block", open && "rotate-180")} aria-hidden />
      </button>

      {open ? (
        <div role="menu" aria-label="Menu akun" className="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-transparent bg-card p-1.5 shadow-dropdown">
          <div className="border-b border-border px-2.5 pb-2.5 pt-1.5">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            <p className="mt-1 truncate text-xs text-muted-foreground">
              {user.roleLabel}
              {user.warehouseName ? ` · ${user.warehouseName}` : ""}
            </p>
          </div>
          <div className="py-1">
            <Link href="/" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
              <Home className="h-4 w-4 text-muted-foreground" aria-hidden />
              Halaman utama AgroSawit
            </Link>
          </div>
          <form action={logout} className="border-t border-border pt-1">
            <button type="submit" role="menuitem" className={cn(itemClass, "text-destructive hover:bg-destructive/10")}>
              <LogOut className="h-4 w-4" aria-hidden />
              Keluar
            </button>
          </form>
          {/* Wajib ada di antarmuka dan bertaut: lisensi DropX Admin, syarat 2 */}
          <p className="border-t border-border px-2.5 pb-1 pt-2 text-2xs text-muted-foreground">
            Designed &amp; developed by{" "}
            <a href="https://datadropx.net" target="_blank" rel="noopener" className="underline hover:text-foreground">DataDropX</a>
          </p>
        </div>
      ) : null}
    </div>
  );
}
