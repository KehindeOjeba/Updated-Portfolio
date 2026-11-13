import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/apps/auth-forms";
import { getCurrentUser } from "@/lib/auth/session";
import { safeNextPath } from "@/lib/auth/schemas";
import { DEMO_PASSWORD } from "@/lib/auth/demo";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const next = safeNextPath((await searchParams).next);
  if (await getCurrentUser()) redirect(next);
  return (
    <>
      <p className="label-mono mb-3 text-ember">Welcome back</p>
      <h1 className="display mb-8 text-5xl">Sign in</h1>
      <LoginForm next={next} />
      <p className="mt-10 rounded-md border border-line p-3 text-xs text-mute">
        Exploring? Use the one-click demo personas on <a href="/apps" className="text-paper underline underline-offset-4">/apps</a>. Demo accounts share the public password <code className="font-mono text-paper">{DEMO_PASSWORD}</code>.
      </p>
    </>
  );
}
