// 이 도구가 네트워크에서 읽는 것은 모두 여기를 지난다.
// CSS 읽기는 get()을 부르고, Chrome은 startProxy() 뒤에서 뜬다.
import dns from 'node:dns/promises'
import http from 'node:http'
import https from 'node:https'
import net from 'node:net'
import zlib from 'node:zlib'

export const LIMITS = {
  redirects: 3,
  fileBytes: 3 * 1024 * 1024, // 파일 하나. 압축을 푼 크기
  pageBytes: 40 * 1024 * 1024, // Chrome이 한 페이지에서 받을 수 있는 전부
  timeoutMs: 15000,
}

export class ThemeError extends Error {
  constructor(code, detail = '') {
    super(detail ? `${code}: ${detail}` : code)
    this.code = code
    this.detail = detail
  }
}

const privateV4 = new net.BlockList()
for (const [base, bits] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
])
  privateV4.addSubnet(base, bits, 'ipv4')

// 2000::/3만 바깥 주소다. 그 안에서도 아래 범위는 다른 주소를 품고 있거나 실제 호스트가 아니다.
const globalV6 = new net.BlockList()
globalV6.addSubnet('2000::', 3, 'ipv6')
const oddV6 = new net.BlockList()
for (const [base, bits] of [
  ['2001::', 23],
  ['2001:db8::', 32],
  ['2002::', 16],
  ['3fff::', 20],
])
  oddV6.addSubnet(base, bits, 'ipv6')

export function isPublicAddress(address) {
  const kind = net.isIP(address)
  if (kind === 4) return !privateV4.check(address, 'ipv4')
  if (kind === 6) return globalV6.check(address, 'ipv6') && !oddV6.check(address, 'ipv6')
  return false
}

