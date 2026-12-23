import { tanggal } from "./format";

/** Pilihan nama produk PO. Tambah merek baru di sini. */
export const PO_PRODUCT_NAMES = ["Agrosawit", "Megabrilian 10kg"] as const;

/** Kantor tempat produk PO diambil. */
export const PO_SOURCES = ["Kantor Pusat Bandung", "Kantor Cab Tebet", "Kantor Cab Riau", "Kantor Cab Medan", "Kantor Cab Kalteng"] as const;

/** Merek yang sama bisa dipesan berkali-kali, jadi tanggal order dan kantor asalnya ikut ditampilkan. */
export const poLabel = (p: { name: string; orderDate: Date; source: string }) => `${p.name}, order ${tanggal(p.orderDate)}${p.source ? ` (${p.source})` : ""}`;
