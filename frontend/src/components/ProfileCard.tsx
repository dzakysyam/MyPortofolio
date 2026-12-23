import { lazy, Suspense, useState } from 'react'
import { Brand } from '../lib/brand'
import { Fallback, useNear } from '../lib/ui'
import type { Profile } from '../api/types'

const StickerPeel = lazy(() => import('./StickerPeel.jsx'))
const STICKER = '/media/brand/stiker-kode.png'

export default function ProfileCard({ p, gl }: { p: Profile; gl: boolean }) {
  const { ref, visible } = useNear()
  const [lost, setLost] = useState(false)
  const fine =
    typeof matchMedia !== 'undefined' &&
    matchMedia('(hover: hover) and (pointer: fine)').matches
  const flat = <img className="sticker-flat" src={STICKER} alt="" />
  return (
    <figure className="profile">
      <div className="shot" ref={ref}>
        <img src="/media/brand/potret-kerja.webp" alt={p.fullName} />
        <div className="sticker-zone">
          {gl && fine && !lost && visible ? (
            <Fallback fallback={flat}>
              <Suspense fallback={flat}>
                <StickerZone onContextLost={() => setLost(true)} />
              </Suspense>
            </Fallback>
          ) : (
            flat
          )}
        </div>
      </div>
      <figcaption>
        <span>
          <b>{p.fullName}</b>
          <small>{p.location}</small>
        </span>
        <span className="socials">
          {p.links
            .filter((l) => l.kind === 'github' || l.kind === 'linkedin')
            .map((l) => (
              <a key={l.kind} href={l.url} target="_blank" rel="noreferrer" aria-label={l.label} title={l.label}>
                <Brand name={l.kind === 'github' ? 'GitHub' : 'LinkedIn'} />
              </a>
            ))}
        </span>
      </figcaption>
    </figure>
  )
}

function StickerZone({ onContextLost }: { onContextLost: () => void }) {
  return (
    <StickerPeel
      imageSrc={STICKER}
      width={96}
      rotate={-8}
      initialPosition={{ x: 9999, y: 9999 }}
      onContextLost={onContextLost}
    />
  )
}
