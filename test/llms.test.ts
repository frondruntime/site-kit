import { expect, test } from "bun:test";
import { type DocEntry, type LlmsSite, renderLlmsIndex } from "../src/lib/llms.ts";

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
