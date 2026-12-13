/**
 * Activity from GitHub and LeetCode, a calendar year at a time. Both sources are public and need no token
 * (a GITHUB_TOKEN in the environment only raises GitHub's rate limit). Runs at build time, in the
 * /api/stats function, and is refreshed in the browser through that function.
 */
export const GH = 'g0khul'
export const LC = 'g0khul'
export const ghUrl = `https://github.com/${GH}`
export const lcUrl = `https://leetcode.com/u/${LC}/`
const SINCE = 2023 // the first year worth showing

/** 'YYYY-MM-DD' → count, active days only */
export type Days = Record<string, number>
export interface Stats {
  year: number
  /** every year either source has, newest first */
  years: number[]
  gh?: { total: number; days: Days; prs: number | null; reviews: number | null; issues: number | null }
  lc?: { days: Days; active: number; streak: number; solved: [string, number, number][]; rating: number | null; contests: number }
}

const get = async (url: string, init?: RequestInit) => {
  const r = await fetch(url, init)
  if (!r.ok) throw new Error(`${r.status} ${url}`)
  return r
}

async function github(year: number): Promise<Stats['gh']> {
  const from = `${year}-01-01`, to = `${year}-12-31`
  const html = await (await get(`https://github.com/users/${GH}/contributions?from=${from}&to=${to}`)).text()
  // each day is a cell with a date and an id; its count is in the tooltip that points at that id
  const tips = new Map([...html.matchAll(/for="([^"]+)"[^>]*>([^<]*)</g)].map((m) => [m[1], m[2]]))
  const days: Days = {}
  let total = 0
  for (const m of html.matchAll(/data-date="(\d{4}-\d\d-\d\d)" id="([^"]+)"/g)) {
    const n = Number(/^(\d+) contribution/.exec(tips.get(m[2]) ?? '')?.[1] ?? 0)
    if (n && m[1].startsWith(String(year))) { days[m[1]] = n; total += n }
  }
  // what the contributions were: one search per kind (null if GitHub's search limit says no)
  const token = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.GITHUB_TOKEN
  const headers: Record<string, string> = { Accept: 'application/vnd.github+json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }
  const count = (q: string) =>
    get(`https://api.github.com/search/issues?per_page=1&q=${encodeURIComponent(`${q} created:${from}..${to}`)}`, { headers })
      .then((r) => r.json() as Promise<{ total_count: number }>)
      .then((d) => d.total_count, () => null)
  const [prs, reviews, issues] = await Promise.all([count(`author:${GH} type:pr`), count(`reviewed-by:${GH} -author:${GH} type:pr`), count(`author:${GH} type:issue`)])
  return { total, days, prs, reviews, issues }
}

const LC_Q = `query($u:String!,$y:Int){
  matchedUser(username:$u){ userCalendar(year:$y){ activeYears streak totalActiveDays submissionCalendar } submitStatsGlobal{ acSubmissionNum{ difficulty count } } }
  allQuestionsCount{ difficulty count }
  userContestRanking(username:$u){ rating attendedContestsCount }
}`
interface LcData {
  matchedUser: { userCalendar: { activeYears: number[]; streak: number; totalActiveDays: number; submissionCalendar: string }; submitStatsGlobal: { acSubmissionNum: { difficulty: string; count: number }[] } }
  allQuestionsCount: { difficulty: string; count: number }[]
  userContestRanking: { rating: number; attendedContestsCount: number } | null
}

async function leetcode(year: number): Promise<[Stats['lc'], number[]]> {
  const r = await get('https://leetcode.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com' },
    body: JSON.stringify({ query: LC_Q, variables: { u: LC, y: year } }),
  })
  const d = ((await r.json()) as { data: LcData }).data
  const c = d.matchedUser.userCalendar, days: Days = {}
  for (const [t, n] of Object.entries(JSON.parse(c.submissionCalendar || '{}') as Record<string, number>)) {
    const k = new Date(Number(t) * 1000).toISOString().slice(0, 10)
    if (k.startsWith(String(year))) days[k] = (days[k] ?? 0) + n
  }
  const of = (l: { difficulty: string; count: number }[], k: string) => l.find((x) => x.difficulty === k)?.count ?? 0
  const solved = ['All', 'Easy', 'Medium', 'Hard'].map((k): [string, number, number] => [k.toLowerCase(), of(d.matchedUser.submitStatsGlobal.acSubmissionNum, k), of(d.allQuestionsCount, k)])
  const rank = d.userContestRanking
  return [{ days, active: c.totalActiveDays, streak: c.streak, solved, rating: rank?.rating ? Math.round(rank.rating) : null, contests: rank?.attendedContestsCount ?? 0 }, c.activeYears]
}

/** one year of both; either source failing just leaves it out. Kept an hour per year, so reloads don't spend GitHub's search limit. */
const memo = new Map<number, [number, Promise<Stats>]>()
export function loadStats(year = new Date().getUTCFullYear()): Promise<Stats> {
  const hit = memo.get(year)
  if (hit && Date.now() - hit[0] < 36e5) return hit[1]
  const p = fresh(year)
  memo.set(year, [Date.now(), p])
  // a copy missing GitHub's breakdown is only kept for a minute
  p.then((s) => { if (!s.gh || s.gh.prs === null) memo.set(year, [Date.now() - 36e5 + 6e4, p]) }, () => memo.delete(year))
  return p
}

async function fresh(year: number): Promise<Stats> {
  const now = new Date().getUTCFullYear()
  const [gh, lc] = await Promise.allSettled([github(year), leetcode(year)])
  const lcYears = lc.status === 'fulfilled' ? lc.value[1] : []
  const years = [...new Set([...Array.from({ length: now - SINCE + 1 }, (_, i) => SINCE + i), ...lcYears])].filter((y) => y >= SINCE && y <= now).sort((a, b) => b - a)
  return { year, years, gh: gh.status === 'fulfilled' ? gh.value : undefined, lc: lc.status === 'fulfilled' ? lc.value[0] : undefined }
}

/** in the browser: our own function, same origin */
export const fetchStats = async (year?: number): Promise<Stats> => {
  const r = await fetch('/api/stats' + (year ? `?year=${year}` : ''))
  if (!r.ok) throw new Error(String(r.status))
  const s = (await r.json()) as Stats
  if (!Array.isArray(s?.years) || typeof s.year !== 'number') throw new Error('not stats') // anything else must never reach the page
  return s
}
