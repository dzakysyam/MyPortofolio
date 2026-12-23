import { useState, useEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, LayoutGrid, Orbit } from '../lib/icons'
import type { Photo, Translate } from '../api/types'
import { Modal, count, useNear, useMedia } from '../lib/ui'
import { Title } from './Story'
import Floating from '../components/Floating'
export default function Gallery({
  photos,
  t,
}: {
  photos: Photo[]
  t: Translate
}) {
  const [grid, toggle] = useState(false),
    [filter, choose] = useState(''),
    [idx, go] = useState(0),
    [show, open] = useState(false)
  const { ref, visible } = useNear('450px')
  const categories: Record<string, string> = {
    competition: t('Kompetisi', 'Competition'),
    internship: t('Magang', 'Internship'),
    program: 'Program',
    project: t('Proyek', 'Project'),
    teaching: t('Mengajar', 'Teaching'),
    volunteer: t('Relawan', 'Volunteer'),
  }
  const list = photos.filter((p) => !filter || p.category === filter)
  const n = list.length
  const track = useRef<HTMLDivElement>(null)
  const flat = !useMedia('(prefers-reduced-motion: reduce)')

  const wide = useMedia('(min-width: 900px) and (min-height: 660px)')
  const scrollable = wide && flat && !grid && n > 4
  useEffect(() => {
    if (!scrollable || !visible) return
    const el = track.current
    if (!el) return
    let previous = -1
    function follow() {
      if (!el) return
      const { top, height } = el.getBoundingClientRect()
      const progress =
        (96 - top) / Math.max(1, height - window.innerHeight + 96)
      const next = Math.round(Math.min(1, Math.max(0, progress)) * (n - 1))
      if (previous !== next) {
        go(next)
        previous = next
      }
    }
    follow()
    window.addEventListener('scroll', follow, { passive: true })
    return () => window.removeEventListener('scroll', follow)
  }, [scrollable, visible, n, filter])
  const i = n ? idx % n : 0
  const move = (v: number) => go((old) => (old + v + n) % n)
  useEffect(() => {
    if (!show) return
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') move(-1)
      if (e.key === 'ArrowRight') move(1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [show, n])
  if (!n) return null
  const current = list[i]
  const controls = (
    <div className="controls">
      <button
        className="round"
        aria-label={t('Sebelumnya', 'Previous')}
        onClick={() => move(-1)}
      >
        <ArrowLeft />
      </button>
      <small>
        {count(i + 1)} / {count(n)}
      </small>
      <button
        className="round"
        aria-label={t('Berikutnya', 'Next')}
        onClick={() => move(1)}
      >
        <ArrowRight />
      </button>
    </div>
  )
  const tiles = (
    <div className="tiles">
      {list.map((photo, j) => (
        <button
          key={photo.slug}
          onClick={() => {
            go(j)
            open(true)
          }}
        >
          <img
            loading="lazy"
            width={photo.width}
            height={photo.height}
            src={photo.thumb}
            alt={photo.caption}
          />
        </button>
      ))}
    </div>
  )
  return (
    <section className="wrap section" id="gallery">
      <Title
        number="08"
        label={t('Galeri', 'Gallery')}
        title={t('Dokumentasi', 'Activity')}
        accent={t('kegiatan', 'gallery')}
      />
      <div ref={track} className={scrollable ? 'photo-track' : ''}>
        <div className="photo-window">
          <div className="filters">
            <select
              aria-label={t('Kategori', 'Category')}
              value={filter}
              onChange={(e) => {
                choose(e.target.value)
                go(0)
              }}
            >
              <option value="">{t('Semua foto', 'All photos')}</option>
              {Array.from(new Set(photos.map((p) => p.category))).map((k) => (
                <option key={k} value={k}>
                  {categories[k]}
                </option>
              ))}
            </select>
            {flat && (
              <button className="pill outline" onClick={() => toggle(!grid)}>
                {grid ? <Orbit /> : <LayoutGrid />}
                {grid ? '3D' : t('Kisi foto', 'Grid')}
              </button>
            )}
          </div>
          <div ref={ref}>
            {grid || !flat ? (
              tiles
            ) : (
              <>
                <div className="album" data-category={current.category}>
                  {visible && (
                    <Floating
                      list={list}
                      index={i}
                      move={move}
                      show={() => open(true)}
                    />
                  )}
                </div>
                <div className="caption">
                  <button onClick={() => open(true)}>
                    {current.caption} ↗
                    <small>
                      {categories[current.category]} / {current.year}
                    </small>
                  </button>
                  {controls}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      {show && (
        <Modal title={current.caption} close={() => open(false)}>
          <figure className="lightbox">
            <img src={current.src} alt={current.caption} />
            <figcaption>{current.caption}</figcaption>
            {controls}
          </figure>
        </Modal>
      )}
    </section>
  )
}
