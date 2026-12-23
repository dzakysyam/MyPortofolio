import { useRef, type PointerEvent } from 'react'
import { make } from '../lib/icons'
import { jump } from '../lib/smooth'
import type { Translate } from '../api/types'

const Home = make('M3 11 12 3l9 8M5 9.500V21h5v-6h4v6h5V9.500')
const User = make('M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-4 3.600-6 8-6s8 2 8 6')
const Folder = make('M3 6h6l2 3h10v10H3zM10 13l-2 2 2 2M14 13l2 2-2 2')
const Images = make('M8 3h13v13H8zM4 8H3v13h13v-1M9 14l4-4 5 5')
const Mail = make('M3 5h18v14H3zM3 7l9 6 9-6')
const Stack = make('m12 3 9 5-9 5-9-5zM3 13l9 5 9-5')

const items = [
  ['home', 'Beranda', 'Home', Home],
  ['about', 'Profil', 'Profile', User],
  ['work', 'Proyek', 'Projects', Folder],
  ['gallery', 'Galeri', 'Gallery', Images],
  ['contact', 'Kontak', 'Contact', Mail],
] as const

// Dock bawah untuk ponsel dan tablet, pembesaran ikon mengikuti posisi penunjuk
export default function Dock({ t, active, menu }: { t: Translate; active: string; menu: () => void }) {
  const bar = useRef<HTMLElement>(null)
  function grow(x: number | null) {
    bar.current?.querySelectorAll('button').forEach((b) => {
      const box = b.getBoundingClientRect()
      const near = x === null ? 0 : Math.max(0, 1 - Math.abs(x - box.left - box.width / 2) / 110)
      b.style.setProperty('--grow', String(1 + near * 0.28))
    })
  }
  const current = items.some(([id]) => id === active) ? active : null
  return (
    <nav
      className="dock"
      ref={bar}
      aria-label={t('Navigasi bawah', 'Bottom navigation')}
      onPointerMove={(e: PointerEvent) => e.pointerType === 'mouse' && grow(e.clientX)}
      onPointerLeave={() => grow(null)}
      onPointerUp={() => grow(null)}
      onPointerCancel={() => grow(null)}
    >
      {items.map(([id, a, b, Icon]) => (
        <button key={id} aria-label={t(a, b)} title={t(a, b)} aria-current={current === id} onClick={() => jump(id)}>
          <Icon />
        </button>
      ))}
      <i />
      <button aria-label={t('Semua bagian', 'All sections')} aria-current={!current} onClick={menu}>
        <Stack />
      </button>
    </nav>
  )
}
