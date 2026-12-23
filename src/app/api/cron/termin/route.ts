import { timingSafeEqual } from "node:crypto";
import { autoTermin } from "@/lib/settlement";

/**
 * Pemicu terjadwal pembuatan tagihan termin (mis. cron server tiap 00.05).
 * Tanpa pemicu ini tagihan tetap dibuat saat ada yang membuka aplikasi.
 * Header: Authorization: Bearer <CRON_SECRET>
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  const ok = !!secret && secret.length >= 16 && given.length === secret.length && timingSafeEqual(Buffer.from(given), Buffer.from(secret));
  if (!ok) return new Response("Tidak diizinkan", { status: 401 });
  const created = await autoTermin(true);
  return Response.json({ created });
}
