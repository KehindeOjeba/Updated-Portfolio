import "server-only";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { marked } from "marked";

/**
 * Markdown content loader. Content is authored in the repository (trusted), parsed
 * at build/request time on the server, and shipped as static HTML — zero client JS.
 */
const ROOT = process.cwd();

export type Heading = { id: string; text: string };

function slugify(text: string) {
  return text.toLowerCase().replace(/<[^>]+>/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export function renderMarkdown(md: string): { html: string; headings: Heading[] } {
  const headings: Heading[] = [];
  const renderer = new marked.Renderer();
  renderer.heading = ({ tokens, depth }) => {
    const text = marked.Parser.parseInline(tokens);
    const id = slugify(text);
    if (depth === 2) headings.push({ id, text: text.replace(/<[^>]+>/g, "") });
    return `<h${depth} id="${id}">${text}</h${depth}>`;
  };
  const html = marked.parse(md, { renderer, gfm: true, async: false });
  return { html, headings };
}

/** Tiny front-matter parser: `key: value` lines between leading --- fences. */
export function parseFrontMatter(raw: string): { data: Record<string, string>; body: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw);
  if (!m) return { data: {}, body: raw };
  const data: Record<string, string> = {};
  for (const line of m[1]!.split(/\r?\n/)) {
    const i = line.indexOf(":");
    if (i > 0) data[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^"(.*)"$/, "$1");
  }
  return { data, body: raw.slice(m[0].length) };
}

export async function getCaseStudy(slug: string) {
  const raw = await readFile(path.join(ROOT, "docs", "case-studies", `${slug}.md`), "utf8").catch(() => null);
  if (raw === null) return null;
  return renderMarkdown(raw);
}

export type Note = { slug: string; title: string; summary: string; date: string; tags: string[]; readingMinutes: number };

export async function listNotes(): Promise<Note[]> {
  const dir = path.join(ROOT, "content", "notes");
  const files = (await readdir(dir).catch(() => [])).filter((f) => f.endsWith(".md"));
  const notes = await Promise.all(
    files.map(async (f) => {
      const { data, body } = parseFrontMatter(await readFile(path.join(dir, f), "utf8"));
      return {
        slug: f.replace(/\.md$/, ""),
        title: data.title ?? f,
        summary: data.summary ?? "",
        date: data.date ?? "",
        tags: (data.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean),
        readingMinutes: Math.max(1, Math.round(body.split(/\s+/).length / 220)),
      };
    }),
  );
  return notes.sort((a, b) => b.date.localeCompare(a.date));
}

export async function getNote(slug: string) {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const raw = await readFile(path.join(ROOT, "content", "notes", `${slug}.md`), "utf8").catch(() => null);
  if (raw === null) return null;
  const { data, body } = parseFrontMatter(raw);
  return { meta: { title: data.title ?? slug, summary: data.summary ?? "", date: data.date ?? "", tags: (data.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean) }, ...renderMarkdown(body) };
}
