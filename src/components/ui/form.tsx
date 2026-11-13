"use client";

import { useFormStatus } from "react-dom";
import type { ActionResult } from "@/lib/errors";
import { buttonClass } from "./button-class";

export { buttonClass };

const control =
  "w-full rounded-md border border-line-strong bg-ink-2 px-3 py-2.5 text-sm text-paper placeholder:text-mute-2 transition-colors focus:border-[var(--color-accent)] focus:outline-none disabled:opacity-50 aria-[invalid=true]:border-bad";

type FieldProps = { label: string; name: string; hint?: string; error?: string[] | undefined; children?: React.ReactNode; className?: string };

export function Field({ label, name, hint, error, children, className = "" }: FieldProps) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label htmlFor={name} className="block text-xs font-medium text-paper-2">
        {label}
      </label>
      {children}
      {hint && !error?.length ? (
        <p id={`${name}-hint`} className="text-xs text-mute">
          {hint}
        </p>
      ) : null}
      {error?.length ? (
        <p id={`${name}-error`} className="text-xs text-bad" role="alert">
          {error[0]}
        </p>
      ) : null}
    </div>
  );
}

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & { name: string; error?: string[] | undefined };
export function Input({ name, error, className = "", ...props }: InputProps) {
  return <input id={props.id ?? name} name={name} aria-invalid={error?.length ? true : undefined} aria-describedby={error?.length ? `${name}-error` : undefined} className={`${control} ${className}`} {...props} />;
}

type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & { name: string; error?: string[] | undefined };
export function Textarea({ name, error, className = "", ...props }: TextareaProps) {
  return <textarea id={props.id ?? name} name={name} aria-invalid={error?.length ? true : undefined} aria-describedby={error?.length ? `${name}-error` : undefined} className={`${control} min-h-28 ${className}`} {...props} />;
}

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & { name: string; error?: string[] | undefined };
export function Select({ name, error, className = "", children, ...props }: SelectProps) {
  return (
    <select id={props.id ?? name} name={name} aria-invalid={error?.length ? true : undefined} className={`${control} ${className}`} {...props}>
      {children}
    </select>
  );
}

export function SubmitButton({ children, pendingLabel = "Working…", variant = "primary", className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { pendingLabel?: string; variant?: "primary" | "ghost" | "danger" | "accent" }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || props.disabled} aria-disabled={pending} className={`${buttonClass(variant)} ${className}`} {...props}>
      {pending ? (
        <>
          <span className="size-3 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}


export function FormMessage({ state }: { state: ActionResult<unknown> | null }) {
  if (!state) return null;
  if (state.ok) return state.message ? <p role="status" className="rounded-md border border-ok/30 bg-ok/10 px-3 py-2 text-sm text-ok">{state.message}</p> : null;
  return (
    <p role="alert" className="rounded-md border border-bad/30 bg-bad/10 px-3 py-2 text-sm text-bad">
      {state.error}
    </p>
  );
}

export function fieldError(state: ActionResult<unknown> | null, name: string): string[] | undefined {
  return state && !state.ok ? state.fieldErrors?.[name] : undefined;
}

/** The value the user submitted, echoed back after a failed action (see withValues). */
export function fieldValue(state: ActionResult<unknown> | null, name: string): string | undefined {
  return state && !state.ok ? state.values?.[name] : undefined;
}
