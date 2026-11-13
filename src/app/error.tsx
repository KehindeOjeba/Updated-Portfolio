"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Route-level error boundary. Shows a recoverable state; details stay in server logs. */
export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main id="main" className="grid min-h-[70dvh] place-items-center px-6 text-center">
      <div>
        <p className="label-mono">Something went wrong</p>
        <h1 className="display mt-4 text-6xl">An unexpected error.</h1>
        <p className="mx-auto mt-4 max-w-md text-paper-2">The problem has been logged{error.digest ? ` (reference ${error.digest})` : ""}. You can retry, or head back home.</p>
        <div className="mt-8 flex justify-center gap-3">
          <button type="button" onClick={reset} className="rounded-full bg-paper px-5 py-2.5 text-sm font-medium text-ink">Try again</button>
          <Link href="/" className="rounded-full border border-line-strong px-5 py-2.5 text-sm">Home</Link>
        </div>
      </div>
    </main>
  );
}
