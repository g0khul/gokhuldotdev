import { Fragment, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { builds, experience, killed, lanes, lineup, link, notes, projects, site, social, type Block, type Thing } from './data'
import { fetchPostsFrom, type Piece, type Post } from './feed'
import { fetchStats, ghUrl, lcUrl, type Days, type Stats } from './stats'

/** A note from data.ts, with its text rendered and its links and graph nodes worked out. */
export interface Note {
  id: string
  path: string
  title: string
  heading?: string
  group: 'workspace' | 'archive' | 'reach'
  icon: string
  meta?: ReactNode
  desc: string
  excerpt: string
  /** notes this one links to with [[…]] */
  links: string[]
  /** entries of the collections it shows (jobs, builds, projects): graph nodes with anchors */
  things: Thing[]
  sections: { h?: string; about?: string; body: ReactNode }[]
}

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const host = (u: string) => u.replace(/^https?:\/\//, '').replace(/\/$/, '')

/* ---------- small pieces ---------- */

const Wl = ({ to, children }: { to: string; children: ReactNode }) => (
  <a className="wl" href={pathOf(to)} data-prev={to}>
    {children}
  </a>
)
export const Ext = ({ href, children, className = 'ext' }: { href: string; children: ReactNode; className?: string }) => (
  <a className={className} href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
)
const Tags = ({ list }: { list: string[] }) => (
  <div className="tags">
    {list.map((t) => (
      <span key={t}>{t}</span>
    ))}
  </div>
)

/** The one place the photo, role and status live (home). */
function Hero() {
  return (
    <div className="hero">
      <button className="ava" data-act="photo" aria-label={`View photo of ${site.name}`}>
        <img src="/avatar.webp" alt={site.name} width={76} height={76} />
      </button>
      <div className="t">
        <b>{site.role}</b>
        <div>{site.stack} · {site.base}</div>
        <div className="chips">
          <span className="chip a"><span className="dot" />{site.status}</span>
          {site.chips.map((c) => <span key={c} className="chip">{c}</span>)}
        </div>
      </div>
      <Actions more />
    </div>
  )
}

/** Email and résumé: the hero's buttons, and on their own wherever a page needs a way to act. */
function Actions({ more }: { more?: boolean }) {
  return (
    <div className="acts">
      <button className="btn p" data-act="copy">Copy {more ? 'email' : site.email}</button>
      <a className="btn" href={site.resume} target="_blank" rel="noreferrer">Résumé ↗</a>
      {more && <a className="btn" href="/connect">All ways to reach me →</a>}
    </div>
  )
}

/* Generated project cover: the same name always draws the same picture, so no screenshots to maintain. */
export const hash = (s: string) => {
  let h = 2166136261
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}
export const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

function Cover({ name, tech, meta, live, W = 320 }: { name: string; tech: string[]; meta: string; live?: boolean; W?: number }) {
  const h = hash(name), r = rng(h), id = 'cv' + h.toString(36), file = slug(name) + '.md'
  const lines: string[] = []
  for (const w of name.split(' ')) {
    const l = lines.at(-1)
    if (l && (l + ' ' + w).length <= 13) lines[lines.length - 1] = l + ' ' + w
    else lines.push(w)
  }
  const ty = 150 - (lines.length - 1) * 23, titleW = 18 + Math.max(...lines.map((l) => l.length)) * 11.5
  const gx = Math.max(W - 160, titleW + 20), cx = gx + 54 + r() * 36, cy = 84 + r() * 22
  // the cover is the project's stack: every tech gets a node, labels nudged apart until none overlap
  const a0 = r() * 6.283, lw = (t: string) => t.length * 6.4, ring = tech.length > 5 ? 62 : 48
  const nodes = tech.map((label, i) => {
    const a = a0 + (i * 6.283) / tech.length + (r() - 0.5) * 0.35, d = ring + r() * 18, t = label.toLowerCase()
    const x = Math.max(gx, Math.min(W - 20, cx + Math.cos(a) * d))
    let right = x >= cx
    if (right && x + 7 + lw(t) > W - 4) right = false
    if (!right && x - 7 - lw(t) < 4) right = true
    return { t, x, y: cy + Math.sin(a) * d, right }
  })
  const span = (n: (typeof nodes)[number]) => (n.right ? [n.x - 5, n.x + 7 + lw(n.t)] : [n.x - 7 - lw(n.t), n.x + 5])
  const fit = (n: (typeof nodes)[number]) => {
    n.y = Math.max(44, Math.min(150, n.y))
    if (span(n)[0] < titleW + 6 && n.y > ty - 28) n.y = ty - 28 // keep clear of the title
    const [a, b] = span(n)
    if (a < cx + 16 && b > cx - 16 && Math.abs(n.y - cy) < 20) n.y = cy + (n.y < cy ? -20 : 20) // and of the centre node
  }
  nodes.forEach(fit)
  for (let k = 0; k < 60; k++) {
    let moved = false
    for (const p of nodes) for (const q of nodes) {
      if (p === q || p.y > q.y) continue
      const [a, b] = span(p), [c, d] = span(q), gap = 15 - (q.y - p.y)
      if (a < d && c < b && gap > 0) { p.y -= gap / 2 + 0.5; q.y += gap / 2 + 0.5; fit(p); fit(q); moved = true }
    }
    if (!moved) break
  }
  const deco = Array.from({ length: 5 }, () => ({ x: gx - 10 + r() * (W - gx + 5), y: 40 + r() * 130 }))
  const near = (q: { x: number; y: number }) =>
    nodes.reduce((b, n) => (Math.hypot(n.x - q.x, n.y - q.y) < Math.hypot(b.x - q.x, b.y - q.y) ? n : b))
  return (
    <svg className="cv" viewBox={`0 0 ${W} 180`} style={{ aspectRatio: `${W}/180` }} preserveAspectRatio="xMidYMid slice" role="img" aria-label={`${name}, built with ${tech.join(', ')}`}>
      <defs>
        <pattern id={id} width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r=".9" className="gd" />
        </pattern>
      </defs>
      <rect className="bg" width={W} height="180" />
      <rect width={W} height="180" fill={`url(#${id})`} />
      <rect className="tabr" x="12" y="12" rx="5" height="21" width={file.length * 6.4 + 22} />
      <text className="tf" x="23" y="26.5">{file}</text>
      {nodes.length > 0 && deco.map((q, i) => { const n = near(q); return <line key={'d' + i} className="e2" x1={q.x} y1={q.y} x2={n.x} y2={n.y} /> })}
      {nodes.map((n) => <line key={'e' + n.t} className="e" x1={cx} y1={cy} x2={n.x} y2={n.y} />)}
      {deco.map((q, i) => <circle key={'c' + i} className="dn" cx={q.x} cy={q.y} r="2.2" />)}
      {nodes.map((n) => (
        <g key={n.t}>
          <circle className="tn" cx={n.x} cy={n.y} r="4" />
          <text className="tl" x={n.x + (n.right ? 7 : -7)} y={n.y + 3.5} textAnchor={n.right ? 'start' : 'end'}>{n.t}</text>
        </g>
      ))}
      <circle className="cr" cx={cx} cy={cy} r="14" />
      <circle className="cn" cx={cx} cy={cy} r="8" />
      {lines.map((l, i) => <text key={l} className="tt" x="18" y={ty + i * 23}>{l}</text>)}
      {live && <circle className="ld" cx="22" cy="166" r="3" />}
      <text className="mt" x={live ? 30 : 18} y="169.5">{meta}</text>
    </svg>
  )
}

/* Substack posts: baked into the HTML at build time, refreshed in the browser. */
let POSTS: Post[] = []
export const setPosts = (p: Post[]) => void (POSTS = p)
const M = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const day = (d: string) => { const t = new Date(d); return isNaN(+t) ? '' : `${M[t.getUTCMonth()]} ${t.getUTCDate()}, ${t.getUTCFullYear()}` }

/*
 * A post: the poster (title, subtitle, tags, all as entered on Substack) beside an editor-style minimap of the
 * whole post (its real headings and paragraph lengths). On hover the minimap lights up in reading order while
 * its viewport slides down, as if the post were being read.
 */
/** tall: one column down the side of the card (wider screens). wide: newspaper columns across the bottom (phones). */
function MiniMap({ p, wide = false }: { p: Post; wide?: boolean }) {
  const W = wide ? 320 : 120, H = wide ? 96 : 160, x0 = wide ? 10 : 8, top = 8, mw = wide ? 66 : W - 16, colH = H - (wide ? 18 : 18)
  const pitch = mw + 10, cols = wide ? Math.floor((W - x0) / pitch) : 1, GAP = 3, ROW = 4, out = p.outline ?? []
  const r = rng(hash(p.link)), lv = Math.min(...out.map((b) => (b[0] === 'h' ? b[2] : 9))) // the post's own top heading level
  const blockH = (b: Piece, k: number) => {
    switch (b[0]) {
      case 'h': return 10
      case 'i': return Math.min(Math.max(mw * b[1], 14), wide ? 30 : 34) + GAP
      case 'c': case 't': return Math.min(b[1], 8) * 3.2 + 6 + GAP
      case 'e': return 26 + GAP
      case 'r': return 7
      default: return Math.max(1, Math.ceil(Number(b[1] ?? 0) / k)) * ROW + GAP
    }
  }
  // words per row: as few as fit, so short posts read as text and long ones still mostly fit
  const longest = Math.max(0, ...out.map((b) => (b[0] === 'p' || b[0] === 'l' || b[0] === 'q' ? b[1] : 0)))
  let k = wide ? Math.max(4, Math.ceil(longest / Math.floor((colH - GAP) / ROW))) : 6 // on phones the longest paragraph fits one column
  while (k < 30 && out.reduce((h, b) => h + blockH(b, k), 0) > colH * cols) k += 2
  const els: ReactNode[] = []
  let cx = x0, y = top, i = 0
  const d = () => ({ transitionDelay: `${Math.min(i * 12, 900)}ms` })
  for (const b of out) {
    const h = blockH(b, k)
    if (wide && y > top && y + h - GAP > top + colH) { cx += pitch; y = top } // next column
    i++
    if (b[0] === 'h') {
      const sub = b[2] > lv, x = cx + (sub ? 5 : 0), max = Math.floor((mw - (x - cx)) / 3.7)
      els.push(<text key={i} className={'ph' + (sub ? ' h3' : '')} x={x} y={y + 7} style={d()}>{b[1].length > max ? b[1].slice(0, max - 1) + '…' : b[1]}</text>)
    } else if (b[0] === 'i' || b[0] === 'e') {
      const hh = h - GAP, mx = cx + mw / 2, my = y + hh / 2
      els.push(
        <g key={i} style={d()} className="pm">
          <rect className="pi" x={cx} y={y} width={mw} height={hh} rx="2" />
          {b[0] === 'e' ? <path className="pk" d={`M${mx - 3} ${my - 4} L${mx + 4} ${my} L${mx - 3} ${my + 4} Z`} />
            : <path className="pk" d={`M${mx - 9} ${my + 4} L${mx - 3} ${my - 3} L${mx + 1} ${my + 1} L${mx + 4} ${my - 2} L${mx + 9} ${my + 4} Z`} />}
        </g>,
      )
    } else if (b[0] === 'c' || b[0] === 't') {
      const n = Math.min(b[1], 8)
      els.push(
        <g key={i} className="pm" style={d()}>
          <rect className="pi" x={cx} y={y} width={mw} height={h - GAP} rx="2" />
          {Array.from({ length: n }, (_, j) => b[0] === 'c'
            ? <rect key={j} className="pb" x={cx + 4 + (j % 3 ? 6 : 0)} y={y + 3 + j * 3.2} width={(mw - 18) * (0.4 + r() * 0.5)} height="1.6" rx=".8" />
            : <line key={j} className="pt2" x1={cx} x2={cx + mw} y1={y + 3 + j * 3.2 + 1.6} y2={y + 3 + j * 3.2 + 1.6} />)}
        </g>,
      )
    } else if (b[0] === 'r') {
      els.push(<line key={i} className="pt2" x1={cx + mw * 0.3} x2={cx + mw * 0.7} y1={y + 3.5} y2={y + 3.5} />)
    } else {
      const n = Number(b[1] ?? 0), x = cx + (b[0] === 'p' ? 0 : 6), w = mw - (x - cx), rows = Math.max(1, Math.ceil(n / k))
      const g: ReactNode[] = []
      if (b[0] === 'l') g.push(<circle key="d" className="pb" cx={x - 3.5} cy={y + 1.2} r="1" />)
      if (b[0] === 'q') g.push(<rect key="q" className="pq" x={cx + 1} y={y} width="1.6" height={rows * ROW - 1.6} />)
      for (let j = 0; j < rows; j++) {
        const frac = j === rows - 1 ? Math.max(0.2, ((n % k) || k) / k) : 0.88 + r() * 0.12
        g.push(<rect key={j} className="pb" x={x} y={y + j * ROW} width={w * frac} height={ROW - 1.6} rx=".9" />)
      }
      els.push(<g key={i} className="pr" style={d()}>{g}</g>)
    }
    y += h
  }
  // whatever runs past the frame (down, or across on phones) scrolls into view on hover while the viewport moves
  const over = wide ? Math.max(0, cx + mw - (W - x0)) : Math.max(0, y - top - colH)
  const vw = wide ? pitch + 2 : W - 6, vh = wide ? H - 8 : 38, id = (wide ? 'w' : 't') + hash(p.link)
  const vars = { '--sx': `${wide ? -over : 0}px`, '--sy': `${wide ? 0 : -over}px`, '--vx': `${wide ? W - 8 - vw : 0}px`, '--vy': `${wide ? 0 : H - 6 - vh}px`, '--sd': `${Math.min(1.1 + over / 120, 4)}s` }
  return (
    <svg className={'mmap ' + (wide ? 'w' : 't')} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio={wide ? 'xMinYMid meet' : 'xMidYMid meet'} style={vars as CSSProperties} aria-hidden="true">
      <defs>
        <linearGradient id={'f' + id} x1="0" y1="0" x2={wide ? 1 : 0} y2={wide ? 0 : 1}><stop offset=".85" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity={over ? 0 : 1} /></linearGradient>
        <mask id={'m' + id}><rect width={W} height={H} fill={`url(#f${id})`} /></mask>
      </defs>
      <g mask={`url(#m${id})`}><g className="mc">{els}</g></g>
      <rect className="vp" x="3" y="3" width={vw} height={vh} rx="3" />
    </svg>
  )
}

/** tags as Obsidian writes them: lowercase, hyphens for spaces, any script kept */
const tagSlug = (t: string) => t.trim().toLowerCase().replace(/[\s#]+/g, '-').replace(/^-|-$/g, '')

function PostCard({ p }: { p: Post }) {
  const file = (p.link.replace(/[?#].*$/, '').split('/').filter(Boolean).pop() || 'post') + '.md'
  const sub = p.excerpt && p.excerpt !== p.title ? p.excerpt : ''
  const meta = [day(p.date), p.minutes && `${p.minutes} min read`, p.likes ? `♥ ${p.likes}` : '', p.comments ? `${p.comments} comments` : ''].filter(Boolean)
  const tags = (p.tags ?? []).map(tagSlug).filter(Boolean), size = p.title.length <= 28 ? 'l' : p.title.length <= 56 ? 'm' : 's'
  return (
    <Ext href={p.link} className="post">
      <span className="po">
        <span className="hd"><span className="fn">{file}</span><span className="mt">{meta.join(' · ')}</span></span>
        <b className={size}>{p.title}</b>
        {sub && <span className="ex">{sub}</span>}
        <span className="ft">
          {tags.length > 0 && <span className="tg">{tags.slice(0, 4).map((t) => <span key={t}>{t}</span>)}{tags.length > 4 && <i>+{tags.length - 4}</i>}</span>}
          <span className="go">continue reading ↗</span>
        </span>
      </span>
      {!!p.outline?.length && <span className="mm"><MiniMap p={p} /><MiniMap p={p} wide /></span>}
    </Ext>
  )
}

function Feed() {
  const [posts, setP] = useState(POSTS)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    fetchPostsFrom('/api/substack').then((p) => (p.length ? setP(p) : setFailed(true)), () => setFailed(true))
  }, [])
  if (!posts.length)
    return failed ? (
      <p>The latest is over on <Ext href={link('Substack')}>Substack ↗</Ext>.</p>
    ) : (
      <div className="feed" aria-busy="true"><div className="sk" /><div className="sk" /><div className="sk" /></div>
    )
  return (
    <div className="feed">
      {posts.map((p) => <PostCard key={p.link} p={p} />)}
    </div>
  )
}

/* ---------- activity: GitHub and LeetCode, a year at a time (baked at build time, refreshed in the browser) ---------- */
let STATS: Stats | null = null
export const setStats = (s: Stats | null) => void (STATS = s)
const fmt = (n: number) => n.toLocaleString('en-US')

/** a year of days as a calendar: one column per week, Sunday on top; darker = more, relative to the year's own busiest days */
function Heat({ year, days, what, loading = false, onDay }: { year: number; days: Days; what: string; loading?: boolean; onDay?: (d: string | null) => void }) {
  const start = Date.UTC(year, 0, 1), now = new Date(), today = Math.round((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - start) / 864e5)
  const off = new Date(start).getUTCDay(), n = Math.round((Date.UTC(year + 1, 0, 1) - start) / 864e5), P = 12, top = 16
  const busy = Object.values(days).sort((a, b) => a - b), q = [0.25, 0.5, 0.75].map((f) => busy[Math.floor(f * (busy.length - 1))] ?? 1)
  const level = (c: number) => (c ? 1 + q.filter((t) => c > t).length : 0)
  const cols = Math.ceil((n + off) / 7), total = busy.reduce((a, b) => a + b, 0)
  return (
    <svg
      className={loading ? 'heat ld' : 'heat'}
      aria-busy={loading || undefined}
      // one day at a time in the card's header, rather than 365 tooltips in the page's text
      onPointerOver={(e) => onDay?.((e.target as Element).getAttribute('data-d'))}
      onPointerLeave={() => onDay?.(null)}
      viewBox={`0 0 ${cols * P - 2} ${top + 7 * P - 2}`} role="img" aria-label={`${fmt(total)} ${what} in ${year}, on ${busy.length} days`}>
      {M.map((m, i) => { const d = Math.round((Date.UTC(year, i, 1) - start) / 864e5); return <text key={m} x={Math.floor((d + off) / 7) * P} y={10}>{m}</text> })}
      {Array.from({ length: n }, (_, i) => {
        const k = new Date(start + i * 864e5).toISOString().slice(0, 10), c = days[k] ?? 0, x = Math.floor((i + off) / 7) * P, y = top + ((i + off) % 7) * P
        if (i > today) return <rect key={k} className="fu" x={x} y={y} width={P - 2} height={P - 2} rx={2} /> // the rest of this year, still to come
        if (loading) return <rect key={k} x={x} y={y} width={P - 2} height={P - 2} rx={2} style={{ '--c': Math.floor((i + off) / 7) } as CSSProperties} />
        return <rect key={k} className={'l' + level(c)} x={x} y={y} width={P - 2} height={P - 2} rx={2} data-d={k} />
      })}
    </svg>
  )
}

/** a fresh copy that lost GitHub's breakdown to its search limit keeps the one we already had */
const keep = (old: Stats | undefined, s: Stats): Stats =>
  s.gh && s.gh.prs === null && old?.gh?.prs != null ? { ...s, gh: { ...s.gh, prs: old.gh.prs, reviews: old.gh.reviews, issues: old.gh.issues } } : s

/** one source's card: its name, the year's total (or the hovered day's count), the calendar, then whatever else it has */
function Source({ name, url, year, days, what, total, children }: { name: string; url: string; year: number; days: Days; what: string; total: number; children?: ReactNode }) {
  const [d, setD] = useState<string | null>(null)
  const n = d ? days[d] ?? 0 : total
  return (
    <div className="src">
      <div className="sh"><Ext href={url}>{name} ↗</Ext><span aria-live="polite"><b>{fmt(n)}</b> {n === 1 ? what.replace(/s$/, '') : what} {d ? `on ${day(d + 'T00:00:00Z')}` : `in ${year}`}</span></div>
      <Heat year={year} days={days} what={what} onDay={setD} />
      {children}
    </div>
  )
}

function Activity() {
  const [cache, setCache] = useState<Record<number, Stats>>(() => (STATS ? { [STATS.year]: STATS } : {}))
  const [year, setYear] = useState(STATS?.year ?? new Date().getUTCFullYear())
  // per year: loading or failed, so one request finishing never speaks for another
  const [state, setState] = useState<Record<number, 'loading' | 'failed'>>({})
  const st = cache[year]
  const load = (y: number) => {
    setState((m) => ({ ...m, [y]: 'loading' }))
    fetchStats(y).then(
      (s) => { setCache((c) => ({ ...c, [y]: keep(c[y], s) })); setState((m) => { const n = { ...m }; delete n[y]; return n }) },
      () => setState((m) => ({ ...m, [y]: 'failed' })),
    )
  }
  // the baked year may be hours old: refresh it once, quietly
  useEffect(() => {
    const y = STATS?.year ?? new Date().getUTCFullYear()
    fetchStats(y).then((s) => setCache((c) => ({ ...c, [y]: keep(c[y], s) })), () => {})
  }, [])
  /** fetch a year not seen yet (on hover or focus too, so it's often ready by the click) */
  const want = (y: number) => { if (!cache[y] && state[y] !== 'loading') load(y) }
  const pick = (y: number) => { setYear(y); want(y) }
  const busy = !st && state[year] !== 'failed'
  const any = st ?? Object.values(cache)[0]
  if (!any) return <p>Find me on <Ext href={ghUrl}>GitHub ↗</Ext> and <Ext href={lcUrl}>LeetCode ↗</Ext>.</p>
  const { gh, lc } = st ?? {}
  const split = gh && gh.prs !== null && gh.reviews !== null && gh.issues !== null && gh.total
    ? ([['commits', Math.max(0, gh.total - gh.prs - gh.reviews - gh.issues)], ['pull requests', gh.prs], ['code reviews', gh.reviews], ['issues', gh.issues]] as const)
    : null
  const subs = lc ? Object.values(lc.days).reduce((a, b) => a + b, 0) : 0
  return (
    <div className="act" aria-busy={busy}>
      <div className="yrs" role="group" aria-label="Year">
        {any.years.map((y) => <button key={y} aria-pressed={y === year} onClick={() => pick(y)} onPointerEnter={() => want(y)} onFocus={() => want(y)}>{y}</button>)}
      </div>
      {!st && !busy && <p>Couldn't load {year} just now. Pick it again to retry.</p>}
      {busy && [['github', ghUrl, 'contributions'], ['leetcode', lcUrl, 'submissions']].map(([name, url, what]) => (
        <div key={name} className="src">
          <div className="sh"><Ext href={url}>{name} ↗</Ext><span className="wait">{what} in {year}</span></div>
          <Heat year={year} days={{}} what={what} loading />
        </div>
      ))}
      {gh && (
        <Source name="github" url={ghUrl} year={year} days={gh.days} what="contributions" total={gh.total}>
          {split && (
            <>
              <div className="bar" aria-hidden="true">{split.map(([k, v], i) => v > 0 && <i key={k} className={'s' + i} style={{ flexGrow: v }} />)}</div>
              <div className="kv">{split.map(([k, v], i) => <span key={k}><i className={'s' + i} /><b>{fmt(v)}</b> {k} <em>{Math.round((100 * v) / gh.total)}%</em></span>)}</div>
            </>
          )}
        </Source>
      )}
      {lc && (
        <Source name="leetcode" url={lcUrl} year={year} days={lc.days} what="submissions" total={subs}>
          <div className="kv">
            <span><b>{lc.active}</b> active days</span>
            <span><b>{lc.streak}</b> day best streak</span>
          </div>
          <div className="kv"><span className="lb">all time</span>
            <span className="kv">
              <span><b>{fmt(lc.solved[0][1])}</b> solved</span>
              {lc.solved.slice(1).map(([k, v, all]) => <span key={k}><b>{fmt(v)}</b> {k} <em>of {fmt(all)}</em></span>)}
              {lc.rating && <span><b>{fmt(lc.rating)}</b> contest rating <em>{lc.contests} contests</em></span>}
            </span>
          </div>
        </Source>
      )}
    </div>
  )
}

/* ---------- text: [[note|label]], [label](url), **bold**, *accent* ---------- */
const TOKEN = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]|\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g
export function md(text: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(TOKEN)) {
    out.push(text.slice(last, m.index))
    const k = m.index
    if (m[1]) out.push(<Wl key={k} to={m[1]}>{m[2] ?? m[1]}</Wl>)
    else if (m[3]) out.push(<span key={k} className="mdl" data-host={host(m[4]).split('/')[0]}><Ext href={m[4]}>{m[3]}</Ext></span>)
    else if (m[5]) out.push(<strong key={k}>{m[5]}</strong>)
    else out.push(<em key={k}>{m[6]}</em>)
    last = k + m[0].length
  }
  out.push(text.slice(last))
  return out
}
const wikilinks = (text: string) => [...text.matchAll(/\[\[([^\]|]+)/g)].map((m) => m[1])

/* ---------- blocks: each renders one collection from data.ts ---------- */
// own subdomains in full (uuid.gokhul.dev); elsewhere just the domain, hiding generated ones (*.vercel.app)
const coverHost = (u?: string) => !u ? 'code only · github.com'
  : 'live · ' + (host(u).endsWith(host(site.url)) ? host(u) : host(u).split('.').slice(-2).join('.'))

/** things: graph nodes and search results; about: extra words its section can be searched by */
const BLOCKS: Record<Block, { things?: Thing[]; about?: string; render: () => ReactNode }> = {
  '@hero': {
    render: () => (
      <div className="duo">
        <Hero />
        <div className="callout"><div className="h">currently</div><p>{md(site.currently)}</p></div>
      </div>
    ),
  },
  '@actions': { render: () => <Actions /> },
  '@experience': {
    things: experience,
    render: () => (
      <div className="rows">
        {experience.map((e) => (
          <div key={e.name} id={slug(e.name)}>
            <div className="l">{e.when}</div>
            <div>
              <h3>{e.name}</h3>
              {e.roles.length === 1 ? (
                <><div className="role">{e.roles[0].title}</div><p>{md(e.roles[0].text)}</p></>
              ) : (
                <ol className="tl">
                  {e.roles.map((r) => <li key={r.title + r.when}><span className="role">{r.title}</span><span className="d">{r.when}</span><p>{md(r.text)}</p></li>)}
                </ol>
              )}
            </div>
          </div>
        ))}
      </div>
    ),
  },
  '@builds': {
    things: builds,
    render: () => !builds.length ? <p className="empty">Nothing in progress right now.</p> : builds.map((b) => (
      <div key={b.name} id={slug(b.name)} className="card">
        <Cover name={b.name} tech={b.tech} live={b.status === 'live'} meta={`${b.status} · ${host(b.url)}`} W={600} />
        <div className="in">
          <div className="hd"><Ext href={b.url}>{b.name} ↗</Ext><span className="pill">{b.status}</span></div>
          <div className="role">{b.role}</div>
          <p>{md(b.text)}</p>
          <ul>{b.highlights.map((h) => <li key={h}>{md(h)}</li>)}</ul>
          <Tags list={b.tech} />
        </div>
      </div>
    )),
  },
  '@lineup': {
    about: lineup.map((t) => t.name).join(' · '),
    render: () => (
      <ul className="lu">
        {lineup.map((t) => <li key={t.name} id={slug(t.name)}><h3>{t.name}</h3><p>{t.text}</p></li>)}
      </ul>
    ),
  },
  '@projects': {
    things: projects,
    render: () => (
      <div className="pgrid">
        {projects.map((p) => (
          <div key={p.name} id={slug(p.name)} className="proj">
            {p.image ? <img className="cv" src={p.image} alt={`Screenshot of ${p.name}`} loading="lazy" /> : <Cover name={p.name} tech={p.tech} live={!!p.live && !p.status} meta={p.status ? [p.status, ...[p.live ?? p.code].filter(Boolean).map((u) => host(u!))].join(' · ') : coverHost(p.live)} />}
            <div className="b">
              <div className="hd"><h3>{p.name}</h3>{p.status && <span className="pill">{p.status}</span>}</div>
              <p>{md(p.text)}</p>
              <div className="links">{p.code && <Ext href={p.code}>code ↗</Ext>}{p.live && <Ext href={p.live}>{p.status ? 'site ↗' : 'live ↗'}</Ext>}</div>
            </div>
          </div>
        ))}
      </div>
    ),
  },
  '@killed': {
    things: killed,
    render: () => (
      <div className="rows dead">
        {killed.map((k) => (
          <div key={k.name} id={slug(k.name)}>
            <div className="l">killed</div>
            <div><h3>{k.name}</h3><p>reason: {k.reason}</p><div className="links"><Ext href={k.url}>see the remains ↗</Ext></div></div>
          </div>
        ))}
      </div>
    ),
  },
  '@feed': { render: () => <Feed /> },
  '@activity': { about: 'github · leetcode', render: () => <Activity /> },
  '@lanes': {
    render: () => (
      <div className="rows">
        {lanes.map((l) => <div key={l.name}><div className="l">{l.name}</div><div><Ext href={l.url}>{l.title} ↗</Ext><p>{l.text}</p></div></div>)}
      </div>
    ),
  },
  '@socials': {
    render: () => (
      <div className="rows urls">
        {social.map((s) => <div key={s.name}><div className="l">{s.name.toLowerCase()}</div><div><a href={s.url} target="_blank" rel="noreferrer me">{host(s.url)}</a></div></div>)}
      </div>
    ),
  },
}

/* ---------- the notes, built from data.ts ---------- */
const isBlock = (x: string): x is Block => x in BLOCKS

export const NOTES: Note[] = notes.map((n) => {
  const items = n.sections.flatMap((s) => s.body)
  const text = [n.meta ?? '', ...items.filter((x) => !isBlock(x))].join(' ')
  return {
    ...n,
    meta: n.meta ? md(n.meta) : undefined,
    links: [...new Set(wikilinks(text))].filter((l) => l !== n.id),
    things: items.filter(isBlock).flatMap((b) => BLOCKS[b].things ?? []),
    sections: n.sections.map((s) => ({
      h: s.h,
      about: s.body.flatMap((x) => (isBlock(x) && BLOCKS[x].about) || []).join(' · ') || undefined,
      body: s.body.map((x, i) => (isBlock(x) ? <Fragment key={i}>{BLOCKS[x].render()}</Fragment> : <p key={i}>{md(x)}</p>)),
    })),
  }
})

export const NOTE = Object.fromEntries(NOTES.map((n) => [n.id, n]))
export const ORDER = NOTES.map((n) => n.id)
export function pathOf(id: string) { return NOTE[id]?.path ?? '/' }
export const byPath = (p: string) => NOTES.find((n) => n.path === (p.replace(/\/+$/, '') || '/'))
export const outs = (id: string) => NOTE[id].links.filter((x) => NOTE[x])
export const backs = (id: string) => NOTES.filter((n) => n.links.includes(id)).map((n) => n.id)
