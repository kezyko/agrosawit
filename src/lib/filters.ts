import type { CurrentUser } from "./auth";
import { dateParam, enumParam, intParam, selectedWarehouse, str, type SearchParams } from "./params";
import type { MovementFilter, SettlementFilter } from "./lists";

export const MOVEMENT_TYPES = { MASUK: "Masuk", KELUAR: "Keluar", RETUR: "Retur", OPNAME: "Opname" } as const;
export const CONDITIONS = ["BAIK", "RUSAK", "KURANG_BERAT"] as const;

/** Filter Log Mutasi dari query string; dipakai halaman dan ekspor CSV. */
export function movementFilterFrom(user: CurrentUser, sp: SearchParams): MovementFilter {
  return {
    warehouseId: selectedWarehouse(user, sp),
    type: enumParam(sp, "jenis", Object.keys(MOVEMENT_TYPES) as (keyof typeof MOVEMENT_TYPES)[]),
    productId: intParam(sp, "produk"),
    condition: enumParam(sp, "kondisi", CONDITIONS),
    q: str(sp, "q"),
    from: dateParam(sp, "dari"),
    to: dateParam(sp, "sampai", true),
  };
}

export const SETTLEMENT_STATUS = {
  TERLAMBAT: "Terlambat",
  MENUNGGU_VERIFIKASI: "Menunggu verifikasi",
  BELUM_JATUH_TEMPO: "Belum jatuh tempo",
  LUNAS: "Lunas",
} as const;

/** Filter Buku Kewajiban Setor; dipakai halaman dan ekspor CSV. */
export function settlementFilterFrom(user: CurrentUser, sp: SearchParams): SettlementFilter {
  return {
    warehouseId: selectedWarehouse(user, sp),
    status: enumParam(sp, "status", Object.keys(SETTLEMENT_STATUS) as (keyof typeof SETTLEMENT_STATUS)[]),
    mode: enumParam(sp, "skema", ["REALTIME", "TERMIN"] as const),
    q: str(sp, "q"),
    penalti: str(sp, "penalti") === "ya",
    from: dateParam(sp, "dari"),
    to: dateParam(sp, "sampai", true),
  };
}
