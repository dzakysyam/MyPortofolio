import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight } from '../lib/icons'
import type { Lang, Translate } from '../api/types'
import {
  analyzeJobFit,
  formatAiError,
  safeUrl,
  type JobFitResult,
} from './client'
import './morph-orb.css'

type Phase =
  | 'idle'
  | 'launch'
  | 'assemble'
  | 'think'
  | 'resolve'
  | 'condense'
  | 'unfold'
  | 'answered'
  | 'error'
  | 'reset'

/* ─────────────────────────── geometry ─────────────────────────── */
const PILL_H = 112
const BALL_SMALL = 60
const ORB_D = 132
const ORB_R = 66
const CANVAS = 220
const FLY_D = 138

/* ───────────────────────── math + easing ───────────────────────── */
type Ease = (t: number) => number
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const fmt = (v: number) => String(Math.round(v * 1e4) / 1e4)
const TAU = Math.PI * 2

function mulberry32(a: number) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function cubicBezier(x1: number, y1: number, x2: number, y2: number): Ease {
  const cx = 3 * x1,
    bx = 3 * (x2 - x1) - cx,
    ax = 1 - cx - bx
  const cy = 3 * y1,
    by = 3 * (y2 - y1) - cy,
    ay = 1 - cy - by
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t
  const sy = (t: number) => ((ay * t + by) * t + cy) * t
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx
  const solve = (x: number) => {
    let t = x
    for (let i = 0; i < 8; i++) {
      const e = sx(t) - x
      if (Math.abs(e) < 1e-6) return t
      const d = dx(t)
      if (Math.abs(d) < 1e-6) break
      t -= e / d
    }
    let lo = 0,
      hi = 1
    t = x
    for (let i = 0; i < 40; i++) {
      const e = sx(t)
      if (Math.abs(e - x) < 1e-6) break
      if (x > e) lo = t
      else hi = t
      t = (hi - lo) / 2 + lo
    }
    return t
  }
  return (x) => (x <= 0 ? 0 : x >= 1 ? 1 : sy(solve(x)))
}

const E = {
  out: cubicBezier(0.22, 1, 0.36, 1),
  io: cubicBezier(0.65, 0, 0.35, 1),
  in: cubicBezier(0.4, 0, 1, 1),
  fly: cubicBezier(0.5, 0, 0.1, 1),
  grow: cubicBezier(0.3, 0, 0.2, 1),
  vortex: cubicBezier(0.6, 0, 0.2, 1),
  spring: cubicBezier(0.34, 1.4, 0.64, 1),
  card: cubicBezier(0.65, 0, 0.2, 1),
}

const bez = (t: number, p0: number, c: number, p2: number) =>
  (1 - t) * (1 - t) * p0 + 2 * (1 - t) * t * c + t * t * p2

/* ───────────────────────── timeline tracks ───────────────────────── */
interface Track {
  ch: string
  from: number
  to: number
  t0: number
  t1: number
  ease?: Ease
}
const T = (
  ch: string,
  from: number,
  to: number,
  t0: number,
  t1: number,
  ease: Ease = E.io,
): Track => ({ ch, from, to, t0, t1, ease })

interface Geo {
  pw: number
  cw: number
  H: number
  dir: number
}

const launchTracks = (g: Geo): Track[] => [
  T('w', g.pw, g.pw - 12, 0, 90, E.out),
  T('oInput', 1, 0, 0, 140, E.in),
  T('inScale', 1, 0.6, 0, 140, E.in),
  T('oGlow', 1, 0, 0, 260, E.out),
  T('oAur', 1, 0, 0, 260, E.out),
  T('w', g.pw - 12, BALL_SMALL, 90, 480, E.io),
  T('h', PILL_H, BALL_SMALL, 90, 480, E.io),
  T('r', 22, BALL_SMALL / 2, 90, 480, E.io),
  T('oPill', 1, 0, 260, 480, E.out),
  T('oBall', 0, 1, 260, 480, E.out),
  T('u', 0, 1, 480, 1200, E.fly),
  T('w', BALL_SMALL, FLY_D, 480, 1020, E.grow),
  T('h', BALL_SMALL, FLY_D, 480, 1020, E.grow),
  T('w', FLY_D, ORB_D, 1020, 1200, E.out),
  T('h', FLY_D, ORB_D, 1020, 1200, E.out),
  T('cHalo', 0, 0.6, 480, 1200, E.out),
  T('trail', 0, 1, 520, 620, E.out),
  T('trail', 1, 0, 1020, 1200, E.in),
]

const ASSEMBLE: Track[] = [
  T('oRing', 1, 0, 0, 260, E.out),
  T('oBall', 1, 0, 0, 220, E.out),
  T('orb.k', 0, 1, 0, 680, E.out),
  T('orb.alpha', 0, 1, 0, 680, E.out),
  T('orb.spin', 0, 0.9, 0, 680, E.out),
  T('orb.pop', 1, 1.05, 0, 360, E.out),
  T('orb.pop', 1.05, 1, 360, 680, E.io),
  T('sOp', 0, 1, 240, 520, E.out),
  T('sTy', 6, 0, 240, 520, E.out),
]

