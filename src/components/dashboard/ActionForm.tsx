"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import type { ActionState } from "@/app/dashboard/actions";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/admin/ui/button";

type Action = (prev: ActionState, form: FormData) => Promise<ActionState>;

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
  confirm?: string;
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
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {children}
      {state && !(state.ok && redirectTo) ? (
        <p role="status" className={cn("mt-2 text-sm font-medium", state.ok ? "text-success" : "text-destructive")}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

const VARIANT = { primary: "default", secondary: "outline", danger: "outline-destructive" } as const;

export function Submit({ children, variant = "primary", name, value, size }: { children: ReactNode; variant?: keyof typeof VARIANT; name?: string; value?: string; size?: "sm" | "default" }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" name={name} value={value} disabled={pending} className={buttonVariants({ variant: VARIANT[variant], size })}>
      {pending ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : null}
      {children}
    </button>
  );
}
