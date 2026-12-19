import { NextResponse, type NextRequest } from "next/server";

// Pemeriksaan cepat berdasarkan keberadaan cookie saja. Validasi token dan
// hak akses tetap dilakukan di server (lib/auth.ts) pada tiap halaman/aksi.
export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has("agrosawit_session");
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/dashboard") && !hasSession) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
