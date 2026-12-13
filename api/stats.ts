/** Same-origin JSON for the activity section: GitHub and LeetCode for one year (?year=2025, default this year). */
import { loadStats } from '../src/stats.js'

type Res = { setHeader: (k: string, v: string) => void; status: (n: number) => { json: (b: unknown) => void } }

export default async function handler(req: { url?: string }, res: Res) {
  const y = Number(new URL(req.url ?? '/', 'http://x').searchParams.get('year')), now = new Date().getUTCFullYear()
  const year = Number.isInteger(y) && y >= 2023 && y <= now ? y : now
  res.setHeader('Cache-Control', `s-maxage=${year < now ? 86400 : 3600}, stale-while-revalidate=86400`) // past years barely change
  res.status(200).json(await loadStats(year))
}
