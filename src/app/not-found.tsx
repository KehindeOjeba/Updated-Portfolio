import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="grain relative grid min-h-dvh place-items-center overflow-hidden px-6 text-center">
      <div>
        <p className="label-mono">Error 404</p>
        <h1 className="display mt-4 text-[clamp(5rem,18vw,14rem)]">
          Lost<span className="text-ember">.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-md text-paper-2">This page doesn&apos;t exist, or you don&apos;t have access to it.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className="rounded-full bg-paper px-5 py-2.5 text-sm font-medium text-ink">Back to the portfolio</Link>
          <Link href="/apps" className="rounded-full border border-line-strong px-5 py-2.5 text-sm">Open the apps</Link>
        </div>
      </div>
    </main>
  );
}
