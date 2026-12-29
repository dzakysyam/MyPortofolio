import type { Lang } from '../api/types'

export interface SourceCitation {
  id: string
  title: string
  url: string
  category: string
}

export interface ChatTurn {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: SourceCitation[]
  error?: string
}

export interface JobFitResult {
  overall_score: number
  breakdown: { category: string; weight_pct: number; score_pct: number }[]
  matched_skills: string[]
  skill_gaps: string[]
  mandatory_unmet: string[]
  evaluations: {
    category: string
    label: string
    mandatory: boolean
    status: 'MATCHED' | 'PARTIAL' | 'UNVERIFIED'
    evidence_ids: string[]
  }[]
  relevant_projects: { id: string; title: string; url: string; category: string }[]
  relevant_experience: { id: string; title: string; url: string; category: string }[]
  summary: string
  disclaimer: string
}

export class AiApiError extends Error {
  code: string
  status: number
  constructor(status: number, code: string, message?: string) {
    super(message || code)
    this.status = status
    this.code = code
  }
}

const API_BASE = (
  (import.meta as unknown as { env?: { VITE_AI_API_URL?: string } }).env
    ?.VITE_AI_API_URL || ''
).replace(/\/+$/, '')

export function aiEndpoint(path: string) {
  return `${API_BASE}${path}`
}

export function safeUrl(url: string): string | null {
  const trimmed = url.trim()
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    (trimmed.startsWith('/') && !trimmed.startsWith('//'))
  ) {
    return trimmed
  }
  return null
}

export async function streamAskSyam(opts: {
  message: string
  history: { role: 'user' | 'assistant'; content: string }[]
  lang: Lang
  signal: AbortSignal
  onSources: (sources: SourceCitation[]) => void
  onDelta: (text: string) => void
}) {
  const res = await fetch(aiEndpoint('/api/ai/chat'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify({
      message: opts.message,
      history: opts.history,
      lang: opts.lang,
    }),
    signal: opts.signal,
  })

  if (!res.ok) {
    let code = 'api_error'
    try {
      const data = await res.json()
      code = data?.error?.code || code
    } catch {
      /* non-JSON response (e.g. static host 404) */
      if (res.status === 404 || res.status === 405) code = 'backend_unavailable'
    }
    throw new AiApiError(res.status, code)
  }

  const ct = res.headers.get('content-type') || ''
  if (!ct.includes('text/event-stream') || !res.body) {
    throw new AiApiError(502, 'backend_unavailable')
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let currentEvent = 'message'

  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    let idx: number
    while ((idx = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, idx).replace(/\r$/, '')
      buffer = buffer.slice(idx + 1)
      if (!line) {
        currentEvent = 'message'
        continue
      }
      if (line.startsWith('event:')) {
        currentEvent = line.slice(6).trim()
      } else if (line.startsWith('data:')) {
        const raw = line.slice(5).trim()
        if (!raw) continue
        try {
          const parsed = JSON.parse(raw)
          if (currentEvent === 'sources' && Array.isArray(parsed)) {
            opts.onSources(parsed as SourceCitation[])
          } else if (currentEvent === 'delta' && typeof parsed.text === 'string') {
            opts.onDelta(parsed.text)
          } else if (currentEvent === 'error') {
            throw new AiApiError(502, parsed.code || 'stream_error')
          }
        } catch (err) {
          if (err instanceof AiApiError) throw err
        }
      }
    }
  }
}

export async function analyzeJobFit(opts: {
  description: string
  lang: Lang
  signal: AbortSignal
}): Promise<JobFitResult> {
  const res = await fetch(aiEndpoint('/api/ai/job-fit'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      description: opts.description,
      lang: opts.lang,
    }),
    signal: opts.signal,
  })

  if (!res.ok) {
    let code = 'api_error'
    try {
      const data = await res.json()
      code = data?.error?.code || code
    } catch {
      if (res.status === 404 || res.status === 405) code = 'backend_unavailable'
    }
    throw new AiApiError(res.status, code)
  }

  const ct = res.headers.get('content-type') || ''
  if (!ct.includes('application/json')) {
    throw new AiApiError(502, 'backend_unavailable')
  }
  return (await res.json()) as JobFitResult
}

export function formatAiError(err: unknown, lang: Lang): string {
  if (err instanceof AiApiError) {
    if (err.code === 'ai_not_configured') {
      return lang === 'en'
        ? 'AI provider is not configured on the server yet (set GEMINI_API_KEY or OPENAI_API_KEY).'
        : 'Penyedia AI belum dikonfigurasi di server (atur GEMINI_API_KEY atau OPENAI_API_KEY).'
    }
    if (err.code === 'backend_unavailable') {
      return lang === 'en'
        ? 'AI backend service is currently unreachable. Connect VITE_AI_API_URL to the Rust backend.'
        : 'Layanan backend AI belum terhubung. Atur VITE_AI_API_URL ke server backend Rust.'
    }
    if (err.code === 'rate_limit' || err.code === 'waf_rate_limit') {
      return lang === 'en'
        ? 'Too many requests. Please wait a few minutes before trying again.'
        : 'Terlalu banyak permintaan. Tunggu beberapa menit lalu coba lagi.'
    }
    if (err.code.startsWith('waf_') || err.code === 'prompt_injection') {
      return lang === 'en'
        ? 'Request was blocked by security policy.'
        : 'Permintaan diblokir oleh kebijakan keamanan.'
    }
    if (err.code === 'validation') {
      return lang === 'en'
        ? 'Please enter a valid message or job description.'
        : 'Masukkan teks pertanyaan atau deskripsi lowongan yang valid.'
    }
  }
  return lang === 'en'
    ? 'Unable to reach Syam AI right now. Please retry.'
    : 'Gagal terhubung ke Syam AI saat ini. Silakan coba lagi.'
}
