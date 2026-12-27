import type { ProjectSlug } from "@/config/projects";

/** Decorative placeholder glyph for future public projects. */
export function ProjectGlyph({ slug, accent, className = "" }: { slug: ProjectSlug; accent: string; className?: string }) {
  const common = { className: `h-full w-full ${className}`, viewBox: "0 0 400 300", fill: "none", "aria-hidden": true } as const;

  if (slug === "tellerworld") {
    return (
      <svg {...common}>
        <rect x="42" y="55" width="316" height="190" rx="4" stroke="rgba(143,180,255,0.35)" />
        <rect x="42" y="55" width="54" height="190" fill="rgba(143,180,255,0.08)" stroke="rgba(143,180,255,0.22)" />
        {[82, 112, 142, 172].map((y, i) => <rect key={y} x="58" y={y} width={i === 0 ? 22 : 15} height="5" rx="2.5" fill={i === 0 ? accent : "rgba(239,233,221,0.28)"} />)}
        <rect x="118" y="78" width="94" height="44" rx="3" fill="rgba(143,180,255,0.08)" stroke="rgba(143,180,255,0.28)" />
        <rect x="224" y="78" width="110" height="44" rx="3" fill="rgba(239,233,221,0.025)" stroke="rgba(239,233,221,0.12)" />
        <path d="M118 146h216M118 166h216M118 186h216M118 206h216" stroke="rgba(239,233,221,0.10)" />
        <rect x="118" y="218" width="70" height="12" rx="2" fill={accent} fillOpacity="0.75" />
      </svg>
    );
  }

  if (slug === "kensmadeit") {
    return (
      <svg {...common}>
        <rect x="54" y="48" width="292" height="204" rx="6" stroke="rgba(245,158,11,0.34)" />
        <path d="M96 196c38-82 82-124 104-124 24 0 66 42 104 124" stroke={accent} strokeWidth="8" strokeLinecap="round" />
        <path d="M118 188c28-30 54-44 82-44 30 0 58 14 82 44" stroke="rgba(239,233,221,0.42)" strokeWidth="3" />
        <path d="M200 72v124" stroke="rgba(239,233,221,0.18)" strokeWidth="2" />
        <circle cx="200" cy="72" r="9" fill={accent} />
        <rect x="122" y="214" width="156" height="18" rx="9" fill={accent} fillOpacity="0.16" stroke={accent} strokeOpacity="0.7" />
      </svg>
    );
  }

  if (slug === "getconfident") {
    return (
      <svg {...common}>
        <rect x="54" y="48" width="292" height="204" rx="16" stroke="rgba(167,139,250,0.38)" />
        <circle cx="200" cy="150" r="58" fill="rgba(167,139,250,0.08)" stroke={accent} strokeWidth="3" />
        {[92,112,132,152,172,192,212,232,252,272,292,312].map((x, i) => (
          <rect key={x} x={x} y={150 - (18 + ((i * 17) % 45)) / 2} width="5" height={18 + ((i * 17) % 45)} rx="2.5" fill={i % 3 === 0 ? accent : "rgba(239,233,221,0.34)"} />
        ))}
        <path d="M96 214h208" stroke="rgba(239,233,221,0.12)" />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <rect x="82" y="58" width="236" height="184" rx="8" stroke="rgba(239,233,221,0.14)" />
      <circle cx="200" cy="150" r="58" stroke={accent} strokeWidth="2" />
      <path d="M200 118v64M168 150h64" stroke={accent} strokeWidth="2" />
    </svg>
  );
}
