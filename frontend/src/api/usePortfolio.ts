import { useEffect, useState } from 'react'
import type { Lang, Portfolio } from './types'
import { save } from '../lib/ui'
export function usePortfolio(lang: Lang) {
  const [data, set] = useState<Portfolio>()
  const [fail, error] = useState(false)
  useEffect(() => {
    const ac = new AbortController()
    document.documentElement.lang = lang
    save('lang', lang)
    const timer = setTimeout(() => {
      error(true)
      ac.abort()
    }, 12000)
    const isStatic =
      (import.meta as unknown as { env?: { VITE_STATIC?: string } }).env
        ?.VITE_STATIC === 'true'
    const loadStatic = () =>
      fetch('/data/portfolio-' + lang + '.json', { signal: ac.signal }).then(
        (r) => {
          if (!r.ok) throw Error()
          return r.json()
        },
      )
    const req = isStatic
      ? loadStatic()
      : fetch('/api/v1/portfolio?lang=' + lang, { signal: ac.signal })
          .then((r) => {
            const ct = r.headers.get('content-type') || ''
            if (!r.ok || !ct.includes('application/json')) return loadStatic()
            return r.json()
          })
          .catch(() => (ac.signal.aborted ? Promise.reject() : loadStatic()))
    req
      .then(set)
      .catch(() => {
        if (!ac.signal.aborted) error(true)
      })
      .finally(() => clearTimeout(timer))
    return () => {
      ac.abort()
      clearTimeout(timer)
    }
  }, [lang])
  return { data, fail }
}
