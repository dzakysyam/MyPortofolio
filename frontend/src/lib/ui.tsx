import { Component, useEffect, useRef, useState, type ReactNode } from 'react'
import { X } from './icons'
export const count = (i: number) => String(i).padStart(2, '0')
export function pref(key: string, def: string) {
  try {
    return localStorage.getItem(key) || def
  } catch {
    return def
  }
}
export function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* Private storage */
  }
}
export function useMedia(query: string) {
  const [on, set] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const media = matchMedia(query)
    const change = () => set(media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [query])
  return on
}
export function useNear(margin = '240px') {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, set] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => set(entries[0].isIntersecting),
      { rootMargin: margin },
    )
    if (ref.current) io.observe(ref.current)
    return () => io.disconnect()
  }, [margin])
  return { ref, visible }
}
export function Modal({
  children,
  close,
  title,
}: {
  children: ReactNode
  close: () => void
  title: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = ''
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialog-inner">
        <button
          className="round close"
          aria-label="Tutup / Close"
          onClick={close}
        >
          <X />
        </button>
        {children}
      </div>
    </dialog>
  )
}
export class Fallback extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
export function webgl() {
  try {
    const el = document.createElement('canvas')
    const gl = el.getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}

// Gambar produk tanpa latar (nama berakhiran -render) diberi bayangan dan efek 3D
export const cut = (src?: string | null) => (src && /-render\./.test(src) ? '' : undefined)
