import { make, ArrowUpRight } from '../lib/icons'
import type { Translate } from '../api/types'
import type { AiTab } from '../ai/SyamAIModal'
import '../ai/ai.css'

const ChatIcon = make(
  'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z',
)
const MatchIcon = make(
  'M4 7V5a1 1 0 0 1 1-1h2M20 7V5a1 1 0 0 0-1-1h-2M4 17v2a1 1 0 0 0 1 1h2M20 17v2a1 1 0 0 1-1 1h-2M11 11m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M16 16l-2.5-2.5',
)

export default function SyamAISection({
  t,
  openAi,
}: {
  t: Translate
  openAi: (tab: AiTab) => void
}) {
  return (
    <section id="ai" className="wrap syam-ai-section">
      <div className="syam-ai-section-head">
        <div className="eyebrow">
          <span>AI /</span> Syam AI
        </div>
        <h2>
          {t('Tanya &', 'Ask &')} <em>{t('cocokkan', 'match')}</em>
        </h2>
      </div>
      <div className="syam-ai-cards">
        <button
          type="button"
          className="syam-ai-card"
          onClick={() => openAi('ask')}
        >
          <span className="syam-ai-card-top">
            <span className="syam-ai-card-icon">
              <ChatIcon />
            </span>
            <ArrowUpRight />
          </span>
          <strong>Ask Syam</strong>
          <span className="syam-ai-card-sub">AI Digital Twin</span>
          <p>
            {t(
              'Asisten AI yang menjawab pertanyaan seputar pengalaman, keahlian, dan proyek berdasarkan sumber terverifikasi',
              'AI assistant that answers questions about experience, skills, and projects from verified portfolio evidence',
            )}
          </p>
          <span className="syam-ai-badge">RAG · LLM · Citations</span>
        </button>

        <button
          type="button"
          className="syam-ai-card"
          onClick={() => openAi('match')}
        >
          <span className="syam-ai-card-top">
            <span className="syam-ai-card-icon">
              <MatchIcon />
            </span>
            <ArrowUpRight />
          </span>
          <strong>Job Match</strong>
          <span className="syam-ai-card-sub">AI Job-Fit Analyzer</span>
          <p>
            {t(
              'Menganalisis kebutuhan lowongan pekerjaan dan mencocokkannya dengan kompetensi serta bukti proyek secara deterministik',
              'Analyzes job descriptions and scores competency fit against verified portfolio evidence deterministically',
            )}
          </p>
          <span className="syam-ai-badge">NLP · Semantic Search · Scoring</span>
        </button>
      </div>
    </section>
  )
}
