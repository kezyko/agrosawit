"use client";

import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { inputCls, labelCls } from "./ui";

type Option = { value: string | number; label: string };

type Props = {
  id: string;
  name: string;
  label: string;
  options: Option[];
  value?: string | number;
  onChange?: (value: string) => void;
  /** Teks pilihan kosong, mis. "Semua produk". */
  allLabel?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  /** Langsung kirim form setelah memilih, untuk dipakai di FilterForm. */
  submitOnSelect?: boolean;
  className?: string;
};

/** Dropdown yang bisa dicari dengan mengetik. Nilainya dikirim lewat input hidden. */
export function SearchSelect({ id, name, label, options, value, onChange, allLabel, placeholder, required, disabled, submitOnSelect, className }: Props) {
  const listId = useId();
  const hidden = useRef<HTMLInputElement>(null);
  const [current, setCurrent] = useState(String(value ?? ""));
  const [query, setQuery] = useState<string | null>(null); // null = tidak sedang mengetik
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const all: Option[] = allLabel ? [{ value: "", label: allLabel }, ...options] : options;
  const words = (query ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const shown = all.filter((o) => words.every((w) => o.label.toLowerCase().includes(w)));
  const selectedLabel = all.find((o) => String(o.value) === current)?.label ?? "";

  const show = () => {
    if (open) return;
    setActive(Math.max(0, all.findIndex((o) => String(o.value) === current)));
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    setQuery(null);
  };
  const move = (i: number) => {
    setActive(i);
    document.getElementById(`${listId}-${i}`)?.scrollIntoView({ block: "nearest" });
  };
  const pick = (o: Option) => {
    const next = String(o.value);
    // nilai hidden harus sudah terpasang sebelum form dikirim
    flushSync(() => {
      setCurrent(next);
      close();
    });
    onChange?.(next);
    if (submitOnSelect && next !== current) hidden.current?.form?.requestSubmit();
  };

  return (
    <div className={className}>
      <label htmlFor={id} className={labelCls}>{label}</label>
      <input ref={hidden} type="hidden" name={name} value={current} />
      <div className="relative">
        {/* type="search" supaya FilterForm tidak mengirim form pada tiap ketikan */}
        <input
          id={id}
          type="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && shown[active] ? `${listId}-${active}` : undefined}
          autoComplete="off"
          required={required}
          disabled={disabled}
          value={query ?? selectedLabel}
          placeholder={placeholder}
          className={cn(inputCls, "truncate pr-9 [&::-webkit-search-cancel-button]:hidden")}
          onFocus={(e) => e.currentTarget.select()}
          onClick={show}
          onBlur={close}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              if (!open) show();
              else if (shown.length) move((active + (e.key === "ArrowDown" ? 1 : -1) + shown.length) % shown.length);
            } else if (e.key === "Enter" && open) {
              e.preventDefault();
              if (shown[active]) pick(shown[active]);
            } else if (e.key === "Escape" && open) {
              e.preventDefault();
              close();
            }
          }}
        />
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        {open ? (
          <ul id={listId} role="listbox" aria-label={label} onMouseDown={(e) => e.preventDefault()} className="absolute left-0 top-full z-40 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-border bg-card p-1 text-sm shadow-dropdown">
            {shown.map((o, i) => (
              <li
                key={o.value}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={String(o.value) === current}
                onMouseMove={() => setActive(i)}
                onClick={() => pick(o)}
                className={cn("cursor-pointer rounded-md px-3 py-2.5", i === active && "bg-muted", String(o.value) === current && "font-semibold text-primary")}
              >
                {o.label}
              </li>
            ))}
            {shown.length === 0 ? <li role="presentation" className="px-3 py-2.5 text-muted-foreground">Produk tidak ditemukan</li> : null}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
