import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import { gsap } from 'gsap'
import { ArrowDownRight, Download, Pause, Play } from '../lib/icons'
import { Fallback, useNear } from '../lib/ui'
import { Brand } from '../lib/brand'
import { jump } from '../lib/smooth'
import type { Translate, Portfolio } from '../api/types'
const Lanyard = lazy(() => import('../three/Lanyard'))

type Exp = Portfolio['experiences'][number]
// Nama pendek untuk label di paragraf pembuka
const SHORT: Record<string, string> = {
  kemenkeu: 'Kemenkeu',
  'pijak-ibm': 'Pijak x IBM',
  sxc: 'StudentsxCEOs',
  lepkom: 'Lepkom',
  mitsubishi: 'Mitsubishi',
}
const KEY = 'syam-intro'
const line = (i: number) => ({ '--i': i }) as CSSProperties

// Intro hanya diputar sekali per sesi, di atas halaman, tanpa reduced motion
function wantsIntro() {
  try {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    if (scrollY > 40 || location.hash) return false
    return !sessionStorage.getItem(KEY)
  } catch {
    return false
  }
}
function finishIntro() {
  const root = document.documentElement
  root.classList.remove('intro-pending')
  root.classList.add('intro-play')
  try {
    sessionStorage.setItem(KEY, '1')
  } catch {
    /* sesi tidak tersedia */
  }
  window.setTimeout(() => root.classList.remove('intro-play'), 4200)
}

function TypedGreeting({ text, done }: { text: string; done: () => void }) {
  const [n, setN] = useState(0)
  const el = useRef<HTMLSpanElement>(null)
  const finish = useRef(done)
  finish.current = done
  useEffect(() => {
    let timer = 0
    let tween: gsap.core.Tween | null = null
    const leave = () => {
      const node = el.current
      if (!node) return finish.current()
      tween = gsap.to(node, {
        opacity: 0,
        y: -26,
        duration: 0.55,
        ease: 'power2.in',
        onComplete: () => finish.current(),
      })
    }
    const type = (next: number) => {
      setN(next)
      if (next >= text.length) {
        timer = window.setTimeout(leave, 650)
        return
      }
      const pause = /[,!.]/.test(text[next - 1] ?? '') ? 180 : 0
      timer = window.setTimeout(() => type(next + 1), 55 + Math.random() * 45 + pause)
    }
    timer = window.setTimeout(() => type(1), 380)
    return () => {
      clearTimeout(timer)
      tween?.kill()
    }
  }, [text])
  return (
    <span className="typed" ref={el} aria-hidden="true">
      <span className="typed-text">
        <span className="ghost">{text}</span>
        <span className="shown">
          {text.slice(0, n)}
          <i className="caret" />
        </span>
      </span>
    </span>
  )
}

function Marker() {
  return (
    <svg className="hl-stroke" viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden="true">
      <path d="M14 5 C 90 3, 200 2, 297 4 L 289 56 C 190 58, 90 58, 3 56 Z" fill="currentColor" />
    </svg>
  )
}

function PenLine() {
  return (
    <svg className="pen" viewBox="0 0 120 10" preserveAspectRatio="none" aria-hidden="true">
      <path d="M2 5.5 C 30 3.2, 70 3.4, 118 4.6" pathLength={1} />
      <path d="M8 8.2 C 40 6.8, 80 7, 112 7.6" pathLength={1} />
    </svg>
  )
}

