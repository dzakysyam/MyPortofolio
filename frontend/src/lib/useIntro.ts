import { useEffect } from 'react'
// Animasi muncul saat digulir, cukup CSS dan IntersectionObserver
export function useIntro(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('seen')
          io.unobserve(entry.target)
        }),
      { threshold: 0.12 },
    )
    document.documentElement.classList.add('motion')
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el))
    return () => {
      io.disconnect()
      document.documentElement.classList.remove('motion')
    }
  }, [enabled])
}
