// Hapus semua akun lalu buat satu Super Admin.
// Jalankan: ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run db:reset-akun

import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../src/generated/prisma/client";
import { removeUser } from "../src/lib/users";

const db = new PrismaClient({ adapter: new PrismaMariaDb(process.env.DATABASE_URL!) });

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!email?.includes("@") || password.length < 8) throw new Error("Isi ADMIN_EMAIL dan ADMIN_PASSWORD (minimal 8 karakter)");

  const passwordHash = await bcrypt.hash(password, 10);
  const removed = await db.$transaction(async (tx) => {
    const old = await tx.user.findMany({ where: { deletedAt: null }, select: { id: true } });
    for (const u of old) await removeUser(tx, u.id);
    const role = await tx.accessRole.findFirstOrThrow({ where: { isAdmin: true } });
    await tx.user.create({ data: { name: process.env.ADMIN_NAME ?? "Super Admin", email, passwordHash, roleId: role.id } });
    return old.length;
  }, { timeout: 30000 });
  console.log(`${removed} akun dihapus, Super Admin ${email} dibuat.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
