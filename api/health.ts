import { getGeminiConfig, loadKbDocs } from '../_lib/syamAi.js'

export async function GET(): Promise<Response> {
  const { apiKey, model } = getGeminiConfig()
  const kbCount = loadKbDocs().length
  return new Response(
    JSON.stringify({
      ok: true,
      runtime: 'vercel-function',
      ai_configured: Boolean(apiKey),
      model,
      kb_docs: kbCount,
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    },
  )
}
