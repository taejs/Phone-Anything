// Node 20+ · 공개할 때는 HTTPS 뒤에 둔다.
import http from 'node:http'
import { pathToFileURL } from 'node:url'
import { MAX_TOKENS, instructions } from '../../src/llm.js'

const LIMIT = 16384
const MODEL = 'gpt-5.4-mini'

export function proxy({ key, origins, endpoint = 'https://api.openai.com/v1/chat/completions' }) {
  if (!key || !origins.length) throw new Error('Set OPENAI_API_KEY and ALLOWED_ORIGINS')
  const counts = new Map()
  const timer = setInterval(() => counts.clear(), 60000)
  timer.unref()
  const server = http.createServer({ requestTimeout: 10000, connectionsCheckingInterval: 1000 }, async (req, res) => {
    const end = (status, text = '') => res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(text)
    const origin = req.headers.origin
    if (!origin || origin === 'null' || !origins.includes(origin)) return end(403)
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
    if (req.url !== '/chat') return end(404)
    if (req.method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Methods', 'POST')
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
      return end(204)
    }
    if (req.method !== 'POST') return end(405)
    const ip = req.socket.remoteAddress
    const count = counts.get(ip) ?? 0
    if (count >= 10) return end(429)
    counts.set(ip, count + 1)
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') return end(415)
    if (Number(req.headers['content-length']) > LIMIT) return end(413)
    let input
    try {
      const chunks = []
      let bytes = 0
      for await (const chunk of req) {
        bytes += chunk.length
        if (bytes > LIMIT) return end(413)
        chunks.push(chunk)
      }
      const data = JSON.parse(Buffer.concat(chunks).toString())
      if (typeof data.input !== 'string' || !data.input.trim() || Object.keys(data).length !== 1) return end(400)
      input = data.input
    } catch {
      return end(400)
    }
    try {
      const response = await fetch(endpoint, {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(16000),
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
        body: JSON.stringify({
          model: MODEL, max_completion_tokens: MAX_TOKENS,
          messages: [{ role: 'system', content: instructions }, { role: 'user', content: input }],
        }),
      })
      if (!response.ok) return end(502)
      const text = (await response.json()).choices?.[0]?.message?.content
      if (typeof text !== 'string' || text.length > 4096 || text.includes(key)) return end(502)
      end(200, JSON.stringify({ text }))
    } catch {
      end(502)
    }
  })
  server.once('close', () => clearInterval(timer))
  return server
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const origins = (process.env.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  proxy({ key: process.env.OPENAI_API_KEY, origins }).listen(8787, '127.0.0.1')
}