export function parseUrl(input, base) {
  let url
  try {
    url = new URL(input, base)
  } catch {
    throw new ThemeError('bad-url', String(input).slice(0, 200))
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new ThemeError('bad-scheme', url.protocol)
  if (url.username || url.password) throw new ThemeError('bad-url', 'user:password@')
  return url
}

const defaultLookup = (host) => dns.lookup(host, { all: true, verbatim: true })

// 검사를 마친 주소를 돌려준다. 부르는 쪽은 이름이 아니라 이 주소로 연결한다.
// 그래야 DNS가 두 번째에 사설망 주소를 답해도 소용이 없다.
export async function publicAddress(hostname, lookup = defaultLookup) {
  const host = hostname.replace(/^\[|\]$/g, '')
  if (net.isIP(host)) {
    if (!isPublicAddress(host)) throw new ThemeError('private-address', host)
    return { address: host, family: net.isIP(host) }
  }
  let found
  try {
    found = await lookup(host)
  } catch {
    throw new ThemeError('no-host', host)
  }
  const open = found.find((entry) => isPublicAddress(entry.address))
  if (!open) throw new ThemeError('private-address', host)
  return open
}

async function requestOnce(url, { accept, lookup, limits, signal, request }) {
  const { address, family } = await publicAddress(url.hostname, lookup)
  const send = request ?? (url.protocol === 'https:' ? https.request : http.request)
  return new Promise((resolve, reject) => {
    const req = send(
      url,
      {
        signal,
        agent: false,
        lookup: (_host, options, done) => (options.all ? done(null, [{ address, family }]) : done(null, address, family)),
        headers: {
          'user-agent': 'Mozilla/5.0 (compatible; theme-reader)',
          accept,
          'accept-encoding': 'gzip, deflate, br',
        },
      },
      (res) => {
        const status = res.statusCode
        if (status >= 300 && status < 400 && res.headers.location) {
          res.destroy()
          resolve({ location: res.headers.location })
          return
        }
        if (status !== 200) {
          res.destroy()
          reject(new ThemeError('bad-status', `${status} ${url.host}`))
          return
        }
        const unzip = { gzip: zlib.createGunzip, br: zlib.createBrotliDecompress, deflate: zlib.createInflate }[res.headers['content-encoding']]
        const body = unzip ? res.pipe(unzip()) : res
        const chunks = []
        let size = 0
        body.on('data', (chunk) => {
          size += chunk.length
          if (size > limits.fileBytes) {
            res.destroy()
            if (body !== res) body.destroy()
            reject(new ThemeError('too-big', url.host))
            return
          }
          chunks.push(chunk)
        })
        body.on('end', () => resolve({ type: res.headers['content-type'] ?? '', text: Buffer.concat(chunks).toString('utf8') }))
        body.on('error', reject)
        res.on('error', reject)
      },
    )
    req.on('error', reject)
    req.end()
  })
}

export async function get(input, { accept = '*/*', lookup, limits = LIMITS, signal, request } = {}) {
  const deadline = AbortSignal.timeout(limits.timeoutMs)
  const either = signal ? AbortSignal.any([signal, deadline]) : deadline
  let url = parseUrl(input)
  for (let hop = 0; ; hop++) {
    let answer
    try {
      answer = await requestOnce(url, { accept, lookup, limits, signal: either, request })
    } catch (error) {
      if (error instanceof ThemeError) throw error
      if (either.aborted) throw new ThemeError('timeout', url.host)
      throw new ThemeError('no-answer', `${url.host} ${error.code ?? error.message}`)
    }
    if (!answer.location) return { ...answer, url: url.href }
    if (hop >= limits.redirects) throw new ThemeError('too-many-redirects', url.host)
    const next = parseUrl(answer.location, url)
    if (url.protocol === 'https:' && next.protocol === 'http:') throw new ThemeError('downgrade', next.host)
    url = next
  }
}

// Chrome이 쓰는 로컬 프록시. Chrome은 이름을 스스로 풀지 않으므로 리다이렉트, 스크립트, 딸린 파일이
// 모두 같은 주소 검사를 받고 받은 크기도 함께 센다.
export async function startProxy({ lookup, limits = LIMITS, request = http.request } = {}) {
  const sockets = new Set()
  let bytes = 0
  let stopped = null
  const track = (socket) => {
    sockets.add(socket)
    socket.on('close', () => sockets.delete(socket))
    socket.on('error', () => socket.destroy())
  }
  const count = (socket) =>
    socket.on('data', (chunk) => {
      bytes += chunk.length
      if (bytes > limits.pageBytes && !stopped) {
        stopped = new ThemeError('too-big')
        for (const open of sockets) open.destroy()
      }
    })

  const server = http.createServer(async (req, res) => {
    try {
      if (stopped) throw stopped
      const url = parseUrl(req.url)
      if (url.protocol !== 'http:') throw new ThemeError('bad-scheme', url.protocol)
      const { address, family } = await publicAddress(url.hostname, lookup)
      const headers = { ...req.headers, host: url.host }
      delete headers['proxy-connection']
      const out = request(
        url,
        { method: req.method, headers, agent: false, lookup: (_h, options, done) => (options.all ? done(null, [{ address, family }]) : done(null, address, family)) },
        (answer) => {
          res.writeHead(answer.statusCode, answer.headers)
          answer.pipe(res)
        },
      )
      out.on('socket', (socket) => {
        track(socket)
        count(socket)
      })
      out.on('error', () => res.destroy())
      req.pipe(out)
    } catch {
      res.writeHead(403).end()
    }
  })
  server.on('connection', track)
  server.on('connect', async (req, client, head) => {
    try {
      if (stopped) throw stopped
      const url = parseUrl(`https://${req.url}`)
      const { address } = await publicAddress(url.hostname, lookup)
      const remote = net.connect(Number(url.port) || 443, address, () => {
        client.write('HTTP/1.1 200 OK\r\n\r\n')
        remote.write(head)
        remote.pipe(client)
        client.pipe(remote)
      })
      track(remote)
      count(remote)
      remote.on('close', () => client.destroy())
      client.on('close', () => remote.destroy())
    } catch {
      client.end('HTTP/1.1 403 Forbidden\r\n\r\n')
    }
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return {
    port: server.address().port,
    get stopped() {
      return stopped
    },
    close() {
      for (const open of sockets) open.destroy()
      return new Promise((resolve) => server.close(resolve))
    },
  }
}
