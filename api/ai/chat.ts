import {
  buildChatSystemPrompt,
  checkRateLimit,
  containsSensitiveLeak,
  exceedsBodyLimit,
  getClientIp,
  getGeminiConfig,
  isAllowedOrigin,
  isPromptInjection,
  jsonError,
  loadKbDocs,
  refusalText,
  retrieve,
  toCitation,
  type ChatMessage,
} from '../_lib/syamAi'

export async function POST(request: Request): Promise<Response> {
  if (!isAllowedOrigin(request)) {
    return jsonError(403, 'forbidden_origin')
  }
  if (exceedsBodyLimit(request, 32 * 1024)) {
    return jsonError(413, 'payload_too_large')
  }
  if (!checkRateLimit(`chat:${getClientIp(request)}`, 20)) {
    return jsonError(429, 'rate_limit')
  }

  let body: { message?: string; history?: ChatMessage[]; lang?: string }
  try {
    body = (await request.json()) as {
      message?: string
      history?: ChatMessage[]
      lang?: string
    }
  } catch {
    return jsonError(400, 'validation')
  }

  const lang = body.lang === 'en' ? 'en' : 'id'
  const msg = (body.message || '').trim()
  if (!msg || msg.length > 1500) {
    return jsonError(400, 'validation')
  }

  const encoder = new TextEncoder()
  const sseEvent = (event: string, data: unknown) =>
    encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)

  const rawHistory = Array.isArray(body.history) ? body.history.slice(-6) : []
  const historyHasInjection = rawHistory.some(
    (m) => m && typeof m.content === 'string' && isPromptInjection(m.content),
  )

  if (isPromptInjection(msg) || historyHasInjection) {
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(sseEvent('sources', []))
        controller.enqueue(sseEvent('delta', { text: refusalText(lang) }))
        controller.enqueue(sseEvent('done', { ok: true }))
        controller.close()
      },
    })
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    })
  }

  const { apiKey, model } = getGeminiConfig()
  if (!apiKey) {
    return jsonError(503, 'ai_not_configured')
  }

  const docs = loadKbDocs()
  const hits = retrieve(docs, msg, 6)
  const retrievedDocs = hits.map((h) => h.doc)
  const citations = retrievedDocs.map(toCitation)

  const systemPrompt = buildChatSystemPrompt(lang, retrievedDocs)
  const contents = [
    ...rawHistory
      .filter((m) => m && typeof m.content === 'string' && m.content.trim())
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content.slice(0, 800) }],
      })),
    { role: 'user', parts: [{ text: `<user_question>\n${msg}\n</user_question>` }] },
  ]

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model,
  )}:streamGenerateContent?alt=sse`

  const upstream = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.25,
        maxOutputTokens: 650,
      },
    }),
  })

  if (!upstream.ok || !upstream.body) {
    return jsonError(502, 'ai_upstream_failed')
  }

  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(sseEvent('sources', citations))
      const reader = upstream.body!.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let emitted = ''

      try {
        while (true) {
          const { value, done } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split(/\r?\n/)
          buffer = lines.pop() ?? ''

          for (const line of lines) {
            const trimmed = line.trim()
            if (!trimmed.startsWith('data:')) continue
            const raw = trimmed.slice(5).trim()
            if (!raw || raw === '[DONE]') continue
            try {
              const parsed = JSON.parse(raw) as {
                candidates?: Array<{
                  content?: { parts?: Array<{ text?: string }> }
                }>
              }
              const parts = parsed.candidates?.[0]?.content?.parts || []
              for (const part of parts) {
                if (part.text) {
                  const safeChunk = part.text.replace(/\*\*/g, '').replace(/\*/g, '').replace(/[—–]/g, ',')
                  if (safeChunk) {
                    emitted += safeChunk
                    if (containsSensitiveLeak(emitted)) {
                      controller.enqueue(
                        sseEvent('delta', { text: '\n' + refusalText(lang) }),
                      )
                      controller.enqueue(sseEvent('done', { ok: true }))
                      controller.close()
                      return
                    }
                    controller.enqueue(sseEvent('delta', { text: safeChunk }))
                  }
                }
              }
            } catch {
              /* ignore partial SSE JSON */
            }
          }
        }
        controller.enqueue(sseEvent('done', { ok: true }))
      } catch {
        controller.enqueue(sseEvent('error', { error: 'stream_interrupted' }))
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  })
}
