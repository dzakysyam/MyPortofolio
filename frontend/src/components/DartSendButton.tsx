import { useCallback, useEffect, useRef, useState } from 'react'

export type DartState = 'idle' | 'folding' | 'sent' | 'resetting'

export interface DartSendButtonProps {
  label?: string
  ariaLabel?: string
  sentLabel?: string
  holdMs?: number
  theme?: 'dark' | 'light'
  autoPlayOnMount?: boolean
  beforeSend?: () => boolean
  onSend?: () => void
  onComplete?: () => void
  className?: string
}

const D = Math.PI / 180
const A = 134 / 334
const RAD = 20 / 334
const h = A / 2

const SPLAY = 13.5 * D
const CXo = 2 * h * Math.tan(SPLAY)
const A1 = 90 * D

const TH_MID = 52.95 * D
const TH_END = 83.1 * D
const TY_END = 28.1 * D
const TX_END = -40.0 * D
const TZ_END = 104.2 * D
const TURN_DX = -0.1658
const TURN_DY = 0.0783
const NOSE0 = 28.46 * D

type Span = readonly [number, number]
const T_FOLD: Span = [0, 100]
const T_CREASE: Span = [183, 533]
const T_TURN: Span = [383, 650]
const T_DRAW: Span = [650, 833]
const T_THROW: Span = [833, 1100]
const T_FADE: Span = [1017, 1100]
const T_SENT = 1283
const T_WORD: Span = [1283, 1383]
const T_TICK: Span = [1383, 1533]
const T_REST = 1533
const BACK_GAP = 67
const BACK_LEN = 183

const DRAW_X = -0.3545
const DRAW_Y = 0.2739 * A
const V_X = 7.918
const V_Y = -2.954
const ACC_Y = -7.032 * 2
const REL_X = -0.4341
const REL_Y = 0.2836 * A
const WAKE_LAG = 0.095
const WAKE_SEP = 0.105

type Ease = (t: number) => number
function bezier(x1: number, y1: number, x2: number, y2: number): Ease {
  return (t) => {
    if (t <= 0) return 0
    if (t >= 1) return 1
    let u = t
    for (let i = 0; i < 8; i++) {
      const x =
        3 * (1 - u) ** 2 * u * x1 + 3 * (1 - u) * u * u * x2 + u ** 3 - t
      const d =
        3 * (1 - u) ** 2 * x1 +
        6 * (1 - u) * u * (x2 - x1) +
        3 * u * u * (1 - x2)
      if (Math.abs(d) < 1e-6) break
      u = Math.min(1, Math.max(0, u - x / d))
    }
    const y = 3 * (1 - u) ** 2 * u * y1 + 3 * (1 - u) * u * u * y2 + u ** 3
    return Math.min(1, Math.max(0, y))
  }
}
const easeFold = bezier(0, 0.197, 0, 0.582)
const easeCrease = bezier(0, 0.108, 0.369, 1.051)
const easeTurn = bezier(1, 1.059, 0.988, 0.55)
const easeDrawX = bezier(0.725, 0.681, 0.969, 0.997)
const easeDrawY = bezier(0.15, 0.24, 0.603, 0.838)
const easeOut = bezier(0.22, 1, 0.36, 1)
const span = ([a, b]: Span, t: number) =>
  Math.min(1, Math.max(0, (t - a) / (b - a)))

interface V {
  x: number
  y: number
  z: number
}
const vec = (x: number, y: number, z = 0): V => ({ x, y, z })
const sub = (a: V, b: V) => vec(a.x - b.x, a.y - b.y, a.z - b.z)
const add = (a: V, b: V) => vec(a.x + b.x, a.y + b.y, a.z + b.z)
const mul = (a: V, s: number) => vec(a.x * s, a.y * s, a.z * s)
const dot = (a: V, b: V) => a.x * b.x + a.y * b.y + a.z * b.z
const cross = (a: V, b: V) =>
  vec(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x)
const unit = (a: V) => mul(a, 1 / (Math.hypot(a.x, a.y, a.z) || 1))
function rotAxis(p: V, o: V, u: V, ang: number) {
  const d = sub(p, o),
    c = Math.cos(ang),
    s = Math.sin(ang)
  return add(
    o,
    add(add(mul(d, c), mul(cross(u, d), s)), mul(u, dot(u, d) * (1 - c))),
  )
}
const rotZ = (p: V, a: number) =>
  vec(
    p.x * Math.cos(a) - p.y * Math.sin(a),
    p.x * Math.sin(a) + p.y * Math.cos(a),
    p.z,
  )
