/**
 * The agent files a docs site serves: `/llms.txt`, `/llms-full.txt`, and a Markdown copy of each
 * page. Pure functions over the site's docs entries; the site's routes read the collection and pass
 * it in, so this module imports nothing from Astro.
 */

import type { SidebarGroup } from "../types.ts";
import { llmsSearchSection, markdownSearchSection } from "./agentSearch.ts";
import { docsPath, flatSidebarItems } from "./sidebar.ts";

/** The fields of a `docs` collection entry (`docsCollection`) these files read. */
export interface DocEntry {
  readonly id: string;
  readonly filePath?: string | undefined;
  readonly body?: string | undefined;
  readonly data: {
    readonly title: string;
    readonly description?: string | undefined;
    readonly draft?: boolean | undefined;
  };
}

/** What the agent files say about the site. */
export interface LlmsSite {
  readonly name: string;
  /** The deployed origin, without a trailing slash. */
  readonly url: string;
  readonly description: string;
  /** The paragraph under llms.txt's summary line. */
  readonly intro: string;
  /** The line under llms-full.txt's summary line. */
  readonly fullIntro: string;
  readonly sidebar: ReadonlyArray<SidebarGroup>;
  /**
   * The site's search endpoint for agents (`SiteIdentity.search`). When set, each file opens on a
   * Search section that names it.
   */
  readonly search?: string | undefined;
}

type LlmsDoc = {
  readonly slug: string;
  readonly markdownPath: string;
  readonly title: string;
  readonly description: string;
  readonly url: string;
  readonly body: string;
};

export function textResponse(body: string): Response {
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}

// The dev server sends this type; a static build drops it, and the host types the file by its
// extension (`vercel.json` names text/markdown for `.md`).
export function markdownResponse(body: string): Response {
  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
    },
  });
}

/**
 * Where a docs page's Markdown copy is served, mirroring the corpus: `effect/boxes.md` at
 * `/docs/effect/boxes.md`, and the section page `start/index.md` at `/docs/start/index.md`, as the
 * llms.txt proposal names a copy of a URL without a file name. The corpus links its pages as
 * relative `.md` paths, so every link in a copy resolves as written.
 */
export function markdownPath(entry: DocEntry): string {
  return entry.filePath?.endsWith("/index.md") === true
    ? `/docs/${entry.id}/index.md`
    : `/docs/${entry.id}.md`;
}

/**
 * Each page's Markdown copy: the Search section when the site has one, its title and description,
 * then its source body. A section page's copy is served at both `/docs/start/index.md` and
 * `/docs/start.md`.
 */
