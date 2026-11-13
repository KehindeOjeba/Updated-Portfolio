/**
 * Button class names. Kept in a plain (non-"use client") module so both Server and
 * Client Components can call it — functions exported from a client module become
 * client references and cannot be invoked during server rendering.
 */
export function buttonClass(variant: "primary" | "ghost" | "danger" | "accent" = "primary", size: "sm" | "md" = "md") {
  const base = `inline-flex items-center justify-center gap-2 rounded-full font-medium transition-[background-color,color,border-color,transform] disabled:cursor-not-allowed disabled:opacity-50 ${size === "sm" ? "px-3 py-1.5 text-xs" : "px-5 py-2.5 text-sm"}`;
  switch (variant) {
    case "primary":
      return `${base} bg-paper text-ink hover:bg-white active:translate-y-px`;
    case "accent":
      return `${base} bg-[var(--color-accent)] text-ink hover:brightness-110 active:translate-y-px`;
    case "danger":
      return `${base} border border-bad/50 text-bad hover:bg-bad hover:text-ink`;
    default:
      return `${base} border border-line-strong text-paper hover:border-paper`;
  }
}
