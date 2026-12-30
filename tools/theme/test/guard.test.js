import assert from 'node:assert/strict'
import http from 'node:http'
import net from 'node:net'
import { after, before, test } from 'node:test'
import zlib from 'node:zlib'
import { readSite } from '../css.js'
import { get, isPublicAddress, LIMITS, parseUrl, publicAddress, startProxy } from '../guard.js'
import { toTheme } from '../theme.js'

// 바깥 네트워크 대신 이 컴퓨터의 서버로 보낸다. 주소 검사는 그대로 지나야 여기까지 온다.
let server
let hits = []
const pages = {
  '/ok': (res) =>
    res
      .writeHead(200, { 'content-type': 'text/html' })
      .end('<style>body{background:#fafafa;color:#222}</style><link rel=stylesheet href="http://inside.test/x.css"><link rel=stylesheet href=/a.css><body>'),
  '/a.css': (res) => res.writeHead(200).end('a{color:#0055aa}'),
  '/to-private': (res) => res.writeHead(302, { location: 'http://192.168.0.1/' }).end(),
  '/to-name': (res) => res.writeHead(302, { location: 'http://inside.test/' }).end(),
  '/to-file': (res) => res.writeHead(302, { location: 'file:///etc/passwd' }).end(),
  '/loop': (res) => res.writeHead(302, { location: '/loop' }).end(),
  '/big': (res) => res.writeHead(200).end(Buffer.alloc(LIMITS.fileBytes + 1, 97)),
  '/bomb': (res) => res.writeHead(200, { 'content-encoding': 'gzip' }).end(zlib.gzipSync(Buffer.alloc(LIMITS.fileBytes * 4, 97))),
  '/slow': () => {},
  '/refused': (res) => res.writeHead(403).end(),
}
const lookup = async (host) => [{ address: host === 'inside.test' ? '10.0.0.5' : '93.184.215.14', family: 4 }]
const request = (url, options, done) => {
  hits.push(url.href)
  return http.request({ host: '127.0.0.1', port: server.address().port, path: url.pathname, headers: options.headers, signal: options.signal, agent: false }, done)
}
const net1 = { lookup, request }

before(async () => {
  server = http.createServer((req, res) => (pages[req.url] ?? ((r) => r.writeHead(404).end()))(res))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
})
after(() => {
  server.closeAllConnections()
  server.close()
})

test('바깥 주소만 통과한다', () => {
  for (const yes of ['8.8.8.8', '93.184.215.14', '172.32.0.1', '2606:4700::1111']) assert.equal(isPublicAddress(yes), true, yes)
  for (const no of [
    '127.0.0.1',
    '0.0.0.0',
    '10.1.2.3',
    '172.16.0.1',
    '192.168.1.1',
    '169.254.169.254',
    '100.64.0.1',
    '224.0.0.1',
    '255.255.255.255',
    '::',
    '::1',
    '::ffff:127.0.0.1',
    '::ffff:8.8.8.8',
    'fe80::1',
    'fc00::1',
    'fd12::1',
    '64:ff9b::7f00:1',
    '2002:7f00:1::',
    '2001:db8::1',
    'not-an-ip',
  ])
    assert.equal(isPublicAddress(no), false, no)
})

test('다르게 적은 사설망 주소도 막는다', async () => {
  for (const url of ['http://127.1/', 'http://2130706433/', 'http://0x7f.0.0.1/', 'http://0177.0.0.1/', 'http://[::1]/', 'http://[::ffff:7f00:1]/', 'http://localhost/']) {
    await assert.rejects(publicAddress(parseUrl(url).hostname), { code: 'private-address' }, url)
  }
  await assert.rejects(publicAddress('inside.test', lookup), { code: 'private-address' })
})

test('http와 https만 받는다', () => {
  for (const url of ['file:///etc/passwd', 'ftp://a.test/', 'data:text/html,x', 'javascript:1']) assert.throws(() => parseUrl(url), { code: 'bad-scheme' }, url)
  assert.throws(() => parseUrl('https://user:pw@a.test/'), { code: 'bad-url' })
  assert.throws(() => parseUrl('hello'), { code: 'bad-url' })
})

test('리다이렉트마다 다시 검사하고, 세 번까지만 따라간다', async () => {
  await assert.rejects(get('http://a.test/to-private', net1), { code: 'private-address' })
  await assert.rejects(get('http://a.test/to-name', net1), { code: 'private-address' })
  await assert.rejects(get('http://a.test/to-file', net1), { code: 'bad-scheme' })
  hits = []
  await assert.rejects(get('http://a.test/loop', net1), { code: 'too-many-redirects' })
  assert.equal(hits.length, LIMITS.redirects + 1)
  const secure = { lookup, request: (url, options, done) => request(new URL('http://a.test/to-name'), options, done) }
  await assert.rejects(get('https://a.test/', secure), { code: 'downgrade' })
})

test('너무 큰 응답은 압축을 풀면서도 끊는다', async () => {
  await assert.rejects(get('http://a.test/big', net1), { code: 'too-big' })
  await assert.rejects(get('http://a.test/bomb', net1), { code: 'too-big' })
})

test('답이 없거나 거절하면 멈춘다', async () => {
  await assert.rejects(get('http://a.test/slow', { ...net1, limits: { ...LIMITS, timeoutMs: 100 } }), { code: 'timeout' })
  await assert.rejects(get('http://a.test/refused', net1), { code: 'bad-status' })
})

test('페이지에 딸린 CSS도 같은 검사를 받는다', async () => {
  hits = []
  const theme = toTheme(await readSite('http://a.test/ok', net1))
  assert.deepEqual([theme.color.background, theme.color.accent], ['#fafafa', '#0055aa'])
  assert.deepEqual(hits, ['http://a.test/ok', 'http://a.test/a.css'])
})

test('Chrome이 쓰는 프록시도 사설망을 막는다', async () => {
  const proxy = await startProxy({ lookup })
  const { port } = server.address()
  const connect = (target) =>
    new Promise((resolve, reject) => {
      const socket = net.connect(proxy.port, '127.0.0.1', () => socket.write(`CONNECT ${target} HTTP/1.1\r\nHost: ${target}\r\n\r\n`))
      socket.once('data', (data) => resolve(String(data).split('\r\n')[0]))
      socket.once('error', reject)
    })
  const plain = (url) =>
    new Promise((resolve, reject) => http.get({ host: '127.0.0.1', port: proxy.port, path: url, agent: false }, (res) => resolve(res.resume().statusCode)).on('error', reject))
  hits = []
  try {
    assert.match(await connect(`127.0.0.1:${port}`), /403/)
    assert.match(await connect('inside.test:443'), /403/)
    assert.match(await connect('[::1]:443'), /403/)
    assert.equal(await plain(`http://127.0.0.1:${port}/ok`), 403)
    assert.equal(await plain('http://inside.test/'), 403)
  } finally {
    await proxy.close()
  }
})
