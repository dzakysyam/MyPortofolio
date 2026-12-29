import { useRef } from 'react'
import { flushSync } from 'react-dom'
import { Moon, Sun } from '../lib/icons'

export interface AnimatedThemeTogglerProps {
  theme: 'light' | 'dark'
  onThemeChange: () => void
  label: string
}

export function AnimatedThemeToggler({
  theme,
  onThemeChange,
  label,
}: AnimatedThemeTogglerProps) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const isDark = theme === 'dark'

  const handleToggle = async () => {
    const button = buttonRef.current
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> }
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (!button || !doc.startViewTransition || reduced) {
      onThemeChange()
      return
    }

    const { top, left, width, height } = button.getBoundingClientRect()
    const x = left + width / 2
    const y = top + height / 2
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    )

    try {
      const transition = doc.startViewTransition(() => {
        flushSync(() => {
          onThemeChange()
        })
      })
      await transition.ready
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${maxRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 420,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      )
    } catch {
      /* view transition aborted or unsupported */
    }
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      className="theme-toggler"
      aria-label={label}
      aria-pressed={isDark}
      onClick={handleToggle}
    >
      <span className="theme-toggler-icon" key={theme}>
        {isDark ? <Sun /> : <Moon />}
      </span>
    </button>
  )
}
