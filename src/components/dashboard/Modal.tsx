"use client";

import { useId, type ReactNode, type RefObject } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ModalTone = "primary" | "success" | "danger" | "warning";

const TONE: Record<ModalTone, string> = {
  primary: "bg-primary/10 text-primary",
  success: "bg-success/15 text-success",
  danger: "bg-destructive/10 text-destructive",
  warning: "bg-warning/15 text-warning",
};

/**
 * Popup dari <dialog> bawaan: fokus terkunci di dalam dan Esc menutup tanpa kode tambahan.
 * `footer` berisi tombol aksi, ditaruh di bawah dan tetap terlihat saat isi digulir.
 */
export function Modal({
  ref,
  title,
  description,
  icon,
  tone = "primary",
  children,
  footer,
  wide,
  flush,
}: {
  ref: RefObject<HTMLDialogElement | null>;
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  tone?: ModalTone;
  children?: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  /** Isi sudah punya baris tombol sendiri di paling bawah. */
  flush?: boolean;
}) {
  const titleId = useId();
  const descId = useId();
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      className={cn(
        "app-modal m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] flex-col overflow-hidden whitespace-normal rounded-card border border-border bg-card p-0 text-left text-sm font-normal text-foreground shadow-dropdown open:flex",
        wide ? "max-w-3xl" : "max-w-md",
      )}
    >
      <div className="flex items-start gap-4 px-5 pt-5 sm:px-6 sm:pt-6">
        {icon ? <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full [&_svg]:h-5 [&_svg]:w-5", TONE[tone])} aria-hidden>{icon}</span> : null}
        <div className="min-w-0 flex-1 pt-0.5">
          <h2 id={titleId} className="text-lg font-bold leading-snug text-heading">{title}</h2>
          {description ? <div id={descId} className="mt-1 break-words text-sm text-muted-foreground">{description}</div> : null}
        </div>
        <button
          type="button"
          onClick={(e) => e.currentTarget.closest("dialog")?.close()}
          aria-label="Tutup"
          className="-mr-2 -mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
      {children ? <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-5 sm:px-6">{children}</div> : null}
      {footer ? (
        <div className="mt-5 flex flex-col-reverse gap-2 border-t border-border bg-muted/40 px-5 py-4 sm:flex-row sm:justify-end sm:px-6 [&>*]:w-full sm:[&>*]:w-auto">
          {footer}
        </div>
      ) : flush ? null : (
        <div className="h-5 sm:h-6" />
      )}
    </dialog>
  );
}
