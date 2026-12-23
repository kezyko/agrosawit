"use client";
// Kerangka layout admin DropX: sidebar + header + konten bergulir + footer.

import type { ReactNode } from "react";
import { Footer } from "./footer";
import { Header } from "./header";
import { ShellProvider, type ShellUser } from "./shell-context";
import { Sidebar } from "./sidebar";

export function AdminShell({
  user,
  alertCount,
  alertHref,
  children,
}: {
  user: ShellUser;
  alertCount: number;
  alertHref?: string;
  children: ReactNode;
}) {
  return (
      <ShellProvider user={user}>
        <div className="admin-shell flex h-dvh overflow-hidden print:block print:h-auto print:overflow-visible">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden print:overflow-visible">
            <Header alertCount={alertCount} alertHref={alertHref} />
            <main id="konten-utama" className="flex-1 overflow-y-auto p-4 lg:px-6 lg:pb-6 lg:pt-3 print:overflow-visible">
              {children}
              <Footer />
            </main>
          </div>
        </div>
      </ShellProvider>
  );
}
