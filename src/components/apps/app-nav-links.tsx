"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; badge?: number; exact?: boolean };

export function AppNavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="App" className="overflow-x-auto px-3 pb-3 lg:px-3 lg:pb-0">
      <ul className="flex gap-1 lg:flex-col">
        {items.map((item) => {
          const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center justify-between gap-3 whitespace-nowrap rounded-md px-3 py-2 text-sm transition-colors ${
                  active ? "bg-ink-4 text-paper" : "text-paper-2 hover:bg-ink-3 hover:text-paper"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span aria-hidden className={`size-1.5 rounded-full ${active ? "bg-[var(--color-accent)]" : "bg-transparent"}`} />
                  {item.label}
                </span>
                {item.badge ? (
                  <span className="rounded-full bg-[var(--color-accent)] px-1.5 text-[10px] font-semibold text-ink" aria-label={`${item.badge} unread`}>
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