export function renderMarkdownPages(
  site: LlmsSite,
  entries: ReadonlyArray<DocEntry>,
): ReadonlyArray<{ readonly path: string; readonly body: string }> {
  const search =
    site.search === undefined ? [] : [markdownSearchSection(site.search, site.url), ""];
  return orderedDocs(site, entries).flatMap((doc) => {
    const body = `${[
      ...search,
      `# ${doc.title}`,
      "",
      doc.description ? `> ${doc.description}` : "",
      "",
      doc.body,
    ]
      .filter((line, index, lines) => line !== "" || lines[index - 1] !== "")
      .join("\n")
      .trim()}\n`;
    // A section page's HTML URL is `/docs/start`, so "add .md to any page URL" (the search note)
    // reaches `/docs/start.md`: it serves the copy at `/docs/start/index.md`, with its relative
    // links made absolute, as they would otherwise resolve one folder up.
    const section = doc.markdownPath.endsWith("/index.md")
      ? [
          {
            path: `${doc.markdownPath.slice(0, -"/index.md".length)}.md`,
            body: absoluteLinks(body, doc.markdownPath),
          },
        ]
      : [];
    return [{ path: doc.markdownPath, body }, ...section];
  });
}

/**
 * Rewrites the relative link targets of a Markdown copy served at `path` as root-relative paths,
 * outside fenced code, so the copy reads the same from another URL.
 */
function absoluteLinks(body: string, path: string): string {
  const base = new URL(path, "https://site.invalid");
  let fenced = false;
  return body
    .split("\n")
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
      if (fenced) return line;
      return line.replace(/\]\(([^)\s]+)/g, (match, target: string) => {
        if (/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(target)) return match;
        const resolved = new URL(target, base);
        return `](${resolved.pathname}${resolved.hash}`;
      });
    })
    .join("\n");
}

export function renderLlmsIndex(site: LlmsSite, entries: ReadonlyArray<DocEntry>): string {
  const docs = orderedDocs(site, entries);
  const bySlug = new Map(docs.map((doc) => [doc.slug, doc]));
  const lines: string[] = [`# ${site.name}`, "", `> ${site.description}`, "", site.intro];
  if (site.search !== undefined) lines.push("", llmsSearchSection(site.search));

  for (const group of site.sidebar) {
    const groupDocs = group.items.flatMap((item) => bySlug.get(item.slug) ?? []);
    if (groupDocs.length === 0) continue;
    lines.push("", `## ${group.label}`, "");
    for (const doc of groupDocs) {
      lines.push(`- [${doc.title}](${site.url}${doc.markdownPath}): ${doc.description}`);
    }
  }

  // A published page the sidebar leaves out (one the "AI context" group links) is still a page.
  const listed = new Set(flatSidebarItems(site.sidebar).map((item) => item.slug));
  const unlisted = docs.filter((doc) => !listed.has(doc.slug));
  if (unlisted.length > 0) {
    lines.push("", "## More", "");
    for (const doc of unlisted) {
      lines.push(`- [${doc.title}](${site.url}${doc.markdownPath}): ${doc.description}`);
    }
  }

  lines.push(
    "",
    "## Optional",
    "",
    `- [Full documentation](${site.url}/llms-full.txt): Every page above, concatenated into one file.`,
  );

  return `${lines.join("\n").trimEnd()}\n`;
}

export function renderLlmsFull(site: LlmsSite, entries: ReadonlyArray<DocEntry>): string {
  const pages = orderedDocs(site, entries).map((doc) =>
    [
      `# ${doc.title}`,
      "",
      `URL: ${doc.url}`,
      doc.description ? `Description: ${doc.description}` : "",
      "",
      doc.body,
    ]
      .filter(Boolean)
      .join("\n")
      .trim(),
  );

  return `${[
    `# ${site.name} Documentation`,
    "",
    `> ${site.description}`,
    "",
    site.fullIntro,
    "",
    ...(site.search === undefined ? [] : [llmsSearchSection(site.search), ""]),
    ...pages.flatMap((page) => ["---", "", page, ""]),
  ]
    .join("\n")
    .trimEnd()}\n`;
}

/** The published pages, in sidebar order, then the rest by id. */
function orderedDocs(site: LlmsSite, entries: ReadonlyArray<DocEntry>): ReadonlyArray<LlmsDoc> {
  const published = entries.filter((entry) => entry.data.draft !== true);
  const entriesBySlug = new Map(published.map((entry) => [entry.id, entry]));
  const sidebarSlugs = flatSidebarItems(site.sidebar).map((item) => item.slug);
  const sidebarSlugSet = new Set(sidebarSlugs);
  const orderedEntries = [
    ...sidebarSlugs.flatMap((slug) => entriesBySlug.get(slug) ?? []),
    ...published
      .filter((entry) => !sidebarSlugSet.has(entry.id))
      .sort((a, b) => a.id.localeCompare(b.id)),
  ];

  return orderedEntries.map((entry) => ({
    slug: entry.id,
    markdownPath: markdownPath(entry),
    title: entry.data.title,
    description: entry.data.description ?? "",
    url: `${site.url}${docsPath(entry.id)}`,
    body: sourceBody(entry),
  }));
}

function sourceBody(entry: DocEntry): string {
  if (entry.body === undefined) {
    // A page with no body would leave a silently truncated llms-full.txt, the one failure nobody
    // notices, so it is fatal instead.
    throw new Error(`llms: no source body for "${entry.id}". Did the sync run?`);
  }
  return entry.body.trim();
}
