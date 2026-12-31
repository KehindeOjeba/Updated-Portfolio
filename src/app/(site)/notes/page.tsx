import type { Metadata } from "next";
import Link from "next/link";
import { listNotes } from "@/lib/content";

export const metadata: Metadata = {
	title: "Engineering notes",
	description: "Short write-ups of engineering decisions made while building the portfolio applications.",
	alternates: { canonical: "/notes" },
};

export default async function NotesIndex() {
	const notes = await listNotes();
	return (
		<div className="mx-auto max-w-[1200px] px-5 pb-28 pt-36 md:px-10">
			
		</div>
	);
}

// import type { Metadata } from "next";
// import Link from "next/link";
// import { listNotes } from "@/lib/content";

// export const metadata: Metadata = { title: "Engineering notes", description: "Short write-ups of engineering decisions made while building the portfolio applications.", alternates: { canonical: "/notes" } };

// export default async function NotesIndex() {
//   const notes = await listNotes();
//   return (
//     <div className="mx-auto max-w-[1200px] px-5 pb-28 pt-36 md:px-10">
//       <p className="label-mono mb-6">Engineering notes</p>
//       <h1 className="display text-[clamp(3.5rem,9vw,8rem)]">
//         Notes<span className="text-ember">.</span>
//       </h1>
//       <ul className="mt-16 border-t border-line">
//         {notes.map((n) => (
//           <li key={n.slug} className="border-b border-line" data-reveal>
//             <Link href={`/notes/${n.slug}`} className="group grid gap-4 py-10 md:grid-cols-12">
//               <p className="label-mono md:col-span-3">
//                 {n.date} · {n.readingMinutes} min read
//               </p>
//               <div className="md:col-span-9">
//                 <h2 className="display text-4xl transition-colors group-hover:text-ember md:text-5xl">{n.title}</h2>
//                 <p className="mt-3 max-w-2xl text-paper-2">{n.summary}</p>
//                 <ul className="mt-4 flex flex-wrap gap-2">
//                   {n.tags.map((t) => (
//                     <li key={t} className="rounded-full border border-line px-2.5 py-0.5 text-xs text-mute">
//                       {t}
//                     </li>
//                   ))}
//                 </ul>
//               </div>
//             </Link>
//           </li>
//         ))}
//       </ul>
//     </div>
//   );
// }
