import type { CurrentUser } from "./auth";
import { warehouseFilter } from "./auth";

type SP = Record<string, string | string[] | undefined>;

export function str(sp: SP, key: string) {
  const v = sp[key];
  return typeof v === "string" && v !== "" ? v : undefined;
}

export function intParam(sp: SP, key: string) {
  const v = Number(str(sp, key));
  return Number.isInteger(v) && v > 0 ? v : undefined;
}

/** Gudang yang dipilih lewat ?gudang=, dikunci untuk pengelola. */
export function selectedWarehouse(user: CurrentUser, sp: SP) {
  return warehouseFilter(user, intParam(sp, "gudang"));
}

export type SearchParams = SP;

export const PER_PAGE_OPTIONS = [10, 25, 50, 100] as const;

/** Halaman dan jumlah baris per halaman dari ?halaman= & ?tampil=. */
export function paging(sp: SP, defaultPer = 10) {
  const per = Number(str(sp, "tampil"));
  const perPage = (PER_PAGE_OPTIONS as readonly number[]).includes(per) ? per : defaultPer;
  const page = intParam(sp, "halaman") ?? 1;
  return { page, perPage, skip: (page - 1) * perPage, take: perPage };
}

/** Tanggal dari input type=date (YYYY-MM-DD). `endOfDay` menggeser ke awal hari berikutnya. */
export function dateParam(sp: SP, key: string, endOfDay = false) {
  const v = str(sp, key);
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  const d = new Date(`${v}T00:00:00`);
  if (endOfDay) d.setDate(d.getDate() + 1);
  return d;
}

/** Pilih nilai enum dari parameter; selain daftar dianggap kosong. */
export function enumParam<T extends string>(sp: SP, key: string, values: readonly T[]) {
  const v = str(sp, key);
  return values.find((x) => x === v);
}

/** Bangun query string baru dari parameter sekarang. */
export function withParams(sp: SP, changes: Record<string, string | number | undefined>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v !== "") q.set(k, v);
  for (const [k, v] of Object.entries(changes)) {
    if (v === undefined || v === "") q.delete(k);
    else q.set(k, String(v));
  }
  const s = q.toString();
  return s ? `?${s}` : "?";
}

/** Jumlah filter yang sedang aktif (untuk lencana dan tombol reset). */
export function countActive(sp: SP, keys: string[]) {
  return keys.filter((k) => str(sp, k) !== undefined).length;
}
