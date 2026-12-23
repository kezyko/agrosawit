"use client";
// Diadaptasi dari sidebar DropX Admin (DataDropX, https://datadropx.net)

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { logout } from "@/app/login/actions";
import { LogoMark } from "./ui/logo";
import { navFor } from "./navigation";
import { useShell } from "./shell-context";

function isRouteActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(href + "/");
}

export function Sidebar() {
  const pathname = usePathname();
  const { user, isOpen, isCollapsed, setOpen } = useShell();
  const closeMobile = () => setOpen(false);

  return (
    <>
      {isOpen ? <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={closeMobile} aria-hidden="true" /> : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col bg-sidebar transition-all duration-200 print:hidden",
          "lg:relative lg:z-auto",
          isCollapsed ? "w-[80px]" : "w-[256px]",
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
      >
        <div className="flex h-[92px] shrink-0 items-center justify-between border-b border-sidebar-border px-6">
          <Link href="/dashboard" aria-label="Dashboard" onClick={closeMobile} className={cn(isCollapsed && "mx-auto")}>
            <LogoMark showWordmark={!isCollapsed} />
          </Link>
          <button onClick={closeMobile} className="flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground hover:text-foreground lg:hidden" aria-label="Tutup menu">
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-5" aria-label="Menu dashboard">
          <div className="space-y-6">
            {navFor(user.role).map((group) => (
              <div key={group.label}>
                {!isCollapsed ? (
                  <p className="mb-1.5 px-3 text-xs font-medium text-muted-foreground">{group.label}</p>
                ) : null}
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = isRouteActive(pathname, item.href);
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={closeMobile}
                        title={isCollapsed ? item.title : undefined}
                        aria-label={isCollapsed ? item.title : undefined}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-left text-[15px] font-medium transition-colors duration-150",
                          active ? "bg-primary font-bold text-primary-foreground" : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-foreground",
                          isCollapsed && "justify-center px-2",
                        )}
                      >
                        <Icon className="h-5 w-5 shrink-0" aria-hidden />
                        {!isCollapsed ? <span className="flex-1 truncate">{item.title}</span> : null}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </nav>

        {!isCollapsed && user.warehouseName ? (
          <div className="mx-4 rounded-card gradient-venus p-5 text-white">
            <p className="text-xs">Gudang Anda</p>
            <p className="mt-1 truncate text-sm font-semibold">{user.warehouseName}</p>
          </div>
        ) : null}

        <form action={logout} className="p-4">
          <button
            type="submit"
            title={isCollapsed ? "Keluar" : undefined}
            aria-label={isCollapsed ? "Keluar" : undefined}
            className={cn(
              "flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-[15px] font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground",
              isCollapsed && "justify-center px-2",
            )}
          >
            <LogOut className="h-5 w-5 shrink-0" aria-hidden />
            {!isCollapsed ? "Keluar" : null}
          </button>
        </form>
      </aside>
    </>
  );
}
