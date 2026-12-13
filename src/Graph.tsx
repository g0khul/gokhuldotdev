import { useEffect, useRef } from 'react'
import { NOTES, hash, rng, slug } from './notes'

/* The graph: notes, the things they're about (jobs, builds, projects) and the tech those share. */
type Kind = 0 | 1 | 2 // note, thing, tech
interface GNode { id: string; label: string; kind: Kind; href?: string }

const NODES = new Map<string, GNode>()
const ADJ = new Map<string, Set<string>>()
const add = (id: string, label: string, kind: Kind, href?: string) => {
  if (!NODES.has(id)) { NODES.set(id, { id, label, kind, href }); ADJ.set(id, new Set()) }
}
const join = (a: string, b: string) => { ADJ.get(a)?.add(b); ADJ.get(b)?.add(a) }
NOTES.forEach((n) => add(n.id, n.title, 0, n.path))
for (const n of NOTES) {
  n.links.forEach((l) => NODES.has(l) && join(n.id, l))
  for (const t of n.things ?? []) {
    const id = 't:' + slug(t.name)
    add(id, t.name, 1, n.path + '#' + slug(t.name))
    join(n.id, id)
    for (const x of t.tech) { add('x:' + slug(x), x, 2); join(id, 'x:' + slug(x)) }
  }
}

/** the focus note and what it touches directly; tech joins in the full view */
const local = (focus: string) => new Set([focus, ...(ADJ.get(focus) ?? [])])

/* positions survive re-focus, so the graph glides instead of jumping (one store per view) */
type P = { x: number; y: number; vx: number; vy: number }
const POS = [new Map<string, P>(), new Map<string, P>()]
const VARS = ['--fg', '--muted', '--dim', '--line2', '--acc', '--acc-ink', '--canvas', '--panel'] as const

