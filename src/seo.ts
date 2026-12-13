import sans from '@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2?url'
import mono from '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2?url'
import { builds, experience, projects, site, social } from './data'
import type { Note } from './notes'

/** "Gokhul · Software Engineer" on the home page, "projects · Gokhul" elsewhere */
export const titleOf = (n?: Note) =>
  !n ? `Not found · ${site.name}` : n.path === '/' ? `${site.name} · ${site.role}` : `${n.title} · ${site.name}`

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** Everything a crawler or link preview needs, as an HTML string for the <head>. */
export function head(n: Note | undefined, updated: string) {
  const url = site.url + (n?.path === '/' ? '/' : n?.path ?? '/404')
  const title = titleOf(n), desc = n?.desc ?? 'Nothing lives at this address.'
  const person = {
    '@type': 'Person',
    '@id': site.url + '/#person',
    name: site.name,
    alternateName: site.handle,
    url: site.url + '/',
    image: site.url + '/avatar.webp',
    email: 'mailto:' + site.email,
    jobTitle: site.role,
    worksFor: { '@type': 'Organization', name: experience[0].name },
    homeLocation: { '@type': 'Place', name: `${site.location}, India` },
    address: { '@type': 'PostalAddress', addressLocality: site.location, addressCountry: 'IN' },
    knowsAbout: [...new Set([...experience, ...builds, ...projects].flatMap((t) => t.tech))],
    sameAs: social.filter((s) => s.name !== 'Signal').map((s) => s.url),
  }
  const graph = [
    { '@type': 'WebSite', '@id': site.url + '/#website', url: site.url + '/', name: site.name, alternateName: ['gokhul.dev', site.handle], publisher: { '@id': person['@id'] } },
    { '@type': n?.path === '/' ? 'ProfilePage' : 'WebPage', url, name: title, description: desc, dateModified: updated, isPartOf: { '@id': site.url + '/#website' }, mainEntity: { '@id': person['@id'] } },
    person,
  ]
  const tags: [string, string, string][] = [
    ['name', 'description', desc],
    ['name', 'author', site.name],
    ['property', 'og:type', n?.path === '/' ? 'profile' : 'website'],
    ['property', 'og:site_name', site.name],
    ['property', 'og:title', title],
    ['property', 'og:description', desc],
    ['property', 'og:url', url],
    ['property', 'og:image', site.url + '/og.png'],
    ['property', 'og:image:width', '1200'],
    ['property', 'og:image:height', '630'],
    ['property', 'og:image:alt', `${site.name}, ${site.role}`],
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'twitter:creator', '@' + site.handle],
  ]
  return [
    `<title>${esc(title)}</title>`,
    // fetch the fonts with the HTML so text lands in its final shape instead of jumping on load
    ...[sans, mono].map((f) => `<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>`),
    n ? `<link rel="canonical" href="${url}">` : '<meta name="robots" content="noindex">',
    ...tags.map(([k, v, c]) => `<meta ${k}="${v}" content="${esc(c)}">`),
    `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`,
  ].join('\n    ')
}
