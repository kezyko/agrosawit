import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ArrowLeft, BarChart3, Boxes, Wallet } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { BrandCredit } from "@/components/admin/footer";
import { LogoMark } from "@/components/admin/ui/logo";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Masuk | Dashboard Gudang AgroSawit",
  robots: { index: false },
};

const DEMO_ACCOUNTS = [
  ["admin@agrosawit.id", "Manajemen Pusat"],
  ["auditor@agrosawit.id", "Auditor / Finance"],
  ["pku@agrosawit.id", "Pengelola Pekanbaru"],
  ["jmb@agrosawit.id", "Pengelola Jambi"],
];

const POINTS = [
  { Icon: Boxes, text: "Stok per karung dan batch ber-QR di setiap gudang" },
  { Icon: Wallet, text: "Setoran bagi hasil, bukti transfer, dan verifikasi finance" },
  { Icon: BarChart3, text: "Target bulanan, penalti, dan peringkat gudang" },
];

// Layout "split login" DropX Admin dengan palet AgroSawit
export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <div className="admin-shell flex min-h-dvh flex-col">
        <main id="konten-utama" className="grid flex-1 lg:grid-cols-2">
          <section className="relative hidden flex-col justify-center overflow-hidden bg-primary-500 p-12 text-white lg:flex">
            <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" aria-hidden />
            <div className="absolute -bottom-20 -left-10 h-72 w-72 rounded-full bg-white/5" aria-hidden />
            <div className="relative max-w-md">
              <h2 className="text-3xl font-bold">Selamat datang kembali</h2>
              <p className="mt-2 text-white/85">Masuk untuk memantau stok, setoran, dan target setiap gudang pupuk AgroSawit.</p>
              <ul className="mt-8 space-y-4">
                {POINTS.map(({ Icon, text }) => (
                  <li key={text} className="flex items-center gap-3 text-sm text-white/90">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15">
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    {text}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="flex flex-col p-6 sm:p-8">
            <Link href="/" className="inline-flex h-10 w-fit items-center gap-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Kembali ke beranda
            </Link>
            <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center space-y-6 py-8">
              <Link href="/" aria-label="Beranda AgroSawit" className="inline-flex w-fit">
                <LogoMark />
              </Link>
              <div>
                <h1 className="text-2xl font-bold">Masuk</h1>
                <p className="mt-1 text-sm text-muted-foreground">Gunakan akun yang diberikan Manajemen Pusat.</p>
              </div>
              <Suspense fallback={<div className="h-64" />}>
                <LoginGate searchParams={searchParams} />
              </Suspense>
              {process.env.NODE_ENV !== "production" ? (
                <div className="rounded-xl border border-border bg-card p-4 text-sm shadow-card">
                  <p className="font-semibold">Akun demo (sandi: agrosawit123)</p>
                  <ul className="mt-2 space-y-1 text-muted-foreground">
                    {DEMO_ACCOUNTS.map(([email, role]) => (
                      <li key={email} className="flex justify-between gap-3">
                        <code className="text-foreground">{email}</code>
                        <span>{role}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </section>
        </main>
        <footer className="flex justify-center px-4 pb-4">
          <BrandCredit />
        </footer>
      </div>
    </>
  );
}

async function LoginGate({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  if (await getCurrentUser()) redirect("/dashboard");
  const { next } = await searchParams;
  return <LoginForm next={typeof next === "string" ? next : undefined} />;
}
