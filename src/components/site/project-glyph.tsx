import type { ProjectSlug } from "@/config/projects";

/**
 * Abstract, hand-built SVG "glyphs" that evoke each product's core idea.
 * They are decorative (aria-hidden) and cost no network requests.
 */
export function ProjectGlyph({ slug, accent, className = "" }: { slug: ProjectSlug; accent: string; className?: string }) {
  const common = { className: `h-full w-full ${className}`, viewBox: "0 0 400 300", fill: "none", "aria-hidden": true } as const;
  const line = "rgba(239,233,221,0.14)";
  const soft = "rgba(239,233,221,0.45)";

  switch (slug) {
    case "ledgerly": {
      const rows = [["03-01", "Salary", "+5,200.00"], ["03-02", "Rent", "−1,650.00"], ["03-04", "Groceries", "−84.20"], ["03-09", "Broadband", "−45.00"], ["03-12", "Streaming", "−15.99"]];
      return (
        <svg {...common}>
          {rows.map(([d, n, a], i) => (
            <g key={i} fontFamily="monospace" fontSize="12">
              <line x1="30" x2="370" y1={52 + i * 34} y2={52 + i * 34} stroke={line} />
              <text x="30" y={44 + i * 34} fill={soft}>{d}</text>
              <text x="100" y={44 + i * 34} fill="#efe9dd">{n}</text>
              <text x="370" y={44 + i * 34} fill={a!.startsWith("+") ? accent : soft} textAnchor="end">{a}</text>
            </g>
          ))}
          <polyline points="30,270 80,250 130,258 180,232 230,240 280,214 330,222 370,200" stroke={accent} strokeWidth="2" />
          <line x1="30" x2="370" y1="280" y2="280" stroke={line} />
        </svg>
      );
    }
    case "careflow": {
      const booked = new Set(["1-1", "1-2", "2-4", "3-0", "3-1", "4-3", "0-5", "2-2"]);
      return (
        <svg {...common}>
          {["M", "T", "W", "T", "F"].map((d, c) => <text key={c} x={62 + c * 66} y="34" fill={soft} fontFamily="monospace" fontSize="11" textAnchor="middle">{d}</text>)}
          {Array.from({ length: 5 }).map((_, c) =>
            Array.from({ length: 6 }).map((_, r) => {
              const isBooked = booked.has(`${c}-${r}`);
              return <rect key={`${c}-${r}`} x={34 + c * 66} y={48 + r * 38} width="56" height="30" rx="3" fill={isBooked ? accent : "transparent"} fillOpacity={isBooked ? 0.85 : 0} stroke={isBooked ? accent : line} />;
            }),
          )}
          <rect x="166" y="124" width="56" height="30" rx="3" fill="none" stroke="#efe9dd" strokeDasharray="4 3" />
        </svg>
      );
    }
  }
}
