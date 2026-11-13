"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ background: "#0b0b0a", color: "#efe9dd", fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100dvh", margin: 0 }}>
        <main style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: 40, fontWeight: 400 }}>Something went wrong.</h1>
          <button type="button" onClick={reset} style={{ marginTop: 24, padding: "10px 20px", borderRadius: 999, border: 0, background: "#efe9dd", color: "#0b0b0a", cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
