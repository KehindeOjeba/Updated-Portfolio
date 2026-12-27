import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProject, projects } from "@/config/projects";
import { getCaseStudy } from "@/lib/content";
import { TellerWorldCaseStudy } from "@/components/projects/tellerworld-case-study";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]/case-study">): Promise<Metadata> {
  const p = getProject((await params).slug);
  if (!p) return {};
  if (p.slug === "tellerworld") {
    return {
      title: "TellerWorld | Enterprise Banking Operations Platform — Kehinde Ojeba",
      description: "Explore my frontend engineering contributions to TellerWorld, a multi-module enterprise banking operations platform developed and maintained across UBA, NOVA Bank, and Greenwich.",
      alternates: { canonical: "/projects/tellerworld/case-study" },
      openGraph: { title: "TellerWorld — Enterprise Banking Operations Platform", description: "A confidential frontend engineering case study across Teller, CSO and CSM." },
    };
  }
  return { title: `${p.name} — Case study`, description: `How ${p.name} was designed and engineered: ${p.tagline}`, alternates: { canonical: `/projects/${p.slug}/case-study` } };
}

export default async function CaseStudyPage({ params }: PageProps<"/projects/[slug]/case-study">) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  if (slug === "tellerworld") {
    return <TellerWorldCaseStudy project={project} />;
  }

  const study = await getCaseStudy(slug);
  if (!study) notFound();

  return (
    <article style={{ ["--accent" as string]: project.accent }} className="px-5 pb-28 pt-36 md:px-10">
      <div className="mx-auto max-w-[1600px]">
        <nav aria-label="Breadcrumb" className="label-mono mb-10 flex gap-2">
          <Link href="/projects" className="hover:text-paper">Projects</Link> <span aria-hidden>/</span>
          <Link href={`/projects/${slug}`} className="hover:text-paper">{project.name}</Link> <span aria-hidden>/</span>
          <span aria-current="page">Case study</span>
        </nav>
        <p className="label-mono mb-4" style={{ color: project.accent }}>Case study · {project.category}</p>
        <h1 className="display mt-4 max-w-5xl text-[clamp(3rem,7vw,7rem)]">{project.name}</h1>
        <p className="mt-6 max-w-3xl text-xl text-paper-2">{project.tagline}</p>

        <div className="mt-20 grid gap-16 lg:grid-cols-12">
          <aside className="lg:col-span-3">
            <nav aria-label="Case study contents" className="sticky top-24">
              <p className="label-mono mb-4">Contents</p>
              <ol className="space-y-2 text-sm">
                {study.headings.map((h, i) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} className="flex gap-3 text-mute transition-colors hover:text-paper">
                      <span className="font-mono text-[10px] text-mute-2">{String(i + 1).padStart(2, "0")}</span>
                      {h.text}
                    </a>
                  </li>
                ))}
              </ol>
              <Link href={project.appPath} className="mt-8 inline-flex rounded-full border border-line-strong px-4 py-2 text-sm hover:border-[var(--accent)]">
                Open {project.name} →
              </Link>
            </nav>
          </aside>
          {/* Markdown is authored in-repo (trusted) and rendered on the server. */}
          <div className="prose-editorial max-w-3xl lg:col-span-8" dangerouslySetInnerHTML={{ __html: study.html }} />
        </div>
      </div>
    </article>
  );
}