const rotX = (p: V, a: number) =>
  vec(
    p.x,
    p.y * Math.cos(a) - p.z * Math.sin(a),
    p.y * Math.sin(a) + p.z * Math.cos(a),
  )
const rotY = (p: V, a: number) =>
  vec(
    p.x * Math.cos(a) + p.z * Math.sin(a),
    p.y,
    -p.x * Math.sin(a) + p.z * Math.cos(a),
  )

const LIGHT = unit(vec(-0.4, -0.62, -0.68))

interface Pose {
  a1: number
  th: number
  ty: number
  tx: number
  tz: number
  ins: number
  x: number
  y: number
  nose: number
  flap: number
  fade: number
}
interface Facet {
  flap: boolean
  pts: V[]
}

function facets({ a1, th, ty, tx, tz, ins }: Pose): Facet[] {
  const N = vec(0, -h + ins)
  const TL = vec(-0.5 + ins, -h + ins),
    TR = vec(0.5 - ins, -h + ins)
  const BL = vec(-0.5 + ins, h - ins),
    BR = vec(0.5 - ins, h - ins)
  const CL = vec(CXo, h - ins),
    CR = vec(-CXo, h - ins)
  const uL = unit(sub(BL, N)),
    uR = unit(sub(BR, N))
  const wL = unit(sub(CL, N)),
    wR = unit(sub(CR, N))
  const TLf = rotAxis(TL, N, uL, -a1)
  const TRf = rotAxis(TR, N, uR, a1)
  const L = (p: V) => rotAxis(p, N, wL, -th)
  const Rt = (p: V) => rotAxis(p, N, wR, th)
  const att = (p: V) => rotZ(rotX(rotY(p, ty), tx), tz)
  const mk = (fn: (p: V) => V, pts: V[]) => pts.map((p) => att(fn(p)))
  return [
    { flap: true, pts: mk(L, [N, TLf, BL]) },
    { flap: true, pts: mk(Rt, [N, BR, TRf]) },
    { flap: false, pts: mk(L, [N, BL, CL]) },
    { flap: false, pts: mk(Rt, [N, CR, BR]) },
  ]
}

function sample(t: number): Pose {
  const a1 = easeFold(span(T_FOLD, t)) * A1
  const ins = RAD * (1 - Math.min(1, a1 / (32 * D)))
  const kCrease = easeCrease(span(T_CREASE, t))
  const kTurn = easeTurn(span(T_TURN, t))
  const th = TH_MID * kCrease + (TH_END - TH_MID) * kTurn
  let x = TURN_DX * kTurn,
    y = TURN_DY * kTurn,
    nose = NOSE0

  if (t >= T_DRAW[0]) {
    const k = span(T_DRAW, t)
    x = TURN_DX + DRAW_X * easeDrawX(k)
    y = TURN_DY + DRAW_Y * easeDrawY(k)
    nose = NOSE0 + (20.7 * D - NOSE0) * k
  }
  if (t >= T_THROW[0]) {
    const s = (t - T_THROW[0]) / 1000
    x = REL_X + V_X * s
    y = REL_Y + V_Y * s + 0.5 * ACC_Y * s * s
    nose = Math.atan2(-(V_Y + ACC_Y * s), V_X)
  }
  return {
    a1,
    th,
    ins,
    x,
    y,
    nose,
    ty: TY_END * kTurn,
    tx: TX_END * kTurn,
    tz: TZ_END * kTurn,
    flap: 1 - Math.min(1, th / (20 * D)),
    fade: 1 - span(T_FADE, t),
  }
}

