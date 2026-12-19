"use client";

import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";

/**
 * Tema terang/gelap dashboard. Dipasang sekali di root layout agar skrip
 * next-themes tidak dirender ulang saat navigasi. Landing tidak memakai token
 * tema, jadi tampilannya tetap sama di kedua mode.
 */
export function AppThemeProvider({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange storageKey="agrosawit-tema">
      {children}
    </ThemeProvider>
  );
}
