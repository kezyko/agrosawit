// Diadaptasi dari DropX Admin (DataDropX, https://datadropx.net)
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";

export const fieldClass = cn(
  "w-full rounded-[10px] border border-input bg-card text-sm shadow-card transition-colors",
  "placeholder:text-muted-foreground hover:border-muted-foreground/40",
  "focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
  "disabled:cursor-not-allowed disabled:opacity-50",
);

interface FieldProps {
  id?: string;
  label?: React.ReactNode;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}

export function Field({ id, label, hint, className, children }: FieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label ? (
        <label htmlFor={id} className="block text-sm font-medium leading-none text-foreground">
          {label}
        </label>
      ) : null}
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: React.ReactNode;
  hint?: string;
  containerClassName?: string;
}

export function Input({ className, containerClassName, label, hint, id, ...props }: InputProps) {
  return (
    <Field id={id} label={label} hint={hint} className={containerClassName}>
      <input id={id} className={cn(fieldClass, "flex h-10 px-3 py-1", className)} {...props} />
    </Field>
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: React.ReactNode;
  hint?: string;
  containerClassName?: string;
}

export function Select({ className, containerClassName, label, hint, id, children, ...props }: SelectProps) {
  return (
    <Field id={id} label={label} hint={hint} className={containerClassName}>
      <div className="relative">
        <select id={id} className={cn(fieldClass, "h-10 cursor-pointer appearance-none py-1 pl-3 pr-9", className)} {...props}>
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      </div>
    </Field>
  );
}

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: React.ReactNode;
  hint?: string;
  containerClassName?: string;
}

export function Textarea({ className, containerClassName, label, hint, id, ...props }: TextareaProps) {
  return (
    <Field id={id} label={label} hint={hint} className={containerClassName}>
      <textarea id={id} className={cn(fieldClass, "min-h-20 px-3 py-2", className)} {...props} />
    </Field>
  );
}

export function FileInput({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type="file"
      className={cn(
        "block w-full text-sm text-muted-foreground file:mr-3 file:h-10 file:cursor-pointer file:rounded-full file:border-0 file:bg-primary/10 file:px-4 file:text-sm file:font-medium file:text-primary hover:file:bg-primary/15",
        className,
      )}
      {...props}
    />
  );
}
