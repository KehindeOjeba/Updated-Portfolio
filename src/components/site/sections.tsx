import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { expertise, profile } from "@/config/profile";
import type { Note } from "@/lib/content";

export function SectionLabel({ n, children }: { n: string; children: ReactNode }) {
	return (
		<p className="label-mono mb-6 flex items-center gap-3" data-reveal>
			<span className="text-ember">{n}</span>
			<span className="h-px w-8 bg-line-strong" aria-hidden />
			{children}
		</p>
	);
}

function PlaceholderTag() {
	return <span className="ml-2 rounded-full border border-warn/40 px-2 py-0.5 align-middle font-mono text-[9px] uppercase tracking-widest text-warn">Placeholder</span>;
}

function ArchPortrait() {
	if (!profile.secondaryPhoto) return null;
	return (
		<figure className="relative mx-auto w-full max-w-[460px]" data-reveal>
			<div className="relative aspect-[1121/1412]">
				<div aria-hidden className="absolute inset-x-[6%] bottom-0 top-[22%] overflow-hidden rounded-t-full border border-line-strong" style={{ background: "radial-gradient(90% 70% at 50% 30%, #7d7466 0%, #4a443c 55%, #1a1a17 100%)" }}>
					<div className="absolute inset-0 opacity-[0.12] [background-image:repeating-linear-gradient(90deg,#efe9dd_0_1px,transparent_1px_22px)]" />
				</div>
				<svg aria-hidden viewBox="0 0 100 100" className="absolute -right-[4%] top-[14%] w-[30%] animate-[spin_40s_linear_infinite]">
					<circle cx="50" cy="50" r="48" fill="none" stroke="rgb(227 168 87 / 0.6)" strokeWidth="0.4" />
					<circle cx="50" cy="50" r="38" fill="none" stroke="rgb(227 168 87 / 0.5)" strokeWidth="2" strokeDasharray="0.3 3.6" />
				</svg>
				<Image src={profile.secondaryPhoto} alt={profile.secondaryPhotoAlt} fill sizes="(min-width: 1024px) 460px, 90vw" className="object-contain object-bottom [mask-image:linear-gradient(to_bottom,black_66%,transparent_94%)]" />
			</div>
			<figcaption className="mt-4 flex justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-mute">
				<span>{profile.fullName}</span><span>{profile.location}</span>
			</figcaption>
		</figure>
	);
}

export function AboutSection() {
	return (
		<section id="about" aria-labelledby="about-title" className="overflow-x-clip border-t border-line px-5 py-28 md:px-14 md:py-40">
			<div className="mx-auto grid max-w-[1600px] items-center gap-16 lg:grid-cols-12">
				<div className="lg:col-span-5"><ArchPortrait /></div>
				<div className="lg:col-span-6 lg:col-start-7">
					<SectionLabel n="02">About</SectionLabel>
					<h2 id="about-title" className="display text-[clamp(2.6rem,5.5vw,5.2rem)]" data-reveal-lines>
						{["Built where", "reliability", "isn’t optional."].map((line, i) => <span key={line} className="block overflow-hidden pb-[0.08em]"><span data-line className={`block ${i === 1 ? "italic text-ember" : ""}`}>{line}</span></span>)}
					</h2>
					<div className="mt-10 space-y-6 text-lg leading-relaxed text-paper-2">{profile.biography.map((paragraph, i) => <p key={i} data-reveal>{paragraph}</p>)}</div>
					<dl className="mt-12 grid border-t border-line sm:grid-cols-2 sm:gap-x-10">
						{[["Focus", "Frontend architecture · full-stack products"], ["Location", profile.location], ["Status", profile.availability], ["Stack", "React · Next.js · TypeScript · PostgreSQL"]].map(([label, value]) => <div key={label} className="flex justify-between gap-6 border-b border-line py-4" data-reveal><dt className="label-mono">{label}</dt><dd className="text-right text-sm">{value}</dd></div>)}
					</dl>
					<div className="mt-10 grid gap-8 sm:grid-cols-2" data-reveal>
						<div className="space-y-3"><p className="label-mono">Education</p>{profile.education.map((item, i) => <div key={i} className="text-sm"><p>{item.qualification}{item.placeholder ? <PlaceholderTag /> : null}</p><p className="text-mute">{item.institution} · {item.period}</p></div>)}</div>
						{profile.certifications.length > 0 ? <div className="space-y-3"><p className="label-mono">Coursework</p>{profile.certifications.map((item, i) => <p key={i} className="text-sm">{item.name.replace(" (coursework)", "")}<span className="block text-mute">{item.issuer} · {item.year}</span></p>)}</div> : null}
					</div>
				</div>
			</div>
		</section>
	);
}

