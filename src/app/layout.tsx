import type { Metadata, Viewport } from "next";
import { Instrument_Serif, JetBrains_Mono, Schibsted_Grotesk } from "next/font/google";
import { profile } from "@/config/profile";
import { siteUrl } from "@/lib/env";
import "./globals.css";

const display = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-instrument-serif", display: "swap" });
const sans = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-schibsted", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${profile.fullName} — ${profile.role}`, template: `%s — ${profile.name}` },
  description: profile.tagline,
  applicationName: `${profile.name} Portfolio`,
  openGraph: { type: "website", siteName: `${profile.name} Portfolio`, title: `${profile.fullName} — ${profile.role}`, description: profile.tagline, url: "/" },
  twitter: { card: "summary_large_image", title: `${profile.fullName} — ${profile.role}`, description: profile.tagline },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = { themeColor: "#0b0b0a", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning applies to this element's attributes only: browser extensions
    // (e.g. QuillBot's data-qb-installed) inject attributes on <html> before React hydrates.
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded focus:bg-paper focus:px-4 focus:py-2 focus:text-ink">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
