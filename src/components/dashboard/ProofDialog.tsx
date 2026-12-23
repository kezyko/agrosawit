"use client";

import { useRef, useState } from "react";
import { ExternalLink, Eye, FileImage } from "lucide-react";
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
      <Modal
        ref={ref}
        title={title}
        icon={<FileImage />}
        wide
        footer={
          <a href={src} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline" })}>
            <ExternalLink className="h-4 w-4" aria-hidden /> Buka di tab baru
          </a>
        }
      >
        {opened ? (
          file.endsWith(".pdf") ? (
            <iframe src={src} title={title} className="h-[60dvh] w-full rounded-lg border border-border" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- berkas butuh cookie login, tidak bisa lewat pengoptimal gambar
            <img src={src} alt={title} className="mx-auto max-h-[60dvh] max-w-full rounded-lg bg-muted object-contain" />
          )
        ) : null}
      </Modal>
    </>
  );
}
