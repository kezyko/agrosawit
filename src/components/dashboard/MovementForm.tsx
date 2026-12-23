"use client";

import { useState } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/admin/ui/button";
import { ActionForm, Submit } from "./ActionForm";
import { inputCls, labelCls } from "./ui";
import { recordMovement } from "@/app/dashboard/actions";

type Opt = { id: number; name: string };
type BatchOpt = { id: number; warehouseId: number; label: string; bags: number };

const TABS = [
  { key: "MASUK", label: "Masuk" },
  { key: "KELUAR", label: "Keluar / jual" },
  { key: "RETUR", label: "Retur" },
] as const;

export function MovementForm({ warehouses, products, batches, lockedWarehouseId, initialType, initialBatchId }: { warehouses: Opt[]; products: Opt[]; batches: BatchOpt[]; lockedWarehouseId?: number; initialType?: (typeof TABS)[number]["key"]; initialBatchId?: number }) {
  const [type, setType] = useState<(typeof TABS)[number]["key"]>(initialType ?? "MASUK");
  const [wh, setWh] = useState<number | undefined>(lockedWarehouseId ?? batches.find((b) => b.id === initialBatchId)?.warehouseId ?? (warehouses.length === 1 ? warehouses[0].id : undefined));
  const myBatches = batches.filter((b) => b.warehouseId === wh);

  return (
    <div>
      <div role="tablist" aria-label="Jenis mutasi" className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={type === t.key}
            onClick={() => setType(t.key)}
            className={`min-h-11 rounded-lg text-sm font-semibold transition ${type === t.key ? "bg-card text-foreground shadow-card" : "text-muted-foreground hover:text-foreground"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <ActionForm action={recordMovement} redirectTo="/dashboard/mutasi" className="grid gap-4 sm:grid-cols-2">
        <input type="hidden" name="type" value={type} />
        {lockedWarehouseId ? (
          <input type="hidden" name="warehouseId" value={lockedWarehouseId} />
        ) : (
          <div className="sm:col-span-2">
            <label htmlFor="mv-wh" className={labelCls}>Gudang</label>
            <select id="mv-wh" name="warehouseId" required className={inputCls} value={wh ?? ""} onChange={(e) => setWh(Number(e.target.value) || undefined)}>
              <option value="">Pilih gudang</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
        )}

        {type === "MASUK" ? (
          <>
            {products.length > 1 ? (
              <div>
                <label htmlFor="mv-prod" className={labelCls}>Jenis pupuk</label>
                <select id="mv-prod" name="productId" required className={inputCls}>
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            ) : (
              <div>
                <input type="hidden" name="productId" value={products[0]?.id ?? ""} />
                <span className={labelCls}>Pupuk</span>
                <p className="flex h-10 items-center rounded-lg border border-border bg-muted/40 px-3 text-sm">{products[0]?.name ?? "-"}</p>
              </div>
            )}
            <div>
              <label htmlFor="mv-src" className={labelCls}>Sumber pasokan</label>
              <input id="mv-src" name="source" required className={inputCls} placeholder="Contoh: Kiriman Pusat AgroSawit" />
            </div>
          </>
        ) : (
          <div className="sm:col-span-2">
            <label htmlFor="mv-batch" className={labelCls}>Batch / tumpukan</label>
            <select id="mv-batch" name="batchId" required className={inputCls} disabled={!wh} defaultValue={myBatches.some((b) => b.id === initialBatchId) ? initialBatchId : ""}>
              <option value="">{wh ? "Pilih batch" : "Pilih gudang dulu"}</option>
              {myBatches.map((b, i) => <option key={b.id} value={b.id}>{b.label} · sisa {b.bags.toLocaleString("id-ID")}{i === 0 ? " (paling lama)" : ""}</option>)}
            </select>
          </div>
        )}

        <div className={type === "MASUK" ? "sm:col-span-2" : undefined}>
          <label htmlFor="mv-bags" className={labelCls}>Jumlah karung</label>
          <input id="mv-bags" name="bags" type="number" inputMode="numeric" min={1} required className={inputCls} />
        </div>

        {type === "KELUAR" ? (
          <div>
            <label htmlFor="mv-buyer" className={labelCls}>Pembeli</label>
            <input id="mv-buyer" name="buyer" required className={inputCls} placeholder="Nama toko / koperasi / kebun" />
          </div>
        ) : null}
        {type === "RETUR" ? (
          <div>
            <label htmlFor="mv-cond" className={labelCls}>Kondisi karung</label>
            <select id="mv-cond" name="condition" className={inputCls}>
              <option value="BAIK">Baik</option>
              <option value="RUSAK">Rusak / basah</option>
              <option value="KURANG_BERAT">Kurang berat</option>
            </select>
          </div>
        ) : null}

        {type === "KELUAR" ? (
          <label className="flex min-h-11 items-center gap-3 text-sm font-medium sm:col-span-2">
            <input type="checkbox" name="paid" className="h-5 w-5 accent-primary" defaultChecked />
            Sudah dibayar lunas (bagi hasil langsung dihitung bila gudang memakai mode per transaksi)
          </label>
        ) : null}

        <div className="sm:col-span-2">
          <label htmlFor="mv-note" className={labelCls}>{type === "RETUR" ? "Alasan retur" : "Catatan (opsional)"}</label>
          <input id="mv-note" name="note" required={type === "RETUR"} className={inputCls} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="mv-photo" className={labelCls}>Foto bukti (opsional, maks 5 MB)</label>
          <input id="mv-photo" name="photo" type="file" accept="image/*,application/pdf" capture="environment" className="block w-full text-sm text-muted-foreground file:mr-3 file:h-10 file:cursor-pointer file:rounded-lg file:border-0 file:bg-primary/10 file:px-4 file:text-sm file:font-medium file:text-primary hover:file:bg-primary/15" />
        </div>
        <div className="flex flex-wrap gap-2 border-t border-border pt-4 sm:col-span-2">
          <Submit>Simpan mutasi</Submit>
          <Link href="/dashboard/stok" className={buttonVariants({ variant: "ghost" })}>Batal</Link>
        </div>
      </ActionForm>
    </div>
  );
}
