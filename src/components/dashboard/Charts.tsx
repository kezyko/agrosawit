"use client";

import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

// Warna dari token --chart-* agar ikut tema terang/gelap (pola lib/chart-theme template)
const C = {
  green: "var(--chart-1)",
  gold: "var(--chart-2)",
  grid: "var(--border)",
  gap: "var(--chart-gap)",
};
const AXIS = { fontSize: 11, fill: "var(--muted-foreground)" };
const CURSOR = { fill: "var(--muted)", fillOpacity: 0.6 };

const num = new Intl.NumberFormat("id-ID");
const rp = (n: number) => `Rp ${num.format(Math.round(n))}`;
const rpShort = (n: number) => (n >= 1e9 ? `${num.format(Math.round(n / 1e8) / 10)} M` : n >= 1e6 ? `${num.format(Math.round(n / 1e6))} jt` : num.format(n));
const day = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short" });

type Row = { key: string; label: string; fmt: (n: number) => string; color?: string };

function Tip({ active, payload, label, rows }: { active?: boolean; payload?: { payload: Record<string, number> }[]; label?: string; rows: Row[] }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-dropdown">
      <p className="mb-1 font-semibold text-foreground">{label ? day(label) : ""}</p>
      {rows.map((r) => (
        <p key={r.key} className="flex items-center gap-2">
          {r.color ? <span className="h-2.5 w-2.5 rounded-sm" style={{ background: r.color }} aria-hidden /> : null}
          <span className="text-muted-foreground">{r.label}</span>
          <span className="ml-auto pl-4 font-semibold tabular-nums text-foreground">{r.fmt(p[r.key] ?? 0)}</span>
        </p>
      ))}
    </div>
  );
}

/** Karung terjual per hari, 30 hari terakhir. Satu seri, tanpa legenda. */
export function DailySalesChart({ data }: { data: { date: string; bags: number; revenue: number }[] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 4, left: -8, bottom: 0 }} barCategoryGap={2}>
          <CartesianGrid vertical={false} stroke={C.grid} strokeDasharray="3 3" />
          <XAxis dataKey="date" tickFormatter={day} tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(n) => num.format(n)} width={52} />
          <Tooltip
            cursor={CURSOR}
            content={(props) => (
              <Tip {...(props as object)} rows={[{ key: "bags", label: "Karung", fmt: num.format }, { key: "revenue", label: "Omzet", fmt: rp }]} />
            )}
          />
          <Bar dataKey="bags" fill={C.green} radius={[4, 4, 0, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Proyeksi kas masuk 30 hari: tagihan pasti vs perkiraan dari laju omzet. */
export function CashflowChart({ data }: { data: { date: string; committed: number; estimated: number }[] }) {
  return (
    <div>
      <ul className="mb-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
        <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: C.green }} aria-hidden />Tagihan jatuh tempo</li>
        <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: C.gold }} aria-hidden />Perkiraan dari laju omzet</li>
      </ul>
      <div className="h-64 w-full">
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap={2}>
            <CartesianGrid vertical={false} stroke={C.grid} strokeDasharray="3 3" />
            <XAxis dataKey="date" tickFormatter={day} tick={AXIS} tickLine={false} axisLine={false} minTickGap={24} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={rpShort} width={56} />
            <Tooltip
              cursor={CURSOR}
              content={(props) => (
                <Tip
                  {...(props as object)}
                  rows={[
                    { key: "committed", label: "Tagihan", fmt: rp, color: C.green },
                    { key: "estimated", label: "Perkiraan", fmt: rp, color: C.gold },
                  ]}
                />
              )}
            />
            {/* celah 2px antar segmen bertumpuk lewat stroke warna kartu */}
            <Bar dataKey="committed" stackId="a" fill={C.green} stroke={C.gap} strokeWidth={2} maxBarSize={22} />
            <Bar dataKey="estimated" stackId="a" fill={C.gold} stroke={C.gap} strokeWidth={2} radius={[4, 4, 0, 0]} maxBarSize={22} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** Capaian target per bulan dengan garis acuan 100%. */
export function AchievementChart({ data }: { data: { label: string; pct: number }[] }) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 16, right: 4, left: -16, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={C.grid} strokeDasharray="3 3" />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} domain={[0, (max: number) => Math.max(110, Math.ceil(max / 10) * 10)]} tickFormatter={(n) => `${n}%`} />
          <ReferenceLine y={100} stroke="var(--foreground)" strokeDasharray="4 4" label={{ value: "Target", position: "insideTopRight", fontSize: 11, fill: "var(--muted-foreground)" }} />
          <Tooltip
            cursor={CURSOR}
            formatter={(v) => [`${v}%`, "Capaian"]}
            contentStyle={{ backgroundColor: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
            labelStyle={{ color: "var(--foreground)", fontWeight: 600 }}
            itemStyle={{ color: "var(--foreground)" }}
          />
          <Bar dataKey="pct" fill={C.green} radius={[4, 4, 0, 0]} maxBarSize={40} label={{ position: "top", fontSize: 11, fill: "var(--foreground)", formatter: (v: unknown) => `${v}%` }} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Profil KPI gudang dibanding rata-rata jaringan (skor 0–100). */
export function KpiRadar({ data }: { data: { kpi: string; gudang: number; rata: number }[] }) {
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer>
        <RadarChart data={data} outerRadius="80%">
          <PolarGrid stroke={C.grid} />
          <PolarAngleAxis dataKey="kpi" tick={{ fontSize: 11, fill: "var(--foreground)" }} />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <Radar name="Rata-rata jaringan" dataKey="rata" stroke={C.gold} fill={C.gold} fillOpacity={0.12} strokeWidth={2} strokeDasharray="4 3" />
          <Radar name="Gudang ini" dataKey="gudang" stroke={C.green} fill={C.green} fillOpacity={0.28} strokeWidth={2} dot={{ r: 3, fill: C.green }} />
          <Legend iconType="square" iconSize={10} wrapperStyle={{ fontSize: 12 }} formatter={(v) => <span style={{ color: "var(--foreground)" }}>{v}</span>} />
          <Tooltip
            formatter={(v, name) => [Math.round(Number(v)), name]}
            contentStyle={{ backgroundColor: "var(--card)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
            labelStyle={{ color: "var(--foreground)", fontWeight: 600 }}
            itemStyle={{ color: "var(--foreground)" }}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
