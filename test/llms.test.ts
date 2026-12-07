import { expect, test } from "bun:test";
import { searchLinkHeader, siteKeyOf } from "../src/lib/agentSearch.ts";
import {
  type DocEntry,
  type LlmsSite,
  renderLlmsFull,
  renderLlmsIndex,
  renderMarkdownPages,
} from "../src/lib/llms.ts";

const site: LlmsSite = {
  name: "Site",
  url: "https://example.dev",
  description: "A site.",
  intro: "Its pages.",
  fullIntro: "Every page.",
  sidebar: [{ label: "Start", items: [{ label: "Start", slug: "start" }] }],
};

const page = (id: string, title: string): DocEntry => ({
  id,
  filePath: `src/content/docs/${id}.md`,
  body: `${title} body.`,
  data: { title, description: `About ${title}.` },
});

test("llms.txt lists a published page the sidebar leaves out, under More", () => {
  const index = renderLlmsIndex(site, [page("start", "Start"), page("start/skills", "Skills")]);
  expect(index).toContain("## Start\n\n- [Start](https://example.dev/docs/start.md): About Start.");
  expect(index).toContain(
    "## More\n\n- [Skills](https://example.dev/docs/start/skills.md): About Skills.",
  );
});

test("llms.txt has no More group when the sidebar lists every page", () => {
  expect(renderLlmsIndex(site, [page("start", "Start")])).not.toContain("## More");
});

const searchEndpoint = "https://context7.com/api/v2/ask?siteKey=ask_test";
const searchLine =
  "This site has a search endpoint: https://context7.com/api/v2/ask?siteKey=ask_test&query=<URL-encoded question>.";

test("llms.txt and llms-full.txt open on the Search section after the summary", () => {
  const searching = { ...site, search: searchEndpoint };
  const index = renderLlmsIndex(searching, [page("start", "Start")]);
  expect(index).toStartWith(`# Site\n\n> A site.\n\nIts pages.\n\n## Search\n\n${searchLine}`);
  const full = renderLlmsFull(searching, [page("start", "Start")]);
  expect(full).toStartWith(
    `# Site Documentation\n\n> A site.\n\nEvery page.\n\n## Search\n\n${searchLine}`,
  );
});

test("each Markdown copy opens on the Search section, above its title", () => {
  const [copy] = renderMarkdownPages({ ...site, search: searchEndpoint }, [page("start", "Start")]);
  expect(copy?.body).toStartWith(
    `## Search\n\nPage index: https://example.dev/llms.txt. Add .md to any page URL for its Markdown.\n\n${searchLine}`,
  );
  expect(copy?.body).toContain(
    "No API key is needed. If nothing matches, it says so.\n\n# Start\n",
  );
});

test("no Search section without a search endpoint", () => {
  expect(renderLlmsIndex(site, [page("start", "Start")])).not.toContain("## Search");
  expect(renderMarkdownPages(site, [page("start", "Start")])[0]?.body).toStartWith("# Start");
});

test("the Link header and the site key come from the one endpoint", () => {
  expect(searchLinkHeader(searchEndpoint, "https://example.dev")).toBe(
    '<https://context7.com/api/v2/ask?siteKey=ask_test>; rel="search"; type="text/plain"; title="Search example.dev"',
  );
  expect(siteKeyOf(searchEndpoint)).toBe("ask_test");
  expect(() => siteKeyOf("https://context7.com/api/v2/ask")).toThrow();
});

test("a section page's Markdown copy is also served at its HTML URL plus .md", () => {
  const section: DocEntry = {
    ...page("start", "Start"),
    filePath: "src/content/docs/start/index.md",
  };
  const copies = renderMarkdownPages(site, [section]);
  expect(copies.map((copy) => copy.path)).toEqual(["/docs/start/index.md", "/docs/start.md"]);
  expect(copies[0]?.body).toBe(copies[1]?.body);
});

test("the section copy at its URL plus .md makes its relative links absolute", () => {
  const section: DocEntry = {
    ...page("start", "Start"),
    filePath: "src/content/docs/start/index.md",
    body: [
      "See [why](why.md#top), [operations](../work/operations.md), and [x](https://x.dev/a.md).",
      "```md",
      "[kept](kept.md)",
      "```",
    ].join("\n"),
  };
  const [original, alias] = renderMarkdownPages(site, [section]);
  expect(original?.body).toContain("[why](why.md#top), [operations](../work/operations.md)");
  expect(alias?.body).toContain(
    "[why](/docs/start/why.md#top), [operations](/docs/work/operations.md), and [x](https://x.dev/a.md).",
  );
  expect(alias?.body).toContain("[kept](kept.md)");
});
