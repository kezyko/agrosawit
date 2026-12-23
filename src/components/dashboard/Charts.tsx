"use client";

import {
  Area,
  AreaChart,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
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
  primary: "var(--chart-1)",
  second: "var(--chart-2)",
  track: "var(--chart-track)",
  grid: "var(--border)",
  gap: "var(--chart-gap)",
};
const AXIS = { fontSize: 12, fill: "var(--muted-foreground)" };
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
    <div className="rounded-xl bg-card px-3 py-2 text-xs shadow-dropdown">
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

/** Karung terjual per hari: area bergradasi ala kartu Balance Venus. Satu seri, tanpa legenda. */
export function DailySalesChart({ data }: { data: { date: string; bags: number; revenue: number }[] }) {
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="isi-harian" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={C.primary} stopOpacity={0.28} />
              <stop offset="100%" stopColor={C.primary} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={C.grid} />
          <XAxis dataKey="date" tickFormatter={day} tick={AXIS} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(n) => num.format(n)} width={52} />
          <Tooltip
            cursor={{ stroke: C.primary, strokeDasharray: "4 4" }}
            content={(props) => (
              <Tip {...(props as object)} rows={[{ key: "bags", label: "Karung", fmt: num.format }, { key: "revenue", label: "Omzet", fmt: rp }]} />
            )}
          />
          <Area dataKey="bags" type="monotone" stroke={C.primary} strokeWidth={3} fill="url(#isi-harian)" activeDot={{ r: 5, stroke: C.gap, strokeWidth: 2 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Proyeksi kas masuk 30 hari: tagihan pasti vs perkiraan dari laju omzet. */
export function CashflowChart({ data }: { data: { date: string; committed: number; estimated: number }[] }) {
  return (
    <div>
      <ul className="mb-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
        <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: C.primary }} aria-hidden />Tagihan jatuh tempo</li>
        <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: C.second }} aria-hidden />Perkiraan dari laju omzet</li>
      </ul>
      <div className="h-64 w-full">
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap={2}>
            <CartesianGrid vertical={false} stroke={C.grid} />
            <XAxis dataKey="date" tickFormatter={day} tick={AXIS} tickLine={false} axisLine={false} minTickGap={24} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={rpShort} width={56} />
            <Tooltip
              cursor={CURSOR}
              content={(props) => (
                <Tip
                  {...(props as object)}
                  rows={[
                    { key: "committed", label: "Tagihan", fmt: rp, color: C.primary },
                    { key: "estimated", label: "Perkiraan", fmt: rp, color: C.second },
                  ]}
                />
              )}
            />
            {/* celah 2px antar segmen bertumpuk lewat stroke warna kartu */}
            <Bar dataKey="committed" stackId="a" fill={C.primary} stroke={C.gap} strokeWidth={2} maxBarSize={22} />
            <Bar dataKey="estimated" stackId="a" fill={C.second} stroke={C.gap} strokeWidth={2} radius={[4, 4, 0, 0]} maxBarSize={22} />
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
        <BarChart data={data} margin={{ top: 16, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={C.grid} />
          <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={false} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} domain={[0, (max: number) => Math.max(110, Math.ceil(max / 10) * 10)]} tickFormatter={(n) => `${n}%`} />
          <ReferenceLine y={100} stroke="var(--foreground)" strokeDasharray="4 4" label={{ value: "Target", position: "insideTopRight", fontSize: 12, fill: "var(--muted-foreground)" }} />
          <Tooltip
            cursor={CURSOR}
            formatter={(v) => [`${v}%`, "Capaian"]}
            contentStyle={{ backgroundColor: "var(--card)", border: "none", boxShadow: "0 18px 40px rgb(112 144 176 / 0.22)", borderRadius: 12, fontSize: 12 }}
            labelStyle={{ color: "var(--foreground)", fontWeight: 600 }}
            itemStyle={{ color: "var(--foreground)" }}
          />
          <Bar dataKey="pct" fill={C.primary} radius={[8, 8, 0, 0]} maxBarSize={40} label={{ position: "top", fontSize: 12, fill: "var(--foreground)", formatter: (v: unknown) => `${v}%` }} />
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
          <PolarAngleAxis dataKey="kpi" tick={{ fontSize: 12, fill: "var(--foreground)" }} />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <Radar name="Rata-rata jaringan" dataKey="rata" stroke={C.second} fill={C.second} fillOpacity={0.12} strokeWidth={2} strokeDasharray="4 3" />
          <Radar name="Gudang ini" dataKey="gudang" stroke={C.primary} fill={C.primary} fillOpacity={0.28} strokeWidth={2} dot={{ r: 3, fill: C.primary }} />
          <Legend iconType="square" iconSize={10} wrapperStyle={{ fontSize: 12 }} formatter={(v) => <span style={{ color: "var(--foreground)" }}>{v}</span>} />
          <Tooltip
            formatter={(v, name) => [Math.round(Number(v)), name]}
            contentStyle={{ backgroundColor: "var(--card)", border: "none", boxShadow: "0 18px 40px rgb(112 144 176 / 0.22)", borderRadius: 12, fontSize: 12 }}
            labelStyle={{ color: "var(--foreground)", fontWeight: 600 }}
            itemStyle={{ color: "var(--foreground)" }}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

const TIP_STYLE = {
  contentStyle: { backgroundColor: "var(--card)", border: "none", boxShadow: "0 18px 40px rgb(112 144 176 / 0.22)", borderRadius: 12, fontSize: 12 },
  labelStyle: { color: "var(--foreground)", fontWeight: 600 },
  itemStyle: { color: "var(--foreground)" },
};

function LegendRow({ items }: { items: { label: string; color: string; dashed?: boolean }[] }) {
  return (
    <ul className="mb-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-2">
          {i.dashed ? (
            <span className="h-0 w-4 border-t-2 border-dashed" style={{ borderColor: i.color }} aria-hidden />
          ) : (
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: i.color }} aria-hidden />
          )}
          {i.label}
        </li>
      ))}
    </ul>
  );
}

