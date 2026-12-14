# gokhul.dev

My personal site, built like an Obsidian vault: notes joined by `[[wikilinks]]`, a live link graph, backlinks, and a command palette (⌘K). It works on laptop, tablet and phone.

**Live:** [gokhul.dev](https://gokhul.dev)

## Updating content

**Everything on the site is data in `src/data.ts`.** You add, change or remove entries there. No other file needs to change.

| In `src/data.ts` | Controls |
| --- | --- |
| `site` | Name, role, stack, base location, status, "currently", home chips |
| `social` | Links on the connect note, search and structured data |
| `experience`, `builds`, `projects`, `killed`, `lanes` | The collections the notes show |
| `notes` | The notes themselves: title, URL, sidebar group, text, sections |

Text fields understand a little markdown: `[[projects]]` or `[[projects|label]]` links a note, `[label](https://…)` is an external link, and `**bold**` and `*accent*` work too. Links between notes, backlinks and graph edges all come from those `[[wikilinks]]`, so you never wire them up by hand.

- **New project:** add an entry to `projects`. It gets a generated cover drawn from its name and tech; set `image` to show a screenshot instead. It also shows up in search and in the graph, and its tech joins it to related work.
- **New job or build:** add it to `experience` or `builds`.
- **New note:** add an object to `notes` with a `path`. A section body is a list of paragraphs and blocks like `'@projects'`. The sidebar, sitemap, search, graph and previous/next links pick it up.

`src/notes.tsx` only handles layout: it turns the data into pages, with one renderer per block. The "updated" date in the status bar is the date of the last commit.

## How it works

- **Static HTML for every page.** `npm run build` renders each note to real HTML (`/`, `/building`, `/writing`, `/projects`, `/killed`, `/connect`, plus `404.html`). Search engines and link previews read the content without running JavaScript, and React then takes over in the browser. See `src/entry-server.tsx` and `scripts/prerender.js`.
- **SEO.** Each page has its own title, description and canonical URL, plus Open Graph tags and image (`public/og.png`). JSON-LD (`WebSite`, `ProfilePage`, `Person` with `sameAs` links) ties the site to GitHub, LinkedIn, X and Substack. `sitemap.xml` is generated on build. All of this is in `src/seo.ts`.
- **Behaves like a normal website.** Real URLs and links, so ⌘/Ctrl-click opens a new tab. The back/forward buttons and reload keep your scroll position. Sections can be linked (`/#the-path`), and old `/#note` links still redirect.
- **Writing feed.** Substack posts are fetched at build time and baked into the HTML. `api/substack.ts` (a Vercel function) refreshes them in the browser.
- **Activity.** GitHub contributions and LeetCode submissions, a year at a time (2023 on), baked at build time and refreshed through `api/stats.ts`. Both sources are public; a `GITHUB_TOKEN` (fine-grained, public repos read-only, no permissions) raises GitHub's search limit. Set it in Vercel's environment variables, and in `.env` locally (gitignored).

```
src/
  data.ts           all content: profile, collections, notes
  notes.tsx         layout: markdown, blocks, generated covers, Substack feed
  App.tsx           shell: sidebar, top bar, note, rail, status bar, routing, shortcuts
  Graph.tsx         canvas graph (notes → work → tech)
  Palette.tsx       ⌘K search
  seo.ts            <head> tags and structured data
  feed.ts           Substack RSS parsing (shared by build, API and browser)
  stats.ts          GitHub + LeetCode activity (shared by build, API and browser)
  badge.ts          the "built by" card for side projects (written to dist/badge.js)
  entry-server.tsx  build-time renderer
  index.css         all styles (tokens, layout, light/dark)
scripts/prerender.js  writes dist/<page>/index.html, 404.html, sitemap.xml, badge.js
api/substack.ts       Vercel function: RSS → JSON
api/stats.ts          Vercel function: activity for ?year=
```

## Commands

```bash
npm install
npm run dev       # http://localhost:5173 (client-rendered; /api/* and /badge.js are served too)
npm run build     # type-check, build, prerender every page into dist/
npm run lint
```

Deployed on Vercel (`vercel.json` turns on clean URLs and long caching for hashed assets).

## Badge for side projects

Every side project credits the site with one script. The card is generated from `src/data.ts` on each build, so a change to name, role or status reaches every project on the next deploy here.

```html
<script src="https://gokhul.dev/badge.js" defer></script>
<gokhul-badge><a href="https://gokhul.dev">Gokhul</a></gokhul-badge>
```

- `variant="pill"` for the small inline form; `theme="light"` or `theme="dark"` to fix the theme (default follows the system).
- The link inside is the fallback for crawlers and no-JS visitors.
- To match the site's type, a project loads the same fonts, served with CORS from `/fonts/`:

```css
@font-face { font-family: "Hanken Grotesk Variable"; src: url(https://gokhul.dev/fonts/hanken-grotesk.woff2) format("woff2"); font-weight: 100 900; font-display: swap }
@font-face { font-family: "JetBrains Mono Variable"; src: url(https://gokhul.dev/fonts/jetbrains-mono.woff2) format("woff2"); font-weight: 100 800; font-display: swap }
```

Preview: `/badge.html` (noindex, not linked from the site).

## Keyboard

`⌘K` or `/` search · `g h` home · `j`/`k` next/previous note · `1`–`6` jump · `[` `]` toggle panels · `\` full graph · `t` theme · `?` help
