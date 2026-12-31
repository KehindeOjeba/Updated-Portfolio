import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getNote, listNotes } from "@/lib/content";

export async function generateStaticParams() {
	return (await listNotes()).map((note) => ({ slug: note.slug }));
}

export async function generateMetadata({ params }: PageProps<"/notes/[slug]">): Promise<Metadata> {
	const { slug } = await params;
	const note = await getNote(slug);
	if (!note) return {};
	return {
		title: note.meta.title,
		description: note.meta.summary,
		alternates: { canonical: `/notes/${slug}` },
		openGraph: { type: "article", title: note.meta.title, description: note.meta.summary },
	};
}

export default async function NotePage({ params }: PageProps<"/notes/[slug]">) {
	const note = await getNote((await params).slug);
	if (!note) notFound();
	return (
		<article className="mx-auto max-w-3xl px-5 pb-28 pt-36 md:px-0">
			<Link href="/notes" className="label-mono hover:text-paper">← Engineering notes</Link>
			<p className="label-mono mt-10">{note.meta.date}</p>
			<h1 className="display mt-4 text-[clamp(2.8rem,6vw,5rem)]">{note.meta.title}</h1>
			<p className="mt-6 text-xl text-paper-2">{note.meta.summary}</p>
			<div className="prose-editorial mt-14" dangerouslySetInnerHTML={{ __html: note.html }} />
		</article>
	);
}

// import type { Metadata } from "next";
// import Link from "next/link";
// import { notFound } from "next/navigation";
// import { getNote, listNotes } from "@/lib/content";

// export async function generateStaticParams() {
//   return (await listNotes()).map((n) => ({ slug: n.slug }));
// }

// export async function generateMetadata({ params }: PageProps<"/notes/[slug]">): Promise<Metadata> {
//   const note = await getNote((await params).slug);
//   if (!note) return {};
//   return { title: note.meta.title, description: note.meta.summary, alternates: { canonical: `/notes/${(await params).slug}` }, openGraph: { type: "article", title: note.meta.title, description: note.meta.summary } };
// }

// export default async function NotePage({ params }: PageProps<"/notes/[slug]">) {
//   const note = await getNote((await params).slug);
//   if (!note) notFound();
//   return (
//     <article className="mx-auto max-w-3xl px-5 pb-28 pt-36 md:px-0">
//       <Link href="/notes" className="label-mono hover:text-paper">
//         ← Engineering notes
//       </Link>
//       <p className="label-mono mt-10">{note.meta.date}</p>
//       <h1 className="display mt-4 text-[clamp(2.8rem,6vw,5rem)]">{note.meta.title}</h1>
//       <p className="mt-6 text-xl text-paper-2">{note.meta.summary}</p>
//       <div className="prose-editorial mt-14" dangerouslySetInnerHTML={{ __html: note.html }} />
//     </article>
//   );
// }
