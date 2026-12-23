"use client";

import { useId, type ReactNode, type RefObject } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Popup dari <dialog> bawaan: fokus terkunci di dalam dan Esc menutup tanpa kode tambahan. */
export function Modal({ ref, title, children, wide }: { ref: RefObject<HTMLDialogElement | null>; title: string; children: ReactNode; wide?: boolean }) {
  const titleId = useId();
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      className={cn(
        "m-auto max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto whitespace-normal rounded-card border border-border bg-card p-0 text-left text-sm font-normal text-foreground shadow-dropdown backdrop:bg-black/50",
        wide ? "max-w-3xl" : "max-w-lg",
      )}
    >
      <div className="p-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 id={titleId} className="pt-2 text-lg font-bold">{title}</h2>
          <button type="button" onClick={(e) => e.currentTarget.closest("dialog")?.close()} aria-label="Tutup" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
