import { CheckCircle2 } from "lucide-react";
import { str, type SearchParams } from "@/lib/params";

/** Pesan sukses setelah kembali dari halaman form (?pesan=...). */
export function Flash({ sp }: { sp: SearchParams }) {
  const msg = str(sp, "pesan");
  if (!msg) return null;
  return (
    <p role="status" className="mb-6 flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm font-medium text-success">
      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
      {msg.slice(0, 200)}
    </p>
  );
}
