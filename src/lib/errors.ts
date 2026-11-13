/**
 * Domain errors carry a safe, user-facing message. Anything else that escapes
 * a service is treated as an unexpected failure and replaced by a generic message.
 */
export class AppError extends Error {
  constructor(
    message: string,
    public readonly code: "VALIDATION" | "NOT_FOUND" | "FORBIDDEN" | "UNAUTHENTICATED" | "CONFLICT" | "RATE_LIMITED" = "VALIDATION",
  ) {
    super(message);
    this.name = "AppError";
  }
}

export type ActionResult<T = undefined | void> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined>; values?: Record<string, string> };

export const initialActionState: ActionResult<unknown> | null = null;

const NEVER_ECHO = /password|token|secret/i;

/**
 * React 19 resets uncontrolled form fields after a form action completes. On failure
 * we echo the submitted text values back so the form can use them as defaultValue and
 * the user keeps their input. Secrets and React-internal fields are never echoed.
 */
export function withValues<T>(result: ActionResult<T>, formData: FormData): ActionResult<T> {
  if (result.ok) return result;
  const values: Record<string, string> = {};
  for (const [k, v] of formData.entries()) {
    if (typeof v === "string" && !k.startsWith("$ACTION") && !NEVER_ECHO.test(k)) values[k] = v.slice(0, 5000);
  }
  return { ...result, values };
}

/** Wraps server-action bodies so they always resolve to a serialisable ActionResult. */
export async function runAction<T>(fn: () => Promise<T>, successMessage?: string): Promise<ActionResult<T>> {
  try {
    const data = await fn();
    return { ok: true, data, message: successMessage };
  } catch (error) {
    return toActionError(error);
  }
}

export function toActionError(error: unknown): { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> } {
  if (error instanceof AppError) return { ok: false, error: error.message };
  if (isZodError(error)) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of error.issues) {
      const key = issue.path.join(".") || "form";
      (fieldErrors[key] ??= []).push(issue.message);
    }
    return { ok: false, error: error.issues[0]?.message ?? "Invalid input", fieldErrors };
  }
  // Next.js uses thrown errors for redirect()/notFound(); let them propagate.
  if (isNextControlFlow(error)) throw error;
  console.error("[unexpected]", error);
  return { ok: false, error: "Something went wrong. Please try again." };
}

function isZodError(e: unknown): e is { issues: { path: PropertyKey[]; message: string }[] } {
  return typeof e === "object" && e !== null && "issues" in e && Array.isArray((e as { issues: unknown }).issues);
}

function isNextControlFlow(e: unknown): boolean {
  const digest = typeof e === "object" && e !== null && "digest" in e ? String((e as { digest: unknown }).digest) : "";
  return digest.startsWith("NEXT_REDIRECT") || digest.startsWith("NEXT_HTTP_ERROR_FALLBACK") || digest === "NEXT_NOT_FOUND";
}
