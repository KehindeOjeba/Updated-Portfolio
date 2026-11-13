import Link from "next/link";
import { logoutAction } from "@/lib/auth/actions";
import type { CurrentUser } from "@/lib/auth/session";
import { AppNavLinks, type NavItem } from "./app-nav-links";

/**
 * Shared application chrome for both apps. Each app passes its accent colour,
 * which is exposed as --accent so every primitive adopts the app's identity.
 */
export function AppShell({
  app,
  accent,
  nav,
  user,
  roleLabel,
  children,
}: {
  app: { name: string; slug: string; tagline: string };
  accent: string;
  nav: NavItem[];
  user: CurrentUser | null;
  roleLabel?: string;
  children: React.ReactNode;
}) {
  // --color-accent must be set here: a custom property that references another one is
  // resolved where it is declared (:root), so overriding --accent alone would not propagate.
  return (
    <div className="min-h-dvh bg-ink" style={{ ["--accent" as string]: accent, ["--color-accent" as string]: accent }}>
      <div className="flex min-h-dvh flex-col lg:flex-row">
        <aside className="border-b border-line bg-ink-2/60 lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-3 px-5 py-4 lg:block lg:py-6">
              <Link href={`/apps/${app.slug}`} className="block">
                <span className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-[var(--color-accent)]" aria-hidden />
                  <span className="display text-2xl">{app.name}</span>
                </span>
                <span className="mt-1 hidden text-xs text-mute lg:block">{app.tagline}</span>
              </Link>
              <Link href="/apps" className="label-mono hover:text-paper lg:mt-4 lg:inline-block">
                ← All apps
              </Link>
            </div>
            <AppNavLinks items={nav} />
            {user ? (
            <div className="mt-auto hidden border-t border-line p-5 lg:block">
              <p className="truncate text-sm">{user.name}</p>
              <p className="truncate text-xs text-mute">{roleLabel ?? user.email}</p>
              {user.isDemo ? <p className="mt-2 inline-block rounded-full border border-warn/40 px-2 py-0.5 text-[10px] text-warn">Demo account</p> : null}
              <form action={logoutAction} className="mt-3">
                <button type="submit" className="text-xs text-mute underline underline-offset-4 hover:text-paper">
                  Sign out
                </button>
              </form>
            </div>
            ) : (
              <div className="mt-auto hidden border-t border-line p-5 lg:block">
                <p className="text-sm">Browsing as a guest</p>
                <Link href={`/login?next=/apps/${app.slug}`} className="mt-2 inline-block text-xs text-[var(--color-accent)] underline underline-offset-4">Sign in to participate</Link>
              </div>
            )}
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <main id="main" className="mx-auto max-w-[1280px] px-5 py-8 md:px-10 md:py-12">
            {children}
          </main>
          {user ? (
          <div className="flex items-center justify-between border-t border-line px-5 py-4 text-xs text-mute lg:hidden">
            <span>
              {user.name} · {roleLabel ?? user.email}
            </span>
            <form action={logoutAction}>
              <button type="submit" className="underline underline-offset-4">
                Sign out
              </button>
            </form>
          </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
