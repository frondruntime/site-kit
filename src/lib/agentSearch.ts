/**
 * A search endpoint for agents (Context7 Ask), published on every page. A site names its endpoint
 * once, with its site key, as `SiteIdentity.search` and `LlmsSite.search`; the head tag, the hidden
 * note, the agent files' Search section, and the `Link` header are built from that one URL, so
 * they never name two keys. Pure functions: this module imports nothing from Astro.
 */

/** The site key the endpoint carries, which the verification tag in the head repeats. */
export function siteKeyOf(endpoint: string): string {
  const key = new URL(endpoint).searchParams.get("siteKey");
  if (key === null || key === "") {
    // A tag with an empty key verifies nothing and fails nowhere visible, so it is fatal instead.
    throw new Error(`agent search: "${endpoint}" names no siteKey.`);
  }
  return key;
}

/** The sentence that tells an agent how to query the endpoint. */
export function searchSentence(endpoint: string): string {
  return `This site has a search endpoint: ${endpoint}&query=<URL-encoded question>. It returns documentation that answers the question, with a source link for each part. No API key is needed. If nothing matches, it says so.`;
}

/** The sentence that names the site's llms.txt and its Markdown copies. */
export function pageIndexSentence(siteUrl: string): string {
  return `Page index: ${siteUrl}/llms.txt. Add .md to any page URL for its Markdown.`;
}

/** The Search section of llms.txt and llms-full.txt. */
export function llmsSearchSection(endpoint: string): string {
  return `## Search\n\n${searchSentence(endpoint)}`;
}

/** The Search section at the top of each page's Markdown copy. */
export function markdownSearchSection(endpoint: string, siteUrl: string): string {
  return `## Search\n\n${pageIndexSentence(siteUrl)}\n\n${searchSentence(endpoint)}`;
}

/**
 * The `Link` header value that names the endpoint. A static host sets headers from its own config
 * (`vercel.json`), which cannot import this, so a site's test holds that config to this value.
 */
export function searchLinkHeader(endpoint: string, siteUrl: string): string {
  return `<${endpoint}>; rel="search"; type="text/plain"; title="Search ${new URL(siteUrl).host}"`;
}
