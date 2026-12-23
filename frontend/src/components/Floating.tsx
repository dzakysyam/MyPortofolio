// Galeri melayang dengan CSS 3D, tanpa WebGL sehingga ringan di ponsel
import { useRef, type PointerEvent } from 'react'
import type { Photo } from '../api/types'
export default function Floating({
  list,
  index,
  move,
  show,
}: {
  list: Photo[]
  index: number
  move: (v: number) => void
  show: () => void
}) {
  const start = useRef<number | null>(null)
  const swiped = useRef(false)
  const n = list.length
  const span = Math.min(2, Math.floor((n - 1) / 2))
  const offsets = Array.from({ length: span * 2 + 1 }, (_, i) => i - span)
  function tilt(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse') return
    const b = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty(
      '--px',
      String((e.clientX - b.left) / b.width - 0.5),
    )
    e.currentTarget.style.setProperty(
      '--py',
      String((e.clientY - b.top) / b.height - 0.5),
    )
  }
  return (
    <div
      className="floating"
      onPointerMove={tilt}
      onPointerDown={(e) => {
        start.current = e.clientX
        swiped.current = false
      }}
      onPointerUp={(e) => {
        if (start.current === null) return
        const d = e.clientX - start.current
        start.current = null
        if (Math.abs(d) > 35) {
          swiped.current = true
          move(d < 0 ? 1 : -1)
        }
      }}
    >
      <div className="prints">
        {offsets.map((o) => {
          const photo = list[(((index + o) % n) + n) % n]
          const far = Math.abs(o)
          return (
            <button
              key={photo.slug}
              className="print"
              tabIndex={o ? -1 : 0}
              aria-label={photo.caption}
              style={{
                zIndex: 10 - far,
                opacity: far === 2 ? 0.55 : 1,
                transform: `translate(-50%, -50%) translate3d(${o * 58}%, ${(o % 2) * 5}%, ${-far * 190}px) rotateY(${-o * 24}deg) rotateZ(${o * 3}deg)`,
                aspectRatio: `${photo.width} / ${photo.height}`,
              }}
              onClick={() => {
                if (swiped.current) return
                if (o) move(o)
                else show()
              }}
            >
              <img
                alt=""
                draggable={false}
                src={o ? photo.thumb : photo.src}
              />
            </button>
          )
        })}
      </div>
    </div>
  )
}
