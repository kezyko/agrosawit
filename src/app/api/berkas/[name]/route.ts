import { readFile } from "node:fs/promises";
import path from "node:path";
import { getCurrentUser } from "@/lib/auth";
import { UPLOAD_DIR } from "@/lib/uploads";

const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
};

// Bukti hanya bisa dibuka oleh pengguna yang login.
export async function GET(_req: Request, ctx: RouteContext<"/api/berkas/[name]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Harus login", { status: 401 });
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
