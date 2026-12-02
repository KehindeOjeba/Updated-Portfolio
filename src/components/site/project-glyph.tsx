import type { ProjectSlug } from "@/config/projects";

/** Decorative placeholder glyph for future public projects. */
export function ProjectGlyph({ slug, accent, className = "" }: { slug: ProjectSlug; accent: string; className?: string }) {
  void slug;
  const common = { className: `h-full w-full ${className}`, viewBox: "0 0 400 300", fill: "none", "aria-hidden": true } as const;

  return (
    <svg {...common}>
      <rect x="82" y="58" width="236" height="184" rx="8" stroke="rgba(239,233,221,0.14)" />
      <circle cx="200" cy="150" r="58" stroke={accent} strokeWidth="2" />
      <path d="M200 118v64M168 150h64" stroke={accent} strokeWidth="2" />
    </svg>
  );
}
