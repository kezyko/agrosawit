// Primitif halaman dashboard di atas komponen template DropX Admin.
import { Children, cloneElement, isValidElement, type ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, CheckCircle2, CircleAlert, Clock, Inbox, OctagonAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { Breadcrumb } from "@/components/admin/breadcrumb";
import { Card as BaseCard, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/admin/ui/card";
import { Badge } from "@/components/admin/ui/badge";
import { GradientCard } from "@/components/admin/ui/gradient-card";
import { fieldClass } from "@/components/admin/ui/input";

export function PageHeader({ title, description, actions, back }: { title: string; description?: string; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-6 space-y-3 animate-fade-in">
      <Breadcrumb />
      {back ? (
        <Link href={back.href} className="inline-flex h-8 items-center gap-1.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" aria-hidden /> {back.label}
        </Link>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          {description ? <p className="mt-0.5 max-w-3xl text-sm text-muted-foreground">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}

export function Card({ title, description, children, className = "", actions }: { title?: string; description?: string; children: ReactNode; className?: string; actions?: ReactNode }) {
  return (
    <BaseCard className={className}>
      {title ? (
        <CardHeader className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle>{title}</CardTitle>
            {description ? <CardDescription>{description}</CardDescription> : null}
          </div>
          {actions}
        </CardHeader>
      ) : null}
      <CardContent className={title ? undefined : "pt-5"}>{children}</CardContent>
    </BaseCard>
  );
}

// Nada kartu dipetakan ke varian gradasi yang sama dengan kartu di Dashboard
const TONE_VARIANT = { neutral: "olive", good: "primary", warn: "gold", bad: "danger", info: "info" } as const;

/** Kartu statistik: gradasi yang sama dengan kartu Dashboard agar seragam di semua menu. */
export function Kpi({ label, value, sub, tone = "neutral", icon }: { label: string; value: string; sub?: ReactNode; tone?: keyof typeof TONE_VARIANT; icon?: ReactNode }) {
  return <GradientCard title={label} value={value} sub={sub} icon={icon} variant={TONE_VARIANT[tone]} />;
}

type Variant = "success" | "warning" | "destructive" | "info" | "secondary";

const STATUS: Record<string, { label: string; variant: Variant; Icon: typeof Clock }> = {
  HIJAU: { label: "Unggul", variant: "success", Icon: CheckCircle2 },
  KUNING: { label: "Perlu pembinaan", variant: "warning", Icon: AlertTriangle },
  MERAH: { label: "Kritis", variant: "destructive", Icon: OctagonAlert },
  LUNAS: { label: "Lunas", variant: "success", Icon: CheckCircle2 },
  MENUNGGU_VERIFIKASI: { label: "Menunggu verifikasi", variant: "info", Icon: Clock },
  BELUM_JATUH_TEMPO: { label: "Belum jatuh tempo", variant: "secondary", Icon: Clock },
  TERLAMBAT: { label: "Terlambat", variant: "destructive", Icon: CircleAlert },
  BAIK: { label: "Baik", variant: "success", Icon: CheckCircle2 },
  RUSAK: { label: "Rusak/basah", variant: "destructive", Icon: OctagonAlert },
  KURANG_BERAT: { label: "Kurang berat", variant: "warning", Icon: AlertTriangle },
  AKTIF: { label: "Aktif", variant: "destructive", Icon: CircleAlert },
  DIBATALKAN: { label: "Dibatalkan", variant: "secondary", Icon: CheckCircle2 },
  DIAJUKAN: { label: "Menunggu persetujuan", variant: "info", Icon: Clock },
  DISETUJUI: { label: "Disetujui", variant: "success", Icon: CheckCircle2 },
  DITOLAK: { label: "Ditolak", variant: "secondary", Icon: CircleAlert },
};

export type StatusKey =
  | "HIJAU" | "KUNING" | "MERAH" | "LUNAS" | "MENUNGGU_VERIFIKASI" | "BELUM_JATUH_TEMPO" | "TERLAMBAT"
  | "BAIK" | "RUSAK" | "KURANG_BERAT" | "AKTIF" | "DIBATALKAN" | "DIAJUKAN" | "DISETUJUI" | "DITOLAK";

export function StatusBadge({ status, label }: { status: StatusKey; label?: string }) {
  const s = STATUS[status];
  return (
    <Badge variant={s.variant}>
      <s.Icon className="h-3.5 w-3.5" aria-hidden />
      {label ?? s.label}
    </Badge>
  );
}

export function Progress({ value, tone }: { value: number; tone?: "good" | "warn" | "bad" }) {
  const t = tone ?? (value >= 100 ? "good" : value >= 90 ? "warn" : "bad");
  const color = { good: "bg-success", warn: "bg-warning", bad: "bg-destructive" }[t];
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn("h-full rounded-full", color)} style={{ width: `${Math.min(100, Math.max(2, value))}%` }} />
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 px-6 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <Inbox className="h-6 w-6" aria-hidden />
      </div>
      <p className="mt-3 max-w-sm text-sm text-muted-foreground">{children}</p>
    </div>
  );
}

/** Beri tiap <td> atribut data-label dari judul kolom, untuk tampilan kartu di HP. */
function labelCells(rows: ReactNode, head: ReactNode[]): ReactNode {
  return Children.map(rows, (row) => {
    if (!isValidElement<{ children?: ReactNode }>(row) || row.type !== "tr") return row;
    let i = 0;
    const cells = Children.map(row.props.children, (cell) => {
      if (!isValidElement<{ "data-label"?: string }>(cell) || cell.type !== "td") return cell;
      const h = head[i++];
      return cloneElement(cell, { "data-label": typeof h === "string" ? h : "" });
    });
    return cloneElement(row, {}, cells);
  });
}

/**
 * Tabel data template. Di layar lebar berupa tabel biasa; di HP tiap baris
 * menjadi kartu berisi pasangan label–nilai (lihat .data-table di globals.css).
 */
export function Table({ head, children, caption }: { head: ReactNode[]; children: ReactNode; caption?: string }) {
  return (
    <div className="relative sm:-mx-5 sm:overflow-x-auto sm:px-5">
      <table className="data-table w-full border-collapse text-sm sm:min-w-[640px]">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground">
            {head.map((h, i) => (
              <th key={i} scope="col" className="px-3 py-2.5 first:pl-0 last:pr-0">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_td]:px-3 [&_td]:py-3 [&_td:first-child]:pl-0 [&_td:last-child]:pr-0 [&_tr]:border-b [&_tr]:border-border [&_tr:hover]:bg-muted/40">
          {labelCells(children, head)}
        </tbody>
      </table>
    </div>
  );
}

export const inputCls = cn(fieldClass, "h-10 px-3");
export const labelCls = "mb-1.5 block text-sm font-medium leading-none";

/** Kerangka halaman formulir: form di kiri, panduan singkat di kanan. */
export function FormLayout({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <BaseCard className="p-5 sm:p-6">{children}</BaseCard>
      {aside ? <aside className="space-y-4 text-sm">{aside}</aside> : null}
    </div>
  );
}

/** Kotak panduan di samping formulir. */
export function Hint({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-muted/40 p-4">
      <p className="font-semibold">{title}</p>
      <div className="mt-1.5 space-y-1.5 text-muted-foreground">{children}</div>
    </div>
  );
}

/** Pasangan label–nilai untuk halaman detail. */
export function DetailList({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k} className="border-b border-border pb-2">
          <dt className="text-xs text-muted-foreground">{k}</dt>
          <dd className="mt-0.5 font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