export function ExpertiseSection() {
	return (
		<section id="expertise" aria-labelledby="expertise-title" className="border-t border-line bg-ink-2/40 px-5 py-28 md:px-10 md:py-40">
			<div className="mx-auto max-w-[1600px]">
				<div className="grid gap-8 lg:grid-cols-12"><div className="lg:col-span-5"><SectionLabel n="03">Technical expertise</SectionLabel><h2 id="expertise-title" className="display text-[clamp(2.6rem,5vw,4.5rem)]" data-reveal>A toolkit chosen <em className="text-ember">for correctness.</em></h2></div><p className="self-end text-paper-2 lg:col-span-5 lg:col-start-8" data-reveal>The tools I use professionally, plus the stack this repository is built on. Open the code, the tests and the case studies to see how they are used.</p></div>
				<ol className="mt-16 border-t border-line">{expertise.map((group, i) => <li key={group.group} className="group grid gap-4 border-b border-line py-8 transition-colors hover:bg-ink-2 md:grid-cols-12 md:gap-8 md:px-4" data-reveal><span className="font-mono text-xs text-mute md:col-span-1">0{i + 1}</span><div className="md:col-span-4"><h3 className="display text-3xl transition-colors group-hover:text-ember md:text-4xl">{group.group}</h3><p className="mt-2 text-sm text-mute">{group.summary}</p></div><ul className="flex flex-wrap content-start gap-2 md:col-span-7">{group.items.map((item) => <li key={item} className="rounded-full border border-line-strong px-3 py-1.5 text-sm text-paper-2">{item}</li>)}</ul></li>)}</ol>
			</div>
		</section>
	);
}

