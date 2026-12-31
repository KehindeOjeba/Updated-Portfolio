import type { MetadataRoute } from "next";
import { projects } from "@/config/projects";
import { listNotes } from "@/lib/content";
import { siteUrl } from "@/lib/env";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const notes = await listNotes();
  const now = new Date();
  return [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: "monthly", priority: 1 },
    { url: `${siteUrl}/work`, lastModified: now, priority: 0.8 },
    { url: `${siteUrl}/about`, lastModified: now, priority: 0.7 },
    { url: `${siteUrl}/expertise`, lastModified: now, priority: 0.7 },
    { url: `${siteUrl}/contact`, lastModified: now, priority: 0.6 },
    { url: `${siteUrl}/projects`, lastModified: now, priority: 0.8 },
    { url: `${siteUrl}/notes`, lastModified: now, priority: 0.6 },
    { url: `${siteUrl}/apps`, lastModified: now, priority: 0.6 },
    ...projects.flatMap((p) => [
      { url: `${siteUrl}/projects/${p.slug}`, lastModified: now, priority: 0.8 },
      { url: `${siteUrl}/projects/${p.slug}/case-study`, lastModified: now, priority: 0.7 },
    ]),
    ...notes.map((n) => ({ url: `${siteUrl}/notes/${n.slug}`, lastModified: n.date ? new Date(n.date) : now, priority: 0.5 })),
  ];
}
