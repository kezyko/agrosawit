import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export type ActionResult = { ok: boolean; message: string } | null;

export const fail = (message: string): ActionResult => ({ ok: false, message });
export const done = (message: string, ...paths: string[]): ActionResult => {
  for (const p of paths) revalidatePath(p);
  return { ok: true, message };
};

/** Bungkus agar galat validasi/unggah tampil sebagai pesan, bukan halaman error. */
export async function guard(fn: () => Promise<ActionResult>): Promise<ActionResult> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof z.ZodError) return fail(e.issues[0]?.message ?? "Isian tidak valid");
    if (e instanceof Error && !("digest" in e)) return fail(e.message);
    throw e;
  }
}

export const int = (label: string) => z.coerce.number({ message: `${label} wajib angka` }).int().positive(`${label} harus lebih dari 0`);
