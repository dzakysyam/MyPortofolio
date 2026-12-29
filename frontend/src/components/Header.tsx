import { useState, useEffect, useRef } from 'react'
import {
  ArrowUpRight,
  make,
  Volume2,
  VolumeX,
} from '../lib/icons'
import { AnimatedThemeToggler } from './AnimatedThemeToggler'
import { jump, sections } from '../lib/smooth'
import type { Lang, Translate } from '../api/types'
const Stack = make('m12 3 9 5-9 5-9-5zM3 13l9 5 9-5')
const links = sections.filter(([id]) => ['about', 'tech', 'experience', 'work', 'gallery', 'ai'].includes(id))
export default function Header({
  active,
  menu,
  t,
  lang,
  change,
  night,
  toggle,
}: {
  active: string
  menu: () => void
  t: Translate
  lang: Lang
  change: () => void
  night: boolean
  toggle: () => void
}) {
  const [audio, sound] = useState(false)
  const engine = useRef<AudioContext | null>(null)
  useEffect(() => {
    const click = () => {
      const ctx = engine.current
      if (!audio || !ctx) return
      const osc = ctx.createOscillator(),
        g = ctx.createGain()
      osc.frequency.value = 540
      osc.connect(g)
      g.connect(ctx.destination)
      g.gain.setValueAtTime(0.03, ctx.currentTime)
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.085)
      osc.start()
      osc.stop(ctx.currentTime + 0.09)
    }
    document.addEventListener('click', click)
    return () => document.removeEventListener('click', click)
  }, [audio])
  function go(e: { preventDefault: () => void }, id: string) {
    e.preventDefault()
    jump(id)
  }
  return (
    <header>
      <div className="wrap nav">
        <a href="#home" className="logo" onClick={(e) => go(e, 'home')}>
          <img src="/mark.svg" alt="" />
          Syam
        </a>
        <nav>
          {links.map(([id, a, b]) => (
            <a key={id} href={'#' + id} aria-current={active === id} onClick={(e) => go(e, id)}>
              {t(a, b)}
            </a>
          ))}
        </nav>
        <div className="tools">
          <button
            className="lang"
            onClick={change}
            aria-label="Bahasa / Language"
          >
            <span className={lang === 'id' ? 'current' : ''}>ID</span>
            <i>/</i>
            <span className={lang === 'en' ? 'current' : ''}>EN</span>
          </button>
          <button
            className="sound"
            aria-label={t('Suara', 'Sound')}
            aria-pressed={audio}
            onClick={() => {
              if (!engine.current) engine.current = new AudioContext()
              sound(!audio)
            }}
          >
            {audio ? <Volume2 /> : <VolumeX />}
          </button>
          <AnimatedThemeToggler
            theme={night ? 'dark' : 'light'}
            onThemeChange={toggle}
            label={t('Ganti tema', 'Switch theme')}
          />
          <a
            className="pill outline"
            href="#contact"
            onClick={(e) => go(e, 'contact')}
          >
            {t('Kontak', 'Contact')} <ArrowUpRight />
          </a>
          <button className="hamb" aria-label={t('Semua bagian', 'All sections')} onClick={menu}>
            <Stack />
          </button>
        </div>
      </div>
    </header>
  )
}
