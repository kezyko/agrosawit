"use client";

import { useRef, useState } from "react";
import { ExternalLink, Eye } from "lucide-react";
import { buttonVariants } from "@/components/admin/ui/button";
import { Modal } from "./Modal";

/** Tombol yang membuka foto atau PDF bukti dalam popup. */
export function ProofDialog({ file, title, label = "Lihat", size = "sm" }: { file: string; title: string; label?: string; size?: "sm" | "default" }) {
  const ref = useRef<HTMLDialogElement>(null);
  // berkas baru dimuat saat popup pertama kali dibuka
  const [opened, setOpened] = useState(false);
  const src = `/api/berkas/${file}`;

  return (
    <>
      <button
        type="button"
        className={buttonVariants({ variant: "outline", size })}
        onClick={() => {
          setOpened(true);
          ref.current?.showModal();
        }}
      >
        <Eye className="h-4 w-4" aria-hidden /> {label}
      </button>
      <Modal ref={ref} title={title} wide>
        {opened ? (
          file.endsWith(".pdf") ? (
            <iframe src={src} title={title} className="h-[65dvh] w-full rounded-lg border border-border" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- berkas butuh cookie login, tidak bisa lewat pengoptimal gambar
            <img src={src} alt={title} className="mx-auto max-h-[65dvh] max-w-full rounded-lg object-contain" />
          )
        ) : null}
        <a href={src} target="_blank" rel="noreferrer" className={`${buttonVariants({ variant: "ghost", size: "sm" })} mt-4`}>
          <ExternalLink className="h-4 w-4" aria-hidden /> Buka di tab baru
        </a>
      </Modal>
    </>
  );
}
