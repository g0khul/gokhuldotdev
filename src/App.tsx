import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { site, social } from './data'
import { NOTE, NOTES, ORDER, backs, byPath, outs, slug } from './notes'
import Mark from './Mark'
import { Graph } from './Graph'
import { Palette, type Item } from './Palette'
import { titleOf } from './seo'

declare const __UPDATED__: string
const UPDATED = new Date(__UPDATED__)
const M = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const updated = `${M[UPDATED.getUTCMonth()]} ${UPDATED.getUTCDate()}, ${UPDATED.getUTCFullYear()}`

const svg = (d: ReactNode, size = 18) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">{d}</svg>
)
const ICON = {
  side: svg(<><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16" /></>),
  rail: svg(<><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M15 4v16" /></>),
  /** phones: the same panel opens as a sheet from the bottom */
  sheet: svg(<><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 14h18" /></>),
  back: svg(<path d="m15 18-6-6 6-6" />),
  fwd: svg(<path d="m9 18 6-6-6-6" />),
  up: svg(<path d="m18 15-6-6-6 6" />),
  x: svg(<path d="M18 6 6 18M6 6l12 12" />),
  search: svg(<><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></>, 16),
  theme: svg(<><circle cx="12" cy="12" r="8" /><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor" /></>, 16),
  expand: svg(<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />, 16),
  menu: svg(<path d="M4 6h16M4 12h16M4 18h10" />, 20),
  graph: svg(<><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="8" r="2.5" /><circle cx="10" cy="18" r="2.5" /><path d="m8 7 8 1M7 8l2 8M16 10l-5 6" /></>, 20),
  mail: svg(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>, 20),
}

const mq = (q: string) => typeof matchMedia !== 'undefined' && matchMedia(q).matches
const isPhone = () => mq('(max-width:759px)')
const isNarrow = () => mq('(max-width:1099px)')
const smooth = (): ScrollBehavior => (mq('(prefers-reduced-motion: reduce)') ? 'auto' : 'smooth')
const store = (k: string, v?: string | null) => {
  try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v) } catch { /* private mode */ }
  return null
}

/** "synkcode" → "Synkcode", "the-path" → "the path": what a #hash points at, for the toast */
const labelOf = (h: string) =>
  NOTES.flatMap((n) => [...(n.things ?? []).map((t) => t.name), ...n.sections.flatMap((s) => (s.h ? [s.h] : []))]).find((x) => slug(x) === h) ?? h

const recentNotes = (): string[] => { try { return JSON.parse(store('ws:recent') || '[]') } catch { return [] } }

const KEYS = [['⌘ K', 'Search everything'], ['/', 'Search'], ['g h', 'Go home'], ['j / k', 'Next / previous note'], ['1 – 6', 'Jump to a note'],
  ['[', 'Toggle sidebar'], [']', 'Toggle graph panel'], ['\\', 'Full graph'], ['t', 'Light / dark'], ['?', 'This help'], ['esc', 'Close']]

type Overlay = 'pal' | 'graph' | 'help' | 'photo' | null

/** Native <dialog>: focus trap, Esc and inert background come free. */
function Modal({ open, close, label, className = '', children }: { open: boolean; close: () => void; label: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const want = useRef(open)
  useEffect(() => {
    want.current = open
    const d = ref.current!
    if (open && !d.open) d.showModal()
    else if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog ref={ref} className={'box ' + className} aria-label={label} onClose={() => want.current && close()} onClick={(e) => e.target === ref.current && close()}>
      {open && children}
    </dialog>
  )
}

export function App({ url }: { url: string }) {
  const [loc, setLoc] = useState({ path: url, n: 0 })
  const note = byPath(loc.path)
  const id = note?.id ?? ''
  const [drawer, setDrawer] = useState<'side' | 'rail' | null>(null)
  const [overlay, setOverlay] = useState<Overlay>(null)
  const [toast, setToast] = useState({ m: '', k: 0 })
  const [preview, setPreview] = useState<{ id: string; x: number; y: number; up: boolean } | null>(null)
  const [active, setActive] = useState({ path: '', id: '' })
  const land = useRef<string | number | null>(null)
  const wordsRef = useRef<HTMLSpanElement>(null), topRef = useRef<HTMLDivElement>(null), progRef = useRef<HTMLDivElement>(null), upRef = useRef<HTMLButtonElement>(null)

  // every action answers: a toast that springs in (and a tiny buzz on phones that support it)
  const say = useCallback((m: string) => {
    setToast((t) => ({ m, k: t.k + 1 }))
    if (mq('(pointer: coarse)')) navigator.vibrate?.(8)
  }, [])
  useEffect(() => { if (!toast.m) return; const t = setTimeout(() => setToast((x) => ({ ...x, m: '' })), 2200); return () => clearTimeout(t) }, [toast])
  const copy = useCallback((text: string, ok: string) => {
    navigator.clipboard?.writeText(text).then(() => say(ok), () => say('Copy blocked: ' + text))
  }, [say])

  /* ---------- routing: real paths, history, scroll memory ---------- */
  const go = useCallback((href: string) => {
    const u = new URL(href, location.href)
    if (u.pathname + u.hash === location.pathname + location.hash) {
      if (u.hash) document.getElementById(u.hash.slice(1))?.scrollIntoView({ behavior: smooth() })
      else scrollTo({ top: 0, behavior: smooth() })
      return
    }
    history.replaceState({ ...history.state, y: scrollY }, '')
    history.pushState(null, '', u.pathname + u.hash)
    setDrawer(null)
    setPreview(null)
    land.current = u.hash ? decodeURIComponent(u.hash.slice(1)) : 'top'
    setLoc((l) => ({ path: u.pathname, n: l.n + 1 }))
    if (u.hash) say('→ ' + labelOf(decodeURIComponent(u.hash.slice(1))))
  }, [say])

  useEffect(() => {
    history.scrollRestoration = 'manual'
    // old links were /#projects (send to /projects) and #careerbytecode (now a project). Location is only known after hydration, so this sets state here.
    const legacy = () => {
      const h = location.hash.slice(1), moved = h === 'careerbytecode', old = moved ? '/projects#' + h : location.pathname === '/' && NOTE[h]?.path
      if (old) history.replaceState(null, '', old)
      return old ? (moved ? h : 'top') : null
    }
    const old = legacy()
    land.current = history.state?.y ?? old ?? (decodeURIComponent(location.hash.slice(1)) || null)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoc((l) => ({ path: location.pathname, n: l.n + 1 }))
    // the same, when someone edits the hash by hand while already here
    const onHash = () => { const to = legacy(); if (to) { land.current = to; setLoc((l) => ({ path: location.pathname, n: l.n + 1 })) } }
    addEventListener('hashchange', onHash)
    const onPop = () => {
      setDrawer(null)
      land.current = history.state?.y ?? (decodeURIComponent(location.hash.slice(1)) || 0)
      setLoc((l) => ({ path: location.pathname, n: l.n + 1 }))
    }
    const save = () => history.replaceState({ ...history.state, y: scrollY }, '')
    addEventListener('popstate', onPop)
    addEventListener('pagehide', save)
    return () => { removeEventListener('popstate', onPop); removeEventListener('pagehide', save); removeEventListener('hashchange', onHash) }
  }, [])

  // after each navigation: land where we should, then update title, recent, counts
  useLayoutEffect(() => {
    const t = land.current
    land.current = null
    if (t !== null) {
      const el = typeof t === 'string' && t !== 'top' ? document.getElementById(t) : null
      if (el) { el.scrollIntoView({ block: 'start' }); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit') }
      else scrollTo(0, typeof t === 'number' ? t : 0)
      if (t === 'top') document.querySelector<HTMLElement>('article h1')?.focus({ preventScroll: true })
    }
    document.title = titleOf(note)
    const words = (document.querySelector('article')?.textContent?.match(/\S+/g) ?? []).length
    if (wordsRef.current) wordsRef.current.textContent = note ? `${words} words` : ''
    topRef.current?.classList.remove('hide')
    if (id) store('ws:recent', JSON.stringify([id, ...recentNotes().filter((x) => x !== id)].slice(0, 6)))
  }, [loc, note, id])

  /* ---------- panels ---------- */
  const toggle = useCallback((k: 'side' | 'rail') => {
    if (k === 'side' ? isPhone() : isNarrow()) return setDrawer((d) => (d === k ? null : k))
    const on = document.documentElement.classList.toggle('no-' + k)
    store('ws:no-' + k, on ? '1' : null)
    say(k === 'side' ? (on ? 'sidebar hidden · [ brings it back' : 'sidebar shown') : on ? 'graph panel hidden · ] brings it back' : 'graph panel shown')
  }, [say])
  useEffect(() => { document.body.classList.toggle('lock', !!drawer && isPhone()) }, [drawer])
  const theme = useCallback(() => {
    const d = document.documentElement
    const next = (d.dataset.theme || (mq('(prefers-color-scheme: dark)') ? 'dark' : 'light')) === 'dark' ? 'light' : 'dark'
    d.classList.add('theming') // colours glide instead of snapping
    d.dataset.theme = next
    setTimeout(() => d.classList.remove('theming'), 250)
    store('ws:theme', next)
    say(next === 'dark' ? '◐ dark theme' : '◑ light theme')
  }, [say])

  /* ---------- page-wide listeners: links, actions, previews, scroll ---------- */
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = e.target as Element
      const act = el.closest<HTMLElement>('[data-act]')?.dataset.act
      if (act === 'copy') return copy(site.email, 'email copied')
      if (act === 'photo') return setOverlay('photo')
      const a = el.closest('a')
      if (a && !e.defaultPrevented && !e.metaKey && !e.ctrlKey) {
        const u = new URL(a.href)
        if (u.protocol === 'mailto:') say('opening your mail app')
        else if (u.origin !== location.origin) say(`opening ${u.hostname.replace(/^www\./, '')} ↗`)
        else if (u.pathname.endsWith('.pdf')) say('opening résumé ↗')
      }
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download')) return
      const u = new URL(a.href)
      if (u.origin !== location.origin || /\.\w+$/.test(u.pathname) || u.pathname.startsWith('/api')) return
      e.preventDefault()
      if (a.hasAttribute('data-anc')) copy(u.href, 'section link copied')
      // touch has no hover: let a tapped [[link]] show its brackets for a beat before the page changes
      if (touch && a.classList.contains('wl')) {
        a.classList.add('tap')
        return void setTimeout(() => { a.classList.remove('tap'); go(u.pathname + u.hash) }, 180)
      }
      go(u.pathname + u.hash)
    }
    let touch = false
    let timer = 0
    // a press means the reader chose: no preview opens after it (also makes iOS apply :active while pressed)
    const onDown = (e: PointerEvent) => { touch = e.pointerType !== 'mouse'; clearTimeout(timer); setPreview(null) }
    const onOver = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLElement>('[data-prev]')
      if (!a || !mq('(hover:hover) and (pointer:fine)')) return
      clearTimeout(timer)
      timer = window.setTimeout(() => {
        if (!a.isConnected) return // the page changed under the pointer
        const r = a.getBoundingClientRect(), up = r.bottom + 170 > innerHeight
        setPreview({ id: a.dataset.prev!, x: Math.min(Math.max(12, r.left), innerWidth - 332), y: up ? innerHeight - r.top + 8 : r.bottom + 8, up })
      }, 380)
    }
    const onOut = (e: MouseEvent) => { if ((e.target as Element).closest('[data-prev]')) { clearTimeout(timer); setPreview(null) } }
    let lastY = 0, ticking = false
    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        ticking = false
        const y = scrollY, max = document.documentElement.scrollHeight - innerHeight
        if (progRef.current) progRef.current.style.transform = `scaleX(${max > 40 ? Math.min(1, y / max) : 0})`
        upRef.current?.classList.toggle('on', y > 700)
        if (isPhone() && !document.body.classList.contains('lock')) {
          if (y > lastY + 8 && y > 120) topRef.current?.classList.add('hide')
          else if (y < lastY - 8 || y < 120) topRef.current?.classList.remove('hide')
        }
        lastY = y
      })
      clearTimeout(timer)
      setPreview(null)
    }
    document.addEventListener('click', onClick)
    document.addEventListener('pointerdown', onDown, { passive: true })
    document.addEventListener('touchstart', onDown as never, { passive: true })
    document.addEventListener('mouseover', onOver)
    document.addEventListener('mouseout', onOut)
    addEventListener('scroll', onScroll, { passive: true })
    return () => {
      document.removeEventListener('click', onClick); document.removeEventListener('mouseover', onOver)
      document.removeEventListener('pointerdown', onDown); document.removeEventListener('touchstart', onDown as never)
      document.removeEventListener('mouseout', onOut); removeEventListener('scroll', onScroll)
    }
  }, [copy, go, say])

  // "on this page": the section being read is the last heading above 40% of the screen; at the very bottom, the last one in view
  useEffect(() => {
    const hs = [...document.querySelectorAll<HTMLElement>('article h2[id]')]
    if (!hs.length) return
    let raf = 0
    const pick = () => {
      raf = 0
      const bottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 4
      let cur = hs[0]
      for (const h of hs) { const t = h.getBoundingClientRect().top; if (t <= innerHeight * 0.4 || (bottom && t < innerHeight)) cur = h }
      setActive((a) => (a.path === location.pathname && a.id === cur.id ? a : { path: location.pathname, id: cur.id }))
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(pick) }
    on()
    addEventListener('scroll', on, { passive: true })
    addEventListener('resize', on)
    return () => { cancelAnimationFrame(raf); removeEventListener('scroll', on); removeEventListener('resize', on) }
  }, [loc])

  /* ---------- keyboard ---------- */
  useEffect(() => {
    let last = ''
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); return setOverlay((o) => (o === 'pal' ? null : 'pal')) }
      if (e.key === 'Escape') { setDrawer(null); setPreview(null); return }
      if (overlay || e.metaKey || e.ctrlKey || e.altKey || /input|textarea|select/i.test((e.target as Element).tagName)) return
      const i = ORDER.indexOf(id), k = e.key
      const to = (n: (typeof NOTES)[number]) => { go(n.path); say('→ ' + n.title) }
      if (last === 'g' && k === 'h') to(NOTES[0])
      else if (k === '/') { e.preventDefault(); setOverlay('pal') }
      else if (k === 'j' && i < ORDER.length - 1) to(NOTES[i + 1])
      else if (k === 'k' && i > 0) to(NOTES[i - 1])
      else if (/^[1-6]$/.test(k) && NOTES[+k - 1]) to(NOTES[+k - 1])
      else if (k === '[') toggle('side')
      else if (k === ']') toggle('rail')
      else if (k === '\\') setOverlay('graph')
      else if (k === 't') theme()
      else if (k === '?') setOverlay('help')
      last = k
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [id, overlay, go, toggle, theme, say])

  const toTop = () => scrollTo({ top: 0, behavior: smooth() })
  const close = useCallback(() => setOverlay(null), [])
  const actions = useMemo<Item[]>(() => [
    { group: 'actions', glyph: '⎘', label: 'Copy email address', sub: site.email, run: () => copy(site.email, 'email copied') },
    { group: 'actions', glyph: '⎘', label: 'Copy link to this page', run: () => copy(location.href.split('#')[0], 'link copied') },
    { group: 'actions', glyph: '◎', label: 'Open graph view', key: '\\', run: () => setOverlay('graph') },
    { group: 'actions', glyph: '◐', label: 'Switch light / dark', key: 't', run: theme },
    { group: 'actions', glyph: '◧', label: 'Toggle sidebar', key: '[', run: () => toggle('side') },
    { group: 'actions', glyph: '◨', label: 'Toggle graph panel', key: ']', run: () => toggle('rail') },
    { group: 'actions', glyph: '⌨', label: 'Keyboard shortcuts', key: '?', run: () => setOverlay('help') },
    { group: 'actions', glyph: '↗', label: 'Open résumé', run: () => { say('opening résumé ↗'); open(site.resume, '_blank') } },
    ...social.map((s): Item => ({ group: 'links', glyph: '↗', label: s.name, sub: s.url.replace(/^https?:\/\//, '').slice(0, 40), run: () => { say(`opening ${s.name} ↗`); open(s.url, '_blank', 'noreferrer') } })),
  ], [copy, theme, toggle, say])

  const i = ORDER.indexOf(id), pv = NOTES[i - 1], nx = i >= 0 ? NOTES[i + 1] : undefined
  const back = id ? backs(id) : []
  const linkList = (ids: string[], glyph: string, empty: string) =>
    ids.length ? ids.map((x) => <a key={x} className="rl" href={NOTE[x].path} data-prev={x}><i>{glyph}</i>{NOTE[x].title}</a>) : <div className="none">{empty}</div>

  return (
    <>
      <div className="app">
        <a className="skip" href="#note">Skip to content</a>
        <aside className={'side' + (drawer === 'side' ? ' open' : '')} aria-label="Notes">
          <div className="vault">
            <a className="home" href="/" aria-label={`${site.name}, home`}>
              <Mark />
            </a>
            <button className="ib only-phone" onClick={() => setDrawer(null)} aria-label="Close notes">{ICON.x}</button>
          </div>
          <button className="sbtn" onClick={() => setOverlay('pal')}>{ICON.search}<span>Search</span><kbd className="dk">⌘K</kbd></button>
          <nav className="tree" aria-label="Notes">
            {(['workspace', 'archive', 'reach'] as const).map((g) => (
              <Fragment key={g}>
                <div className="grp">{g}</div>
                {NOTES.filter((n) => n.group === g).map((n) => (
                  <a key={n.id} className={'ti' + (n.id === id ? ' on' : '')} href={n.path} aria-current={n.id === id ? 'page' : undefined}>
                    <span className="g">{n.icon}</span>{n.title}<span className="n">{ORDER.indexOf(n.id) + 1}</span>
                  </a>
                ))}
              </Fragment>
            ))}
          </nav>
          <div className="sfoot">
            <a className="avail" href="/connect" title="How to reach me"><span className="dot" />{site.status}</a>
            <button className="ib" onClick={theme} aria-label="Switch light or dark theme" title="Theme (t)">{ICON.theme}</button>
          </div>
        </aside>

        <div className="main">
          <div className="top" ref={topRef}>
            <button className="ib" onClick={() => toggle('side')} aria-label="Toggle notes sidebar">{ICON.side}</button>
            <button className="ib hist" onClick={() => history.back()} aria-label="Back">{ICON.back}</button>
            <button className="ib hist" onClick={() => history.forward()} aria-label="Forward">{ICON.fwd}</button>
            <div className="crumb">
              <a href="/">{site.name.toLowerCase()}</a><span>/</span>
              <button onClick={toTop} title="Back to top">{note?.title ?? 'not found'}</button>
            </div>
            <button className="jump" onClick={() => setOverlay('pal')}>{ICON.search}jump <kbd>⌘K</kbd></button>
            <button className="ib rt" onClick={() => toggle('rail')} aria-label="Toggle graph and links panel"><span className="ic-side">{ICON.rail}</span><span className="ic-sheet">{ICON.sheet}</span></button>
            <div className="prog" ref={progRef} aria-hidden="true" />
          </div>

          <main>
            <article id="note" key={loc.path} tabIndex={-1}>
              {note ? (
                <>
                  <h1 tabIndex={-1}>{note.heading ?? note.title}</h1>
                  {note.meta && <div className="meta">{note.meta}</div>}
                  {note.sections.map((s, k) => (
                    <Fragment key={k}>
                      {s.h && <h2 id={slug(s.h)}><a className="anc" href={'#' + slug(s.h)} data-anc aria-label={`Link to ${s.h}`}>##</a>{s.h}</h2>}
                      {s.body}
                    </Fragment>
                  ))}
                </>
              ) : (
                <>
                  <div className="meta">404</div>
                  <h1 tabIndex={-1}>wrong turn, or I just haven't built it yet</h1>
                  <p>Nothing lives at this address. Either the link's off, or it's still an idea in my head.</p>
                  <p><a className="btn" href="/">← back home</a></p>
                </>
              )}
            </article>

            <footer className="foot">
              {note && (
                <>
                  {back.length > 0 && <div className="lab">linked mentions · {back.length}</div>}
                  {back.length > 0 && (
                    <div className="ment">
                      {back.map((x) => <a key={x} href={NOTE[x].path} data-prev={x}><b>{NOTE[x].title}</b><span>{NOTE[x].excerpt}</span></a>)}
                    </div>
                  )}
                  <nav className="pager" aria-label="Previous and next note">
                    {pv && <a href={pv.path}><small>← previous</small><b>{pv.title}</b></a>}
                    {nx && <a className="nx" href={nx.path}><small>next →</small><b>{nx.title}</b></a>}
                  </nav>
                </>
              )}
              <div className="site">
                <span>© {UPDATED.getUTCFullYear()} {site.name}</span>
                <span>{site.base}</span>
              </div>
            </footer>
          </main>
          <button className="totop" ref={upRef} onClick={toTop} aria-label="Back to top">{ICON.up}</button>
        </div>

        <aside className={'rail' + (drawer === 'rail' ? ' open' : '')} aria-label="Graph and links">
          <div className="grab" aria-hidden="true" />
          <div className="rhd">
            <span className="lab2">local graph</span>
            <span>
              <button className="ib" onClick={() => setOverlay('graph')} aria-label="Open full graph">{ICON.expand}</button>
              <button className="ib" onClick={() => (isNarrow() ? setDrawer(null) : toggle('rail'))} aria-label="Close panel">{ICON.x}</button>
            </span>
          </div>
          <div className="rbody">
            <div className="gbox">{id && <Graph focus={id} onOpen={go} />}</div>
            {note && note.sections.some((s) => s.h) && (
              <div className="rsec">
                <div className="lab2">on this page</div>
                {note.sections.filter((s) => s.h).map((s, k) => {
                  const on = active.path === loc.path ? active.id === slug(s.h!) : k === 0
                  return <a key={s.h} className={'rl' + (on ? ' on' : '')} href={'#' + slug(s.h!)}><i>▸</i>{s.h}</a>
                })}
              </div>
            )}
            <div className="rsec"><div className="lab2">linked from here</div>{linkList(id ? outs(id) : [], '→', 'no outgoing links')}</div>
          </div>
        </aside>

        <footer className="status" aria-label="Status">
          <span className="r">
            <span ref={wordsRef} />{note && <span>{back.length} {back.length === 1 ? "backlink" : "backlinks"}</span>}
            <span>updated <b>{updated}</b></span>
            <button onClick={() => setOverlay('help')}>? shortcuts</button>
          </span>
        </footer>

        <nav className="tabs" aria-label="Quick navigation">
          <button onClick={() => setDrawer('side')}>{ICON.menu}Notes</button>
          <button onClick={() => setOverlay('pal')}>{svg(<><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></>, 20)}Search</button>
          <button onClick={() => setDrawer('rail')}>{ICON.graph}Graph</button>
          <a href="/connect" className={id === 'connect' ? 'on' : ''}>{ICON.mail}Contact</a>
        </nav>
      </div>

      <div className={'scrim' + (drawer ? ' on' : '')} onClick={() => setDrawer(null)} />

      <Modal open={overlay === 'pal'} close={close} label="Search">
        <Palette actions={actions} recent={recentNotes()} current={id} go={go} close={close} />
      </Modal>
      <Modal open={overlay === 'graph'} close={close} label="Graph view" className="gmodal">
        <div className="ghd"><span className="lab2">graph · hover to trace, drag to move, click to open</span><button className="ib" onClick={close} aria-label="Close graph">{ICON.x}</button></div>
        <div className="gbox"><Graph focus={id} all onOpen={(h) => { close(); go(h) }} /></div>
      </Modal>
      <Modal open={overlay === 'help'} close={close} label="Keyboard shortcuts" className="narrow">
        <div className="ghd"><span className="lab2">keyboard</span><button className="ib" onClick={close} aria-label="Close shortcuts">{ICON.x}</button></div>
        <div className="keys">{KEYS.map(([k, d]) => <div key={k}><span>{d}</span><kbd>{k}</kbd></div>)}</div>
      </Modal>
      <Modal open={overlay === 'photo'} close={close} label={`Photo of ${site.name}`} className="photo">
        <div className="ghd"><span className="lab2">{site.name.toLowerCase()}</span><button className="ib" onClick={close} aria-label="Close photo">{ICON.x}</button></div>
        <img src="/avatar.webp" alt={`${site.name}, smiling, taking a mirror selfie`} width="720" height="720" />
        <p className="cap">{[site.role, ...site.base.split(' · '), site.status].map((t) => <span key={t} className={t === site.status ? 'on' : undefined}>{t}</span>)}</p>
      </Modal>

      {preview && NOTE[preview.id] && (
        <div className="prev" style={{ left: preview.x, ...(preview.up ? { bottom: preview.y } : { top: preview.y }) }}>
          <b>{NOTE[preview.id].title}</b>
          <p>{NOTE[preview.id].excerpt}</p>
        </div>
      )}
      <div className="toasts" role="status">{toast.m && <div key={toast.k} className="toast">{toast.m}</div>}</div>
      <Analytics />
      <SpeedInsights />
    </>
  )
}
