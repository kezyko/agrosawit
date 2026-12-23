const rupiahFmt = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});
const numFmt = new Intl.NumberFormat("id-ID");
const dateFmt = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});
const monthFmt = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" });

export const rupiah = (n: number) => rupiahFmt.format(n);
export const num = (n: number) => numFmt.format(n);
/** Angka desimal gaya Indonesia: 98,5 */
export const desimal = (n: number, digits = 1) =>
  n.toLocaleString("id-ID", { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const ton = (n: number) => `${numFmt.format(Math.round(n * 10) / 10)} t`;
export const tanggal = (d: Date) => dateFmt.format(d);
/** YYYY-MM-DD waktu lokal, untuk input type=date. */
export const isoDate = (d: Date) => d.toLocaleDateString("en-CA");
export const tanggalJam = (d: Date) => dateTimeFmt.format(d);
export const bulan = (key: string) => {
  const [y, m] = key.split("-").map(Number);
  return monthFmt.format(new Date(y, m - 1, 1));
};

/** Rupiah ringkas untuk kartu KPI: 12,4 jt / 1,2 M */
export function rupiahRingkas(n: number) {
  const abs = Math.abs(n);
  if (abs >= 1e9) return `Rp ${numFmt.format(Math.round(n / 1e8) / 10)} M`;
  if (abs >= 1e6) return `Rp ${numFmt.format(Math.round(n / 1e5) / 10)} jt`;
  return rupiah(n);
}

/** Umur dalam hari sejak tanggal tertentu. */
export const umurHari = (d: Date) => Math.floor((Date.now() - d.getTime()) / 864e5);
