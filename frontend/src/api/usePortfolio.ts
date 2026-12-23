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
    fetch('/api/v1/portfolio?lang=' + lang, { signal: ac.signal })
      .then((r) => {
        if (!r.ok) throw Error()
        return r.json()
      })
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
