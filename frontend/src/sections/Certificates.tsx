import { lazy, Suspense, useState } from 'react'
import { Title } from './Story'
import { Fallback, Modal, useMedia } from '../lib/ui'
import { certificates } from '../data/certificates'
import type { Translate } from '../api/types'

const HoloCard = lazy(() => import('../components/HoloCard.jsx'))

export default function Certificates({ t }: { t: Translate }) {
  const [active, open] = useState<number | null>(null)
  const [hover, over] = useState<number | null>(null)
  // efek holo hanya untuk penunjuk halus, satu kartu aktif agar tetap ringan
  const fine = useMedia('(hover: hover) and (pointer: fine)')
  const calm = useMedia('(prefers-reduced-motion: reduce)')
  const item = active === null ? null : certificates[active]
  return (
    <section className="wrap section" id="certificates">
      <Title
        number="06"
        label={t('Sertifikat', 'Certificates')}
        title={t('Sertifikat', 'Certificates')}
        accent={t('& apresiasi', '& recognition')}
      />
      <div className="certs">
        {certificates.map((c, i) => {
          const flat = <img loading="lazy" src={c.image} alt={t(c.id, c.en)} />
          return (
            <button
              key={c.image}
              className="reveal"
              onClick={() => open(i)}
              onPointerEnter={() => fine && !calm && over(i)}
              onPointerLeave={() => over(null)}
            >
              <span>
                {flat}
                {hover === i && active === null && (
                  <Fallback fallback={null}>
                    <Suspense fallback={null}>
                      <Holo image={c.image} />
                    </Suspense>
                  </Fallback>
                )}
              </span>
              <b>{t(c.id, c.en)}</b>
              <small>
                {c.issuer === 'Universitas Gunadarma'
                  ? t('Universitas Gunadarma', 'Gunadarma University')
                  : c.issuer}{' '}
                / {c.year}
              </small>
            </button>
          )
        })}
      </div>
      {item && (
        <Modal title={t(item.id, item.en)} close={() => open(null)}>
          <figure className="lightbox cert-view">
            {calm ? (
              <img src={item.image} alt={t(item.id, item.en)} />
            ) : (
              <Fallback fallback={<img src={item.image} alt={t(item.id, item.en)} />}>
                <Suspense fallback={<img src={item.image} alt="" />}>
                  <HoloCard
                    key={item.image}
                    image={item.image}
                    alt={t(item.id, item.en)}
                    preset="rainbow"
                    intensity={0.35}
                    frame={1}
                    edgeSparkle={0.4}
                    glare={0.3}
                    tiltMax={9}
                    hoverScale={1.01}
                    width={620}
                    radius={10}
                  />
                </Suspense>
              </Fallback>
            )}
            <figcaption>{t(item.id, item.en)}</figcaption>
          </figure>
        </Modal>
      )}
    </section>
  )
}

function Holo({ image }: { image: string }) {
  return (
    <span className="cert-holo">
      <HoloCard image={image} preset="rainbow" intensity={0.45} frame={1} edgeSparkle={0.5} glare={0.35} radius={6} shadow={false} />
    </span>
  )
}
