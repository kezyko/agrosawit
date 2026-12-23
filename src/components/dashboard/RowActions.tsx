"use client";

import { useId, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { AlertTriangle, Pencil, Trash2 } from "lucide-react";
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
          <Modal ref={editRef} flush title="Ubah data" description={name} icon={<Pencil />}>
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
              {edit.note ? <p className="rounded-lg bg-muted px-3 py-2.5 text-sm text-muted-foreground">{edit.note}</p> : null}
              <div className="-mx-5 flex flex-col-reverse gap-2 border-t border-border bg-muted/40 px-5 py-4 sm:-mx-6 sm:flex-row sm:justify-end sm:px-6 [&>*]:w-full sm:[&>*]:w-auto">
                <button type="button" onClick={() => editRef.current?.close()} className={buttonVariants({ variant: "outline" })}>Batal</button>
                <Submit>Simpan perubahan</Submit>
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
          <Modal ref={removeRef} flush title="Hapus data ini?" description={<span className="font-semibold text-foreground">{name}</span>} icon={<Trash2 />} tone="danger">
            <ActionForm action={remove.action} redirectTo={back}>
              <input type="hidden" name="id" value={id} />
              <div className="flex gap-2.5 rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-sm">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden />
                <p>{remove.warning} <span className="font-semibold">Tindakan ini tidak bisa dibatalkan.</span></p>
              </div>
              <div className="-mx-5 mt-5 flex flex-col-reverse gap-2 border-t border-border bg-muted/40 px-5 py-4 sm:-mx-6 sm:flex-row sm:justify-end sm:px-6 [&>*]:w-full sm:[&>*]:w-auto">
                <button type="button" onClick={() => removeRef.current?.close()} className={buttonVariants({ variant: "outline" })}>Batal</button>
                <Submit variant="destructive"><Trash2 className="h-4 w-4" aria-hidden /> Ya, hapus</Submit>
              </div>
            </ActionForm>
          </Modal>
        </>
      ) : null}
    </div>
  );
}