function wakePath(t: number, side: 1 | -1) {
  if (t < T_THROW[0]) return ''
  const pts: string[] = []
  for (let i = 0; i <= 10; i++) {
    const s = (t - T_THROW[0]) / 1000 - WAKE_LAG * (i / 10)
    if (s < 0) break
    const x = REL_X + V_X * s,
      y = REL_Y + V_Y * s + 0.5 * ACC_Y * s * s
    const a = Math.atan2(-(V_Y + ACC_Y * s), V_X)
    const px = x - Math.sin(a) * WAKE_SEP * side - Math.cos(a) * 0.16
    const py = y - Math.cos(a) * WAKE_SEP * side + Math.sin(a) * 0.16
    pts.push(`${px.toFixed(4)} ${py.toFixed(4)}`)
  }
  return pts.length < 3 ? '' : `M${pts.join('L')}`
}

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const STYLES = `
.dt-root{
  --u:clamp(50px,5vw,64px); --w:calc(var(--u) / .40120); --r:calc(var(--w) * .0599);
  --dt-paper:#f5f1e8; --dt-paper-lit:#fffdf7; --dt-paper-dim:#bdb5a3; --dt-ink:#16130e;
  --dt-ease-soft:cubic-bezier(.4,0,.2,1);
  position:relative; display:flex; flex-direction:column; align-items:center;
  font-family:inherit;
}
.dt-dark{ --dt-text:#f4f1ea; --dt-accent:#e6c07f; --dt-wake:rgba(255,253,247,.55);
  --dt-drop:0 1px 2px rgba(0,0,0,.5),0 12px 26px -10px rgba(0,0,0,.78),0 0 44px -18px rgba(230,192,127,.5);
  --dt-drop-hi:0 1px 2px rgba(0,0,0,.5),0 16px 34px -10px rgba(0,0,0,.8),0 0 60px -14px rgba(230,192,127,.78); }
.dt-light{ --dt-text:#16130e; --dt-accent:#10b981; --dt-wake:rgba(74,68,55,.5);
  --dt-drop:0 0 0 1px rgba(22,19,14,.07),0 1px 2px rgba(60,45,20,.18),0 12px 26px -12px rgba(60,45,20,.38);
  --dt-drop-hi:0 0 0 1px rgba(22,19,14,.08),0 1px 2px rgba(60,45,20,.2),0 16px 34px -12px rgba(60,45,20,.46); }

.dt-seat{ position:relative; width:var(--w); height:var(--u); }

.dt-btn{
  position:absolute; inset:0; display:grid; place-items:center; margin:0; padding:0; border:0;
  border-radius:var(--r); cursor:pointer; font:inherit; color:var(--dt-ink);
  -webkit-tap-highlight-color:transparent;
  background:linear-gradient(180deg,var(--dt-paper-lit) 0%,var(--dt-paper) 52%,#ece6d9 100%);
  box-shadow:0 1px 0 0 rgba(255,255,255,.85) inset,0 -1px 0 0 rgba(22,19,14,.07) inset,var(--dt-drop);
  transition:box-shadow .26s var(--dt-ease-soft);
}
.dt-btn:disabled{ cursor:default; }
@media (hover:hover){
  .dt-root[data-state="idle"] .dt-btn:hover{
    box-shadow:0 1px 0 0 rgba(255,255,255,.95) inset,0 -1px 0 0 rgba(22,19,14,.07) inset,var(--dt-drop-hi);
  }
}
.dt-btn:focus-visible{ outline:2px solid var(--dt-accent); outline-offset:4px; }
.dt-label{ font-weight:600; font-size:calc(var(--u) * .34); letter-spacing:-.012em; color:var(--dt-ink);
  transition:opacity .1s linear; }

.dt-root[data-state="folding"] .dt-btn,.dt-root[data-state="sent"] .dt-btn{ opacity:0; pointer-events:none; transition:none; }
.dt-root:not([data-state="idle"]) .dt-label{ opacity:0; }
.dt-root[data-state="resetting"] .dt-btn{
  opacity:var(--btn-in,1); transform:translateY(calc(var(--drop,0) * var(--u))); transition:none;
}

.dt-air{
  display:none;
  position:absolute; left:calc(50% - 1.5 * var(--w)); top:calc(50% - 1.9 * var(--w));
  width:calc(4.2 * var(--w)); height:calc(2.9 * var(--w));
  overflow:visible; pointer-events:none; opacity:0;
}
.dt-root[data-state="folding"] .dt-air{ display:block; opacity:var(--air,1); }
.dt-facet{
  --l:.7;
  fill:color-mix(in oklab,var(--dt-paper-lit) calc(var(--l) * 100%),var(--dt-paper-dim));
  stroke:color-mix(in oklab,var(--dt-paper-lit) calc(var(--l) * 100%),var(--dt-paper-dim));
  stroke-width:.026; stroke-linejoin:round; paint-order:stroke fill;
}
.dt-wake path{ fill:none; stroke:var(--dt-wake); stroke-width:.023; stroke-linecap:round; opacity:.5; }

.dt-verdict{ position:absolute; inset:0; display:flex; align-items:center; justify-content:center;
  gap:calc(var(--u) * .22); opacity:0; pointer-events:none; white-space:nowrap; }
.dt-root[data-state="sent"] .dt-verdict,.dt-root[data-state="resetting"] .dt-verdict{ opacity:var(--verdict,1); }
.dt-tick{ width:calc(var(--u) * .30); height:calc(var(--u) * .30); overflow:visible; flex:none; }
.dt-tick path{ fill:none; stroke:var(--dt-accent); stroke-width:3; stroke-linecap:round; stroke-linejoin:round;
  stroke-dasharray:100; stroke-dashoffset:calc(100 - var(--tick,0) * 100);
  opacity:calc(var(--tick,0) * 6); }
.dt-word{ font-weight:600; font-size:calc(var(--u) * .34); letter-spacing:-.012em; color:var(--dt-text);
  transform:translateX(calc(var(--w) * -.051 * (1 - var(--word,0)))); opacity:var(--word,0); }

.dt-sr{ position:absolute; width:1px; height:1px; margin:-1px; padding:0; overflow:hidden;
  clip-path:inset(50%); white-space:nowrap; }

@media (forced-colors:active){
  .dt-btn{ background:ButtonFace; border:1px solid ButtonText; box-shadow:none; }
  .dt-label{ color:ButtonText; }
}
@media (prefers-reduced-motion:reduce){
  .dt-air{ display:none; }
  .dt-root[data-state] .dt-btn,.dt-root[data-state] .dt-verdict{ transition:opacity .18s linear; }
  .dt-word{ transform:none; }
  .dt-tick path{ stroke-dashoffset:0; }
}
`

