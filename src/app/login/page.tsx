import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { LogoMark } from "@/components/admin/ui/logo";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Masuk | Dashboard Gudang AgroSawit",
  robots: { index: false },
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="admin-shell relative isolate flex min-h-dvh flex-col">
      <Image src="/media/bento-hands-soil.jpg" alt="" fill preload sizes="100vw" className="-z-10 object-cover" />
      <div className="absolute inset-0 -z-10 bg-black/45" aria-hidden />
      <main id="konten-utama" className="flex flex-1 flex-col p-4 sm:p-8">
        <Link href="/" className="inline-flex h-10 w-fit items-center gap-2 rounded-full bg-black/55 px-4 text-sm font-medium text-white transition-colors hover:bg-black/75 focus-visible:outline-white">
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Kembali ke beranda
        </Link>
        <div className="flex flex-1 items-center justify-center py-6">
          <div className="w-full max-w-[440px] rounded-card bg-card p-6 shadow-modal sm:p-10">
            <Link href="/" aria-label="Beranda AgroSawit" className="mx-auto flex w-fit">
              <LogoMark />
            </Link>
            <div className="mb-7 mt-7 text-center">
              <h1 className="text-2xl font-bold tracking-tight text-heading sm:text-[28px] sm:leading-9">Selamat datang kembali</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">Masuk untuk memantau stok dan setoran gudang.</p>
            </div>
            <Suspense fallback={<div className="h-64" />}>
              <LoginGate searchParams={searchParams} />
            </Suspense>
          </div>
        </div>
      </main>
    </div>
  );
}

async function LoginGate({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  if (await getCurrentUser()) redirect("/dashboard");
  const { next } = await searchParams;
  return <LoginForm next={typeof next === "string" ? next : undefined} />;
}
