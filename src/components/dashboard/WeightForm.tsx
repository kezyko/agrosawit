"use client";

import { useState } from "react";
import Link from "next/link";
import { saveWeights } from "@/app/dashboard/actions";
import { buttonVariants } from "@/components/admin/ui/button";
import { cn } from "@/lib/utils";
import { ActionForm, Submit } from "./ActionForm";
import { inputCls } from "./ui";

/** Form bobot KPI dengan penghitung total langsung. */
export function WeightForm({ weights }: { weights: { key: string; label: string; weight: number }[] }) {
  const [values, setValues] = useState(() => Object.fromEntries(weights.map((w) => [w.key, w.weight])));
  const total = Object.values(values).reduce((s, v) => s + (Number(v) || 0), 0);

  return (
    <ActionForm action={saveWeights} redirectTo="/dashboard/pengaturan?tab=bobot" className="space-y-4">
      {weights.map((w) => (
        <div key={w.key} className="flex items-center justify-between gap-4 border-b border-border pb-3">
          <label htmlFor={`w-${w.key}`} className="text-sm">{w.label}</label>
          <input
            id={`w-${w.key}`}
            name={w.key}
            type="number"
            min={0}
            max={100}
            value={values[w.key]}
            onChange={(e) => setValues((v) => ({ ...v, [w.key]: Number(e.target.value) }))}
            className={`${inputCls} w-24 text-right`}
          />
        </div>
      ))}
      <p className={cn("text-sm font-semibold", total === 100 ? "text-success" : "text-destructive")} aria-live="polite">
        Total {total} dari 100
      </p>
      <div className="flex flex-wrap gap-2">
        <Submit>Simpan bobot</Submit>
        <Link href="/dashboard/pengaturan?tab=bobot" className={buttonVariants({ variant: "ghost" })}>Batal</Link>
      </div>
    </ActionForm>
  );
}