function ExpTag({ e, period }: { e: Exp; period: string }) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLSpanElement>(null)
  const card = useRef<HTMLSpanElement>(null)
  const kind = useRef('mouse')
  useLayoutEffect(() => {
    const c = card.current
    if (!open || !c) return
    c.style.setProperty('--shift', '0px')
    const box = c.getBoundingClientRect()
    const edge = 12
    const shift = Math.max(0, edge - box.left) - Math.max(0, box.right - (innerWidth - edge))
    c.style.setProperty('--shift', shift + 'px')
  }, [open])
  useEffect(() => {
    if (!open) return
    const out = (ev: PointerEvent) => {
      if (!wrap.current?.contains(ev.target as Node)) setOpen(false)
    }
    const esc = (ev: KeyboardEvent) => ev.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', out)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', out)
      document.removeEventListener('keydown', esc)
    }
  }, [open])
  const mouse = (ev: ReactPointerEvent, v: boolean) => ev.pointerType === 'mouse' && setOpen(v)
  const color = { '--dot': e.end ? 'var(--muted)' : 'var(--red)' } as CSSProperties
  return (
    <span className="exp" ref={wrap} style={color}>
      <button
        type="button"
        className="exp-tag"
        aria-describedby={'exp-' + e.slug}
        aria-expanded={open}
        onPointerDown={(ev) => (kind.current = ev.pointerType)}
        onPointerEnter={(ev) => mouse(ev, true)}
        onPointerLeave={(ev) => mouse(ev, false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => kind.current !== 'mouse' && setOpen(true)}
      >
        <i />
        {SHORT[e.slug] || e.org}
      </button>
      <span id={'exp-' + e.slug} className="sr-only">
        {e.role}, {period}
      </span>
      {open && (
        <span className="exp-pop" ref={card} aria-hidden="true">
          <span className="exp-head">
            <i />
            {e.org}
          </span>
          <span className="exp-line">
            <b>{e.role}</b>
            <span>{period}</span>
          </span>
          <span className="exp-caret" />
        </span>
      )}
    </span>
  )
}

