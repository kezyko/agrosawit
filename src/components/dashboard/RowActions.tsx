"use client";

import { useId, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { buttonVariants } from "@/components/admin/ui/button";
import type { ActionResult } from "@/lib/action-helpers";
import { ActionForm, Submit } from "./ActionForm";
import { Modal } from "./Modal";
import { inputCls, labelCls } from "./ui";

type Action = (prev: ActionResult, form: FormData) => Promise<ActionResult>;

export type Field = {
  name: string;
  label: string;
  type?: "text" | "number" | "date" | "textarea" | "select";
  value?: string | number | null;
  required?: boolean;
  min?: number;
  max?: number | string;
  minLength?: number;
  maxLength?: number;
  options?: { value: string; label: string }[];
  /** Saran isian; pengguna tetap boleh mengetik nilai lain. */
  suggestions?: string[];
};

/** Tombol Edit dan Hapus untuk satu baris data, masing-masing membuka popup. */
export function RowActions({ id, name, edit, remove }: { id: number; name: string; edit?: { action: Action; fields: Field[]; note?: string }; remove?: { action: Action; warning: string } }) {
  const editRef = useRef<HTMLDialogElement>(null);
  const removeRef = useRef<HTMLDialogElement>(null);
  const uid = useId();
  const pathname = usePathname();
  const params = new URLSearchParams(useSearchParams());
  params.delete("pesan");
  const back = params.size ? `${pathname}?${params}` : pathname;
  // React mengosongkan form setelah aksi; isian yang gagal disimpan dikembalikan dari sini
  const [draft, setDraft] = useState<Record<string, string> | null>(null);

  const saveEdit: Action = async (prev, form) => {
    if (!edit) return prev;
    const result = await edit.action(prev, form);
    if (result?.ok) {
      setDraft(null);
      editRef.current?.close();
    } else {
      setDraft(Object.fromEntries([...form].filter((x): x is [string, string] => typeof x[1] === "string")));
    }
    return result;
  };

  return (
    <div className="flex justify-end gap-2">
      {edit ? (
        <>
          <button type="button" onClick={() => editRef.current?.showModal()} aria-label={`Edit ${name}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
            <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit
          </button>
          <Modal ref={editRef} title={`Edit ${name}`}>
            <ActionForm action={saveEdit} redirectTo={back} className="space-y-4">
              <input type="hidden" name="id" value={id} />
              {edit.fields.map((f) => {
                const common = { id: `${uid}-${f.name}`, name: f.name, required: f.required, defaultValue: draft?.[f.name] ?? f.value ?? "" };
                return (
                  <div key={f.name}>
                    <label htmlFor={common.id} className={labelCls}>{f.label}</label>
                    {f.type === "select" ? (
                      <select key={common.defaultValue} {...common} className={inputCls}>
                        {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    ) : f.type === "textarea" ? (
                      <textarea {...common} rows={4} minLength={f.minLength} maxLength={f.maxLength} className={`${inputCls} h-auto py-2`} />
                    ) : (
                      <>
                        <input {...common} type={f.type ?? "text"} min={f.min} max={f.max} minLength={f.minLength} maxLength={f.maxLength} list={f.suggestions ? `${common.id}-list` : undefined} className={inputCls} />
                        {f.suggestions ? <datalist id={`${common.id}-list`}>{f.suggestions.map((v) => <option key={v} value={v} />)}</datalist> : null}
                      </>
                    )}
                  </div>
                );
              })}
              {edit.note ? <p className="text-sm text-muted-foreground">{edit.note}</p> : null}
              <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                <Submit>Simpan perubahan</Submit>
                <button type="button" onClick={() => editRef.current?.close()} className={buttonVariants({ variant: "ghost" })}>Batal</button>
              </div>
            </ActionForm>
          </Modal>
        </>
      ) : null}
      {remove ? (
        <>
          <button type="button" onClick={() => removeRef.current?.showModal()} aria-label={`Hapus ${name}`} className={buttonVariants({ variant: "outline-destructive", size: "sm" })}>
            <Trash2 className="h-3.5 w-3.5" aria-hidden /> Hapus
          </button>
          <Modal ref={removeRef} title={`Hapus ${name}?`}>
            <ActionForm action={remove.action} redirectTo={back}>
              <input type="hidden" name="id" value={id} />
              <p className="text-muted-foreground">{remove.warning} Tindakan ini tidak bisa dibatalkan.</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Submit variant="danger">Ya, hapus</Submit>
                <button type="button" onClick={() => removeRef.current?.close()} className={buttonVariants({ variant: "ghost" })}>Batal</button>
              </div>
            </ActionForm>
          </Modal>
        </>
      ) : null}
    </div>
  );
}
