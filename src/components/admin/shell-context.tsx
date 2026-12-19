"use client";

import { createContext, use, useState, type ReactNode } from "react";
import type { Role } from "./navigation";

export type ShellUser = { name: string; email: string; role: Role; roleLabel: string; warehouseName: string | null };

type ShellState = {
  user: ShellUser;
  isOpen: boolean;
  isCollapsed: boolean;
  setOpen: (v: boolean) => void;
  toggleCollapse: () => void;
};

const ShellContext = createContext<ShellState | null>(null);

/** Pengganti store Redux template: hanya menyimpan status sidebar dan pengguna. */
export function ShellProvider({ user, children }: { user: ShellUser; children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const [isCollapsed, setCollapsed] = useState(false);
  return (
    <ShellContext value={{ user, isOpen, isCollapsed, setOpen, toggleCollapse: () => setCollapsed((v) => !v) }}>
      {children}
    </ShellContext>
  );
}

export function useShell() {
  const ctx = use(ShellContext);
  if (!ctx) throw new Error("useShell harus dipakai di dalam ShellProvider");
  return ctx;
}
