"use client";

import { useState } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/admin/ui/button";
import { ActionForm, Submit } from "./ActionForm";
import { SearchSelect } from "./SearchSelect";
import { inputCls, labelCls } from "./ui";
import { recordPoOut } from "@/app/dashboard/actions";

type ProductOpt = { id: number; name: string; stock: number };

export function PoEntryForm({ recipients, products, today }: { recipients: string[]; products: ProductOpt[]; today: string }) {
  const [productId, setProductId] = useState<number | undefined>();
  const options = products.filter((p) => p.stock > 0);
  const selected = options.find((p) => p.id === productId);
  const noStock = options.length === 0;

  return (
    <ActionForm action={recordPoOut} redirectTo="/dashboard/stok-po" className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <SearchSelect
          id="po-prod"
          name="productId"
          label="Produk PO"
          required
          disabled={noStock}
          placeholder="Ketik untuk mencari, atau pilih dari daftar"
          options={options.map((p) => ({ value: p.id, label: `${p.name} · sisa ${p.stock.toLocaleString("id-ID")} karung` }))}
          onChange={(v) => setProductId(Number(v) || undefined)}
        />
        {noStock ? (
          <p className="mt-1.5 text-sm text-muted-foreground">Semua stok PO sudah habis. Tambahkan stok lewat menu Tambah Produk PO.</p>
        ) : null}
      </div>

      <div>
        <label htmlFor="po-bags" className={labelCls}>Jumlah karung</label>
        <input id="po-bags" name="bags" type="number" inputMode="numeric" min={1} max={selected ? selected.stock : undefined} required className={inputCls} />
      </div>
      <div>
        <label htmlFor="po-date" className={labelCls}>Tanggal keluar</label>
        <input id="po-date" name="entryDate" type="date" required max={today} defaultValue={today} className={inputCls} />
      </div>

      <div>
        <label htmlFor="po-party" className={labelCls}>Penerima</label>
        <input id="po-party" name="party" list="po-recipients" required minLength={3} maxLength={120} autoComplete="off" className={inputCls} placeholder="Ketik nama atau pilih yang pernah diisi" />
        <datalist id="po-recipients">{recipients.map((r) => <option key={r} value={r} />)}</datalist>
      </div>
      <div>
        <label htmlFor="po-dest" className={labelCls}>Tujuan</label>
        <input id="po-dest" name="destination" required minLength={3} maxLength={255} className={inputCls} placeholder="Kota atau alamat pengiriman" />
      </div>

      <div className="sm:col-span-2">
        <label htmlFor="po-note" className={labelCls}>Catatan (opsional)</label>
        <input id="po-note" name="note" maxLength={255} className={inputCls} />
      </div>

      <div className="flex flex-wrap gap-2 border-t border-border pt-4 sm:col-span-2">
        <Submit>Simpan PO keluar</Submit>
        <Link href="/dashboard/stok-po" className={buttonVariants({ variant: "ghost" })}>Batal</Link>
      </div>
    </ActionForm>
  );
}
