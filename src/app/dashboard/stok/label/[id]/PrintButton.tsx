"use client";
import { buttonVariants } from "@/components/admin/ui/button";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={buttonVariants()}>
      <Printer className="h-4 w-4" aria-hidden /> Cetak
    </button>
  );
}
