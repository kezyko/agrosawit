"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { CheckCircle2, CircleHelp, TriangleAlert } from "lucide-react";
import { Modal, type ModalTone } from "./Modal";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import type { ActionState } from "@/app/dashboard/actions";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/admin/ui/button";

type Action = (prev: ActionState, form: FormData) => Promise<ActionState>;

/** Isi popup konfirmasi sebelum form dikirim. */
export type Confirm = {
  title: string;
  message?: ReactNode;
  confirmLabel?: string;
  tone?: Extract<ModalTone, "primary" | "success" | "danger">;
};

const CONFIRM_ICON = { primary: CircleHelp, success: CheckCircle2, danger: TriangleAlert };

/**
 * Form server action dengan pesan hasil inline. Form dikosongkan bila sukses.
 * Dengan `redirectTo`, sukses membawa pengguna kembali ke daftar beserta pesannya.
 */
export function ActionForm({
  action,
  children,
  className = "",
  resetOnSuccess = true,
  confirm,
  redirectTo,
  keepValues = false,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  confirm?: Confirm;
  redirectTo?: string;
  /** Cegah React mengosongkan isian setelah aksi; untuk form yang isiannya dipegang state. */
  keepValues?: boolean;
}) {
  const router = useRouter();
  // Pengalihan dilakukan begitu aksi selesai, bukan di efek: halaman bisa
  // dirender ulang tanpa form ini (mis. status setoran berubah) sebelum efek jalan.
  const [state, formAction] = useActionState(async (prev: ActionState, form: FormData) => {
    const result = await action(prev, form);
    if (result?.ok && redirectTo) {
      const sep = redirectTo.includes("?") ? "&" : "?";
      router.replace(`${redirectTo}${sep}pesan=${encodeURIComponent(result.message)}`);
    }
    return result;
  }, null);
  const ref = useRef<HTMLFormElement>(null);
  const askRef = useRef<HTMLDialogElement>(null);
  // tombol yang menekan submit (mis. Setujui/Tolak) ikut dikirim setelah dikonfirmasi
  const submitter = useRef<HTMLElement | null>(null);
  const confirmed = useRef(false);
  const Icon = CONFIRM_ICON[confirm?.tone ?? "primary"];

  useEffect(() => {
    if (state?.ok && !redirectTo && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess, redirectTo]);

  return (
    <form
      ref={ref}
      action={formAction}
      className={className}
      onReset={keepValues ? (e) => e.preventDefault() : undefined}
      onSubmit={(e) => {
        if (!confirm || confirmed.current) {
          confirmed.current = false;
          return;
        }
        e.preventDefault();
        submitter.current = (e.nativeEvent as SubmitEvent).submitter;
        askRef.current?.showModal();
      }}
    >
      {children}
      {state && !(state.ok && redirectTo) ? (
        <p role="status" className={cn("mt-2 text-sm font-medium", state.ok ? "text-success" : "text-destructive")}>
          {state.message}
        </p>
      ) : null}
      {confirm ? (
        <Modal
          ref={askRef}
          title={confirm.title}
          description={confirm.message}
          icon={<Icon />}
          tone={confirm.tone ?? "primary"}
          footer={
            <>
              <button type="button" onClick={() => askRef.current?.close()} className={buttonVariants({ variant: "outline" })}>Batal</button>
              <button
                type="button"
                autoFocus
                onClick={() => {
                  confirmed.current = true;
                  askRef.current?.close();
                  ref.current?.requestSubmit(submitter.current instanceof HTMLButtonElement ? submitter.current : undefined);
                }}
                className={buttonVariants({ variant: confirm.tone === "danger" ? "destructive" : "default" })}
              >
                {confirm.confirmLabel ?? "Ya, lanjutkan"}
              </button>
            </>
          }
        />
      ) : null}
    </form>
  );
}

const VARIANT = { primary: "default", secondary: "outline", danger: "outline-destructive", destructive: "destructive" } as const;

export function Submit({ children, variant = "primary", name, value, size }: { children: ReactNode; variant?: keyof typeof VARIANT; name?: string; value?: string; size?: "sm" | "default" }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" name={name} value={value} disabled={pending} className={buttonVariants({ variant: VARIANT[variant], size })}>
      {pending ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : null}
      {children}
    </button>
  );
}
