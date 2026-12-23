import {
  ArrowLeftRight,
  Boxes,
  ClipboardCheck,
  LayoutDashboard,
  PackagePlus,
  Settings,
  ShieldCheck,
  Target,
  Trophy,
  Truck,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { can, type Permission } from "@/lib/access";

export type NavItem = { title: string; href: string; icon: LucideIcon; permission?: Permission; adminOnly?: boolean; keywords?: string };
export type NavGroup = { label: string; items: NavItem[] };

export const navigation: NavGroup[] = [
  {
    label: "Utama",
    items: [{ title: "Dashboard", href: "/dashboard", icon: LayoutDashboard, keywords: "beranda ringkasan kpi grafik peringatan" }],
  },
  {
    label: "Gudang",
    items: [
      { title: "Stok & Batch", href: "/dashboard/stok", icon: Boxes, permission: "stok.lihat", keywords: "karung qr label mutasi masuk keluar retur" },
      { title: "Log Mutasi", href: "/dashboard/mutasi", icon: ArrowLeftRight, permission: "mutasi.lihat", keywords: "audit riwayat csv excel" },
      { title: "Stock Opname", href: "/dashboard/opname", icon: ClipboardCheck, permission: "opname.lihat", keywords: "hitung fisik verifikasi" },
    ],
  },
  {
    label: "PO Pupuk",
    items: [
      { title: "Stok PO Pupuk", href: "/dashboard/stok-po", icon: Truck, permission: "stok-po.lihat", keywords: "keluar tujuan penerima kirim pesanan purchase order" },
      { title: "Tambah Produk PO", href: "/dashboard/produk-po", icon: PackagePlus, permission: "produk-po.lihat", keywords: "jenis pupuk baru pemasok" },
    ],
  },
  {
    label: "Keuangan",
    items: [
      { title: "Setoran Bagi Hasil", href: "/dashboard/setoran", icon: Wallet, permission: "setoran.lihat", keywords: "bukti transfer termin kas" },
      { title: "Target & Penalti", href: "/dashboard/target", icon: Target, permission: "target.lihat", keywords: "capaian denda sanggahan" },
    ],
  },
  {
    label: "Manajemen",
    items: [
      { title: "Peringkat Gudang", href: "/dashboard/peringkat", icon: Trophy, permission: "peringkat.lihat", keywords: "skor alih kelola evaluasi" },
      { title: "Pengguna", href: "/dashboard/pengguna", icon: Users, adminOnly: true, keywords: "akun user login sandi admin" },
      { title: "Hak Akses", href: "/dashboard/hak-akses", icon: ShieldCheck, adminOnly: true, keywords: "role peran izin admin auditor pengelola" },
      { title: "Pengaturan", href: "/dashboard/pengaturan", icon: Settings, permission: "pengaturan.lihat", keywords: "bobot jenjang skema" },
    ],
  },
];

export function navFor(user: { isAdmin: boolean; permissions: readonly string[] }): NavGroup[] {
  return navigation
    .map((g) => ({ ...g, items: g.items.filter((i) => user.isAdmin || (!i.adminOnly && (!i.permission || can(user, i.permission)))) }))
    .filter((g) => g.items.length > 0);
}

export const ROUTE_LABEL: Record<string, string> = {
  dashboard: "Dashboard",
  stok: "Stok & Batch",
  label: "Label",
  mutasi: "Log Mutasi",
  opname: "Stock Opname",
  setoran: "Setoran Bagi Hasil",
  target: "Target & Penalti",
  peringkat: "Peringkat Gudang",
  pengaturan: "Pengaturan",
  pengguna: "Pengguna",
  "hak-akses": "Hak Akses",
  "mutasi-baru": "Catat Mutasi",
  batch: "Batch",
  "stok-po": "Stok PO Pupuk",
  "produk-po": "Tambah Produk PO",
  catat: "Catat",
  baru: "Tambah",
  termin: "Tagihan Termin",
  "tutup-bulan": "Tutup Bulan",
  penalti: "Penalti",
  gudang: "Skema Gudang",
  jenjang: "Jenjang",
  bobot: "Bobot KPI",
  catatan: "Catatan Audit",
  usulan: "Usulan",
};
