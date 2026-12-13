import { useMemo, useState, type ReactNode } from 'react'
import { NOTE, NOTES, slug } from './notes'

export interface Item { group: string; glyph: string; label: string; sub?: string; key?: string; run: () => void }

/** subsequence match; returns the label with matched letters marked, or null */
function fuzzy(text: string, q: string): ReactNode | null {
  if (!q) return text
  const hits = new Set<number>(), lo = text.toLowerCase(), ql = q.toLowerCase()
  for (let i = 0, k = 0; i < text.length && k < ql.length; i++) if (lo[i] === ql[k]) { hits.add(i); k++ }
  if (hits.size < ql.length) return null
  return [...text].map((c, i) => (hits.has(i) ? <span key={i} className="fz">{c}</span> : c))
}

export function Palette({ actions, recent, current, go, close }: {
  actions: Item[]; recent: string[]; current: string; go: (href: string) => void; close: () => void
}) {
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)

  const all = useMemo(() => {
    const notes = NOTES.map((n, i): Item => ({ group: 'notes', glyph: n.icon, label: n.title, sub: n.excerpt, key: String(i + 1), run: () => go(n.path) }))
    const sections = NOTES.flatMap((n) => n.sections.filter((s) => s.h).map((s): Item => ({ group: 'sections', glyph: '#', label: s.h!, sub: ['in ' + n.title, s.about].filter(Boolean).join(' · '), run: () => go(n.path + '#' + slug(s.h!)) })))
    const things = NOTES.flatMap((n) => (n.things ?? []).map((t): Item => ({ group: 'work', glyph: '◇', label: t.name, sub: [n.title, ...t.tech].join(' · '), run: () => go(n.path + '#' + slug(t.name)) })))
    return { notes, rest: [...sections, ...things, ...actions] }
  }, [actions, go])

  const list = useMemo(() => {
    const query = q.trim()
    if (!query) {
      const rec = recent.filter((id) => NOTE[id] && id !== current).slice(0, 3)
        .map((id): Item => ({ group: 'recent', glyph: '↺', label: NOTE[id].title, sub: NOTE[id].excerpt, run: () => go(NOTE[id].path) }))
      return [...rec, ...all.notes, ...actions].map((it) => ({ it, html: it.label as ReactNode }))
    }
    // match the label first, then the subtitle (so "kafka" finds Synkcode)
    return [...all.notes, ...all.rest].flatMap((it) => {
      const html = fuzzy(it.label, query) ?? (it.sub?.toLowerCase().includes(query.toLowerCase()) ? it.label : null)
      return html === null ? [] : [{ it, html }]
    })
  }, [q, all, actions, recent, current, go])

  const cur = Math.min(sel, Math.max(0, list.length - 1))
  const run = (i: number) => { const x = list[i]; if (!x) return; close(); x.it.run() }

  return (
    <>
      <div className="pin">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
        <input
          autoFocus
          value={q}
          placeholder="Search notes, work, tech and actions"
          aria-label="Search"
          role="combobox"
          aria-expanded="true"
          aria-controls="res"
          aria-activedescendant={list.length ? 'o' + cur : undefined}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => { setQ(e.target.value); setSel(0) }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              const n = (cur + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % Math.max(list.length, 1)
              setSel(n)
              document.getElementById('o' + n)?.scrollIntoView({ block: 'nearest' })
            } else if (e.key === 'Enter') { e.preventDefault(); run(cur) }
          }}
        />
        <button className="ib" onClick={close} aria-label="Close search">✕</button>
      </div>
      <div className="res" id="res" role="listbox" aria-label="Results">
        {list.length ? list.map(({ it, html }, i) => (
          <div key={i}>
            {it.group !== list[i - 1]?.it.group && <div className="rg">{it.group}</div>}
            <button id={'o' + i} role="option" aria-selected={i === cur} className={'ri' + (i === cur ? ' cur' : '')} onClick={() => run(i)} onMouseMove={() => i !== cur && setSel(i)}>
              <span className="g">{it.glyph}</span>
              <span className="x">{html}{it.sub && <small>{it.sub}</small>}</span>
              {it.key && <span className="k">{it.key}</span>}
            </button>
          </div>
        )) : <div className="none">No matches. Try “proj”, “kafka” or “email”.</div>}
      </div>
      <div className="pfoot"><span>↑↓ move</span><span>↵ open</span><span>esc close</span></div>
    </>
  )
}
