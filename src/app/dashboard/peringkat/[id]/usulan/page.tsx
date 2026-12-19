import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { requestDecision } from "../../../actions";
import { buttonVariants } from "@/components/admin/ui/button";
import { ActionForm, Submit } from "@/components/dashboard/ActionForm";
import { PageSkeleton } from "@/components/dashboard/PageSkeleton";
import { FormLayout, Hint, PageHeader, inputCls, labelCls } from "@/components/dashboard/ui";

const DECISION = {
  PERTAHANKAN: ["Pertahankan pengelola", "Kinerja masih bisa diperbaiki dengan pembinaan."],
  GANTI_PENGELOLA: ["Ganti pengelola", "Alih kelola ke pengelola baru."],
  RELOKASI_STOK: ["Relokasi stok", "Pindahkan stok ke gudang lain yang lebih laku."],
} as const;

async function ProposalPage({ params }: PageProps<"/dashboard/peringkat/[id]/usulan">) {
  await requireRole("SUPER_ADMIN", "AUDITOR");
  const { id } = await params;
  const w = await db.warehouse.findUnique({ where: { id: Number(id) || 0 } });
  if (!w) notFound();
  const back = `/dashboard/peringkat/${w.id}`;
  const pending = await db.takeoverDecision.findFirst({ where: { warehouseId: w.id, status: "DIAJUKAN" } });

  return (
    <>
      <PageHeader title={`Usulan alih kelola ${w.name}`} description="Usulan diputuskan Manajemen Pusat. Hanya satu usulan yang boleh menunggu dalam satu waktu." back={{ href: back, label: "Kembali ke evaluasi" }} />
      <FormLayout aside={<Hint title="Alasan">Sertakan data pendukung: skor, penalti berturut-turut, atau temuan audit. Minimal 15 karakter.</Hint>}>
        {pending ? (
          <div className="space-y-4">
            <p className="rounded-xl border border-info/30 bg-info/5 p-4 text-sm">
              Masih ada usulan <strong>{DECISION[pending.decision][0]}</strong> yang menunggu keputusan Manajemen Pusat. Usulan baru bisa dibuat setelah usulan itu diputuskan.
            </p>
            <Link href={back} className={buttonVariants({ variant: "outline" })}>Lihat usulan di halaman evaluasi</Link>
          </div>
        ) : (
        <ActionForm action={requestDecision} redirectTo={back} className="space-y-5">
          <input type="hidden" name="warehouseId" value={w.id} />
          <fieldset>
            <legend className={labelCls}>Usulan</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {(Object.keys(DECISION) as (keyof typeof DECISION)[]).map((k) => (
                <label key={k} className="flex cursor-pointer gap-3 rounded-xl border border-input bg-card p-4 transition-colors has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                  <input type="radio" name="decision" value={k} required className="mt-1 accent-primary" />
                  <span>
                    <span className="block text-sm font-semibold">{DECISION[k][0]}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{DECISION[k][1]}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="reason" className={labelCls}>Alasan</label>
            <textarea id="reason" name="reason" rows={5} required minLength={15} className={`${inputCls} h-auto py-2`} />
          </div>
          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            <Submit>Ajukan usulan</Submit>
            <Link href={back} className={buttonVariants({ variant: "ghost" })}>Batal</Link>
          </div>
        </ActionForm>
        )}
      </FormLayout>
    </>
  );
}

export default function Page(props: PageProps<"/dashboard/peringkat/[id]/usulan">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProposalPage {...props} />
    </Suspense>
  );
}