export function Graph({ focus, all, onOpen }: { focus: string; all?: boolean; onOpen: (href: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const open = useRef(onOpen)
  useEffect(() => { open.current = onOpen })

  useEffect(() => {
    const cv = ref.current!, ctx = cv.getContext('2d')!
    const ids = all ? [...NODES.keys()] : [...local(focus)]
    // seeded per page: every note gets its own organic layout, the same one each visit
    const R = rng(hash(focus + (all ? '*' : ''))), pos = POS[all ? 1 : 0]
    const nodes = ids.map((id) => {
      if (!pos.has(id)) { const a = R() * 6.283, r = 30 + R() * 90; pos.set(id, { x: Math.cos(a) * r, y: Math.sin(a) * r, vx: 0, vy: 0 }) }
      return Object.assign(pos.get(id)!, { n: NODES.get(id)! })
    })
    const idx = new Map(ids.map((id, i) => [id, i]))
    const edges: [number, number][] = []
    ids.forEach((a, i) => ADJ.get(a)!.forEach((b) => { const j = idx.get(b); if (j !== undefined && j > i) edges.push([i, j]) }))

    // colours come from CSS variables (light-dark() included), resolved through a probe element
    const probe = document.createElement('i'), col = {} as Record<(typeof VARS)[number], string>
    probe.hidden = true
    cv.after(probe)
    // the site's own fonts (self-hosted, so their names come from the CSS too)
    const font = { sans: '', mono: '' }
    const recolor = () => {
      for (const v of VARS) { probe.style.color = `var(${v})`; col[v] = getComputedStyle(probe).color }
      const css = getComputedStyle(document.documentElement)
      font.sans = css.getPropertyValue('--sans').trim() || 'sans-serif'; font.mono = css.getPropertyValue('--mono').trim() || 'monospace'
      wake()
    }
    const mo = new MutationObserver(recolor)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    const mq = matchMedia('(prefers-color-scheme: dark)')
    mq.addEventListener('change', recolor)

    let W = 0, H = 0, s = 1, cx = 0, cy = 0, alpha = 1, raf = 0, hover = -1, drag = -1, moved = 0, down = { x: 0, y: 0 }
    const fi = idx.get(focus) ?? -1
    // rings: the focus in the middle, its links around it, their tech further out
    const depth = new Map([[focus, 0]]), queue = [focus]
    while (queue.length) { const a = queue.shift()!; ADJ.get(a)!.forEach((b) => { if (idx.has(b) && !depth.has(b)) { depth.set(b, depth.get(a)! + 1); queue.push(b) } }) }
    // anything 3+ steps away (or unreachable) shares the outer ring
    const ring = nodes.map((p) => { const d = Math.min(depth.get(p.n.id) ?? 3, 3); return d === 0 ? 0 : (all ? [0, 110, 200, 280][d] : 95) * (0.6 + R() * 0.75) })

    const step = () => {
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i]
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d2 = Math.max(dx * dx + dy * dy, 30), f = ((all ? 260 : 420) / d2) * alpha
          a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f
        }
        if (fi >= 0) { const d = Math.hypot(a.x, a.y) || 1, f = ((ring[i] - d) / d) * 0.03 * alpha; a.vx += a.x * f; a.vy += a.y * f }
        else { a.vx -= a.x * 0.008 * alpha; a.vy -= a.y * 0.008 * alpha }
      }
      for (const [i, j] of edges) {
        const a = nodes[i], b = nodes[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1
        const L = 30 + 26 * (2 - Math.max(a.n.kind, b.n.kind)), f = ((d - L) / d) * 0.06 * alpha
        a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f
      }
      nodes.forEach((p, i) => {
        if (i === drag) return (p.vx = p.vy = 0)
        if (i === fi) { p.x *= 0.85; p.y *= 0.85; p.vx = p.vy = 0; return }
        p.x += p.vx *= 0.6; p.y += p.vy *= 0.6
      })
      alpha = Math.max(alpha * 0.985, drag >= 0 ? 0.3 : 0)
    }

    // zoom to fit, so nothing sits off-canvas; returns how far it still has to move
    const fit = (ease: number) => {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
      for (const p of nodes) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y) }
      const ts = Math.min((W - 90) / (x1 - x0 || 1), (H - 60) / (y1 - y0 || 1), 1.6), tx = (x0 + x1) / 2, ty = (y0 + y1) / 2
      const left = Math.abs(ts - s) * 100 + Math.abs(tx - cx) + Math.abs(ty - cy)
      s += (ts - s) * ease; cx += (tx - cx) * ease; cy += (ty - cy) * ease
      return left
    }

    const near = new Set<number>()
    const draw = () => {
      if (W <= 0 || H <= 0) return
      const X = (p: { x: number }) => W / 2 + (p.x - cx) * s, Y = (p: { y: number }) => H / 2 + (p.y - cy) * s
      const lit = hover >= 0 ? hover : fi
      near.clear()
      if (lit >= 0) { near.add(lit); edges.forEach(([i, j]) => (i === lit ? near.add(j) : j === lit && near.add(i))) }
      const dim = (i: number) => hover >= 0 && !near.has(i)

      ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0)
      ctx.clearRect(0, 0, W, H)
      for (const [i, j] of edges) {
        const on = lit >= 0 && (i === lit || j === lit)
        ctx.globalAlpha = dim(i) || dim(j) ? 0.15 : on ? 0.9 : 0.5
        ctx.strokeStyle = on ? col['--acc-ink'] : col['--line2']
        ctx.lineWidth = on ? 1.4 : 1
        ctx.beginPath(); ctx.moveTo(X(nodes[i]), Y(nodes[i])); ctx.lineTo(X(nodes[j]), Y(nodes[j])); ctx.stroke()
      }
      ctx.textAlign = 'center'
      const labels: { i: number; x: number; y: number; r: number; rank: number }[] = []
      nodes.forEach((p, i) => {
        const k = p.n.kind, r = i === fi ? 8 : [5.5, 4, 2.8][k], x = X(p), y = Y(p)
        ctx.globalAlpha = dim(i) ? 0.2 : 1
        if (i === fi || i === hover) { ctx.fillStyle = col['--acc']; ctx.globalAlpha *= 0.2; ctx.beginPath(); ctx.arc(x, y, r + 6, 0, 7); ctx.fill(); ctx.globalAlpha = 1 }
        ctx.fillStyle = i === fi || i === hover ? col['--acc'] : k === 0 ? col['--muted'] : k === 1 ? col['--dim'] : col['--line2']
        ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill()
        if (k === 0 || all || (hover >= 0 && near.has(i))) labels.push({ i, x, y, r, rank: i === hover ? 0 : i === fi ? 1 : near.has(i) ? 2 : 3 + k })
      })
      // labels last, most important first: each takes the spot under its node, else above, else (if minor) stays hidden
      const taken: number[][] = []
      const clear = (b: number[]) => taken.every((t) => b[2] < t[0] || b[0] > t[2] || b[3] < t[1] || b[1] > t[3])
      labels.sort((a, b) => a.rank - b.rank)
      ctx.lineJoin = 'round'
      for (const { i, x, y, r, rank } of labels) {
        const k = nodes[i].n.kind, size = k === 2 ? 10 : k ? 11 : 12
        ctx.font = k === 2 ? `${size}px ${font.mono}` : `${k ? 500 : 600} ${size}px ${font.sans}`
        const w = ctx.measureText(nodes[i].n.label).width / 2 + 2
        const spots = [y + r + 12, y - r - 5].map((ty) => [x - w, ty - size + 1, x + w, ty + 3, ty])
        const spot = spots.find(clear) ?? (rank <= 3 ? spots[0] : null)
        if (!spot) continue
        taken.push(spot)
        ctx.globalAlpha = dim(i) ? 0.25 : k === 2 && !near.has(i) ? 0.75 : 1
        ctx.strokeStyle = col['--canvas']; ctx.lineWidth = 3.5 // a halo, so edges never run through the words
        ctx.strokeText(nodes[i].n.label, x, spot[4])
        ctx.fillStyle = i === fi ? col['--acc-ink'] : k === 0 || near.has(i) ? col['--fg'] : col['--muted']
        ctx.fillText(nodes[i].n.label, x, spot[4])
      }
      ctx.globalAlpha = 1
    }

    const loop = () => {
      step()
      const moving = W > 0 && fit(drag >= 0 ? 0 : 0.2) > 0.5
      draw()
      raf = alpha > 0.004 || drag >= 0 || moving ? requestAnimationFrame(loop) : 0
    }
    function wake(a = alpha) { alpha = Math.max(alpha, a); if (!raf) raf = requestAnimationFrame(loop) }

    const resize = () => {
      W = cv.clientWidth; H = cv.clientHeight
      cv.width = W * devicePixelRatio; cv.height = H * devicePixelRatio
      if (W > 0) { fit(1); draw() }
      wake()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(cv)

    const at = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top
      let best = -1, bd = 16
      nodes.forEach((p, i) => { const d = Math.hypot(W / 2 + (p.x - cx) * s - mx, H / 2 + (p.y - cy) * s - my); if (d < bd) { bd = d; best = i } })
      return { i: best, wx: (mx - W / 2) / s + cx, wy: (my - H / 2) / s + cy }
    }
    const onMove = (e: PointerEvent) => {
      const h = at(e)
      if (drag >= 0) { moved += Math.abs(e.movementX) + Math.abs(e.movementY); nodes[drag].x = h.wx; nodes[drag].y = h.wy; return wake(0.3) }
      if (h.i !== hover) { hover = h.i; cv.style.cursor = h.i >= 0 && nodes[h.i].n.href ? 'pointer' : 'default'; draw() }
    }
    const onDown = (e: PointerEvent) => { const h = at(e); if (h.i < 0) return; drag = h.i; moved = 0; down = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId) }
    const onUp = (e: PointerEvent) => {
      if (drag < 0) return
      const n = nodes[drag].n
      drag = -1
      if (moved < 6 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6 && n.href) open.current(n.href)
    }
    const onLeave = () => { if (hover >= 0) { hover = -1; draw() } }
    cv.addEventListener('pointermove', onMove)
    cv.addEventListener('pointerdown', onDown)
    cv.addEventListener('pointerup', onUp)
    cv.addEventListener('pointerleave', onLeave)
    recolor()

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); mo.disconnect(); mq.removeEventListener('change', recolor); probe.remove()
      cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerdown', onDown)
      cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointerleave', onLeave)
    }
  }, [focus, all])

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={all ? 'Graph of every note, the work in it and the tech it uses' : 'Graph of this note and what it links to'}
    />
  )
}
