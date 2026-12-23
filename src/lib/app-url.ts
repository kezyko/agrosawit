import "server-only";
import { networkInterfaces } from "node:os";
import { headers } from "next/headers";

const LOOPBACK = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/;

function lanAddress() {
  for (const list of Object.values(networkInterfaces())) {
    const ip = list?.find((a) => a.family === "IPv4" && !a.internal);
    if (ip) return ip.address;
  }
  return null;
}

/**
 * Alamat aplikasi untuk tautan yang dibuka dari perangkat lain (QR label).
 * Urutan: APP_URL, alamat yang sedang dibuka, lalu IP jaringan komputer ini
 * bila halaman dibuka lewat localhost (HP tidak bisa membuka localhost).
 */
export async function appUrl() {
  const fixed = process.env.APP_URL?.replace(/\/+$/, "");
  if (fixed) return { url: fixed, reachable: true };
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  const [name, port] = host.split(/:(?=\d+$)/);
  if (!LOOPBACK.test(name)) return { url: `${proto}://${host}`, reachable: true };
  const lan = lanAddress();
  return lan ? { url: `${proto}://${lan}${port ? `:${port}` : ""}`, reachable: true } : { url: `${proto}://${host}`, reachable: false };
}

/** Tautan halaman batch yang dipakai di QR label. */
export const batchPath = (code: string) => `/dashboard/stok/batch/${encodeURIComponent(code)}`;
