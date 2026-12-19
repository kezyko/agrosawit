import { getCurrentUser } from "@/lib/auth";
import { pagedSettlements } from "@/lib/lists";
import { settlementFilterFrom } from "@/lib/filters";
import { csvResponse, toCsv } from "@/lib/csv";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Harus login", { status: 401 });
  // filter sama persis dengan tab Kewajiban setor
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const { rows } = await pagedSettlements(settlementFilterFrom(user, sp), { skip: 0, take: 20000 });
  const d = (x: Date | null) => (x ? x.toISOString().slice(0, 10) : "");
  const body = toCsv([
    ["Gudang", "Referensi", "Periode mulai", "Periode akhir", "Jatuh tempo", "Omzet", "Porsi pusat", "Penalti", "Total setor", "Status", "Dibayar", "Diverifikasi"],
    ...rows.map((s) => [
      s.warehouse.name, s.sale?.invoiceNo ?? "Termin", d(s.periodStart), d(s.periodEnd), d(s.dueDate),
      s.grossRevenue, s.centralShare, s.penaltyAmount, s.amountDue, s.status, d(s.paidAt), d(s.verifiedAt),
    ]),
  ]);
  return csvResponse(`setoran-bagi-hasil-${new Date().toISOString().slice(0, 10)}.csv`, body);
}
