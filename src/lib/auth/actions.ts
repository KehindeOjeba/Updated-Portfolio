"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { toActionError, type ActionResult, AppError, withValues } from "@/lib/errors";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { DUMMY_HASH, hashPassword, verifyPassword } from "./password";
import { createSession, destroySession } from "./session";
import { loginSchema, safeNextPath, signupSchema } from "./schemas";
import { DEMO_PERSONAS, isDemoPersona } from "./demo";

export async function signupAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  let next: string;
  try {
    await rateLimit(`signup:${await clientIp()}`, 10, 3600);
    const input = signupSchema.parse(Object.fromEntries(formData));
    next = safeNextPath(formData.get("next"));
    const existing = await db.user.findUnique({ where: { email: input.email }, select: { id: true } });
    if (existing) throw new AppError("An account with this email already exists.", "CONFLICT");
    const user = await db.user.create({
      data: { email: input.email, name: input.name, passwordHash: await hashPassword(input.password) },
    });
    await createSession(user.id);
  } catch (error) {
    return withValues(toActionError(error), formData);
  }
  redirect(next);
}

export async function loginAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  let next: string;
  try {
    const input = loginSchema.parse(Object.fromEntries(formData));
    await rateLimit(`login:${await clientIp()}:${input.email}`, 8, 900);
    next = safeNextPath(formData.get("next"));
    const user = await db.user.findUnique({ where: { email: input.email } });
    // Always run the KDF so response time doesn't reveal whether the email exists.
    const valid = await verifyPassword(input.password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !valid) throw new AppError("Incorrect email or password.", "UNAUTHENTICATED");
    await createSession(user.id);
  } catch (error) {
    return withValues(toActionError(error), formData);
  }
  redirect(next);
}

/** One-click sign-in for the seeded, publicly documented demo personas only. */
export async function demoLoginAction(formData: FormData): Promise<void> {
  const persona = formData.get("persona");
  if (!isDemoPersona(persona)) throw new AppError("Unknown demo persona");
  await rateLimit(`demo:${await clientIp()}`, 60, 600);
  const user = await db.user.findUnique({ where: { email: DEMO_PERSONAS[persona].email } });
  if (!user || !user.isDemo) {
    throw new AppError("Demo data has not been seeded. Run `npm run db:seed`.", "NOT_FOUND");
  }
  await createSession(user.id);
  redirect(safeNextPath(formData.get("next")));
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}
