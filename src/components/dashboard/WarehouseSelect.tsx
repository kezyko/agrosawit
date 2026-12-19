import { SelectField } from "./FilterFields";

export function WarehouseSelect({ warehouses, value, allLabel = "Semua gudang" }: { warehouses: { id: number; name: string; region: string }[]; value?: number; allLabel?: string | null }) {
  return <SelectField name="gudang" label="Gudang" value={value} allLabel={allLabel} options={warehouses.map((w) => ({ value: w.id, label: w.name }))} />;
}
