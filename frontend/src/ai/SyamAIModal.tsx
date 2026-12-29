import { useEffect } from 'react'
import { Modal } from '../lib/ui'
import type { Lang, Translate } from '../api/types'
import AskSyam from './AskSyam'
import JobMatchOrb from './JobMatchOrb'
import './ai.css'

export type AiTab = 'ask' | 'match'

export default function SyamAIModal({
  tab,
  setTab,
  close,
  lang,
  t,
}: {
  tab: AiTab
  setTab: (next: AiTab) => void
  close: () => void
  lang: Lang
  t: Translate
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close])

  return (
    <Modal title="Syam AI" close={close}>
      <div className="syam-ai-modal">
        <div className="syam-ai-tabs" role="tablist" aria-label="Syam AI">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'ask'}
            onClick={() => setTab('ask')}
          >
            Ask Syam
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'match'}
            onClick={() => setTab('match')}
          >
            Job Match
          </button>
        </div>
        <div className="syam-ai-panel">
          <div
            className="syam-ai-pane"
            hidden={tab !== 'ask'}
            style={{ display: tab === 'ask' ? 'block' : 'none' }}
          >
            <AskSyam lang={lang} t={t} />
          </div>
          <div
            className="syam-ai-pane"
            hidden={tab !== 'match'}
            style={{ display: tab === 'match' ? 'block' : 'none' }}
          >
            <JobMatchOrb lang={lang} t={t} />
          </div>
        </div>
      </div>
    </Modal>
  )
}
