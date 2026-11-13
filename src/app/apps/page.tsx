import type { Metadata } from "next";
import Link from "next/link";
import { projects } from "@/config/projects";
import { getCurrentUser } from "@/lib/auth/session";
import { logoutAction } from "@/lib/auth/actions";
import { DEMO_PERSONAS, type DemoPersona } from "@/lib/auth/demo";
import { DemoLoginButton } from "@/components/apps/demo-login-button";
import { ProjectGlyph } from "@/components/site/project-glyph";

export const metadata: Metadata = { title: "Apps", description: "Launch the two working applications with demo personas or your own account." };

export default async function AppsLauncher() {
  const user = await getCurrentUser();
  return (
    <main id="main" className="mx-auto max-w-[1400px] px-5 py-12 md:px-10 md:py-20">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/" className="label-mono hover:text-paper">
          ← Portfolio
        </Link>
        {user ? (
          <div className="flex items-center gap-4 text-sm">
            <span className="text-mute">
              Signed in as <span className="text-paper">{user.name}</span>
              {user.isDemo ? " (demo)" : ""}
            </span>
            <form action={logoutAction}>
              <button className="underline underline-offset-4 hover:text-ember" type="submit">
                Sign out
              </button>
            </form>
          </div>
        ) : (
          <div className="flex gap-3 text-sm">
            <Link href="/login?next=/apps" className="underline underline-offset-4">
              Sign in
            </Link>
            <Link href="/signup?next=/apps" className="underline underline-offset-4">
              Create account
            </Link>
          </div>
        )}
      </div>

      <h1 className="display mt-14 text-[clamp(3.5rem,9vw,8rem)]">
        The apps<span className="text-ember">.</span>
      </h1>
      <p className="mt-6 max-w-2xl text-lg text-paper-2">
        Two working products sharing one secure identity layer and one PostgreSQL database. Continue as a demo persona — each comes with fictional, pre-seeded data — or use your own account.
      </p>

      <ul className="mt-16 grid gap-6 md:grid-cols-2">
        {projects.map((p) => (
          <li key={p.slug} className="flex flex-col overflow-hidden rounded-xl border border-line bg-ink-2" style={{ ["--accent" as string]: p.accent }}>
            <div className="h-40 border-b border-line bg-ink">
              <ProjectGlyph slug={p.slug} accent={p.accent} />
            </div>
            <div className="flex flex-1 flex-col p-6">
              <p className="label-mono" style={{ color: p.accent }}>
                {p.index} · {p.category}
              </p>
              <h2 className="display mt-2 text-4xl">{p.name}</h2>
              <p className="mt-2 text-sm text-mute">{p.tagline}</p>
              <div className="mt-auto space-y-2 pt-6">
                {user ? (
                  <Link href={p.appPath} className="flex w-full items-center justify-center rounded-full bg-paper px-4 py-2.5 text-sm font-medium text-ink">
                    Open {p.name} →
                  </Link>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  {p.personas.map((persona) => (
                    <DemoLoginButton key={persona.persona} persona={persona.persona as DemoPersona} next={p.appPath} label={`Demo: ${DEMO_PERSONAS[persona.persona as DemoPersona].label}`} />
                  ))}
                </div>
                <Link href={`/projects/${p.slug}/case-study`} className="block pt-2 text-xs text-mute underline underline-offset-4 hover:text-paper">
                  Read the case study
                </Link>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