export default function Hero({
  data,
  t,
  gl,
}: {
  data: Portfolio
  t: Translate
  gl: boolean
}) {
  const p = data.profile
  const [flip, turn] = useState(false)
  const [ready, loaded] = useState(false)
  const [pause, stop] = useState(false)
  const [intro, setIntro] = useState(wantsIntro)
  const { ref, visible } = useNear()
  useLayoutEffect(() => {
    if (intro) document.documentElement.classList.add('intro-pending')
  }, [intro])
  useEffect(
    () => () => document.documentElement.classList.remove('intro-pending', 'intro-play'),
    [],
  )
  function interact() {
    turn(!flip)
  }
  function date(d: string | null) {
    if (!d) return t('sekarang', 'present')
    return new Date(d + '-01T00:00:00').toLocaleString(data.lang, {
      month: 'short',
      year: 'numeric',
    })
  }
  const tags = data.skills.flatMap((g) => g.items)
  const marquee = useNear('0px')
  const words = p.fullName.split(' ')
  const now = data.experiences.find((e) => !e.end)
  const avatars = [p.photo, '/media/brand/potret-kerja.webp', '/media/brand/stiker-kode.png']
  return (
    <div id="home">
      <section className="hero wrap">
        <div className="intro">
          {intro && (
            <TypedGreeting
              text={t('Hai, Selamat Datang!', 'Hi, welcome!')}
              done={() => {
                finishIntro()
                setIntro(false)
              }}
            />
          )}
          <p className="label rv" style={line(0)}>
            <i />
            {p.location}
          </p>
          <h1 aria-label={p.fullName} className="rv" style={line(1)}>
            {words.map((v, i) => (
              <span className="mask" key={i}>
                <span className="word">
                  {i === words.length - 1 ? (
                    <span className="hl">
                      <Marker />
                      {v}
                    </span>
                  ) : (
                    v
                  )}
                </span>
              </span>
            ))}
          </h1>
          <div className="roles hero-sub rv" style={line(2)}>
            {p.roles.map((r) => (
              <span key={r}>{r}</span>
            ))}
          </div>
          <p className="hero-sub lede rv" style={line(3)}>
            {p.headline}
            <br />
            {t('Pengalaman di', 'Experience at')}{' '}
            {data.experiences.map((e, i, all) => (
              <span key={e.slug}>
                {i === all.length - 1 && all.length > 1 ? t('dan ', 'and ') : ''}
                <span className="nowrap">
                  <ExpTag e={e} period={date(e.start) + ' - ' + date(e.end)} />
                  {i < all.length - 2 ? ',' : ''}
                </span>
                {i < all.length - 1 ? ' ' : ''}
              </span>
            ))}
          </p>
          <div className="actions hero-sub rv" style={line(4)}>
            <a
              className="pill"
              href="#work"
              onClick={(e) => {
                e.preventDefault()
                jump('work')
              }}
            >
              {t('Lihat proyek', 'View projects')} <ArrowDownRight />
            </a>
            <a href={p.cvUrl || '/cv/Syam-CV.pdf'} className="cv" download="CV_Muhammad_Dzaky_Syamhaidar.pdf">
              <Download />
              <span className="pen-wrap">
                {t('Unduh CV', 'Download CV')}
                <PenLine />
              </span>
            </a>
          </div>
          {now && (
            <div className="status rv" style={line(5)}>
              <span className="avatars" aria-hidden="true">
                {avatars.map((src, i) => (
                  <span key={src} style={{ '--k': i - 1 } as CSSProperties}>
                    <img src={src} alt="" width={52} height={52} loading="lazy" />
                  </span>
                ))}
              </span>
              <span className="sep" aria-hidden="true" />
              <p>
                <span className="live" aria-hidden="true" />
                {t('Saat ini', 'Currently')} {now.role} {t('di', 'at')} {SHORT[now.slug] || now.org}
              </p>
            </div>
          )}
        </div>
        <div className="badge-area" ref={ref}>
          <div className="dots" />
          <div className="crosses" aria-hidden="true">
            <i>+</i>
            <i>+</i>
            <i>+</i>
            <i>+</i>
          </div>
          {(!gl || !ready) && (
            <button
              className="standin"
              aria-label={t('Balik kartu', 'Flip badge')}
              onClick={interact}
            >
              {flip ? (
                <>
                  <span className="print-header">
                    <b className="badge-name">
                      <img alt="" src="/mark.svg" />
                      {p.shortName}
                    </b>{' '}
                    <small>TECH / DATA</small>
                  </span>
                  <span className="print-back-mark">
                    <img alt="" src="/mark.svg" />
                  </span>
                  <span className="print-stats">
                    {p.stats.slice(0, 4).map((s, i) => (
                      <span key={i}>
                        <b>{s.value}</b>
                        <small>{s.label}</small>
                      </span>
                    ))}
                  </span>
                  <span className="print-footer">
                    <span className="full-bar" />
                  </span>
                </>
              ) : (
                <>
                  <span className="print-header">
                    <b className="badge-name">
                      <img alt="" src="/mark.svg" />
                      {p.shortName}
                    </b>{' '}
                    <small>ID • 001</small>
                  </span>
                  <img src={p.photo} alt={p.photoAlt} />
                  <strong>
                    {p.fullName}
                    <small>{p.roles[0]}</small>
                  </strong>
                  <span className="print-footer">
                    <span />
                    <i>
                      <Brand name="GitHub" />
                      <Brand name="LinkedIn" />
                    </i>
                  </span>
                </>
              )}
            </button>
          )}
          {gl && (
            <Fallback fallback={null}>
              <Suspense fallback={null}>
                <Lanyard {...{ p, visible, flip, turn, loaded }} />
              </Suspense>
            </Fallback>
          )}
          <button className="hint" onClick={interact}>
            <svg
              width="59"
              height="39"
              viewBox="0 0 59 39"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M56 33C30 38 10 28 6 5M2 15 6 4l10 8"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinecap="round"
              />
            </svg>
            {gl
                ? t('Tarik kartunya', 'Drag the card')
                : t('Balik kartu', 'Flip card')}
          </button>
        </div>
      </section>
      <div
        ref={marquee.ref}
        className={
          'marquees ' + (pause || !marquee.visible ? 'paused' : '')
        }
      >
        <button
          className="round"
          aria-label={pause ? t('Lanjutkan', 'Play') : t('Jeda', 'Pause')}
          onClick={() => stop(!pause)}
        >
          {pause ? <Play /> : <Pause />}
        </button>
        {[0, 1].map((row) => (
          <div className="marquee" key={row}>
            {[0, 1].map((copy) => (
              <div key={copy} aria-hidden={copy === 1}>
                {tags
                  .filter((_, i) => i % 2 === row)
                  .map((v, i) => (
                    <span key={i}>
                      <Brand name={v} />
                      {v}
                    </span>
                  ))}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