export function ExperienceSection() {
	return (
		<section id="experience" aria-labelledby="experience-title" className="border-t border-line px-5 py-28 md:px-10 md:py-40">
			<div className="mx-auto grid max-w-[1600px] gap-12 lg:grid-cols-12">
				<div className="lg:col-span-4">
          <h2 id="experience-title" className="display text-[clamp(2.6rem,5vw,4.5rem)]" data-reveal>Where I&apos;ve <em className="text-ember">shipped.</em></h2>{profile.cvPath ? <a href={profile.cvPath} download className="mt-8 inline-flex items-center gap-2 rounded-full border border-line-strong px-5 py-2.5 text-sm hover:border-paper" data-reveal>Download CV <span aria-hidden>↓</span></a> : <p className="mt-8 text-xs text-mute" data-reveal>CV download appears once <code className="font-mono">profile.cvPath</code> is set.</p>}</div>
				<ol className="lg:col-span-8">{profile.experience.map((item, i) => <li key={i} className="grid gap-4 border-t border-line py-8 md:grid-cols-8" data-reveal><p className="font-mono text-xs uppercase tracking-widest text-mute md:col-span-2">{item.period}</p><div className="md:col-span-6"><h3 className="text-xl font-medium">{item.role} <span className="text-mute">· {item.organisation}</span>{item.placeholder ? <PlaceholderTag /> : null}</h3>{item.url || item.location ? <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] text-mute">{item.location}{item.url ? <a href={item.url} target="_blank" rel="noreferrer" className="link-underline text-ember">{item.url.replace(/^https?:\/\//, "").replace(/\/$/, "")} ↗</a> : null}</p> : null}<p className="mt-3 text-paper-2">{item.summary}</p><ul className="mt-4 space-y-1.5 text-sm text-mute">{item.highlights.map((highlight, j) => <li key={j} className="flex gap-3"><span aria-hidden className="mt-2.5 h-px w-3 shrink-0 bg-ember" />{highlight}</li>)}</ul></div></li>)}</ol>
			</div>
		</section>
	);
}

export function NotesSection({ notes: _notes }: { notes: Note[] }) {
	return (
		<section id="notes" aria-labelledby="notes-title" className="border-t border-line px-5 py-28 md:px-10 md:py-40">
			{/* <div className="mx-auto max-w-[1600px]"><div className="flex flex-col justify-between gap-6 md:flex-row md:items-end"><div><SectionLabel n="05">Engineering notes</SectionLabel><h2 id="notes-title" className="display text-[clamp(2.6rem,5vw,4.5rem)]" data-reveal>Decisions, <em className="text-ember">written down.</em></h2></div><Link href="/notes" className="link-underline self-start text-sm md:self-end" data-reveal>All notes →</Link></div>
				<ul className={`mt-14 grid gap-px overflow-hidden rounded-[3px] border border-line bg-line ${notes.length >= 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>{notes.slice(0, 3).map((note) => <li key={note.slug} className="bg-ink" data-reveal><Link href={`/notes/${note.slug}`} className="group flex h-full flex-col p-7 transition-colors hover:bg-ink-2"><p className="label-mono">{note.date} · {note.readingMinutes} min</p><h3 className="display mt-6 text-3xl leading-tight transition-colors group-hover:text-ember">{note.title}</h3><p className="mt-4 text-sm text-mute">{note.summary}</p><span className="mt-auto pt-8 text-sm text-paper-2">Read <span aria-hidden className="inline-block transition-transform group-hover:translate-x-1">→</span></span></Link></li>)}</ul>
			</div> */}
		</section>
	);
}

export function SiteFooter() {
	const links = [profile.contact.github ? { href: profile.contact.github, label: "GitHub" } : null, profile.contact.linkedin ? { href: profile.contact.linkedin, label: "LinkedIn" } : null, profile.contact.x ? { href: profile.contact.x, label: "X" } : null].filter((link): link is { href: string; label: string } => link !== null);
	return <footer className="border-t border-line px-5 py-10 md:px-10"><div className="mx-auto flex max-w-[1600px] flex-col gap-6 text-sm text-mute md:flex-row md:items-center md:justify-between"><p>© {new Date().getFullYear()} {profile.fullName}. Designed and engineered from scratch.</p><nav aria-label="Footer" className="flex flex-wrap gap-6"><Link href="/projects" className="link-underline hover:text-paper">Projects</Link><Link href="/notes" className="link-underline hover:text-paper">Notes</Link><Link href="/apps" className="link-underline hover:text-paper">Apps</Link>{links.map((link) => <a key={link.label} href={link.href} target="_blank" rel="noreferrer" className="link-underline hover:text-paper">{link.label}</a>)}</nav></div></footer>;
}

// import Link from "next/link";
// import { expertise, profile } from "@/config/profile";
// import type { Note } from "@/lib/content";
// import Image from "next/image";

// export function SectionLabel({ n, children }: { n: string; children: React.ReactNode }) {
//   return (
//     <p className="label-mono mb-6 flex items-center gap-3" data-reveal>
//       <span className="text-ember">{n}</span>
//       <span className="h-px w-8 bg-line-strong" aria-hidden />
//       {children}
//     </p>
//   );
// }

// function PlaceholderTag() {
//   return <span className="ml-2 rounded-full border border-warn/40 px-2 py-0.5 align-middle font-mono text-[9px] uppercase tracking-widest text-warn">Placeholder</span>;
// }

// /** Cut-out portrait standing in an arched "window"; the head breaks out over the top edge. */
// function ArchPortrait() {
//   if (!profile.secondaryPhoto) return null;
//   return (
//     <figure className="relative mx-auto w-full max-w-[460px]" data-reveal>
//       <div className="relative aspect-[1121/1412]">
//         <div
//           aria-hidden
//           className="absolute inset-x-[6%] bottom-0 top-[22%] overflow-hidden rounded-t-full border border-line-strong"
//           style={{ background: "radial-gradient(90% 70% at 50% 30%, #7d7466 0%, #4a443c 55%, #1a1a17 100%)" }}
//         >
//           <div className="absolute inset-0 opacity-[0.12] [background-image:repeating-linear-gradient(90deg,#efe9dd_0_1px,transparent_1px_22px)]" />
//         </div>
//         <svg aria-hidden viewBox="0 0 100 100" className="absolute -right-[4%] top-[14%] w-[30%] animate-[spin_40s_linear_infinite]">
//           <circle cx="50" cy="50" r="48" fill="none" stroke="rgb(227 168 87 / 0.6)" strokeWidth="0.4" />
//           <circle cx="50" cy="50" r="38" fill="none" stroke="rgb(227 168 87 / 0.5)" strokeWidth="2" strokeDasharray="0.3 3.6" />
//         </svg>
//         <Image
//           src={profile.secondaryPhoto}
//           alt={profile.secondaryPhotoAlt}
//           fill
//           sizes="(min-width: 1024px) 460px, 90vw"
//           className="object-contain object-bottom [mask-image:linear-gradient(to_bottom,black_66%,transparent_94%)]"
//         />
//       </div>
//       <figcaption className="mt-4 flex justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-mute">
//         <span>{profile.fullName}</span>
//         <span>{profile.location}</span>
//       </figcaption>
//     </figure>
//   );
// }

// export function AboutSection() {
//   return (
//     <section id="about" aria-labelledby="about-title" className="overflow-x-clip border-t border-line px-5 py-28 md:px-14 md:py-40">
//       <div className="mx-auto grid max-w-[1600px] items-center gap-16 lg:grid-cols-12">
//         <div className="lg:col-span-5">
//           <ArchPortrait />
//         </div>
//         <div className="lg:col-span-6 lg:col-start-7">
//           <SectionLabel n="02">About</SectionLabel>
//           <h2 id="about-title" className="display text-[clamp(2.6rem,5.5vw,5.2rem)]" data-reveal-lines>
//             {["Built where", "reliability", "isn’t optional."].map((line, i) => (
//               <span key={i} className="block overflow-hidden pb-[0.08em]">
//                 <span data-line className={`block ${i === 1 ? "italic text-ember" : ""}`}>
//                   {line}
//                 </span>
//               </span>
//             ))}
//           </h2>
//           <div className="mt-10 space-y-6 text-lg leading-relaxed text-paper-2">
//             {profile.biography.map((p, i) => (
//               <p key={i} data-reveal>
//                 {p}
//               </p>
//             ))}
//           </div>
//           <dl className="mt-12 grid border-t border-line sm:grid-cols-2 sm:gap-x-10">
//             {[
//               ["Focus", "Frontend architecture · full-stack products"],
//               ["Location", profile.location],
//               ["Status", profile.availability],
//               ["Stack", "React · Next.js · TypeScript · PostgreSQL"],
//             ].map(([k, v]) => (
//               <div key={k} className="flex justify-between gap-6 border-b border-line py-4" data-reveal>
//                 <dt className="label-mono">{k}</dt>
//                 <dd className="text-right text-sm">{v}</dd>
//               </div>
//             ))}
//           </dl>
//           <div className="mt-10 grid gap-8 sm:grid-cols-2" data-reveal>
//             <div className="space-y-3">
//             <p className="label-mono">Education</p>
//             {profile.education.map((e, i) => (
//               <div key={i} className="text-sm">
//                 <p>
//                   {e.qualification}
//                   {e.placeholder ? <PlaceholderTag /> : null}
//                 </p>
//                 <p className="text-mute">
//                   {e.institution} · {e.period}
//                 </p>
//               </div>
//             ))}
//             </div>
//             {profile.certifications.length > 0 ? (
//               <div className="space-y-3">
//                 <p className="label-mono">Coursework</p>
//                 {profile.certifications.map((c, i) => (
//                   <p key={i} className="text-sm">
//                     {c.name.replace(" (coursework)", "")} <span className="block text-mute">{c.issuer} · {c.year}</span>
//                   </p>
//                 ))}
//               </div>
//             ) : null}
//           </div>
//         </div>
//       </div>
//     </section>
//   );
// }

// export function ExpertiseSection() {
//   return (
//     <section id="expertise" aria-labelledby="expertise-title" className="border-t border-line bg-ink-2/40 px-5 py-28 md:px-10 md:py-40">
//       <div className="mx-auto max-w-[1600px]">
//         <div className="grid gap-8 lg:grid-cols-12">
//           <div className="lg:col-span-5">
//             <SectionLabel n="03">Technical expertise</SectionLabel>
//             <h2 id="expertise-title" className="display text-[clamp(2.6rem,5vw,4.5rem)]" data-reveal>
//               A toolkit chosen <em className="text-ember">for correctness.</em>
//             </h2>
//           </div>
//           <p className="self-end text-paper-2 lg:col-span-5 lg:col-start-8" data-reveal>
//             The tools I use professionally, plus the stack this repository is built on. Open the code, the tests and the case studies to see how they are used.
//           </p>
//         </div>
//         <ol className="mt-16 border-t border-line">
//           {expertise.map((g, i) => (
//             <li key={g.group} className="group grid gap-4 border-b border-line py-8 transition-colors hover:bg-ink-2 md:grid-cols-12 md:gap-8 md:px-4" data-reveal>
//               <span className="font-mono text-xs text-mute md:col-span-1">0{i + 1}</span>
//               <div className="md:col-span-4">
//                 <h3 className="display text-3xl transition-colors group-hover:text-ember md:text-4xl">{g.group}</h3>
//                 <p className="mt-2 text-sm text-mute">{g.summary}</p>
//               </div>
//               <ul className="flex flex-wrap content-start gap-2 md:col-span-7">
//                 {g.items.map((item) => (
//                   <li key={item} className="rounded-full border border-line-strong px-3 py-1.5 text-sm text-paper-2">
//                     {item}
//                   </li>
//                 ))}
//               </ul>
//             </li>
//           ))}
//         </ol>
//       </div>
//     </section>
//   );
// }

// export function ExperienceSection() {
//   return (
//     <section id="experience" aria-labelledby="experience-title" className="border-t border-line px-5 py-28 md:px-10 md:py-40">
//       <div className="mx-auto grid max-w-[1600px] gap-12 lg:grid-cols-12">
//         <div className="lg:col-span-4">
//           <SectionLabel n="04">Experience</SectionLabel>
//           <h2 id="experience-title" className="display text-[clamp(2.6rem,5vw,4.5rem)]" data-reveal>
//             Where I&apos;ve <em className="text-ember">shipped.</em>
//           </h2>
//           {profile.cvPath ? (
//             <a href={profile.cvPath} download className="mt-8 inline-flex items-center gap-2 rounded-full border border-line-strong px-5 py-2.5 text-sm hover:border-paper" data-reveal>
//               Download CV <span aria-hidden>↓</span>
//             </a>
//           ) : (
//             <p className="mt-8 text-xs text-mute" data-reveal>
//               CV download appears once <code className="font-mono">profile.cvPath</code> is set.
//             </p>
//           )}
//         </div>
//         <ol className="lg:col-span-8">
//           {profile.experience.map((e, i) => (
//             <li key={i} className="grid gap-4 border-t border-line py-8 md:grid-cols-8" data-reveal>
//               <p className="font-mono text-xs uppercase tracking-widest text-mute md:col-span-2">{e.period}</p>
//               <div className="md:col-span-6">
//                 <h3 className="text-xl font-medium">
//                   {e.role} <span className="text-mute">· {e.organisation}</span>
//                   {e.placeholder ? <PlaceholderTag /> : null}
//                 </h3>
//                 {e.url || e.location ? (
//                   <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] text-mute">
//                     {e.location}
//                     {e.url ? (
//                       <a href={e.url} target="_blank" rel="noreferrer" className="link-underline text-ember">
//                         {e.url.replace(/^https?:\/\//, "").replace(/\/$/, "")} ↗
//                       </a>
//                     ) : null}
//                   </p>
//                 ) : null}
//                 <p className="mt-3 text-paper-2">{e.summary}</p>
//                 <ul className="mt-4 space-y-1.5 text-sm text-mute">
//                   {e.highlights.map((h, j) => (
//                     <li key={j} className="flex gap-3">
//                       <span aria-hidden className="mt-2.5 h-px w-3 shrink-0 bg-ember" />
//                       {h}
//                     </li>
//                   ))}
//                 </ul>
//               </div>
//             </li>
//           ))}
//         </ol>
//       </div>
//     </section>
//   );
// }

// export function NotesSection({ notes }: { notes: Note[] }) {
//   return (
//     <section id="notes" aria-labelledby="notes-title" className="border-t border-line px-5 py-28 md:px-10 md:py-40">
//       <div className="mx-auto max-w-[1600px]">
//         <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
//           <div>
//             <SectionLabel n="05">Engineering notes</SectionLabel>
//             <h2 id="notes-title" className="display text-[clamp(2.6rem,5vw,4.5rem)]" data-reveal>
//               Decisions, <em className="text-ember">written down.</em>
//             </h2>
//           </div>
//           <Link href="/notes" className="link-underline self-start text-sm md:self-end" data-reveal>
//             All notes →
//           </Link>
//         </div>
//         <ul className={`mt-14 grid gap-px overflow-hidden rounded-[3px] border border-line bg-line ${notes.length >= 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
//           {notes.slice(0, 3).map((n) => (
//             <li key={n.slug} className="bg-ink" data-reveal>
//               <Link href={`/notes/${n.slug}`} className="group flex h-full flex-col p-7 transition-colors hover:bg-ink-2">
//                 <p className="label-mono">
//                   {n.date} · {n.readingMinutes} min
//                 </p>
//                 <h3 className="display mt-6 text-3xl leading-tight transition-colors group-hover:text-ember">{n.title}</h3>
//                 <p className="mt-4 text-sm text-mute">{n.summary}</p>
//                 <span className="mt-auto pt-8 text-sm text-paper-2">
//                   Read <span aria-hidden className="inline-block transition-transform group-hover:translate-x-1">→</span>
//                 </span>
//               </Link>
//             </li>
//           ))}
//         </ul>
//       </div>
//     </section>
//   );
// }

// export function SiteFooter() {
//   const links = [
//     profile.contact.github ? { href: profile.contact.github, label: "GitHub" } : null,
//     profile.contact.linkedin ? { href: profile.contact.linkedin, label: "LinkedIn" } : null,
//     profile.contact.x ? { href: profile.contact.x, label: "X" } : null,
//   ].filter((l): l is { href: string; label: string } => l !== null);
//   return (
//     <footer className="border-t border-line px-5 py-10 md:px-10">
//       <div className="mx-auto flex max-w-[1600px] flex-col gap-6 text-sm text-mute md:flex-row md:items-center md:justify-between">
//         <p>
//           © {new Date().getFullYear()} {profile.fullName}. Designed and engineered from scratch.
//         </p>
//         <nav aria-label="Footer" className="flex flex-wrap gap-6">
//           <Link href="/projects" className="link-underline hover:text-paper">
//             Projects
//           </Link>
//           <Link href="/notes" className="link-underline hover:text-paper">
//             Notes
//           </Link>
//           <Link href="/apps" className="link-underline hover:text-paper">
//             Apps
//           </Link>
//           {links.map((l) => (
//             <a key={l.label} href={l.href} target="_blank" rel="noreferrer" className="link-underline hover:text-paper">
//               {l.label}
//             </a>
//           ))}
//         </nav>
//       </div>
//     </footer>
//   );
// }
