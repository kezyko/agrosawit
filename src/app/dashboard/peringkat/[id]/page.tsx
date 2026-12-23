import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FileSignature, Gavel, MapPin, NotebookPen, Trophy, Wallet } from "lucide-react";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/auth";
import { warehouseEvaluation } from "@/lib/data";
import { bulan, num, rupiah, tanggal, tanggalJam } from "@/lib/format";
import { decideDecision } from "../../actions";
import { buttonVariants } from "@/components/admin/ui/button";
import { ActionForm, Submit } from "@/components/dashboard/ActionForm";
import { AchievementChart, KpiRadar } from "@/components/dashboard/Charts";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { RowActions } from "@/components/dashboard/RowActions";
import { deleteAuditNote, deleteDecision, updateAuditNote, updateDecision } from "@/app/dashboard/manage-actions";
import { ScoreRing } from "@/components/dashboard/ScoreRing";
import { Card, Empty, Kpi, PageHeader, StatusBadge, Table } from "@/components/dashboard/ui";
import { Flash } from "@/components/dashboard/Flash";

const DECISION = { PERTAHANKAN: "Pertahankan pengelola", GANTI_PENGELOLA: "Ganti pengelola", RELOKASI_STOK: "Relokasi stok" } as const;
const KPI_LABEL = { target: "Target", turnover: "Perputaran", opname: "Opname", setoran: "Setoran", kerusakan: "Kerusakan", pasar: "Pasar" } as const;

