/** Same-origin JSON for the writing note (Substack's RSS has no CORS). Cached at the edge for an hour. */
import { loadPosts } from '../src/feed.js'

type Res = { setHeader: (k: string, v: string) => void; status: (n: number) => { json: (b: unknown) => void } }

export default async function handler(_req: unknown, res: Res) {
  try {
    const items = await loadPosts()
    res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400')
    res.status(200).json({ items })
  } catch (e) {
    res.status(200).json({ items: [], error: String(e) })
  }
}
