/**
 * The "built by" card every side project embeds, served as https://gokhul.dev/badge.js (written at build time, so
 * name, role and status always match data.ts). Usage on any site, any framework:
 *
 *   <script src="https://gokhul.dev/badge.js" defer></script>
 *   <gokhul-badge><a href="https://gokhul.dev">Gokhul</a></gokhul-badge>
 *
 * The plain link inside is the fallback: crawlers and no-JS visitors get a real link; with JS it becomes the card.
 * Optional attributes:
 *   variant="card" (default: fills its container, reflows to whatever width it's given) | "pill" (small, inline)
 *   theme="light" | "dark" (default: follows the visitor's system)
 * Demo: /badge.html
 */
import { site } from './data'

// shared by both variants; the card sizes by its own width (container query), not the screen's
// gokhul.dev's own tokens (src/index.css), so the card reads as part of the site wherever it sits. Fonts are asked for by
// name: pages that load Hanken Grotesk / JetBrains Mono (the project template does) match exactly; others fall back.
const CSS = `
:host { --bg: light-dark(#fff, #000); --panel: light-dark(#f4f4f1, #0a0a0c); --line: light-dark(#d9d9d1, #242428); --line2: light-dark(#b3b3a8, #34343a);
  --fg: light-dark(#0a0a0b, #f4f4f2); --muted: light-dark(#54544d, #a3a39c); --dim: light-dark(#66665c, #8a8a82);
  --acc: #6d28d9; --ok: light-dark(#7c3aed, #8b5cf6); --ink: light-dark(#6d28d9, #b69cff);
  --sans: "Hanken Grotesk Variable", "Hanken Grotesk", ui-sans-serif, system-ui, -apple-system, sans-serif; --mono: "JetBrains Mono Variable", "JetBrains Mono", ui-monospace, Menlo, monospace;
  color-scheme: light dark; font: 14px/1.4 var(--sans); -webkit-font-smoothing: antialiased }
:host([theme=light]) { color-scheme: light } :host([theme=dark]) { color-scheme: dark }
:host { display: block; container-type: inline-size } :host([variant=pill]) { display: inline-block; container-type: normal }
* { box-sizing: border-box }
a { color: var(--muted); text-decoration: none; -webkit-tap-highlight-color: transparent; transition: border-color .2s, background .2s }
a:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; border-radius: 14px }
svg { flex: none; display: block }
b { color: var(--fg); font-weight: 650 }
.lab { font: 12px var(--mono); color: var(--dim) }
/* the home page's "open to work" chip, without the animation */
.st { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px; border-radius: 99px; white-space: nowrap; font: 12px var(--mono); color: var(--ink);
  border: 1px solid color-mix(in srgb, var(--ok) 60%, transparent); background: color-mix(in srgb, var(--ok) 9%, transparent); box-shadow: 0 0 10px color-mix(in srgb, var(--ok) 18%, transparent) }
.st i { width: 6px; height: 6px; border-radius: 50%; background: var(--ok); box-shadow: 0 0 6px 1px color-mix(in srgb, var(--ok) 70%, transparent) }
.go { font: 12px var(--mono); color: var(--muted); white-space: nowrap; border-bottom: 1px solid var(--line2); padding-bottom: 1px; transition: color .2s, border-color .2s }
a:hover .go { color: var(--ink); border-color: var(--ink) }

/* card: the site's panel (hero card border, radius, fill); one line wide, two lines narrow */
.card { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid var(--line2); border-radius: 14px; background: var(--panel) }
.card:hover { border-color: color-mix(in srgb, var(--acc) 55%, var(--line2)) }
.card svg { width: 34px; height: 34px; padding: 6px; border-radius: 10px; border: 1px solid var(--line); background: var(--bg) }
.who { flex: 1; min-width: 0; display: grid; gap: 1px }
.who span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
.end { display: flex; align-items: center; gap: 14px; flex: none }
@container (max-width: 480px) { .card { flex-wrap: wrap; row-gap: 10px } .end { width: 100%; justify-content: space-between; padding-top: 10px; border-top: 1px solid var(--line) } }

/* pill: the smallest form, inline */
.pill { display: inline-flex; align-items: center; gap: 8px; height: 30px; padding: 0 4px 0 8px; border-radius: 99px; font-size: 13px; border: 1px solid var(--line2); background: var(--panel) }
.pill:hover { border-color: color-mix(in srgb, var(--acc) 55%, var(--line2)) }
.pill svg { width: 16px; height: 16px }
.pill .st { height: 22px; padding: 0 8px }
@media (prefers-reduced-motion: reduce) { a, .go { transition: none } }
`

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

/** the badge script, self-contained: no fonts, no requests, nothing leaks into or out of the host page */
export const badgeJs = (favicon: string) => {
  const mark = favicon.replace('<svg ', '<svg aria-hidden="true" ') // the site's own mark, exactly
  const host = site.url.replace(/^https?:\/\//, '')
  const link = (cls: string, inner: string) => `<a class="${cls}" href="${site.url}" target="_blank" rel="author noopener" title="${esc(`${site.name}, ${site.role}`)}">${inner}</a>`
  const status = site.status ? `<span class="st"><i></i>${esc(site.status)}</span>` : ''
  const card = link('card',
    `${mark}<span class="who"><span class="lab">built by</span><span><b>${esc(site.name)}</b> · ${esc(site.role)}</span></span>` +
    `<span class="end">${status}<span class="go">${esc(host)} ↗</span></span>`)
  const pill = link('pill', `${mark}<span><span class="lab">by</span> <b>${esc(site.name)}</b></span>${status}`)
  const style = `<style>${CSS.replace(/\s*\n\s*/g, ' ').trim()}</style>`
  return `/* ${site.url}/badge.js · <gokhul-badge variant="card|pill" theme="light|dark"> · demo: ${site.url}/badge.html */
(() => {
  if (customElements.get('gokhul-badge')) return
  const S = ${JSON.stringify(style)}, C = ${JSON.stringify(card)}, P = ${JSON.stringify(pill)}
  customElements.define('gokhul-badge', class extends HTMLElement {
    static observedAttributes = ['variant']
    connectedCallback() { this.render() }
    attributeChangedCallback() { if (this.shadowRoot) this.render() }
    render() { (this.shadowRoot ?? this.attachShadow({ mode: 'open' })).innerHTML = S + (this.getAttribute('variant') === 'pill' ? P : C) }
  })
})()
`
}
