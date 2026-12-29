import { lazy, Suspense, useState, useEffect, useCallback } from 'react'
import Header from './components/Header'
import { usePortfolio } from './api/usePortfolio'
import { useIntro } from './lib/useIntro'
import { pref, save, useMedia, webgl } from './lib/ui'
import { useActive, useSmooth } from './lib/smooth'
import Dock from './components/Dock'
import StackNav from './components/StackNav'
import TechStack from './sections/TechStack'
import Skeleton from './components/Skeleton'
import type { Lang, Translate } from './api/types'
import type { AiTab } from './ai/SyamAIModal'
import Hero from './sections/Hero'
import SyamAISection from './sections/SyamAISection'
import Story from './sections/Story'
import Work from './sections/Work'
import Organizations from './sections/Organizations'
import Gallery from './sections/Gallery'
import Contact from './sections/Contact'
import Certificates from './sections/Certificates'
const SyamAIModal = lazy(() => import('./ai/SyamAIModal'))
export default function App() {
  const [lang, setLang] = useState<Lang>(
    pref('lang', 'id') === 'en' ? 'en' : 'id',
  )
  const [night, setNight] = useState(pref('theme', 'light') === 'dark')
  const { data, fail } = usePortfolio(lang)
  const [cmd, palette] = useState(false)
  const [aiTab, setAiTab] = useState<AiTab | null>(null)
  const reduce = useMedia('(prefers-reduced-motion: reduce)')
  const [hasGL] = useState(() => !reduce && webgl())
  const gl = hasGL && !reduce
  const t = useCallback<Translate>(
    (id, en) => (lang === 'id' ? id : en),
    [lang],
  )
  useEffect(() => {
    document.documentElement.dataset.theme = night ? 'dark' : 'light'
    save('theme', night ? 'dark' : 'light')
  }, [night])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        palette((v) => !v)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  useIntro(Boolean(data) && !reduce)
  useSmooth()
  const active = useActive(Boolean(data))
  if (fail)
    return (
      <main className="loading">
        <h1>{t('Konten belum bisa dimuat', 'Content unavailable')}</h1>
        <button className="pill" onClick={() => location.reload()}>
          {t('Coba lagi', 'Retry')}
        </button>
      </main>
    )
  if (!data) return <Skeleton />
  return (
    <>
      <Header
        {...{ t, lang, night }}
        change={() => setLang(lang === 'id' ? 'en' : 'id')}
        toggle={() => setNight(!night)}
        {...{ active }}
        menu={() => palette(true)}
      />
      <main>
        <Hero {...{ data, t, gl }} />
        <Story {...{ data, t, gl }}>
          <TechStack {...{ data, t }} />
        </Story>
        <Work {...{ data, t }} />
        <Certificates t={t} />
        <Organizations {...{ data, t }} />
        <Gallery photos={data.gallery} t={t} />
        <SyamAISection t={t} openAi={(tab) => setAiTab(tab)} />
        <Contact
          {...{ t, lang }}
          profile={data.profile}
        />
      </main>
      <Dock
        t={t}
        active={active}
        menu={() => palette(true)}
      />
      {cmd && <StackNav t={t} active={active} close={() => palette(false)} />}
      {aiTab && (
        <Suspense fallback={null}>
          <SyamAIModal
            tab={aiTab}
            setTab={setAiTab}
            close={() => setAiTab(null)}
            lang={lang}
            t={t}
          />
        </Suspense>
      )}
    </>
  )
}
