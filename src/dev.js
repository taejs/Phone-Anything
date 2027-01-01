// 고치면 바로 보이는 미리보기 서버. 이 컴퓨터에서만 열린다.

import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { bundle, page, paperFiles, playerCss, storyScript } from './build.js'
import { explain } from './messages.js'
import { hasErrors, readWork, themeReports, WorkError } from './work.js'

const TYPES = { '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf' }
const LISTEN = `new EventSource('__changes').onmessage = () => location.reload()\n`

const escape = (text) => text.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])

/** 틀린 줄을 고칠 때까지 폰 대신 보여 주는 쪽. */
function errorPage(work) {
  const lang = work.stories[0].story.lang
  const rows = [...work.stories.map((s) => [s.name, s.problems, s.source]), ...themeReports(work).map(([name, problems]) => [name, problems, ''])].flatMap(([name, problems, source]) =>
    problems.filter((p) => p.level === 'error').map((p) => `<li><b>${name}:${p.line}</b> ${escape(explain(p, lang))}<pre>${escape(source.split('\n')[p.line - 1] ?? '')}</pre></li>`))
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Phone-Anything</title>
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:46rem;margin:2rem auto;padding:0 1rem;color:#1c2420;background:#eceee8}li{margin-bottom:1rem}pre{margin:.25rem 0;padding:.5rem;background:#f8f9f5;overflow-x:auto}</style>
<h1>${lang === 'ko' ? '먼저 고칠 줄' : 'Lines to fix first'}</h1><ol>${rows.join('')}</ol><script>${LISTEN}</script>`
}

/** @param {string} dir @param {{port?: number, theme?: string}} options @returns {Promise<{url: string, close: () => void}>} */
export function dev(dir, { port = 4173, theme } = {}) {
  /** @type {Set<http.ServerResponse>} */
  const listeners = new Set()
  const server = http.createServer((request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost')
    const send = (type, body, status = 200) => response.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' }).end(body)
    try {
      if (pathname === '/__changes') {
        response.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' }).write('\n')
        listeners.add(response)
        request.on('close', () => listeners.delete(response))
        return
      }
      if (pathname === '/player.js') return send('text/javascript; charset=utf-8', bundle() + LISTEN)
      if (pathname === '/player.css') return send('text/css; charset=utf-8', playerCss())
      const paper = paperFiles.get(pathname.slice(1))
      if (paper) return send('image/webp', fs.readFileSync(paper))
      const work = readWork(dir, { theme })
      if (pathname === '/story.js') return send('text/javascript; charset=utf-8', storyScript(work.stories.map((s) => s.story), { dev: true }))
      if (pathname === '/' || pathname === '/index.html') return send('text/html; charset=utf-8', hasErrors(work) ? errorPage(work) : page(work.stories.map((s) => s.story), work.theme, { appThemes: work.appThemes }))
      const file = decodeURIComponent(pathname.slice(1))
      if (work.files.includes(file)) return send(TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream', fs.readFileSync(path.join(dir, file)))
      send('text/plain', 'not found', 404)
    } catch (cause) {
      send('text/plain; charset=utf-8', cause instanceof WorkError ? cause.message : String(cause.message), 500)
    }
  })

  let timer
  const changed = (_, name) => {
    if (name && /(^|[\\/])(dist|node_modules|\.git)([\\/]|$)/.test(String(name))) return
    clearTimeout(timer)
    timer = setTimeout(() => listeners.forEach((response) => response.write('data: change\n\n')), 80)
  }
  const watchers = [fs.watch(dir, { recursive: true }, changed), ...(theme ? [fs.watch(theme, changed)] : [])]

  return new Promise((resolve, reject) => {
    server.on('error', (cause) => (/** @type {any} */ (cause).code === 'EADDRINUSE' && port < 65535 ? server.listen(++port, '127.0.0.1') : reject(cause)))
    server.on('listening', () => resolve({ url: `http://localhost:${port}/`, close: () => (watchers.forEach((w) => w.close()), listeners.forEach((r) => r.end()), server.close()) }))
    server.listen(port, '127.0.0.1')
  })
}
