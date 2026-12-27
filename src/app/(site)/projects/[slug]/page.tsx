import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getProject, projects } from "@/config/projects";
import { ProjectGlyph } from "@/components/site/project-glyph";
import { DEMO_PERSONAS, type DemoPersona } from "@/lib/auth/demo";
import { DemoLoginButton } from "@/components/apps/demo-login-button";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const p = getProject((await params).slug);
  if (!p) return {};
  return { title: p.name, description: p.summary, alternates: { canonical: `/projects/${p.slug}` }, openGraph: { title: `${p.name} — ${p.category}`, description: p.tagline } };
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();
  if (slug === "tellerworld") redirect("/projects/tellerworld/case-study");
  if (slug === "kensmadeit") redirect("/projects/kensmadeit/case-study");
  const idx = projects.findIndex((p) => p.slug === project.slug);
  const next = projects[(idx + 1) % projects.length]!;

  return (
    <article style={{ ["--accent" as string]: project.accent }}>
      <header className="relative overflow-hidden px-5 pb-20 pt-36 md:px-10">
        <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 aspect-square w-[700px] rounded-full opacity-40" style={{ background: `radial-gradient(closest-side, ${project.accent}55, transparent 70%)` }} />
        <div className="relative mx-auto max-w-[1600px]">
          <nav aria-label="Breadcrumb" className="label-mono mb-10 flex gap-2">
            <Link href="/projects" className="hover:text-paper">Projects</Link> <span aria-hidden>/</span> <span aria-current="page">{project.index}</span>
          </nav>
          <p className="label-mono" style={{ color: project.accent }}>{project.category}</p>
          <h1 className="display mt-4 text-[clamp(4rem,11vw,11rem)]">{project.name}</h1>
          <p className="mt-6 max-w-3xl text-balance text-xl text-paper-2 md:text-2xl">{project.tagline}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href={project.appPath} className="inline-flex items-center gap-2 rounded-full bg-paper px-6 py-3 text-sm font-medium text-ink">
              Open the app <span aria-hidden>→</span>
            </Link>
            <Link href={`/projects/${project.slug}/case-study`} className="inline-flex items-center gap-2 rounded-full border border-line-strong px-6 py-3 text-sm hover:border-[var(--accent)]">
              Read the case study
            </Link>
            {project.githubUrl ? (
              <a href={project.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-line-strong px-6 py-3 text-sm hover:border-paper">
                Source on GitHub ↗
              </a>
            ) : null}
            {project.liveUrl ? (
              <a href={project.liveUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-line-strong px-6 py-3 text-sm hover:border-paper">
                Live demo ↗
              </a>
            ) : null}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1600px] px-5 md:px-10">
        <div data-image-reveal className="aspect-[16/7] overflow-hidden rounded-[3px] border border-line bg-ink-2">
          {project.screenshots?.length ? (
            <div className="grid h-full grid-cols-3 gap-px bg-line">
              {project.screenshots.map((src, index) => (
                <div key={src} className="relative min-h-0 overflow-hidden bg-ink">
                  <Image
                    src={src}
                    alt={`${project.name} screenshot ${index + 1}`}
                    fill
                    sizes="(min-width: 1024px) 33vw, 100vw"
                    className="object-cover object-top"
                  />
                </div>
              ))}
            </div>
          ) : (
            <ProjectGlyph slug={project.slug} accent={project.accent} />
          )}
        </div>

        <section aria-labelledby="overview" className="grid gap-12 border-b border-line py-24 lg:grid-cols-12">
          <h2 id="overview" className="label-mono lg:col-span-3">Overview</h2>
          <p className="text-2xl leading-relaxed text-paper-2 lg:col-span-8" data-reveal>{project.summary}</p>
        </section>

        <section aria-labelledby="capabilities" className="grid gap-12 border-b border-line py-24 lg:grid-cols-12">
          <h2 id="capabilities" className="label-mono lg:col-span-3">Capabilities</h2>
          <ul className="grid gap-px overflow-hidden rounded-[3px] border border-line bg-line sm:grid-cols-2 lg:col-span-9 lg:grid-cols-3">
            {project.capabilities.map((c, i) => (
              <li key={c} className="bg-ink p-6" data-reveal>
                <span className="font-mono text-xs" style={{ color: project.accent }}>{String(i + 1).padStart(2, "0")}</span>
                <p className="mt-3 text-lg">{c}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="engineering" className="grid gap-12 border-b border-line py-24 lg:grid-cols-12">
          <h2 id="engineering" className="label-mono lg:col-span-3">Engineering highlights</h2>
          <div className="space-y-10 lg:col-span-8">
            {project.engineering.map((e) => (
              <div key={e.title} data-reveal>
                <h3 className="display text-4xl">{e.title}</h3>
                <p className="mt-3 max-w-2xl text-paper-2">{e.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="stack" className="grid gap-12 border-b border-line py-24 lg:grid-cols-12">
          <h2 id="stack" className="label-mono lg:col-span-3">Stack</h2>
          <ul className="flex flex-wrap gap-2 lg:col-span-9">
            {project.stack.map((s) => (
              <li key={s} className="rounded-full border border-line-strong px-4 py-2 text-sm">{s}</li>
            ))}
          </ul>
        </section>

        {/* <section aria-labelledby="try" className="grid gap-12 py-24 lg:grid-cols-12">
          <h2 id="try" className="label-mono lg:col-span-3">Try it</h2>
          <div className="lg:col-span-9">
            <p className="max-w-2xl text-paper-2">Sign in instantly as a seeded demonstration persona. All data is fictional and can be reset with <code className="font-mono text-sm">npm run db:seed</code>.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              {project.personas.map((p) => (
                <DemoLoginButton key={p.persona} persona={p.persona as DemoPersona} next={project.appPath} label={`Continue as ${DEMO_PERSONAS[p.persona as DemoPersona].label}`} />
              ))}
            </div>
          </div>
        </section> */}

        {slug === "kensmadeit" ? (
          <section aria-labelledby="screenshots" className="grid gap-12 py-24 lg:grid-cols-12">
            <h2 id="screenshots" className="label-mono lg:col-span-3">Screenshots</h2>
            <div className="grid grid-cols-1 gap-4 lg:col-span-9 lg:grid-cols-2">
              <div className="aspect-video overflow-hidden rounded-[3px] border border-line">
                <Image src="/kensmadeit/kensmadeit-1.png" alt="Screenshot 1" width={1920} height={1080} className="object-cover" priority />
              </div>
              <div className="aspect-video overflow-hidden rounded-[3px] border border-line">
                <Image src="/kensmadeit/kensmadeit-2.png" alt="Screenshot 2" width={1920} height={1080} className="object-cover" priority />
              </div>
              <div className="aspect-video overflow-hidden rounded-[3px] border border-line">
                <Image src="/kensmadeit/kensmadeit-3.png" alt="Screenshot 3" width={1920} height={1080} className="object-cover" priority />
              </div>
              <div className="aspect-video overflow-hidden rounded-[3px] border border-line">
                <Image src="/kensmadeit/kensmadeit-4.png" alt="Screenshot 4" width={1920} height={1080} className="object-cover" priority />
              </div>
            </div>
          </section>
        ) : null}
      </div>

      <Link href={`/projects/${next.slug}`} className="group block border-t border-line px-5 py-20 md:px-10" style={{ ["--accent" as string]: next.accent }}>
        <div className="mx-auto max-w-[1600px]">
          <p className="label-mono">Next project</p>
          <p className="display mt-4 text-[clamp(3rem,8vw,8rem)] transition-colors group-hover:text-[var(--accent)]">
            {next.name} <span aria-hidden className="inline-block transition-transform group-hover:translate-x-4">→</span>
          </p>
        </div>
      </Link>
    </article>
  );
}
