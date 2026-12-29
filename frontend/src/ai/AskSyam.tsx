import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowUp, Check, Copy } from '../lib/icons'
import type { Lang, Translate } from '../api/types'
import ThoughtLine from './ThoughtLine'
import {
  formatAiError,
  safeUrl,
  streamAskSyam,
  type ChatTurn,
  type SourceCitation,
} from './client'

function sanitizeAnswer(text: string): string {
  return text
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/[\u2014\u2013]/g, ', ')
    .replace(/^#+\s*/gm, '')
    .trimEnd()
    .replace(/\.+$/, '')
}
const SUGGESTIONS_ID = [
  'Apa pengalaman Syam dalam Machine Learning?',
  'Ceritakan proyek PETRUG dan hasil evaluasinya',
  'Apa pengalaman Syam di bidang analisis data?',
]

const SUGGESTIONS_EN = [
  "What is Syam's experience in Machine Learning?",
  'Tell me about the PETRUG project and its results',
  "What is Syam's experience in data analysis?",
]

export default function AskSyam({ lang, t }: { lang: Lang; t: Translate }) {
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const [activeBotId, setActiveBotId] = useState<string | null>(null)
  const [traceSteps, setTraceSteps] = useState<Record<string, string[]>>({})
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [lastPrompt, setLastPrompt] = useState('')
  const abortRef = useRef<AbortController | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    listRef.current?.scrollTo({
      top: listRef.current.scrollHeight,
      behavior: 'smooth',
    })
  }, [turns, busy])

  useEffect(() => () => abortRef.current?.abort(), [])

  async function send(text: string) {
    const clean = text.trim()
    if (!clean || busy) return
    setLastPrompt(clean)
    setInput('')

    const userId = `u-${Date.now()}`
    const botId = `a-${Date.now() + 1}`
    const history = turns
      .filter((x) => !x.error && x.content.trim())
      .slice(-6)
      .map((x) => ({ role: x.role, content: x.content }))

    setTurns((prev) => [
      ...prev,
      { id: userId, role: 'user', content: clean },
      { id: botId, role: 'assistant', content: '', sources: [] },
    ])
    setActiveBotId(botId)
    setTraceSteps((prev) => ({
      ...prev,
      [botId]: [
        t('Membaca pertanyaan', 'Reading the question'),
        t('Mencari bukti portofolio', 'Searching portfolio evidence'),
      ],
    }))

    const ac = new AbortController()
    abortRef.current = ac
    setBusy(true)

    try {
      let drafted = false
      await streamAskSyam({
        message: clean,
        history,
        lang,
        signal: ac.signal,
        onSources: (sources: SourceCitation[]) => {
          setTurns((prev) =>
            prev.map((x) => (x.id === botId ? { ...x, sources } : x)),
          )
          setTraceSteps((prev) => ({
            ...prev,
            [botId]: [
              t('Membaca pertanyaan', 'Reading the question'),
              t(
                `Menemukan ${sources.length} referensi`,
                `Found ${sources.length} references`,
              ),
              t('Menyusun jawaban', 'Drafting answer'),
            ],
          }))
        },
        onDelta: (delta: string) => {
          if (!drafted) {
            drafted = true
          }
          setTurns((prev) =>
            prev.map((x) =>
              x.id === botId ? { ...x, content: x.content + delta } : x,
            ),
          )
        },
      })
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        setTurns((prev) =>
          prev.map((x) =>
            x.id === botId && !x.content
              ? {
                  ...x,
                  content: t('Generasi dihentikan.', 'Generation stopped.'),
                }
              : x,
          ),
        )
      } else {
        const msg = formatAiError(err, lang)
        setTurns((prev) =>
          prev.map((x) => (x.id === botId ? { ...x, error: msg } : x)),
        )
      }
    } finally {
      abortRef.current = null
      setActiveBotId(null)
      setBusy(false)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void send(input)
  }

  function stop() {
    abortRef.current?.abort()
  }

  function reset() {
    abortRef.current?.abort()
    setTurns([])
    setInput('')
    setBusy(false)
  }

  async function copyAnswer(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 1800)
    } catch {
      /* clipboard unavailable */
    }
  }

  const suggestions = lang === 'en' ? SUGGESTIONS_EN : SUGGESTIONS_ID

  return (
    <div className="syam-ai-chat">
      <div className="syam-ai-chat-head">
        <div className="syam-ai-brand">
          <span className="syam-ai-avatar" aria-hidden="true">
            <svg
              viewBox="0 0 40 40"
              fill="none"
              stroke="#d7261e"
              strokeWidth="6.4"
              strokeLinejoin="miter"
            >
              <path d="M16 8 4 20l12 12M24 8l12 12-12 12" />
            </svg>
          </span>
          <div>
            <strong>Ask Syam</strong>
            <small>{t('Asisten Portofolio AI', 'AI Portfolio Assistant')}</small>
          </div>
        </div>
        <div className="syam-ai-head-actions">
          <span className="syam-ai-status">
            <i />
            {t('Online', 'Online')}
          </span>
          {turns.length > 0 && (
            <button
              type="button"
              className="syam-ai-textbtn"
              onClick={reset}
            >
              {t('Reset', 'Reset')}
            </button>
          )}
        </div>
      </div>

      <div className="syam-ai-messages" ref={listRef}>
        <div className="syam-ai-bubble bot">
          {t(
            'Silakan tanyakan seputar pengalaman, proyek, atau keahlian Syam',
            'Ask anything about Syam experience, projects, or skills',
          )}
        </div>

        {turns.map((turn) => (
          <div key={turn.id} className={`syam-ai-bubble ${turn.role}`}>
            {turn.error ? (
              <div className="syam-ai-error">
                <p>{turn.error}</p>
                <button
                  type="button"
                  className="syam-ai-chip"
                  onClick={() => lastPrompt && void send(lastPrompt)}
                >
                  {t('Coba lagi', 'Retry')}
                </button>
              </div>
            ) : (
              <>
                {turn.role === 'assistant' && (
                  <ThoughtLine
                    working={busy && activeBotId === turn.id}
                    steps={traceSteps[turn.id] || []}
                    label={t('Memikirkan…', 'Thinking…')}
                    doneLabel={t('Dipikirkan selama', 'Thought for')}
                    collapsible
                    collapseOnSettle
                    showTimer
                  />
                )}
                {turn.content && (
                  <div className="syam-ai-text">
                    {turn.role === 'assistant'
                      ? sanitizeAnswer(turn.content)
                      : turn.content}
                  </div>
                )}
                {turn.role === 'assistant' && turn.sources && turn.sources.length > 0 && (
                  <div className="syam-ai-sources">
                    <small>{t('Sumber informasi', 'Sources')}</small>
                    <div className="syam-ai-source-list">
                      {turn.sources.map((s) => {
                        const href = safeUrl(s.url)
                        return href ? (
                          <a
                            key={s.id}
                            href={href}
                            target={href.startsWith('http') ? '_blank' : undefined}
                            rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
                            className="syam-ai-source-pill"
                          >
                            {s.title}
                          </a>
                        ) : (
                          <span key={s.id} className="syam-ai-source-pill">
                            {s.title}
                          </span>
                        )
                      })}
                    </div>
                  </div>
                )}
                {turn.role === 'assistant' && turn.content && !busy && (
                  <div className="syam-ai-msg-tools">
                    <button
                      type="button"
                      className="syam-ai-textbtn"
                      onClick={() => void copyAnswer(turn.id, sanitizeAnswer(turn.content))}
                    >
                      {copiedId === turn.id ? <Check /> : <Copy />}
                      {copiedId === turn.id ? t('Tersalin', 'Copied') : t('Salin', 'Copy')}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        ))}

        {turns.length === 0 && (
          <div className="syam-ai-suggestions">
            <small>{t('Contoh pertanyaan', 'Suggested questions')}</small>
            {suggestions.map((q) => (
              <button
                key={q}
                type="button"
                className="syam-ai-suggest"
                onClick={() => void send(q)}
              >
                {q}
              </button>
            ))}
          </div>
        )}
      </div>

      <form className="syam-ai-composer" onSubmit={onSubmit}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={1500}
          placeholder={t('Tanyakan apa saja tentang Syam...', 'Ask anything about Syam...')}
          aria-label={t('Pertanyaan untuk Syam AI', 'Question for Syam AI')}
          disabled={busy}
        />
        {busy ? (
          <button
            type="button"
            className="syam-ai-stop"
            onClick={stop}
            aria-label={t('Hentikan', 'Stop')}
          >
            {t('Stop', 'Stop')}
          </button>
        ) : (
          <button
            type="submit"
            className="syam-ai-send"
            disabled={!input.trim()}
            aria-label={t('Kirim', 'Send')}
          >
            <ArrowUp />
          </button>
        )}
      </form>
    </div>
  )
}
