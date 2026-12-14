/** Build-time only: renders each note to static HTML (see scripts/prerender.js). */
import { renderToString } from 'react-dom/server'
import { App } from './App'
import { NOTES, byPath, setPosts, setStats } from './notes'
import { head } from './seo'
export { badgeJs } from './badge'
import { loadPosts, type Post } from './feed'
import { loadStats, type Stats } from './stats'

declare const __UPDATED__: string
export const updated = __UPDATED__
export const routes = NOTES.map((n) => n.path)
export const posts = () => loadPosts().catch(() => [] as Post[])
export const stats = () => loadStats().catch(() => null)

export function render(path: string, list: Post[], st: Stats | null) {
  setPosts(list)
  setStats(st)
  return { html: renderToString(<App url={path} />), head: head(byPath(path), updated) }
}
