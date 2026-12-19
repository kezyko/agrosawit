import { PER_PAGE_OPTIONS } from "@/lib/params";
import { inputCls, labelCls } from "./ui";

export function SelectField({
  name,
  label,
  value,
  options,
  allLabel = "Semua",
}: {
  name: string;
  label: string;
  value?: string | number;
  options: { value: string | number; label: string }[];
  allLabel?: string | null;
}) {
  return (
    <div>
      <label htmlFor={`f-${name}`} className={labelCls}>{label}</label>
      <select id={`f-${name}`} name={name} defaultValue={value ?? ""} className={inputCls}>
        {allLabel !== null ? <option value="">{allLabel}</option> : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

export function DateField({ name, label, value }: { name: string; label: string; value?: string }) {
  return (
    <div>
      <label htmlFor={`f-${name}`} className={labelCls}>{label}</label>
      <input id={`f-${name}`} type="date" name={name} defaultValue={value} className={inputCls} />
    </div>
  );
}

export function PerPageField({ value }: { value: number }) {
  return (
    <SelectField
      name="tampil"
      label="Baris per halaman"
      value={value}
      allLabel={null}
      options={PER_PAGE_OPTIONS.map((n) => ({ value: n, label: `${n} baris` }))}
    />
  );
}
