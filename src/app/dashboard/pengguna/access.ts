import type { Role } from "@/generated/prisma/enums";
import { ROLE_LABEL } from "@/lib/auth";

export const ROLES: Role[] = ["SUPER_ADMIN", "AUDITOR", "PENGELOLA"];
export const ROLE_OPTIONS = ROLES.map((value) => ({ value, label: ROLE_LABEL[value] }));

/**
 * Ringkasan hak akses untuk ditampilkan. Penegakannya ada di requireRole dan
 * canAccessWarehouse pada tiap halaman/aksi; ubah keduanya bersamaan.
 * "own" = hanya gudang yang dikelola.
 */
export const ACCESS: { label: string; access: Record<Role, "yes" | "own" | "no"> }[] = [
  { label: "Lihat dashboard, stok, mutasi, opname, setoran, dan target", access: { SUPER_ADMIN: "yes", AUDITOR: "yes", PENGELOLA: "own" } },
  { label: "Catat mutasi, opname, penjualan lunas, dan bukti setoran", access: { SUPER_ADMIN: "yes", AUDITOR: "yes", PENGELOLA: "own" } },
  { label: "Verifikasi opname dan setoran, buat tagihan termin, tutup bulan", access: { SUPER_ADMIN: "yes", AUDITOR: "yes", PENGELOLA: "no" } },
  { label: "Lihat Stok PO dan catat PO keluar", access: { SUPER_ADMIN: "yes", AUDITOR: "yes", PENGELOLA: "no" } },
  { label: "Lihat peringkat, tulis catatan audit, ajukan usulan", access: { SUPER_ADMIN: "yes", AUDITOR: "yes", PENGELOLA: "no" } },
  { label: "Kelola produk PO", access: { SUPER_ADMIN: "yes", AUDITOR: "no", PENGELOLA: "no" } },
  { label: "Tetapkan target, batalkan penalti, putuskan usulan", access: { SUPER_ADMIN: "yes", AUDITOR: "no", PENGELOLA: "no" } },
  { label: "Edit dan hapus data yang sudah tercatat", access: { SUPER_ADMIN: "yes", AUDITOR: "no", PENGELOLA: "no" } },
  { label: "Pengaturan, pengguna, dan hak akses", access: { SUPER_ADMIN: "yes", AUDITOR: "no", PENGELOLA: "no" } },
];
