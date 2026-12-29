import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import './ThoughtLine.css'

const fmt = (ds: number) =>
  ds < 600
    ? `${(ds / 10).toFixed(1)}s`
    : `${Math.floor(ds / 600)}m ${((ds % 600) / 10).toFixed(1)}s`

export interface ThoughtLineProps {
  working: boolean
  steps?: string[]
  label?: string
  doneLabel?: string
  fontSize?: number
  breathPeriod?: number
  breathDepth?: number
  shimmer?: boolean
  settleDuration?: number
  settleBlur?: number
  collapsible?: boolean
  collapseOnSettle?: boolean
  showTimer?: boolean
}

export default function ThoughtLine({
  working,
  steps = [],
  label = 'Thinking…',
  doneLabel = 'Thought for',
  fontSize = 13.5,
  breathPeriod = 1.6,
  breathDepth = 0.45,
  shimmer = true,
  settleDuration = 350,
  settleBlur = 2,
  collapsible = true,
  collapseOnSettle = true,
  showTimer = true,
}: ThoughtLineProps) {
  const [open, setOpen] = useState(true)
  const reduce =
    typeof matchMedia !== 'undefined' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches

  const hasTrace = steps.length > 0
  const sheen = shimmer && !reduce

  const glyphRef = useRef<HTMLSpanElement>(null)
  const chevronRef = useRef<HTMLSpanElement>(null)
  const timerRef = useRef<HTMLSpanElement>(null)
  const stackRef = useRef<HTMLSpanElement>(null)
  const workRef = useRef<HTMLSpanElement>(null)
  const doneRef = useRef<HTMLSpanElement>(null)
  const prevWorking = useRef(working)

  useEffect(() => {
    if (working || !collapsible) setOpen(true)
    else if (collapseOnSettle) setOpen(false)
  }, [working, collapseOnSettle, collapsible])

  // Native Web Animations API breathing for sparkle glyph (zero external motion dependency)
  useEffect(() => {
    const el = glyphRef.current
    if (!el || reduce) return
    if (working && breathDepth > 0) {
      const trough = 1 - breathDepth
      const anim = el.animate(
        [{ opacity: trough }, { opacity: 1 }, { opacity: trough }],
        {
          duration: breathPeriod * 1000,
          easing: 'cubic-bezier(0.77, 0, 0.175, 1)',
          iterations: Infinity,
        },
      )
      return () => anim.cancel()
    }
    el.style.opacity = working ? '1' : '0.6'
  }, [working, breathPeriod, breathDepth, reduce])

  // Live timer that freezes once streaming settles
  useLayoutEffect(() => {
    if (!working) return
    const startedAt = performance.now()
    if (timerRef.current) timerRef.current.textContent = '0.0s'
    const id = window.setInterval(() => {
      const ds = Math.floor((performance.now() - startedAt) / 100)
      if (timerRef.current) timerRef.current.textContent = fmt(ds)
    }, 100)
    return () => clearInterval(id)
  }, [working])

  // Glide timer & chevron smoothly when label crossfades from working -> done
  useLayoutEffect(() => {
    const t = timerRef.current
    const stack = stackRef.current
    const chevron = chevronRef.current
    if ((!t && !chevron) || !stack) return
    const place = (glide: boolean) => {
      const active = working ? workRef.current : doneRef.current
      if (!active) return
      const shift = active.offsetWidth - stack.offsetWidth
      if (chevron) {
        if (!glide) chevron.style.transition = 'none'
        chevron.style.translate = `${shift}px`
        if (!glide) {
          void chevron.offsetWidth
          chevron.style.transition = ''
        }
      }
      if (t) {
        if (!glide) t.style.transition = 'none'
        t.style.transform = `translateX(${shift}px)`
        if (!glide) {
          void t.offsetWidth
          t.style.transition = ''
        }
      }
    }
    place(prevWorking.current !== working)
    prevWorking.current = working
  }, [working, label, doneLabel, fontSize, showTimer, collapsible])

  const toggle = hasTrace && collapsible

  return (
    <div
      className="thought-line"
      data-working={working ? '' : undefined}
      data-open={open && hasTrace ? '' : undefined}
      style={
        {
          '--tl-font': `${fontSize}px`,
          '--tl-settle': `${settleDuration}ms`,
          '--tl-blur': `${settleBlur}px`,
        } as React.CSSProperties
      }
    >
      <button
        type="button"
        className="thought-line__head"
        data-toggle={toggle ? '' : undefined}
        aria-expanded={toggle ? open : undefined}
        tabIndex={toggle ? 0 : -1}
        onClick={() => toggle && setOpen((v) => !v)}
      >
        <span ref={glyphRef} className="thought-line__glyph" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l1.9 5.3L19 10.2l-5.1 1.9L12 17.4l-1.9-5.3L5 10.2l5.1-1.9L12 3z" />
            <path d="M19 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8z" />
          </svg>
        </span>
        <span ref={stackRef} className="thought-line__label" aria-hidden="true">
          <span
            ref={workRef}
            className="thought-line__text"
            data-active={working ? '' : undefined}
          >
            <span
              className="thought-line__breath"
              data-shimmer={sheen ? '' : undefined}
            >
              {label}
            </span>
          </span>
          <span
            ref={doneRef}
            className="thought-line__text thought-line__text--done"
            data-active={working ? undefined : ''}
          >
            {doneLabel}
          </span>
        </span>
        {showTimer && (
          <span
            ref={timerRef}
            className="thought-line__timer"
            data-done={working ? undefined : ''}
            aria-hidden="true"
          >
            0.0s
          </span>
        )}
        {collapsible && (
          <span
            className="thought-line__chevron"
            ref={chevronRef}
            data-on={hasTrace ? '' : undefined}
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        )}
        <span className="thought-line__sr" role="status">
          {working ? label : doneLabel}
        </span>
      </button>

      {hasTrace && (
        <div
          className="thought-line__trace"
          data-open={open ? '' : undefined}
          aria-hidden={!open}
        >
          <div className="thought-line__fold">
            <div className="thought-line__steps">
              {steps.map((text, i) => {
                const done = !working || i < steps.length - 1
                return (
                  <div
                    key={`${i}-${text}`}
                    className="thought-line__step"
                    data-done={done ? '' : undefined}
                  >
                    <span className="thought-line__mark" aria-hidden="true">
                      {done ? (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20 6 9 17l-5-5" />
                        </svg>
                      ) : (
                        <i className="thought-line__pulse" />
                      )}
                    </span>
                    <span className="thought-line__step-text">{text}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
