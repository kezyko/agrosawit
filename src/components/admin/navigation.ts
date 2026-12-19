import {
  ArrowLeftRight,
  Boxes,
  ClipboardCheck,
  LayoutDashboard,
  Settings,
  Target,
  Trophy,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type Role = "SUPER_ADMIN" | "AUDITOR" | "PENGELOLA";
export type NavItem = { title: string; href: string; icon: LucideIcon; roles?: Role[]; keywords?: string };
export type NavGroup = { label: string; items: NavItem[] };

export const navigation: NavGroup[] = [
  {
    label: "Utama",
    items: [{ title: "Dashboard", href: "/dashboard", icon: LayoutDashboard, keywords: "beranda ringkasan kpi grafik peringatan" }],
  },
  {
    label: "Gudang",
    items: [
      { title: "Stok & Batch", href: "/dashboard/stok", icon: Boxes, keywords: "karung qr label mutasi masuk keluar retur" },
      { title: "Log Mutasi", href: "/dashboard/mutasi", icon: ArrowLeftRight, keywords: "audit riwayat csv excel" },
      { title: "Stock Opname", href: "/dashboard/opname", icon: ClipboardCheck, keywords: "hitung fisik verifikasi" },
    ],
  },
  {
    label: "Keuangan",
    items: [
      { title: "Setoran Bagi Hasil", href: "/dashboard/setoran", icon: Wallet, keywords: "bukti transfer termin kas" },
      { title: "Target & Penalti", href: "/dashboard/target", icon: Target, keywords: "capaian denda sanggahan" },
    ],
  },
  {
    label: "Manajemen",
    items: [
      { title: "Peringkat Gudang", href: "/dashboard/peringkat", icon: Trophy, roles: ["SUPER_ADMIN", "AUDITOR"], keywords: "skor alih kelola evaluasi" },
      { title: "Pengaturan", href: "/dashboard/pengaturan", icon: Settings, roles: ["SUPER_ADMIN"], keywords: "bobot jenjang skema" },
    ],
  },
];

export function navFor(role: Role): NavGroup[] {
  return navigation
    .map((g) => ({ ...g, items: g.items.filter((i) => !i.roles || i.roles.includes(role)) }))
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
  "mutasi-baru": "Catat Mutasi",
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
