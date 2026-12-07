# Changelog

One line per change a site must act on: a renamed token, a changed prop, a moved file.

## Unreleased

- `renderMarkdownPages` also returns a section page's copy at `/docs/<section>.md`, beside
  `/docs/<section>/index.md`, so adding `.md` to any docs URL reaches a copy, as the search note
  says; its relative links are made root-relative there. A site's `[...path].md` route serves it
  with no change.
- New optional `search` on `SiteIdentity` and `LlmsSite`: a site's agent search endpoint (Context7
  Ask), with its site key. When set, `BaseLayout` adds the verification tag to the head and a
  visually hidden note at the top of the body, and llms.txt, llms-full.txt, and each Markdown copy
  open on a Search section. `@frondruntime/site-kit/agent-search` builds the `Link` header value,
  which a site puts in its `vercel.json`. A site without `search` changes nothing.
- Pinna is renamed Sorus, and its names here move with it: `--pinna` is `--sorus`, `.hue-pinna` is
  `.hue-sorus`, and `.pinna-bench-legend`, `.pinna-bench-disclaimer`, `.pinna-bench-notes-row`, and
  `.pinna-point-test` are `.sorus-bench-legend`, `.sorus-bench-disclaimer`, `.sorus-bench-notes-row`,
  and `.sorus-point-test`. No old name is kept; a site that used one renames it.
- New fused frame in `landing.css`: `.fused` (`.fused-cell`s in one frame with corner dots, sharing
  dividers, `--fused-columns` to a row, 3 by default) and `.fused-text`. A code block in a cell sits
  flush. A site that drew its own card row or divided grid moves to these classes.
- New product hue tokens `--pinna`, `--frond`, `--react`, `--effect` and the classes `.hue-pinna`,
  `.hue-frond`, `.hue-react`, `.hue-effect`. A site replaces its own product-word color rules with
  them, so a product's name reads in the same color on every site. `--react` and `--effect` are
  neutral `--ink`; their hues sit in `--react-hue` (cyan) and `--effect-hue` (`#ff7ad9`), off
  until a site sets `--react: var(--react-hue)`. A site that marked Effect in green or React in cyan
  moves it to these tokens.

## 0.1.0

- First version, taken from Pinna's `apps/site` at `de16915`. Against that site:
  - The footer art token `--sprouts` is now `--footer-art`, sized by `--footer-art-size`, and set by
    the site; the kit sets neither.
  - The code theme is `codeTheme`, named `site-kit-dark` (was `pinnaCodeTheme`, `pinna-dark`).
  - The docs page's chrome is `DocsShell`, inside a site's own docs layout; the site imports
    `styles/docs.css` before `BaseLayout` and passes `SiteFooter` in the `footer` slot.
  - `inlineRegions(page, text, samplesDir)` takes the samples folder.
  - `window.__pinnaDocsBehavior` and the GA snippet's `pinnaGa*` names are `siteKit*`.
