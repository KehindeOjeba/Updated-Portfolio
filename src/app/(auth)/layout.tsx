import Link from "next/link";
import { profile } from "@/config/profile";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grain relative grid min-h-dvh overflow-hidden lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between border-r border-line p-10 lg:flex">
        <div aria-hidden className="absolute -bottom-1/3 -left-1/4 aspect-square w-[900px] rounded-full" style={{ background: "radial-gradient(closest-side, rgba(227,168,87,0.4), transparent 70%)" }} />
        <Link href="/" className="label-mono relative hover:text-paper">← {profile.name}</Link>
        <div className="relative">
          <p className="display text-7xl">One account,<br /><em className="text-ember">two products.</em></p>
          <p className="mt-6 max-w-md text-paper-2">A single secure session works across Ledgerly and CareFlow. Each app keeps its own data and its own permissions.</p>
        </div>
        <p className="label-mono relative">Sessions are httpOnly, SameSite=Lax and stored as SHA-256 hashes.</p>
      </div>
      <main id="main" className="relative flex items-center justify-center p-6">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