async function EvaluationPage({ params, searchParams }: PageProps<"/dashboard/peringkat/[id]">) {
  const user = await requirePermission("peringkat.lihat");
  const { id } = await params;
  const sp = await searchParams;
  const ev = await warehouseEvaluation(Number(id) || 0);
  if (!ev || !ev.rank) notFound();
  const { warehouse: w, rank } = ev;
  const activePenalties = ev.penalties.filter((p) => p.status === "AKTIF");
  const penaltyTotal = activePenalties.reduce((s, p) => s + p.totalAmount, 0);
  const pending = ev.decisions.find((d) => d.status === "DIAJUKAN");
  const gap = w.marketDemandBags - w.capacityBags;
  const radar = (Object.keys(KPI_LABEL) as (keyof typeof KPI_LABEL)[]).map((k) => ({ kpi: KPI_LABEL[k], gudang: Math.round(rank.scores[k]), rata: Math.round(ev.networkAvg[k]) }));
  const weakest = [...radar].sort((a, b) => a.gudang - a.rata - (b.gudang - b.rata))[0];

  return (
    <>
      <PageHeader
        title={`Evaluasi ${w.name}`}
        description={`${w.region} · ${w.address} · Pengelola: ${ev.manager?.name ?? "belum ada"}`}
        back={{ href: "/dashboard/peringkat", label: "Kembali ke peringkat" }}
        actions={
          can(user, "peringkat.tambah") ? <>
            <Link href={`/dashboard/peringkat/${w.id}/catatan`} className={buttonVariants({ variant: "outline" })}>
              <NotebookPen className="h-4 w-4" aria-hidden /> Tambah catatan
            </Link>
            {!pending ? (
              <Link href={`/dashboard/peringkat/${w.id}/usulan`} className={buttonVariants()}>
                <FileSignature className="h-4 w-4" aria-hidden /> Ajukan usulan
              </Link>
            ) : null}
          </> : null
        }
      />
      <Flash sp={sp} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Card>
          <div className="flex flex-col items-center gap-5 py-2 text-center sm:flex-row sm:text-left">
            <ScoreRing score={rank.score} status={rank.status} size={132} label="skor komposit" />
            <div>
              <StatusBadge status={rank.status} />
              <p className="mt-3 text-3xl font-bold tabular-nums">#{ev.position}<span className="text-base font-medium text-muted-foreground"> dari {ev.total} gudang</span></p>
              <p className="mt-2 text-sm text-muted-foreground">
                Selisih terbesar dari rata-rata jaringan: <span className="font-semibold text-foreground">{weakest.kpi}</span> ({weakest.gudang} vs {weakest.rata}).
              </p>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <Kpi icon={<Gavel className="h-4 w-4" />} label="Penalti 6 bulan" value={`${activePenalties.length} kali`} sub={rupiah(penaltyTotal)} tone={activePenalties.length >= 3 ? "bad" : activePenalties.length ? "warn" : "good"} />
            <Kpi icon={<Wallet className="h-4 w-4" />} label="Setoran tepat waktu" value={`${Math.round(rank.input.onTimeSettlement)}%`} tone={rank.input.onTimeSettlement >= 90 ? "good" : "warn"} />
            <Kpi icon={<Trophy className="h-4 w-4" />} label="Capaian rata-rata" value={`${Math.round(rank.input.achievement)}%`} tone={rank.input.achievement >= 90 ? "good" : "warn"} sub="3 bulan ditutup" />
            <Kpi icon={<MapPin className="h-4 w-4" />} label="Potensi pasar" value={`${num(w.marketDemandBags)}`} sub={gap > 0 ? `${num(gap)} karung di atas kapasitas` : `${num(-gap)} di bawah kapasitas`} />
          </div>
        </Card>
        <Card title="Profil KPI" description="Skor gudang ini dibanding rata-rata seluruh jaringan (0–100).">
          <KpiRadar data={radar} />
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card title="Capaian target 6 bulan terakhir">
          <AchievementChart data={ev.history.filter((h) => h.pct !== null).map((h) => ({ label: bulan(h.month).split(" ")[0].slice(0, 3), pct: h.pct ?? 0 }))} />
        </Card>
        <Card title="Riwayat penalti">
          {ev.penalties.length === 0 ? (
            <Empty>Tidak ada penalti dalam 6 bulan terakhir.</Empty>
          ) : (
            <Table caption="Riwayat penalti" head={["Bulan", "Capaian", "Jenjang", "Total", "Status"]}>
              {ev.penalties.map((p) => (
                <tr key={p.id}>
                  <td className="whitespace-nowrap">{can(user, "target.lihat") ? <Link href={`/dashboard/target/penalti/${p.id}`} className="text-primary hover:underline">{bulan(p.month)}</Link> : bulan(p.month)}</td>
                  <td className="tabular-nums">{p.achievementPct}%</td>
                  <td className="whitespace-nowrap">{p.tierLabel}</td>
                  <td className="whitespace-nowrap tabular-nums">{rupiah(p.totalAmount)}</td>
                  <td><StatusBadge status={p.status} /></td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card title="Keputusan alih kelola" description="Usulan alih kelola gudang dan keputusannya.">
          {pending ? (
            <div className="mb-5 rounded-xl border border-info/30 bg-info/5 p-4">
              <p className="text-sm font-semibold">Usulan menunggu: {DECISION[pending.decision]}</p>
              <p className="mt-1 text-sm">{pending.reason}</p>
              <p className="mt-1 text-xs text-muted-foreground">Diajukan {pending.requestedBy.name} · {tanggal(pending.createdAt)}</p>
              {can(user, "peringkat.verifikasi") ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <ActionForm action={decideDecision} redirectTo={`/dashboard/peringkat/${w.id}`} confirm={{ title: "Setujui usulan ini?", tone: "success", confirmLabel: "Ya, setujui", message: `${DECISION[pending.decision]} untuk ${w.name}. Keputusan dicatat permanen.` }}>
                    <input type="hidden" name="id" value={pending.id} />
                    <Submit name="decision" value="setuju" size="sm">Setujui</Submit>
                  </ActionForm>
                  <ActionForm action={decideDecision} redirectTo={`/dashboard/peringkat/${w.id}`} confirm={{ title: "Tolak usulan ini?", tone: "danger", confirmLabel: "Ya, tolak", message: `${DECISION[pending.decision]} untuk ${w.name}. Keputusan dicatat permanen.` }}>
                    <input type="hidden" name="id" value={pending.id} />
                    <Submit name="decision" value="tolak" variant="danger" size="sm">Tolak</Submit>
                  </ActionForm>
                </div>
              ) : null}
              {can(user, "peringkat.ubah") ? (
                <div className="mt-3 border-t border-info/20 pt-3">
                  <RowActions
                    id={pending.id}
                    name="usulan"
                    edit={{
                      action: updateDecision,
                      fields: [
                        { name: "decision", label: "Keputusan", type: "select", value: pending.decision, options: Object.entries(DECISION).map(([value, label]) => ({ value, label })) },
                        { name: "reason", label: "Alasan", type: "textarea", value: pending.reason, required: true, minLength: 15, maxLength: 2000 },
                      ],
                    }}
                    remove={{ action: deleteDecision, warning: "Usulan yang belum diputuskan ini dihapus." }}
                  />
                </div>
              ) : null}
            </div>
          ) : null}
          <ol className="relative space-y-4 border-l-2 border-border pl-5">
            {ev.decisions.filter((d) => d.status !== "DIAJUKAN").map((d) => (
              <li key={d.id}>
                <span className="absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full border-2 border-card bg-primary" aria-hidden />
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={d.status} />
                  <span className="font-semibold">{DECISION[d.decision]}</span>
                </div>
                <p className="mt-1 text-sm">{d.reason}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{d.approvedBy?.name} · {d.decidedAt ? tanggal(d.decidedAt) : ""}</p>
              </li>
            ))}
          </ol>
          {ev.decisions.every((d) => d.status === "DIAJUKAN") && !pending ? <Empty>Belum ada keputusan untuk gudang ini.</Empty> : null}
        </Card>

        <Card title="Catatan audit lapangan" actions={can(user, "peringkat.tambah") ? <Link href={`/dashboard/peringkat/${w.id}/catatan`} className={buttonVariants({ variant: "outline", size: "sm" })}>Tambah</Link> : null}>
          {ev.notes.length === 0 ? (
            <Empty>Belum ada catatan audit.</Empty>
          ) : (
            <ul className="space-y-4">
              {ev.notes.map((n) => (
                <li key={n.id} className="border-l-2 border-gold pl-4">
                  <p className="text-sm">{n.note}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{n.author.name} · {tanggalJam(n.createdAt)}</p>
                  {can(user, "peringkat.ubah") ? (
                    <div className="mt-2 flex">
                      <RowActions
                        id={n.id}
                        name="catatan audit"
                        edit={{ action: updateAuditNote, fields: [{ name: "note", label: "Catatan", type: "textarea", value: n.note, required: true, minLength: 10, maxLength: 2000 }] }}
                        remove={{ action: deleteAuditNote, warning: "Catatan audit ini dihapus dari evaluasi gudang." }}
                      />
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/peringkat/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EvaluationPage {...props} />
    </Suspense>
  );
}
