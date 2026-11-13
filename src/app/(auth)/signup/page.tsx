import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/apps/auth-forms";
import { getCurrentUser } from "@/lib/auth/session";
import { safeNextPath } from "@/lib/auth/schemas";

export const metadata: Metadata = { title: "Create account", robots: { index: false } };

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const next = safeNextPath((await searchParams).next);
  if (await getCurrentUser()) redirect(next);
  return (
    <>
      <p className="label-mono mb-3 text-ember">Get started</p>
      <h1 className="display mb-8 text-5xl">Create account</h1>
      <SignupForm next={next} />
    </>
  );
}
