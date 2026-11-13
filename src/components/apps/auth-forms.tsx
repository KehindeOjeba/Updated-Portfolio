"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, signupAction } from "@/lib/auth/actions";
import { Field, FormMessage, Input, SubmitButton, fieldError, fieldValue } from "@/components/ui/form";

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState(loginAction, null);
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next} />
      <Field label="Email" name="email" error={fieldError(state, "email")}>
        <Input name="email" type="email" autoComplete="email" required error={fieldError(state, "email")}  defaultValue={fieldValue(state, "email")}/>
      </Field>
      <Field label="Password" name="password" error={fieldError(state, "password")}>
        <Input name="password" type="password" autoComplete="current-password" required error={fieldError(state, "password")} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton className="w-full" pendingLabel="Signing in…">Sign in</SubmitButton>
      <p className="text-center text-sm text-mute">
        New here? <Link href={`/signup?next=${encodeURIComponent(next)}`} className="text-paper underline underline-offset-4">Create an account</Link>
      </p>
    </form>
  );
}

export function SignupForm({ next }: { next: string }) {
  const [state, action] = useActionState(signupAction, null);
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next} />
      <Field label="Name" name="name" error={fieldError(state, "name")}>
        <Input name="name" autoComplete="name" required error={fieldError(state, "name")}  defaultValue={fieldValue(state, "name")}/>
      </Field>
      <Field label="Email" name="email" error={fieldError(state, "email")}>
        <Input name="email" type="email" autoComplete="email" required error={fieldError(state, "email")}  defaultValue={fieldValue(state, "email")}/>
      </Field>
      <Field label="Password" name="password" hint="At least 10 characters, with a letter and a number." error={fieldError(state, "password")}>
        <Input name="password" type="password" autoComplete="new-password" required minLength={10} error={fieldError(state, "password")} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton className="w-full" pendingLabel="Creating account…">Create account</SubmitButton>
      <p className="text-center text-sm text-mute">
        Already registered? <Link href={`/login?next=${encodeURIComponent(next)}`} className="text-paper underline underline-offset-4">Sign in</Link>
      </p>
    </form>
  );
}
