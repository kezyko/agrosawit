"use client";
// Diadaptasi dari header DropX Admin (DataDropX, https://datadropx.net)

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { Bell, Maximize2, Menu, Moon, PanelLeftClose, PanelLeftOpen, Search, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { navFor } from "./navigation";
import { useShell } from "./shell-context";
import { UserMenu } from "./user-menu";

export function Header({ alertCount, alertHref }: { alertCount: number; alertHref: string }) {
  const { user, isCollapsed, setOpen, toggleCollapse } = useShell();
  const { resolvedTheme, setTheme } = useTheme();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Ctrl/Cmd+K fokus ke pencarian menu, seperti di template
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const items = navFor(user.role).flatMap((g) => g.items);
    if (!q) return items;
    return items.filter((i) => `${i.title} ${i.keywords ?? ""}`.toLowerCase().includes(q));
  }, [query, user.role]);

  const go = (href: string) => {
    setQuery("");
    setFocused(false);
    inputRef.current?.blur();
    router.push(href);
  };

  const actionButton =
    "flex h-10 w-10 items-center justify-center rounded-lg border border-border/80 bg-background text-muted-foreground shadow-card transition-colors hover:border-primary/30 hover:bg-primary/5 hover:text-primary";

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-card/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-card/85 lg:px-5 print:hidden">
      <div className="flex h-[68px] items-center gap-3">
        <button onClick={() => setOpen(true)} className={cn(actionButton, "lg:hidden")} aria-label="Buka menu">
          <Menu className="h-5 w-5" />
        </button>
        <button onClick={toggleCollapse} className={cn(actionButton, "hidden lg:flex")} aria-label={isCollapsed ? "Lebarkan sidebar" : "Ciutkan sidebar"}>
          {isCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>

        <div className="relative min-w-0 flex-1">
          <div
            className={cn(
              "flex h-10 max-w-xl items-center gap-2 rounded-xl border bg-background px-3 shadow-card transition-colors",
              focused ? "border-primary/30 ring-4 ring-primary/10" : "border-border/80 hover:border-primary/30",
            )}
          >
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setTimeout(() => setFocused(false), 150)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && results[0]) go(results[0].href);
                if (e.key === "Escape") inputRef.current?.blur();
              }}
              placeholder="Cari menu: stok, setoran, opname..."
              aria-label="Cari menu dashboard"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <kbd className="ml-auto hidden rounded-md border border-border bg-muted px-1.5 py-0.5 text-2xs font-semibold text-muted-foreground sm:inline">Ctrl K</kbd>
          </div>
          {focused ? (
            <ul role="listbox" aria-label="Hasil pencarian menu" className="absolute left-0 top-full z-50 mt-2 w-full max-w-xl rounded-xl border border-border bg-card p-1.5 shadow-dropdown">
              {results.length === 0 ? <li className="px-3 py-2 text-sm text-muted-foreground">Menu tidak ditemukan</li> : null}
              {results.map((r) => (
                <li key={r.href} role="option" aria-selected={false}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => go(r.href)}
                    className="flex min-h-10 w-full items-center gap-3 rounded-md px-3 text-left text-sm hover:bg-muted"
                  >
                    <r.icon className="h-4 w-4 text-muted-foreground" aria-hidden />
                    {r.title}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (!document.fullscreenElement) document.documentElement.requestFullscreen();
              else document.exitFullscreen();
            }}
            className={cn(actionButton, "hidden md:flex")}
            aria-label="Layar penuh"
          >
            <Maximize2 className="h-4 w-4" />
          </button>

          {/* Kedua ikon dirender di server; CSS memilih salah satu agar hidrasi cocok */}
          <button onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")} className={actionButton} aria-label="Ganti tema terang/gelap">
            <Sun className="hidden h-4 w-4 dark:block" />
            <Moon className="h-4 w-4 dark:hidden" />
          </button>

          <Link href={alertHref} className={cn(actionButton, "relative")} aria-label={`${alertCount} setoran terlambat`}>
            <Bell className="h-4 w-4" />
            {alertCount > 0 ? (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-card bg-destructive px-1 text-2xs font-bold text-white dark:text-background">
                {alertCount > 99 ? "99+" : alertCount}
              </span>
            ) : null}
          </Link>

          <UserMenu />
        </div>
      </div>
    </header>
  );
}