export default function DartSendButton({
  label = 'Send',
  ariaLabel = 'Send message',
  sentLabel = 'Sent',
  holdMs = 1500,
  theme = 'light',
  autoPlayOnMount = false,
  beforeSend,
  onSend,
  onComplete,
  className = '',
}: DartSendButtonProps) {
  const [state, setState] = useState<DartState>('idle')
  const [announce, setAnnounce] = useState('')

  const rootRef = useRef<HTMLDivElement>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const slotRefs = useRef<(SVGPathElement | null)[]>([])
  const wakeARef = useRef<SVGPathElement>(null)
  const wakeBRef = useRef<SVGPathElement>(null)
  const refocus = useRef(false)

  const opts = useRef({ holdMs, sentLabel, beforeSend, onSend, onComplete })
  opts.current = { holdMs, sentLabel, beforeSend, onSend, onComplete }

  const api = useRef<{ send: () => void } | null>(null)

  useEffect(() => {
    const node = rootRef.current
    if (!node) return
    const el: HTMLDivElement = node
    let raf = 0,
      t0 = 0,
      timer = 0,
      doneTimer = 0,
      flying = false,
      st: DartState = 'idle'
    let backAt = T_REST + 1500 + BACK_GAP

    const prop = (k: string, v: string) => el.style.setProperty(k, v)
    const set = (v: DartState) => {
      st = v
      setState(v)
    }

    function paint(t: number) {
      const s = sample(t)
      const F = facets(s)
      const order = F.map(
        (f, i) => [i, (f.pts[0].z + f.pts[1].z + f.pts[2].z) / 3] as const,
      )
        .sort((a, b) => b[1] - a[1])
        .map((r) => r[0])
      const c = Math.cos(s.nose - NOSE0),
        sn = Math.sin(s.nose - NOSE0)
      order.forEach((fi, slot) => {
        const e = slotRefs.current[slot]
        if (!e) return
        const f = F[fi]
        const n = cross(sub(f.pts[1], f.pts[0]), sub(f.pts[2], f.pts[0]))
        const l = 0.45 + 0.55 * Math.min(1, Math.abs(dot(unit(n), LIGHT)))
        const d = f.pts.map((p) => {
          const x = p.x * c + p.y * sn + s.x,
            y = -p.x * sn + p.y * c + s.y
          return `${x.toFixed(4)} ${y.toFixed(4)}`
        })
        e.setAttribute('d', `M${d[0]}L${d[1]}L${d[2]}Z`)
        e.style.setProperty('--l', l.toFixed(3))
        e.style.setProperty('stroke-width', (2 * s.ins).toFixed(4))
        e.style.setProperty('opacity', f.flap ? s.flap.toFixed(3) : '1')
      })
      wakeARef.current?.setAttribute('d', wakePath(t, 1))
      wakeBRef.current?.setAttribute('d', wakePath(t, -1))
      prop('--air', s.fade.toFixed(3))
      prop('--word', easeOut(span(T_WORD, t)).toFixed(3))
      prop('--tick', easeOut(span(T_TICK, t)).toFixed(3))
      const back: Span = [backAt, backAt + BACK_LEN]
      prop('--verdict', (1 - span(back, t)).toFixed(3))
      if (t >= backAt) {
        const k = easeOut(span(back, t))
        prop('--drop', (-0.097 * (1 - k)).toFixed(4))
        prop('--btn-in', k.toFixed(3))
      }
    }

    function finish(reduced = false) {
      flying = false
      raf = 0
      if (reduced) {
        set('idle')
        opts.current.onComplete?.()
        return
      }
      for (const k of [
        '--word',
        '--tick',
        '--verdict',
        '--air',
        '--drop',
        '--btn-in',
      ])
        el.style.removeProperty(k)
      set('idle')
      paint(0)
      opts.current.onComplete?.()
    }

    function tick(now: number) {
      const t = now - t0
      paint(t)
      if (t >= T_SENT && st === 'folding') {
        set('sent')
        setAnnounce(opts.current.sentLabel)
        doneTimer = window.setTimeout(() => {
          cancelAnimationFrame(raf)
          flying = false
          opts.current.onComplete?.()
        }, Math.max(0, opts.current.holdMs))
      }
      if (t >= backAt && st === 'sent') set('resetting')
      if (t >= backAt + BACK_LEN) {
        finish()
        return
      }
      raf = requestAnimationFrame(tick)
    }

    function send() {
      if (flying) return
      if (opts.current.beforeSend && !opts.current.beforeSend()) return
      flying = true
      refocus.current = document.activeElement === btnRef.current
      backAt = T_REST + Math.max(0, opts.current.holdMs) + BACK_GAP
      setAnnounce('')
      opts.current.onSend?.()
      if (prefersReduced()) {
        prop('--word', '1')
        prop('--tick', '1')
        prop('--verdict', '1')
        set('sent')
        setAnnounce(opts.current.sentLabel)
        timer = window.setTimeout(
          () => finish(true),
          Math.max(0, opts.current.holdMs),
        )
        return
      }
      set('folding')
      t0 = performance.now()
      paint(0)
      raf = requestAnimationFrame(tick)
    }

    api.current = { send }
    paint(0)

    let autoTimer = 0
    if (autoPlayOnMount) {
      autoTimer = window.setTimeout(() => send(), 60)
    }

    return () => {
      clearTimeout(autoTimer)
      clearTimeout(doneTimer)
      cancelAnimationFrame(raf)
      clearTimeout(timer)
      api.current = null
    }
  }, [autoPlayOnMount])

  useEffect(() => {
    if (state === 'idle' && refocus.current) {
      refocus.current = false
      const a = document.activeElement
      if (!a || a === document.body) btnRef.current?.focus({ preventScroll: true })
    }
  }, [state])

  const onClick = useCallback(() => api.current?.send(), [])

  return (
    <div
      ref={rootRef}
      className={`dt-root ${theme === 'light' ? 'dt-light' : 'dt-dark'} ${className}`}
      data-state={state}
    >
      <style>{STYLES}</style>
      <div className="dt-seat">
        <button
          ref={btnRef}
          type="button"
          className="dt-btn"
          aria-label={ariaLabel}
          disabled={state !== 'idle'}
          onClick={onClick}
        >
          <span className="dt-label">{label}</span>
        </button>

        <svg
          className="dt-air"
          viewBox="-1.5 -1.9 4.2 2.9"
          aria-hidden="true"
          focusable="false"
        >
          <g className="dt-wake">
            <path ref={wakeARef} />
            <path ref={wakeBRef} />
          </g>
          <g>
            {[0, 1, 2, 3].map((i) => (
              <path
                key={i}
                className="dt-facet"
                ref={(n) => {
                  slotRefs.current[i] = n
                }}
              />
            ))}
          </g>
        </svg>

        <span className="dt-verdict" aria-hidden="true">
          <svg className="dt-tick" viewBox="0 0 24 24" focusable="false">
            <path d="M3.4 12.6 9.4 18.4 20.6 5.8" pathLength={100} />
          </svg>
          <span className="dt-word">{sentLabel}</span>
        </span>
      </div>
      <p className="dt-sr" role="status" aria-live="polite">
        {announce}
      </p>
    </div>
  )
}