const RESOLVE: Track[] = [
  T('orb.sweep', 0, 1, 0, 580, E.io),
  T('orb.spin', 0.9, 0.3, 0, 580, E.out),
  T('orb.gain', 1, 0, 0, 580, E.out),
  T('orb.floor', 0, 0.95, 320, 720, E.out),
  T('orb.rad', 0, 0.15, 320, 720, E.out),
  T('orb.pop', 1, 1.04, 480, 640, E.out),
  T('orb.pop', 1.04, 1, 640, 720, E.out),
]

const CONDENSE: Track[] = [
  T('orb.pop', 1, 1.06, 0, 100, E.out),
  T('sOp', 1, 0, 0, 140, E.in),
  T('sTy', 0, -6, 0, 140, E.in),
  T('orb.k', 1, 0, 100, 520, E.vortex),
  T('orb.vortex', 0, 1.6, 100, 520, E.vortex),
  T('oGreen', 0, 1, 220, 560, E.spring),
  T('gs', 0.55, 1, 220, 560, E.spring),
  T('pulse', 0, 1, 260, 620, E.out),
  T('oHalo', 0, 0.35, 300, 560, E.out),
  T('orb.alpha', 1, 0, 400, 640, E.out),
]

const unfoldTracks = (g: Geo): Track[] => [
  T('w', ORB_D, 120, 0, 70, E.in),
  T('h', ORB_D, 120, 0, 70, E.in),
  T('w', 120, g.cw, 70, 520, E.card),
  T('h', 120, 320, 70, 520, E.out),
  T('r', ORB_D / 2, 16, 70, 520, E.io),
  T('oGreen', 1, 0, 150, 420, E.out),
  T('oCard', 0, 0, 150, 420, E.out),
  T('oHalo', 0.35, 0, 220, 520, E.out),
  T('cHalo', 0.6, 0.16, 220, 520, E.out),
]

const R_OUT: Track[] = [
  T('oInput', 1, 0, 0, 120, E.out),
  T('oPill', 1, 0, 0, 160, E.out),
  T('oGlow', 1, 0, 0, 160, E.out),
  T('oAur', 1, 0, 0, 160, E.out),
  T('oRing', 1, 0, 0, 160, E.out),
]
const R_IN: Track[] = [
  T('orb.alpha', 0, 1, 0, 180, E.out),
  T('sOp', 0, 1, 0, 180, E.out),
  T('cHalo', 0, 0.5, 0, 180, E.out),
]

const INIT: Record<string, number> = {
  h: PILL_H,
  r: 22,
  oGlow: 1,
  oHalo: 0,
  oPill: 1,
  oBall: 0,
  oGreen: 0,
  oCard: 0,
  oRing: 1,
  oInput: 1,
  inScale: 1,
  oAur: 1,
  gs: 0.55,
  cs: 1,
  u: 0,
  yOff: 0,
  trail: 0,
  pulse: -1,
  sOp: 0,
  sTy: 6,
  cHalo: 0,
  'orb.k': 0,
  'orb.alpha': 0,
  'orb.spin': 0,
  'orb.pop': 1,
  'orb.sweep': 0,
  'orb.vortex': 0,
  'orb.gain': 1,
  'orb.floor': 0,
  'orb.rad': 0,
}

/* ───────────────────────────── dotted orb ───────────────────────────── */
const RINGS = 16
const DOT_LIST = (() => {
  const rand = mulberry32(7)
  const out: { x: number; y: number; z: number; u: number; seed: number }[] = []
  for (let k = 0; k < RINGS; k++) {
    const y = 1 - ((k + 0.5) / RINGS) * 2
    const r = Math.sqrt(1 - y * y)
    const m = Math.max(4, Math.round(30 * r))
    for (let j = 0; j < m; j++) {
      const a = (j / m) * TAU + k * 0.35
      out.push({
        x: Math.cos(a) * r,
        y,
        z: Math.sin(a) * r,
        u: (1 - y) / 2,
        seed: rand() * 6.283,
      })
    }
  }
  return out
})()
const N = DOT_LIST.length
const DX = Float32Array.from(DOT_LIST, (d) => d.x)
const DY = Float32Array.from(DOT_LIST, (d) => d.y)
const DZ = Float32Array.from(DOT_LIST, (d) => d.z)
const DU = Float32Array.from(DOT_LIST, (d) => d.u)
const DS = Float32Array.from(DOT_LIST, (d) => d.seed)

const G_STEPS = 24,
  A_STEPS = 48
