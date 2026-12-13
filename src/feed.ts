/**
 * Substack posts. Shared by the build (prerender), the /api/substack function and the browser.
 * Everything shown comes from what's entered when publishing (title, subtitle, tags, date) or from the post's
 * shape (headings and paragraph lengths), never from picking words out of the text, so any post renders well.
 */
/**
 * The post's shape, in reading order: a [h]eading (text, level), a [p]aragraph / [l]ist item / [q]uote (word count),
 * an [i]mage (height / width), [c]ode (lines), a [t]able (rows), an [e]mbed such as a video, or a [r]ule.
 */
export type Piece = ['h', string, number] | ['p' | 'l' | 'q', number] | ['i', number] | ['c' | 't', number] | ['e' | 'r']
export interface Post {
  title: string; link: string; date: string; excerpt: string
  tags?: string[]; words?: number; minutes?: number; likes?: number; comments?: number; outline?: Piece[]
}

const PUB = 'https://gokhul.substack.com'
export const FEED = PUB + '/feed'
/** Substack's own post list: carries the tags and counts the RSS doesn't */
const ARCHIVE = PUB + '/api/v1/archive?sort=new&limit=12'

const tag = (block: string, name: string) =>
  (block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i'))?.[1] ?? '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim()
const NAMED: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', mdash: '—', ndash: '–', hellip: '…' }
const text = (s: string) =>
  s.replace(/<[^>]+>/g, ' ')
    .replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10)))
    .replace(/&([a-z]+);/gi, (m, n) => NAMED[n.toLowerCase()] ?? m)
    .replace(/\s+/g, ' ').trim()
const count = (s: string) => (s ? s.split(' ').length : 0)

const ratio = (tag: string) => {
  const w = +(tag.match(/\bwidth="(\d+)/)?.[1] ?? 0), h = +(tag.match(/\bheight="(\d+)/)?.[1] ?? 0)
  return w && h ? Math.min(Math.max(h / w, 0.3), 1.6) : 0.6
}

function shape(html: string): Piece[] {
  const out: Piece[] = []
  const el = /<(h[1-6]|p|li|blockquote|pre|figure|table)\b[^>]*>([\s\S]*?)<\/\1>|<(hr|iframe|img)\b[^>]*>/gi
  for (const m of html.matchAll(el)) {
    const tag = (m[1] ?? m[3]).toLowerCase(), body = m[2] ?? '', img = body.match(/<img\b[^>]*>/i)?.[0]
    if (tag === 'hr') out.push(['r'])
    else if (tag === 'iframe') out.push(['e'])
    else if (tag === 'img') out.push(['i', ratio(m[0])])
    else if (tag === 'figure') out.push(img ? ['i', ratio(img)] : /<(iframe|video)\b/i.test(body) ? ['e'] : ['i', 0.6])
    else if (tag === 'pre') out.push(['c', Math.max(1, body.split('\n').length)])
    else if (tag === 'table') out.push(['t', Math.max(1, (body.match(/<tr\b/gi) ?? []).length)])
    else {
      const t = text(body)
      if (tag[0] === 'h') { if (t) out.push(['h', t, +tag[1]]) }
      else if (t) out.push([tag === 'li' ? 'l' : tag === 'blockquote' ? 'q' : 'p', count(t)])
      else if (img) out.push(['i', ratio(img)]) // a paragraph holding only an image
    }
  }
  return out
}

export const parseFeed = (xml: string): Post[] =>
  [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]
    .slice(0, 12)
    .map(([, b]) => {
      const html = tag(b, 'content:encoded'), words = count(text(html))
      return { title: text(tag(b, 'title')), link: tag(b, 'link'), date: tag(b, 'pubDate'), excerpt: text(tag(b, 'description')), words, minutes: Math.max(1, Math.round(words / 220)), outline: shape(html) }
    })
    .filter((p) => p.title && p.link)

interface Archived { canonical_url: string; title: string; subtitle?: string; post_date: string; wordcount?: number; reaction_count?: number; comment_count?: number; postTags?: { name: string; hidden?: boolean }[]; audience?: string }

/** RSS for every post and its shape, Substack's archive for tags and counts; either one alone still works */
export async function loadPosts(): Promise<Post[]> {
  const get = (u: string) => fetch(u, { headers: { 'user-agent': 'gokhul.dev' } }).then((r) => (r.ok ? r : Promise.reject(new Error(`${u} responded ${r.status}`))))
  const [rss, arch] = await Promise.allSettled([get(FEED).then((r) => r.text()).then(parseFeed), get(ARCHIVE).then((r) => r.json() as Promise<Archived[] | { posts?: Archived[] }>).then((j) => (Array.isArray(j) ? j : j.posts ?? []))])
  const fromRss = rss.status === 'fulfilled' ? rss.value : []
  if (arch.status !== 'fulfilled' || !arch.value.length) return fromRss
  return arch.value
    .filter((a) => a.audience !== 'only_paid' && a.canonical_url)
    .map((a) => {
      const r = fromRss.find((x) => x.link === a.canonical_url), words = a.wordcount ?? r?.words
      return {
        title: a.title, link: a.canonical_url, date: a.post_date, excerpt: a.subtitle ?? r?.excerpt ?? '',
        tags: a.postTags?.filter((t) => !t.hidden).map((t) => t.name),
        words, minutes: words ? Math.max(1, Math.round(words / 220)) : r?.minutes,
        likes: a.reaction_count, comments: a.comment_count, outline: r?.outline,
      }
    })
}

/** our own /api/substack JSON ({ items }) */
export async function fetchPostsFrom(url: string): Promise<Post[]> {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`feed responded ${r.status}`)
  return (((await r.json()) as { items?: Post[] }).items ?? [])
}
