import { cut } from '../lib/ui'
// Kartu proyek bertumpuk saat digulir, hanya mengubah transform agar tetap 60 fps
// Pola tumpukan diadaptasi dari Scroll Stacking Cards karya Aakash Mehra
import { useEffect, useRef } from 'react'
import { ArrowUpRight } from '../lib/icons'
import type { Project } from '../api/types'

const clamp = (v: number) => Math.max(0, Math.min(1, v))

export default function Deck({
  projects,
  open,
}: {
  projects: Project[]
  open: (p: Project) => void
}) {
  const deck = useRef<HTMLDivElement>(null)
  const count = projects.length
  useEffect(() => {
    const el = deck.current!
    const cards = Array.from(el.querySelectorAll<HTMLElement>('article'))
    let raf = 0
    function paint() {
      raf = 0
      const { top, height } = el.getBoundingClientRect()
      const v = clamp(-top / Math.max(1, height - innerHeight))
      cards.forEach((card, i) => {
        const enter =
          i === 0 ? 0 : (1 - clamp((v * (count - 1) - i + 1) / 0.8)) ** 3
        const above = Math.max(0, v * (count - 1) - i)
        card.style.transform = `translate3d(0, ${enter * 108 - above * 4}svh, 0) rotateX(${-enter * 24 + above * 4}deg) scale(${1 - 0.08 * enter - 0.05 * above})`
        card.style.setProperty('--shade', String(Math.min(0.5, above * 0.22)))
      })
    }
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(paint)
    }
    paint()
    addEventListener('scroll', queue, { passive: true })
    addEventListener('resize', queue)
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('scroll', queue)
      removeEventListener('resize', queue)
    }
  }, [count])
  return (
    <div ref={deck} style={{ height: count * 90 + 'svh' }}>
      <div className="stack">
        {projects.map((p, i) => (
          <article key={p.slug} style={{ zIndex: i + 1 }}>
            <button onClick={() => open(p)}>
              <img
                loading={i ? 'lazy' : 'eager'}
                src={p.image!}
                alt={p.imageAlt || p.title}
                data-cut={cut(p.image)}
              />
              <span className="notch">
                {p.title}
                <i style={{ background: 'var(--red)' }}>
                  <ArrowUpRight />
                </i>
              </span>
              <span className="shade" />
            </button>
          </article>
        ))}
      </div>
    </div>
  )
}
