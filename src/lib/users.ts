import type { Prisma } from "@/generated/prisma/client";

/**
 * Hapus akun. Akun tanpa riwayat dihapus dari database. Akun yang pernah
 * mencatat transaksi disisakan namanya saja untuk riwayat: tidak bisa login,
 * tidak tampil di menu Pengguna, dan emailnya bisa dipakai lagi.
 */
export async function removeUser(tx: Prisma.TransactionClient, userId: number) {
  const { _count } = await tx.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      _count: {
        select: {
          movements: true, opnames: true, opnamesVerified: true, settlementsPaid: true, settlementsCheck: true,
          penaltyOverrides: true, auditNotes: true, decisionsAsked: true, decisionsSigned: true, poEntries: true,
        },
      },
    },
  });
  if (Object.values(_count).every((n) => n === 0)) {
    await tx.user.delete({ where: { id: userId } });
    return;
  }
  await tx.user.update({
    where: { id: userId },
    data: { active: false, deletedAt: new Date(), email: `dihapus-${userId}`, passwordHash: "", warehouseId: null },
  });
}
