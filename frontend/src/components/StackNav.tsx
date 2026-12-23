import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ArrowUpRight, Check } from '../lib/icons'
import { Modal, count } from '../lib/ui'
import { jump, sections } from '../lib/smooth'
import type { Translate } from '../api/types'

export default function StackNav({ t, active, close }: { t: Translate; active: string; close: () => void }) {
  const list = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.from('button', { y: 26, opacity: 0, duration: 0.45, ease: 'power3.out', stagger: 0.035 })
    }, list)
    return () => ctx.revert()
  }, [])
  return (
    <Modal title={t('Navigasi', 'Navigation')} close={close}>
      <h2 className="stacknav-title">{t('Navigasi', 'Navigation')}</h2>
      <div className="stacknav" ref={list}>
        {sections.map(([id, a, b], i) => (
          <button
            key={id}
            aria-current={active === id}
            onClick={() => {
              close()
              // tunggu dialog tertutup agar halaman bisa digulir lagi
              setTimeout(() => jump(id), 80)
            }}
          >
            <small>{count(i + 1)}</small>
            <span>{t(a, b)}</span>
            {active === id ? <Check /> : <ArrowUpRight />}
          </button>
        ))}
      </div>
    </Modal>
  )
}
