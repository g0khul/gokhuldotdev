// After `vite build`: write a real HTML file for every note, a 404 page and the sitemap.
import { readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'

const { render, routes, posts, stats, updated, badgeJs } = await import('../dist/.ssr/entry-server.js')
const template = readFileSync('dist/index.html', 'utf8')
const [list, st] = await Promise.all([posts(), stats()])
const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c')
const data = `<script>window.__POSTS__=${json(list)};window.__STATS__=${json(st)}</script>`

for (const path of [...routes, '/404']) {
  const { html, head } = render(path, list, st)
  const file = path === '/' ? 'dist/index.html' : path === '/404' ? 'dist/404.html' : `dist${path}/index.html`
  if (path !== '/' && path !== '/404') mkdirSync(`dist${path}`, { recursive: true })
  writeFileSync(file, template.replace('<!--head-->', head).replace('<!--app-->', html).replace('<!--data-->', data))
}

const day = updated.slice(0, 10)
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map((p) => `  <url><loc>https://gokhul.dev${p}</loc><lastmod>${day}</lastmod></url>`).join('\n')}
</urlset>
`)
// the "built by" badge for side projects, from the same data as the site
writeFileSync('dist/badge.js', badgeJs(readFileSync('public/favicon.svg', 'utf8').trim()))
rmSync('dist/.ssr', { recursive: true })
console.log(`prerendered ${routes.length} pages + 404, ${list.length} posts, stats ${st ? [st.gh && 'github', st.lc && 'leetcode'].filter(Boolean).join('+') : 'none'}, sitemap, badge.js`)
