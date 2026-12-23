"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, LoaderCircle, Lock, Mail } from "lucide-react";
import { buttonVariants } from "@/components/admin/ui/button";
import { fieldClass } from "@/components/admin/ui/input";
import { cn } from "@/lib/utils";
import { login, type LoginState } from "./actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, null);
  const [show, setShow] = useState(false);

  return (
    <form action={action} className="space-y-4" noValidate>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <div className="space-y-1.5">
        <label htmlFor="email" className="block text-sm font-medium leading-none">Email</label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input id="email" name="email" type="email" autoComplete="username" required defaultValue={state?.email} placeholder="nama@email.com" className={cn(fieldClass, "h-12 pl-10 pr-3")} />
        </div>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="password" className="block text-sm font-medium leading-none">Kata sandi</label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="••••••••"
            className={cn(fieldClass, "h-12 pl-10 pr-12")}
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            className="absolute right-0 top-0 flex h-12 w-12 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <p role="alert" aria-live="polite" className="min-h-5 text-sm font-medium text-destructive">
        {state?.error}
      </p>

      <button type="submit" disabled={pending} className={cn(buttonVariants({ size: "lg" }), "w-full")}>
        {pending ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : null}
        {pending ? "Memeriksa..." : "Masuk"}
      </button>
    </form>
  );
}