const monthShort = (m: string) => new Date(`${m}-01T00:00:00`).toLocaleDateString("id-ID", { month: "short" });

/** Karung terjual per bulan dibanding total target karung. */
export function SalesTargetChart({ data }: { data: { month: string; bags: number; target: number }[] }) {
  return (
    <div>
      <LegendRow items={[{ label: "Karung terjual", color: C.primary }, { label: "Target", color: "var(--foreground)", dashed: true }]} />
      <div className="h-64 w-full">
        <ResponsiveContainer>
          <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={C.grid} />
            <XAxis dataKey="month" tickFormatter={monthShort} tick={AXIS} tickLine={false} axisLine={false} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(n) => num.format(n)} width={52} />
            <Tooltip cursor={CURSOR} labelFormatter={(m) => new Date(`${m}-01T00:00:00`).toLocaleDateString("id-ID", { month: "long", year: "numeric" })} formatter={(v, n) => [`${num.format(Number(v))} karung`, n === "bags" ? "Terjual" : "Target"]} {...TIP_STYLE} />
            <Bar dataKey="bags" fill={C.primary} radius={[8, 8, 0, 0]} maxBarSize={36} />
            <Line dataKey="target" type="monotone" stroke="var(--foreground)" strokeWidth={2} strokeDasharray="5 4" dot={{ r: 3, fill: "var(--foreground)" }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** Stok layak jual dan rusak per kategori (gudang, jenis, atau umur), batang horizontal bertumpuk. */
export function StockByProductChart({ data }: { data: { name: string; good: number; damaged: number }[] }) {
  return (
    <div>
      <LegendRow items={[{ label: "Layak jual", color: C.primary }, { label: "Rusak / basah", color: "var(--chart-4)" }]} />
      <div className="w-full" style={{ height: Math.max(180, data.length * 44) }}>
        <ResponsiveContainer>
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }} barCategoryGap={8}>
            <CartesianGrid horizontal={false} stroke={C.grid} />
            <XAxis type="number" tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(n) => num.format(n)} />
            <YAxis type="category" dataKey="name" tick={{ ...AXIS, fill: "var(--foreground)" }} tickLine={false} axisLine={false} width={150} />
            <Tooltip cursor={CURSOR} formatter={(v, n) => [`${num.format(Number(v))} karung`, n === "good" ? "Layak jual" : "Rusak / basah"]} {...TIP_STYLE} />
            <Bar dataKey="good" stackId="s" fill={C.primary} stroke={C.gap} strokeWidth={2} />
            <Bar dataKey="damaged" stackId="s" fill="var(--chart-4)" stroke={C.gap} strokeWidth={2} radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** Karung terjual bulan ini per gudang, diurutkan. Satu seri. */
export function WarehouseSalesChart({ data }: { data: { name: string; bags: number }[] }) {
  return (
    <div className="w-full" style={{ height: Math.max(180, data.length * 40) }}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 48, left: 0, bottom: 0 }} barCategoryGap={8}>
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="name" tick={{ ...AXIS, fill: "var(--foreground)" }} tickLine={false} axisLine={false} width={96} />
          <Tooltip cursor={CURSOR} formatter={(v) => [`${num.format(Number(v))} karung`, "Terjual"]} {...TIP_STYLE} />
          <Bar dataKey="bags" fill={C.primary} radius={8} barSize={14} background={{ fill: C.track, radius: 8 }} label={{ position: "right", fontSize: 12, fill: "var(--foreground)", formatter: (v: unknown) => num.format(Number(v)) }} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const SETTLEMENT_COLOR = {
  LUNAS: "var(--success)",
  MENUNGGU_VERIFIKASI: "var(--info)",
  BELUM_JATUH_TEMPO: "var(--muted-foreground)",
  TERLAMBAT: "var(--destructive)",
} as const;
const SETTLEMENT_LABEL = { LUNAS: "Lunas", MENUNGGU_VERIFIKASI: "Menunggu verifikasi", BELUM_JATUH_TEMPO: "Belum jatuh tempo", TERLAMBAT: "Terlambat" } as const;

/** Donat status setoran, dengan legenda berisi jumlah agar tidak bergantung warna. */
export function SettlementDonut({ data }: { data: { status: keyof typeof SETTLEMENT_COLOR; count: number; amount: number }[] }) {
  const total = data.reduce((a, d) => a + d.count, 0);
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative h-44 w-44 shrink-0">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data.filter((d) => d.count)} dataKey="count" nameKey="status" innerRadius="64%" outerRadius="100%" stroke="var(--card)" strokeWidth={2} paddingAngle={1}>
              {data.filter((d) => d.count).map((d) => <Cell key={d.status} fill={SETTLEMENT_COLOR[d.status]} />)}
            </Pie>
            <Tooltip formatter={(v, n) => [`${num.format(Number(v))} tagihan`, SETTLEMENT_LABEL[n as keyof typeof SETTLEMENT_LABEL]]} {...TIP_STYLE} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold tabular-nums">{num.format(total)}</span>
          <span className="text-2xs text-muted-foreground">tagihan</span>
        </div>
      </div>
      <ul className="w-full space-y-2 text-sm">
        {data.map((d) => (
          <li key={d.status} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: SETTLEMENT_COLOR[d.status] }} aria-hidden />
            <span className="flex-1">{SETTLEMENT_LABEL[d.status]}</span>
            <span className="font-semibold tabular-nums">{num.format(d.count)}</span>
            <span className="w-20 text-right text-xs text-muted-foreground tabular-nums">{rpShort(d.amount)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Karung masuk vs keluar per minggu, batang berdampingan. */
export function WeeklyMovementChart({ data }: { data: { week: string; masuk: number; keluar: number }[] }) {
  return (
    <div>
      <LegendRow items={[{ label: "Masuk + retur", color: C.primary }, { label: "Keluar / terjual", color: C.second }]} />
      <div className="h-64 w-full">
        <ResponsiveContainer>
          <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barGap={2}>
            <CartesianGrid vertical={false} stroke={C.grid} />
            <XAxis dataKey="week" tickFormatter={day} tick={AXIS} tickLine={false} axisLine={false} />
            <YAxis tick={AXIS} tickLine={false} axisLine={false} tickFormatter={(n) => num.format(n)} width={52} />
            <Tooltip cursor={CURSOR} labelFormatter={(w) => `Minggu mulai ${day(String(w))}`} formatter={(v, n) => [`${num.format(Number(v))} karung`, n === "masuk" ? "Masuk + retur" : "Keluar"]} {...TIP_STYLE} />
            <Bar dataKey="masuk" fill={C.primary} radius={[4, 4, 0, 0]} maxBarSize={18} />
            <Bar dataKey="keluar" fill={C.second} radius={[4, 4, 0, 0]} maxBarSize={18} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
