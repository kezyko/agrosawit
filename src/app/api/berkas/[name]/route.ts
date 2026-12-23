import { readFile } from "node:fs/promises";
import path from "node:path";
import { apiUser } from "@/lib/auth";
import { UPLOAD_DIR } from "@/lib/uploads";

const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
};

// Bukti hanya bisa dibuka oleh pengguna yang boleh melihat salah satu menu asalnya.
export async function GET(_req: Request, ctx: RouteContext<"/api/berkas/[name]">) {
  const user = await apiUser("mutasi.lihat", "opname.lihat", "setoran.lihat");
  if (user instanceof Response) return user;
  const { name } = await ctx.params;
  if (!/^[\w-]+\.(jpg|png|webp|pdf)$/.test(name)) return new Response("Tidak ditemukan", { status: 404 });
  try {
    const data = await readFile(path.join(UPLOAD_DIR, name));
    return new Response(data, {
      headers: { "Content-Type": MIME[name.split(".").pop()!], "Cache-Control": "private, max-age=3600" },
    });
  } catch {
    return new Response("Tidak ditemukan", { status: 404 });
  }
}
