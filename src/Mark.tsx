import { useEffect, useRef } from 'react'

/**
 * The site mark: at rest it's the ∞ from the favicon. When it moves (on load, on hover) it turns
 * once around its vertical axis and the line opens into a band with a half twist, so for a moment
 * it shows what it really is, a Möbius strip, then settles back to ∞.
 */
const N = 96, SIZE = 28, TURN = 1500
const A = '#5b21b6', B = '#a78bfa' // the favicon's gradient ends

const mix = (t: number, k = 1) => {
  const c = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16)
  return `rgb(${[0, 1, 2].map((i) => Math.round((c(A, i) + (c(B, i) - c(A, i)) * t) * k)).join(',')})`
}

function draw(ctx: CanvasRenderingContext2D, turn: number) {
  const th = turn * 2 * Math.PI, w = 0.32 * Math.sin(turn * Math.PI) // band width swells mid-turn
  const cy = Math.cos(th), sy = Math.sin(th), tilt = 0.35 * Math.sin(turn * Math.PI)
  const P = (t: number, s: number) => {
    // lemniscate centre line, lifted apart where it crosses; the band's cross-section turns half a revolution per loop
    const d = 1 + Math.sin(t) ** 2
    const x = Math.cos(t) / d, y = (Math.sin(t) * Math.cos(t)) / d, z = 0.18 * Math.sin(t)
    const dx = -Math.sin(t), dy = Math.cos(2 * t) // ≈ tangent direction
    const l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l
    const c = Math.cos(t / 2), sn = Math.sin(t / 2)
    let X = x + s * w * c * nx, Y = y + s * w * c * ny, Z = z + s * w * sn
    ;[X, Z] = [X * cy + Z * sy, -X * sy + Z * cy]
    ;[Y, Z] = [Y * Math.cos(tilt) - Z * Math.sin(tilt), Y * Math.sin(tilt) + Z * Math.cos(tilt)]
    return [X, Y, Z]
  }
  const quads = []
  for (let i = 0; i < N; i++) {
    const t0 = (i / N) * 2 * Math.PI, t1 = ((i + 1) / N) * 2 * Math.PI
    const q = [P(t0, -1), P(t1, -1), P(t1, 1), P(t0, 1)]
    const z = q.reduce((s, p) => s + p[2], 0) / 4
    const a = q[1].map((v, k) => v - q[0][k]), b = q[3].map((v, k) => v - q[0][k])
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
    const face = w > 0.01 ? Math.abs(n[2]) / (Math.hypot(...n) || 1) : 1 // 1 when the band faces us, 0 edge-on
    quads.push({ q, z, c: mix((q[0][0] + 1) / 2, 0.55 + 0.45 * face) })
  }
  quads.sort((p, q) => p.z - q.z)
  const S = (SIZE * 0.44) / (1 + w) // shrink a touch while the band is wide so it never clips
  ctx.clearRect(0, 0, SIZE, SIZE)
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.lineWidth = 2.1 // the favicon's stroke weight at this size
  for (const { q, c } of quads) {
    ctx.beginPath()
    q.forEach(([x, y], k) => (k ? ctx.lineTo : ctx.moveTo).call(ctx, SIZE / 2 + x * S, SIZE / 2 - y * S))
    ctx.closePath()
    ctx.fillStyle = ctx.strokeStyle = c
    ctx.fill()
    ctx.stroke()
  }
}

export default function Mark() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current!, ctx = cv.getContext('2d')!
    const dpr = devicePixelRatio || 1
    cv.width = cv.height = SIZE * dpr
    ctx.scale(dpr, dpr)
    draw(ctx, 0)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0, start = 0
    const frame = (now: number) => {
      const p = Math.min(1, (now - start) / TURN)
      draw(ctx, p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2) // ease in-out
      raf = p < 1 ? requestAnimationFrame(frame) : 0
    }
    const spin = () => { if (!raf) { start = performance.now(); raf = requestAnimationFrame(frame) } }
    const host = cv.closest('a') ?? cv
    const t = setTimeout(spin, 600)
    host.addEventListener('pointerenter', spin)
    return () => { clearTimeout(t); cancelAnimationFrame(raf); host.removeEventListener('pointerenter', spin) }
  }, [])
  return <canvas ref={ref} className="mark" width={SIZE} height={SIZE} style={{ width: SIZE, height: SIZE }} aria-hidden="true" />
}
