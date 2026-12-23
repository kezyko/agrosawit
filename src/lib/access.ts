// Daftar izin per menu. Aman diimpor dari komponen client.
// Izin ditegakkan di server lewat requirePermission (lib/auth.ts) pada tiap halaman, aksi, dan ekspor.

export type AccessAction = "lihat" | "tambah" | "verifikasi" | "ubah";
type MenuKey = "stok" | "mutasi" | "opname" | "stok-po" | "produk-po" | "setoran" | "target" | "peringkat" | "pengaturan";
export type Permission = `${MenuKey}.${AccessAction}`;

type MenuAccess = {
  key: MenuKey;
  label: string;
  /** Izin yang tersedia beserta labelnya; "lihat" selalu ada. */
  actions: Partial<Record<AccessAction, string>>;
  /** Izin yang boleh dimiliki peran bercakupan satu gudang. Aksi lain belum membatasi datanya per gudang. */
  own: AccessAction[];
};

export const MENU_ACCESS: MenuAccess[] = [
  { key: "stok", label: "Stok & Batch", actions: { lihat: "Lihat", tambah: "Catat mutasi", ubah: "Edit & hapus" }, own: ["lihat", "tambah"] },
  { key: "mutasi", label: "Log Mutasi", actions: { lihat: "Lihat", ubah: "Edit & hapus" }, own: ["lihat"] },
  { key: "opname", label: "Stock Opname", actions: { lihat: "Lihat", tambah: "Input opname", verifikasi: "Verifikasi", ubah: "Edit & hapus" }, own: ["lihat", "tambah"] },
  { key: "stok-po", label: "Stok PO Pupuk", actions: { lihat: "Lihat", tambah: "Catat keluar", ubah: "Edit & hapus" }, own: [] },
  { key: "produk-po", label: "Tambah Produk PO", actions: { lihat: "Lihat", tambah: "Tambah produk", ubah: "Edit & hapus" }, own: [] },
  { key: "setoran", label: "Setoran Bagi Hasil", actions: { lihat: "Lihat", tambah: "Kirim bukti & tandai lunas", verifikasi: "Verifikasi & buat termin", ubah: "Edit & hapus" }, own: ["lihat", "tambah"] },
  { key: "target", label: "Target & Penalti", actions: { lihat: "Lihat", tambah: "Tetapkan target", verifikasi: "Tutup bulan", ubah: "Hapus target & ubah penalti" }, own: ["lihat"] },
  { key: "peringkat", label: "Peringkat Gudang", actions: { lihat: "Lihat", tambah: "Catatan & usulan", verifikasi: "Putuskan usulan", ubah: "Edit & hapus" }, own: [] },
  { key: "pengaturan", label: "Pengaturan", actions: { lihat: "Lihat", ubah: "Ubah pengaturan" }, own: [] },
];

export const ACTION_ORDER: AccessAction[] = ["lihat", "tambah", "verifikasi", "ubah"];

export function menuPermissions(menu: MenuAccess, ownWarehouse: boolean): Permission[] {
  return ACTION_ORDER.filter((a) => menu.actions[a] && (!ownWarehouse || menu.own.includes(a))).map((a) => `${menu.key}.${a}` as Permission);
}

export const allPermissions = (ownWarehouse = false) => MENU_ACCESS.flatMap((m) => menuPermissions(m, ownWarehouse));

/** Buang izin yang tidak dikenal atau di luar cakupan, dan pastikan "lihat" ikut bila ada izin lain di menu itu. */
export function normalizePermissions(input: Iterable<string>, ownWarehouse: boolean): Permission[] {
  const picked = new Set(input);
  return MENU_ACCESS.flatMap((m) => {
    const chosen = menuPermissions(m, ownWarehouse).filter((p) => picked.has(p));
    const view = `${m.key}.lihat` as Permission;
    return chosen.length && !chosen.includes(view) ? [view, ...chosen] : chosen;
  });
}

type Grant = { isAdmin: boolean; permissions: readonly string[] };
export const can = (user: Grant, permission: Permission) => user.isAdmin || user.permissions.includes(permission);
