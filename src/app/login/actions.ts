"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession } from "@/lib/session";

export type LoginState = { error?: string; email?: string } | null;

const schema = z.object({
  email: z.email("Format email tidak valid").transform((v) => v.toLowerCase()),
  password: z.string().min(1, "Kata sandi wajib diisi"),
});

// hash tiruan agar waktu respons sama saat email tidak terdaftar
const DUMMY_HASH = "$2b$10$CwTycUXWue0Thq9StjUM0uJ8.2v8r0b3cQ6Q1hJm7m6YtqJmJ5H2W";

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const parsed = schema.safeParse({ email: form.get("email"), password: form.get("password") });
  const email = String(form.get("email") ?? "");
  if (!parsed.success) return { error: parsed.error.issues[0].message, email };

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  const valid = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) return { error: "Email atau kata sandi salah", email };
  if (!user.active) return { error: "Akun ini dinonaktifkan. Hubungi Manajemen Pusat.", email };

  await createSession(user.id);
  const next = String(form.get("next") ?? "");
  redirect(next.startsWith("/dashboard") ? next : "/dashboard");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