const COLORS: string[] = (() => {
  const out: string[] = []
  for (let gi = 0; gi <= G_STEPS; gi++) {
    const g = gi / G_STEPS
    const r = Math.round(lerp(235, 52, g)),
      gg = Math.round(lerp(235, 211, g)),
      b = Math.round(lerp(235, 153, g))
    for (let ai = 0; ai <= A_STEPS; ai++)
      out.push(`rgba(${r},${gg},${b},${(ai / A_STEPS).toFixed(3)})`)
  }
  return out
})()

interface OrbParams {
  k: number
  alpha: number
  spin: number
  rot: number
  sweep: number
  pop: number
  vortex: number
  gain: number
  floor: number
  rad: number
  prog: number
}
const ORB_KEYS = [
  'k',
  'alpha',
  'spin',
  'sweep',
  'pop',
  'vortex',
  'gain',
  'floor',
  'rad',
] as const

function createOrb(canvas: HTMLCanvasElement, isReduced: () => boolean) {
  const P: OrbParams = {
    k: 0,
    alpha: 0,
    spin: 0,
    rot: 0,
    sweep: 0,
    pop: 1,
    vortex: 0,
    gain: 1,
    floor: 0,
    rad: 0,
    prog: 0,
  }
  const ctx = canvas.getContext('2d')
  const lit = new Float32Array(N)
  const SX = new Float32Array(N),
    SY = new Float32Array(N),
    SR = new Float32Array(N),
    SD = new Float32Array(N)
  const SC = new Int16Array(N)
  const pw = [1, 0, 0, 0]
  let time = 0,
    raf = 0,
    last = 0,
    dead = false

  const reset = () => {
    P.k = 0
    P.alpha = 0
    P.spin = 0
    P.rot = 0
    P.sweep = 0
    P.pop = 1
    P.vortex = 0
    P.gain = 1
    P.floor = 0
    P.rad = 0
    P.prog = 0
    lit.fill(0)
    pw[0] = 1
    pw[1] = 0
    pw[2] = 0
    pw[3] = 0
    time = isReduced() ? 1.2 : 0
  }
  reset()

  if (!ctx) return { P, ensure() {}, reset, destroy() {} }

  const dpr = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = Math.round(CANVAS * dpr)
  canvas.height = Math.round(CANVAS * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  const S = 0.6,
    CP = Math.cos(0.35),
    SP = Math.sin(0.35),
    C0 = CANVAS / 2

  const draw = (dt: number) => {
    ctx.clearRect(0, 0, CANVAS, CANVAS)
    time += dt
    P.rot += P.spin * dt
    const yaw = P.rot + P.vortex,
      cyw = Math.cos(yaw),
      syw = Math.sin(yaw)
    const stepW = dt / 0.35
    for (let q = 0; q < 4; q++) {
      const d = (q === P.prog ? 1 : 0) - pw[q]
      pw[q] += Math.abs(d) <= stepW ? d : d > 0 ? stepW : -stepW
    }
    const decay = Math.exp(-dt / 0.5)
    const h0 = (time * 300) % N,
      h3 = (time * 480) % N
    const a1 = time * 0.8,
      b1 = Math.sin(time * 0.5) * 0.9
    const f1x = Math.cos(b1) * Math.cos(a1),
      f1y = Math.sin(b1),
      f1z = Math.cos(b1) * Math.sin(a1)
    const a2 = time * 0.55 + 2.1,
      b2 = Math.cos(time * 0.42) * 0.9
    const f2x = Math.cos(b2) * Math.cos(a2),
      f2y = Math.sin(b2),
      f2z = Math.cos(b2) * Math.sin(a2)
    const lat = Math.sin(time * 2.2)
    const swirlK = P.vortex * 1.5

    for (let n = 0; n < N; n++) {
      const dx = DX[n],
        dy = DY[n],
        dz = DZ[n],
        u = DU[n]
      let pulse = 0
      if (pw[0] > 0.001) {
        let dd = Math.abs(n - h0)
        if (dd > N - dd) dd = N - dd
        const v = Math.max(0, 1 - dd / 16)
        pulse = Math.max(pulse, v * v * pw[0])
      }
      if (pw[1] > 0.001) {
        const v1 = Math.max(0, (dx * f1x + dy * f1y + dz * f1z - 0.72) / 0.28)
        const v2 = Math.max(0, (dx * f2x + dy * f2y + dz * f2z - 0.72) / 0.28)
        const v = Math.max(v1, v2)
        pulse = Math.max(pulse, v * v * pw[1])
      }
      if (pw[2] > 0.001) {
        const e = dy - lat
        const v = Math.max(0, 1 - (e * e) / 0.02)
        pulse = Math.max(pulse, v * v * pw[2])
      }
      if (pw[3] > 0.001) {
        let dd = Math.abs(n - h3)
        if (dd > N - dd) dd = N - dd
        const v = Math.max(0, 1 - dd / 22)
        pulse = Math.max(pulse, v * v * pw[3])
      }
      const l = Math.max(lit[n] * decay, pulse * P.gain)
      lit[n] = l

      const ki = clamp01(P.k * (1 + S) - S * u)
      if (ki <= 0.001) {
        SC[n] = -1
        continue
      }
      const eo = E.out(ki),
        kk = eo * P.pop
      const x1 = dx * cyw + dz * syw,
        z1 = -dx * syw + dz * cyw
      const y2 = dy * CP - z1 * SP,
        z2 = dy * SP + z1 * CP
      const f = 2.8 / (2.8 - z2),
        depth = (z2 + 1) / 2
      let ox = x1 * ORB_R * kk * f,
        oy = -y2 * ORB_R * kk * f
      if (swirlK > 0.001) {
        const sw = (1 - ki) * swirlK,
          cc = Math.cos(sw),
          ss = Math.sin(sw)
        const tx = ox * cc - oy * ss
        oy = ox * ss + oy * cc
        ox = tx
      }
      const g = clamp01((P.sweep * 1.4 - u) / 0.4)
      let a =
        0.1 +
        0.035 * Math.sin(DS[n] + time * 1.6) * (1 - g) +
        0.32 * depth * depth +
        0.75 * l * (1 - g) +
        g * (0.55 + 0.4 * depth) +
        2 * g * (1 - g)
      a = Math.max(a, P.floor * (0.7 + 0.3 * depth))
      if (a > 1) a = 1
      a *= eo * P.alpha

      SX[n] = C0 + ox
      SY[n] = C0 + oy
      SD[n] = depth
      SR[n] =
        (1.15 * (0.45 + 0.75 * depth) * f + 0.9 * l + g * 0.25) *
        (1 + P.rad) *
        (0.4 + 0.6 * eo)
      const ai = Math.round(a * A_STEPS),
        gi = Math.round(g * G_STEPS)
      SC[n] = ai <= 0 ? -1 : gi * (A_STEPS + 1) + ai
    }

    for (let pass = 0; pass < 2; pass++) {
      for (let n = 0; n < N; n++) {
        const c = SC[n]
        if (c < 0) continue
        if ((SD[n] >= 0.5) !== (pass === 1)) continue
        ctx.fillStyle = COLORS[c]
        ctx.beginPath()
        ctx.arc(SX[n], SY[n], SR[n], 0, TAU)
        ctx.fill()
      }
    }
  }

  const frame = (now: number) => {
    raf = 0
    if (dead) return
    const dt = isReduced() ? 0 : Math.max(0, Math.min(0.05, (now - last) / 1000))
    last = now
    draw(dt)
    if (P.alpha > 0.002 && !document.hidden) raf = requestAnimationFrame(frame)
    else if (P.alpha <= 0.002) ctx.clearRect(0, 0, CANVAS, CANVAS)
  }

  const ensure = () => {
    if (raf || dead || P.alpha <= 0.002) return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }

  const destroy = () => {
    dead = true
    if (raf) cancelAnimationFrame(raf)
    raf = 0
  }

  return { P, ensure, reset, destroy }
}

interface Sample {
  t: number
  x: number
  y: number
  d: number
}
function sampleAt(h: Sample[], t: number, out: Sample) {
  const n = h.length
  const copy = (s: Sample) => {
    out.x = s.x
    out.y = s.y
    out.d = s.d
  }
  if (n === 0) {
    out.x = 0
    out.y = 0
    out.d = 0
    return
  }
  if (t <= h[0].t) return copy(h[0])
  for (let i = n - 1; i > 0; i--) {
    const a = h[i - 1],
      b = h[i]
    if (t >= a.t) {
      if (t >= b.t) return copy(b)
      const k = (t - a.t) / (b.t - a.t || 1)
      out.x = lerp(a.x, b.x, k)
      out.y = lerp(a.y, b.y, k)
      out.d = lerp(a.d, b.d, k)
      return
    }
  }
  copy(h[n - 1])
}

const LABELS_ID = ['Mengekstrak', 'Mencocokkan', 'Menghitung', 'Menyusun']
const LABELS_EN = ['Extracting', 'Matching', 'Scoring', 'Composing']
const useIsoLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect

export default function JobMatchOrb({ lang, t }: { lang: Lang; t: Translate }) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [jd, setJd] = useState('')
  const [lbl, setLbl] = useState<{ cur: string; prev: string | null; n: number }>({
    cur: lang === 'en' ? LABELS_EN[0] : LABELS_ID[0],
    prev: null,
    n: 0,
  })
  const [result, setResult] = useState<JobFitResult | null>(null)
  const [errorMsg, setErrorMsg] = useState('')

  const rootRef = useRef<HTMLDivElement>(null)
  const moverRef = useRef<HTMLDivElement>(null)
  const actorRef = useRef<HTMLDivElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const fieldRef = useRef<HTMLTextAreaElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pulseRef = useRef<HTMLDivElement>(null)
  const statusRef = useRef<HTMLDivElement>(null)
  const liveRef = useRef<HTMLDivElement>(null)
  const ghostRefs = useRef<(HTMLSpanElement | null)[]>([])

  const phaseRef = useRef<Phase>('idle')
  const langRef = useRef<Lang>(lang)
  langRef.current = lang

  const rtRef = useRef<{
    start: (text: string) => void
    reset: () => void
    home: () => void
    destroy: () => void
  } | null>(null)
  const timers = useRef<{ shake?: number; flash?: number }>({})

  useIsoLayoutEffect(() => {
    const root = rootRef.current,
      mover = moverRef.current,
      actor = actorRef.current,
      canvas = canvasRef.current,
      pulse = pulseRef.current,
      status = statusRef.current,
      form = formRef.current
    const ghosts = ghostRefs.current.filter((g): g is HTMLSpanElement => !!g)
    if (!root || !mover || !actor || !canvas || !pulse || !status || !form)
      return

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    let reduced = mq.matches
    const onMq = (e: MediaQueryListEvent) => {
      reduced = e.matches
    }
    mq.addEventListener('change', onMq)

    const orb = createOrb(canvas, () => reduced)
    const vals: Record<string, number> = {}
    const dirty = new Set<string>()
    const CH: Record<string, (v: number) => void> = {}
    const hist: Sample[] = []
    const tmp: Sample = { t: 0, x: 0, y: 0, d: 0 }
    let curX = 0,
      curY = 0,
      curD = BALL_SMALL,
      trailVis = 0,
      ghostsShown = false
    let ac: AbortController | null = null

    const snapGeo = (): Geo => {
      const rw =
        root.clientWidth ||
        Math.min(560, Math.max(240, window.innerWidth - 64))
      const rh = root.clientHeight || 440
      return {
        pw: Math.min(540, Math.max(220, rw - 28)),
        cw: Math.min(560, Math.max(240, rw - 24)),
        H: Math.max(60, rh * 0.3),
        dir: -1,
      }
    }
    let geo = snapGeo()

    const renderTrail = () => {
      if (trailVis <= 0.001) {
        if (ghostsShown) {
          ghosts.forEach((g) => (g.style.opacity = '0'))
          ghostsShown = false
        }
        return
      }
      ghostsShown = true
      const now = performance.now()
      for (let i = 0; i < ghosts.length; i++) {
        sampleAt(hist, now - (i + 1) * 45, tmp)
        const k = (tmp.d * (1 - 0.08 * (i + 1))) / 100
        const g = ghosts[i]
        g.style.transform = `translate3d(${(tmp.x - curX).toFixed(2)}px,${(tmp.y - curY).toFixed(2)}px,0) translate(-50%,-50%) scale(${k.toFixed(3)})`
        g.style.opacity = (0.28 * Math.pow(1 - i / 6, 1.5) * trailVis).toFixed(
          3,
        )
      }
    }

    const applyPath = () => {
      const u = vals.u ?? 0
      const H = geo.H
      curX = bez(u, 0, geo.dir * 0.35 * H, 0)
      curY = bez(u, H, 0.6 * H, 0) + (vals.yOff ?? 0)
      mover.style.transform = `translate3d(${curX.toFixed(2)}px,${curY.toFixed(2)}px,0)`
      const now = performance.now()
      hist.push({ t: now, x: curX, y: curY, d: curD })
      while (hist.length > 2 && hist[0].t < now - 500) hist.shift()
      renderTrail()
    }

    ;[
      'oGlow',
      'oHalo',
      'oPill',
      'oBall',
      'oGreen',
      'oCard',
      'oRing',
      'oInput',
      'oAur',
      'gs',
      'cs',
    ].forEach((n) => {
      CH[n] = (v) => actor.style.setProperty('--' + n, fmt(v))
    })
    ;['w', 'h', 'r'].forEach((n) => {
      CH[n] = (v) => {
        actor.style.setProperty('--' + n, fmt(v) + 'px')
        if (n === 'w') curD = v
      }
    })
    CH.inScale = (v) => {
      actor.style.setProperty('--inScale', fmt(v))
      form.style.filter =
        v >= 0.999 ? 'none' : `blur(${fmt((1 - v) * 14)}px)`
    }
    CH.sOp = (v) => status.style.setProperty('--sOp', fmt(v))
    CH.sTy = (v) => status.style.setProperty('--sTy', fmt(v))
    CH.cHalo = (v) => root.style.setProperty('--oCenter', fmt(v))
    CH.u = () => applyPath()
    CH.yOff = () => applyPath()
    CH.trail = (v) => {
      trailVis = v
      renderTrail()
    }
    CH.pulse = (v) => {
      if (v < 0) {
        pulse.style.opacity = '0'
        return
      }
      pulse.style.opacity = fmt(0.5 * (1 - v))
      pulse.style.transform = `scale(${fmt(1 + v)})`
    }
    ORB_KEYS.forEach((name) => {
      CH['orb.' + name] = (v) => {
        orb.P[name] = v
        if (name === 'alpha') orb.ensure()
      }
    })

    const set = (ch: string, v: number) => {
      vals[ch] = v
      dirty.add(ch)
    }
    const flush = () => {
      dirty.forEach((ch) => CH[ch]?.(vals[ch]))
      dirty.clear()
    }
    const setNow = (ch: string, v: number) => {
      vals[ch] = v
      CH[ch]?.(v)
    }
    const resetChannels = () => {
      geo = snapGeo()
      setNow('w', geo.pw)
      for (const ch of Object.keys(INIT)) setNow(ch, INIT[ch])
    }

    const play = (tracks: Track[], sig: AbortSignal) =>
      new Promise<void>((res) => {
        if (sig.aborted) return res()
        const end = tracks.reduce((m, k) => Math.max(m, k.t1), 0)
        const done = new Set<Track>()
        let raf = 0,
          t0 = 0,
          last = performance.now()
        const onAbort = () => {
          cancelAnimationFrame(raf)
          res()
        }
        const finish = () => {
          sig.removeEventListener('abort', onAbort)
          res()
        }
        const step = (now: number) => {
          const dt = Math.max(0, Math.min(100, now - last))
          last = now
          t0 += dt
          for (const k of tracks) {
            if (done.has(k) || t0 < k.t0) continue
            const p = Math.min(1, (t0 - k.t0) / Math.max(1, k.t1 - k.t0))
            set(k.ch, k.from + (k.to - k.from) * (k.ease ?? E.io)(p))
            if (p === 1) done.add(k)
          }
          flush()
          if (t0 >= end) finish()
          else raf = requestAnimationFrame(step)
        }
        sig.addEventListener('abort', onAbort, { once: true })
        raf = requestAnimationFrame(step)
      })

    const setP = (p: Phase) => {
      phaseRef.current = p
      setPhase(p)
    }

    const swapLabel = (name: string) =>
      setLbl((l) => (l.cur === name ? l : { cur: name, prev: l.cur, n: l.n + 1 }))

    const resetAll = () => {
      ac?.abort()
      ac = null
      orb.reset()
      hist.length = 0
      setResult(null)
      setErrorMsg('')
      const labels = langRef.current === 'en' ? LABELS_EN : LABELS_ID
      setLbl((l) => ({ cur: labels[0], prev: null, n: l.n + 1 }))
      resetChannels()
      setNow('pulse', -1)
      form.removeAttribute('inert')
      setP('idle')
    }

    const start = async (text: string) => {
      ac?.abort()
      const ctl = new AbortController()
      ac = ctl
      const sig = ctl.signal
      const labels = langRef.current === 'en' ? LABELS_EN : LABELS_ID
      const doneLabel = langRef.current === 'en' ? 'Done' : 'Selesai'

      geo = snapGeo()
      geo.dir = -geo.dir
      orb.reset()
      hist.length = 0
      setResult(null)
      setErrorMsg('')
      setLbl((l) => ({ cur: labels[0], prev: null, n: l.n + 1 }))
      form.setAttribute('inert', '')

      // Fire real API request immediately in parallel with launch/assemble animation
      const apiPromise = analyzeJobFit({
        description: text,
        lang: langRef.current,
        signal: sig,
      })

      setP('launch')
      if (!reduced) {
        await play(launchTracks(geo), sig)
        if (sig.aborted) return
        setNow('r', ORB_D / 2)
        setP('assemble')
        await play(ASSEMBLE, sig)
      } else {
        await play(R_OUT, sig)
        if (sig.aborted) return
        setNow('u', 1)
        setNow('w', ORB_D)
        setNow('h', ORB_D)
        setNow('r', ORB_D / 2)
        setNow('sTy', 0)
        setNow('orb.k', 1)
        setP('assemble')
        await play(R_IN, sig)
      }
      if (sig.aborted) return

      setP('think')
      if (liveRef.current) liveRef.current.textContent = labels[0]
      let idx = 0
      const labelTimer = window.setInterval(() => {
        idx = (idx + 1) % labels.length
        orb.P.prog = idx % 4
        swapLabel(labels[idx])
      }, 1150)

      let data: JobFitResult
      try {
        data = await apiPromise
      } catch (err) {
        window.clearInterval(labelTimer)
        if (sig.aborted) return
        orb.reset()
        setNow('orb.alpha', 0)
        setNow('sOp', 0)
        setNow('cHalo', 0)
        setErrorMsg(formatAiError(err, langRef.current))
        setP('error')
        return
      }
      window.clearInterval(labelTimer)
      if (sig.aborted) return

      if (!reduced) {
        setP('resolve')
        swapLabel(doneLabel)
        await play(RESOLVE, sig)
        if (sig.aborted) return

        setP('condense')
        await play(CONDENSE, sig)
        if (sig.aborted) return

        setP('unfold')
        await play(unfoldTracks(geo), sig)
        if (sig.aborted) return
      } else {
        setNow('orb.alpha', 0)
        setNow('sOp', 0)
      }

      setResult(data)
      setP('answered')
      if (liveRef.current) liveRef.current.textContent = data.summary
    }

    resetChannels()

    const onResize = () => {
      if (phaseRef.current === 'idle') {
        geo = snapGeo()
        setNow('w', geo.pw)
        setNow('u', 0)
      }
    }
    window.addEventListener('resize', onResize)
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => onResize())
        : null
    ro?.observe(root)
    const rafId = window.requestAnimationFrame(onResize)

    rtRef.current = {
      start: (text) => void start(text),
      reset: resetAll,
      home: onResize,
      destroy: () => {
        ac?.abort()
        orb.destroy()
      },
    }

    return () => {
      window.cancelAnimationFrame(rafId)
      ro?.disconnect()
      window.removeEventListener('resize', onResize)
      mq.removeEventListener('change', onMq)
      window.clearTimeout(timers.current.shake)
      window.clearTimeout(timers.current.flash)
      ac?.abort()
      orb.destroy()
      rtRef.current = null
    }
  }, [])

  const shake = () => {
    const a = actorRef.current
    if (!a) return
    a.removeAttribute('data-shake')
    void a.offsetWidth
    a.setAttribute('data-shake', '')
    a.setAttribute('data-flash', '')
    window.clearTimeout(timers.current.shake)
    window.clearTimeout(timers.current.flash)
    timers.current.shake = window.setTimeout(
      () => a.removeAttribute('data-shake'),
      260,
    )
    timers.current.flash = window.setTimeout(
      () => a.removeAttribute('data-flash'),
      200,
    )
  }

  const onFormSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (phaseRef.current !== 'idle') return
    const clean = jd.trim()
    if (clean.length < 20) {
      shake()
      return
    }
    rtRef.current?.start(clean)
  }

  const doneLabel = lang === 'en' ? 'Done' : 'Selesai'
  const ready = jd.trim().length >= 20
  const isBusy =
    phase === 'launch' ||
    phase === 'assemble' ||
    phase === 'think' ||
    phase === 'resolve' ||
    phase === 'condense' ||
    phase === 'unfold'

  const labelInner = (name: string) =>
    name === doneLabel ? (
      <span className="mo-lab-done">{name}</span>
    ) : (
      <>
        <span className="mo-lab-t">{name}</span>
        <span className="mo-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </>
    )

  return (
    <div className="mo-root" data-phase={phase} ref={rootRef}>
      <div className="mo-bg" aria-hidden="true" />
      <div className="mo-halo" aria-hidden="true" />

      <div className="mo-hint">
        <strong>{t('Analisis Kecocokan Lowongan', 'Job-Fit Analyzer')}</strong>
        <small>
          {t(
            'Tempel deskripsi posisi minimal 20 karakter untuk mencocokkan bukti portofolio',
            'Paste a job description (min 20 chars) to score verified portfolio evidence',
          )}
        </small>
      </div>

      <div
        className="mo-mover"
        ref={moverRef}
        style={{
          display: phase === 'answered' || phase === 'error' ? 'none' : undefined,
        }}
      >
        {Array.from({ length: 6 }).map((_, i) => (
          <span
            key={i}
            className="mo-trail"
            aria-hidden="true"
            ref={(el) => {
              ghostRefs.current[i] = el
            }}
          />
        ))}

        <div className="mo-actor" ref={actorRef}>
          <div className="mo-underglow" aria-hidden="true" />
          <div className="mo-halo-green" aria-hidden="true" />
          <div className="mo-surface" aria-hidden="true">
            <div className="mo-aurora" />
          </div>
          <div className="mo-ball" aria-hidden="true" />
          <div className="mo-green" aria-hidden="true" />
          <div className="mo-card" aria-hidden="true" />
          <div className="mo-ring" aria-hidden="true" />

          <form
            className="mo-input"
            ref={formRef}
            onSubmit={onFormSubmit}
            autoComplete="off"
          >
            <svg
              className="mo-spark"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M10 3.5l1.7 4.8 4.8 1.7-4.8 1.7L10 16.5l-1.7-4.8L3.5 10l4.8-1.7L10 3.5z" />
              <path d="M18 14.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8z" />
            </svg>
            <textarea
              ref={fieldRef}
              className="mo-field"
              value={jd}
              maxLength={8000}
              placeholder={t(
                'Tempel deskripsi lowongan, kualifikasi, dan tech stack di sini...',
                'Paste role description, qualifications, and tech stack here...',
              )}
              aria-label={t('Deskripsi lowongan', 'Job description')}
              onChange={(e) => setJd(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  onFormSubmit(e)
                }
              }}
            />
            <button
              type="submit"
              className="mo-send"
              aria-label={t('Analisis', 'Analyze')}
              data-ready={ready ? '' : undefined}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 19V5" />
                <path d="M5.5 11.5L12 5l6.5 6.5" />
              </svg>
            </button>
          </form>

          <canvas className="mo-orb" ref={canvasRef} aria-hidden="true" />
          <div className="mo-pulse" ref={pulseRef} aria-hidden="true" />
        </div>
      </div>

      <div className="mo-status" ref={statusRef} aria-hidden="true">
        {lbl.prev !== null && (
          <span key={'p' + lbl.n} className="mo-lab mo-out">
            {labelInner(lbl.prev)}
          </span>
        )}
        <span key={'c' + lbl.n} className="mo-lab mo-in">
          {labelInner(lbl.cur)}
        </span>
      </div>

      {isBusy && (
        <button
          type="button"
          className="mo-cancel"
          onClick={() => rtRef.current?.reset()}
        >
          {t('Batalkan', 'Cancel')}
        </button>
      )}

      {phase === 'error' && (
        <div className="mo-err-inline">
          <p>{errorMsg}</p>
          <button
            type="button"
            className="pill outline"
            onClick={() => rtRef.current?.reset()}
          >
            {t('Coba lagi', 'Try again')}
          </button>
        </div>
      )}

      {phase === 'answered' && result && (
        <div className="mo-result-panel">
          <div className="syam-ai-result">
            <div className="syam-ai-score-card">
              <div className="syam-ai-score-num">
                <span>{result.overall_score}%</span>
                <small>{t('Kecocokan bukti', 'Evidence match')}</small>
              </div>
              <div className="syam-ai-breakdown">
                {result.breakdown.map((b) => (
                  <div key={b.category} className="syam-ai-bar-row">
                    <span>
                      {b.category} ({b.weight_pct}%)
                    </span>
                    <div className="syam-ai-bar">
                      <i style={{ width: `${b.score_pct}%` }} />
                    </div>
                    <b>{b.score_pct}%</b>
                  </div>
                ))}
              </div>
            </div>

            <p className="syam-ai-summary">{result.summary}</p>

            {result.mandatory_unmet.length > 0 && (
              <div className="syam-ai-group warn">
                <h4>
                  {t(
                    'Persyaratan wajib belum terpenuhi',
                    'Unmet mandatory requirements',
                  )}
                </h4>
                <div className="syam-ai-tags">
                  {result.mandatory_unmet.map((s) => (
                    <span key={s} className="syam-ai-tag warn">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="syam-ai-two-col">
              <div className="syam-ai-group">
                <h4>{t('Keahlian cocok', 'Matched skills')}</h4>
                <div className="syam-ai-tags">
                  {result.matched_skills.length > 0 ? (
                    result.matched_skills.map((s) => (
                      <span key={s} className="syam-ai-tag ok">
                        {s}
                      </span>
                    ))
                  ) : (
                    <small>{t('Belum ada', 'None')}</small>
                  )}
                </div>
              </div>
              <div className="syam-ai-group">
                <h4>{t('Kesenjangan keahlian', 'Skill gaps')}</h4>
                <div className="syam-ai-tags">
                  {result.skill_gaps.length > 0 ? (
                    result.skill_gaps.map((s) => (
                      <span key={s} className="syam-ai-tag">
                        {s}
                      </span>
                    ))
                  ) : (
                    <small>{t('Tidak ada gap utama', 'No major gaps')}</small>
                  )}
                </div>
              </div>
            </div>

            {result.relevant_projects.length > 0 && (
              <div className="syam-ai-group">
                <h4>{t('Proyek relevan', 'Relevant projects')}</h4>
                <div className="syam-ai-links">
                  {result.relevant_projects.map((p) => {
                    const href = safeUrl(p.url)
                    return href ? (
                      <a
                        key={p.id}
                        href={href}
                        target={href.startsWith('http') ? '_blank' : undefined}
                        rel={
                          href.startsWith('http')
                            ? 'noopener noreferrer'
                            : undefined
                        }
                      >
                        {p.title} <ArrowUpRight />
                      </a>
                    ) : (
                      <span key={p.id}>{p.title}</span>
                    )
                  })}
                </div>
              </div>
            )}

            {result.relevant_experience.length > 0 && (
              <div className="syam-ai-group">
                <h4>{t('Pengalaman relevan', 'Relevant experience')}</h4>
                <div className="syam-ai-links">
                  {result.relevant_experience.map((e) => (
                    <a key={e.id} href={safeUrl(e.url) || '#experience'}>
                      {e.title}
                    </a>
                  ))}
                </div>
              </div>
            )}

            <p className="syam-ai-disclaimer">{result.disclaimer}</p>

            <button
              type="button"
              className="pill outline"
              onClick={() => rtRef.current?.reset()}
            >
              {t('Analisis lowongan lain', 'Analyze another job')}
            </button>
          </div>
        </div>
      )}

      <div className="mo-live" ref={liveRef} role="status" aria-live="polite" />
    </div>
  )
}
