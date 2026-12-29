import { useEffect, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'

gsap.registerPlugin(ScrollToPlugin)

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function jump(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  const top = Math.max(0, el.getBoundingClientRect().top + scrollY - 70)
  if (reduced()) return scrollTo(0, top)
  if (!matchMedia('(pointer: fine)').matches) {
    try {
      window.scrollTo({ top, behavior: 'smooth' })
    } catch {
      window.scrollTo(0, top)
    }
    return
  }
  const root = document.documentElement
  const prev = root.style.scrollBehavior
  root.style.scrollBehavior = 'auto'
  const restore = () => {
    root.style.scrollBehavior = prev
  }
  gsap.to(window, {
    duration: 1,
    ease: 'power3.inOut',
    scrollTo: { y: top, autoKill: true },
    overwrite: true,
    onComplete: restore,
    onInterrupt: restore,
  })
}

// Roda mouse dihaluskan lewat posisi scroll asli, jadi elemen sticky tetap bekerja
// Layar sentuh memakai scroll bawaan perangkat
export function useSmooth() {
  useEffect(() => {
    if (reduced() || !matchMedia('(pointer: fine)').matches) return
    const root = document.documentElement
    root.style.scrollBehavior = 'auto'
    let goal = scrollY
    let tween: gsap.core.Tween | null = null
    function inner(node: EventTarget | null) {
      for (let el = node as HTMLElement | null; el && el !== document.body; el = el.parentElement) {
        if (el.tagName === 'DIALOG') return true
        if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY))
          return true
      }
      return false
    }
    function wheel(e: WheelEvent) {
      if (e.defaultPrevented || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
      if (document.body.style.overflow === 'hidden' || inner(e.target)) return
      e.preventDefault()
      const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1
      if (!tween?.isActive()) goal = scrollY
      goal = gsap.utils.clamp(0, root.scrollHeight - innerHeight, goal + e.deltaY * unit)
      tween = gsap.to(window, {
        duration: 0.8,
        ease: 'power3.out',
        scrollTo: { y: goal, autoKill: true },
        overwrite: true,
      })
    }
    addEventListener('wheel', wheel, { passive: false })
    return () => {
      removeEventListener('wheel', wheel)
      tween?.kill()
      root.style.scrollBehavior = ''
    }
  }, [])
}

export const sections = [
  ['home', 'Beranda', 'Home'],
  ['about', 'Profil', 'Profile'],
  ['tech', 'Tech Stack', 'Tech Stack'],
  ['experience', 'Pengalaman', 'Experience'],
  ['work', 'Proyek', 'Projects'],
  ['awards', 'Prestasi', 'Awards'],
  ['certificates', 'Sertifikat', 'Certificates'],
  ['organizations', 'Organisasi', 'Organizations'],
  ['gallery', 'Galeri', 'Gallery'],
  ['ai', 'Syam AI', 'AI'],
  ['contact', 'Kontak', 'Contact'],
]

export function useActive(ready: boolean) {
  const [active, set] = useState('home')
  useEffect(() => {
    if (!ready) return
    let raf = 0
    const read = () => {
      raf = 0
      let now = 'home'
      for (const [id] of sections) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top < innerHeight * 0.4) now = id
      }
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) now = 'contact'
      set(now)
    }
    const scroll = () => {
      if (!raf) raf = requestAnimationFrame(read)
    }
    addEventListener('scroll', scroll, { passive: true })
    read()
    return () => {
      removeEventListener('scroll', scroll)
      cancelAnimationFrame(raf)
    }
  }, [ready])
  return active
}
