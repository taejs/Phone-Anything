import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import http from 'node:http'
import { test } from 'node:test'
import { findChrome, readWithChrome } from '../chrome.js'
import { contrasts, toTheme } from '../theme.js'

const fixture = (name) => readFile(new URL(`fixtures/${name}`, import.meta.url), 'utf8')

// shop.test는 바깥 주소인 척하고 이 컴퓨터의 서버로 간다. 페이지는 사설망 주소로 가는 여러 길을 찔러 본다.
test('Chrome으로 읽고, 페이지가 사설망을 부르지 못한다', { skip: findChrome() ? false : 'Chrome이 없습니다', timeout: 60000 }, async () => {
  const [html, css] = await Promise.all([fixture('shop.html'), fixture('shop.css')])
  const seen = []
  let port
  const server = http.createServer((req, res) => {
    seen.push(`${req.headers.host}${req.url}`)
    const own = `127.0.0.1:${port}`
    const probe = `<iframe src="http://${own}/frame"></iframe><script>
      fetch('http://${own}/fetch', { mode: 'no-cors' }).catch(() => {}); fetch('http://localhost:${port}/name', { mode: 'no-cors' }).catch(() => {});
      fetch('/jump', { mode: 'no-cors' }).catch(() => {}); try { new WebSocket('ws://${own}/socket') } catch {}
    </script>`
    if (req.url === '/') res.writeHead(200, { 'content-type': 'text/html' }).end(html.replace('</body>', `${probe}</body>`))
    else if (req.url === '/shop.css') res.writeHead(200, { 'content-type': 'text/css' }).end(css)
    else if (req.url === '/jump') res.writeHead(302, { location: `http://${own}/landed` }).end()
    else res.writeHead(404).end()
  })
  server.on('upgrade', (req, socket) => {
    seen.push(`${req.headers.host}${req.url}`)
    socket.destroy()
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  port = server.address().port
  const lookup = async (host) => [{ address: host === 'shop.test' ? '93.184.215.14' : '127.0.0.1', family: 4 }]
  const request = (url, options, done) => http.request({ host: '127.0.0.1', port, path: url.pathname, headers: options.headers, agent: false }, done)
  try {
    const theme = toTheme(await readWithChrome('http://shop.test/', { lookup, request }))
    assert.equal(theme.color.background, '#fdf8f0')
    assert.equal(theme.color.text, '#18201c')
    assert.equal(theme.color.accent, '#1d7c50')
    assert.equal(theme.radius.control, 10)
    assert.equal(theme.space, 9)
    for (const { ratio } of contrasts(theme)) assert.ok(ratio >= 4.5)
    assert.ok(seen.includes('shop.test/jump'), '페이지의 스크립트가 돌지 않았습니다')
    assert.deepEqual(
      seen.filter((one) => !one.startsWith('shop.test')),
      [],
    )
    assert.equal(seen.filter((one) => /woff|svg|\.png/.test(one)).length, 0)
  } finally {
    server.closeAllConnections()
    server.close()
  }
})
