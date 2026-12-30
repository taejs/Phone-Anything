// 정확한 쪽. 이미 설치된 Chrome을 빈 프로필로 띄우고 파이프로 말을 건다.
// 설치할 것도, 열어 둘 디버깅 포트도 없다.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { LIMITS, parseUrl, publicAddress, startProxy, ThemeError } from './guard.js'
import { samplePage } from './page.js'

export function findChrome(env = process.env, platform = process.platform) {
  if (env.CHROME_PATH) return existsSync(env.CHROME_PATH) ? env.CHROME_PATH : null
  const places =
    {
      darwin: ['Google Chrome', 'Chromium', 'Microsoft Edge', 'Brave Browser'].flatMap((app) =>
        ['/Applications', `${env.HOME}/Applications`].map((dir) => `${dir}/${app}.app/Contents/MacOS/${app}`),
      ),
      win32: [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA]
        .filter(Boolean)
        .flatMap((dir) => [`${dir}\\Google\\Chrome\\Application\\chrome.exe`, `${dir}\\Microsoft\\Edge\\Application\\msedge.exe`]),
    }[platform] ??
    (env.PATH ?? '').split(':').flatMap((dir) => ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'].map((bin) => path.join(dir, bin)))
  return places.find((place) => existsSync(place)) ?? null
}

function connect(child) {
  const waiting = new Map()
  const listeners = new Set()
  let id = 0
  let rest = ''
  child.stdio[4].setEncoding('utf8')
  child.stdio[4].on('data', (chunk) => {
    const parts = (rest + chunk).split('\0')
    rest = parts.pop()
    for (const part of parts) {
      const message = JSON.parse(part)
      if (message.id) {
        const { resolve, reject } = waiting.get(message.id)
        waiting.delete(message.id)
        if (message.error) reject(new ThemeError('chrome', message.error.message))
        else resolve(message.result)
      } else for (const listen of listeners) listen(message)
    }
  })
  const fail = () => {
    for (const { reject } of waiting.values()) reject(new ThemeError('chrome', 'closed'))
    waiting.clear()
  }
  child.on('exit', fail)
  child.on('error', fail)
  child.stdio[3].on('error', fail)
  return {
    send: (method, params = {}, sessionId) =>
      new Promise((resolve, reject) => {
        waiting.set(++id, { resolve, reject })
        child.stdio[3].write(`${JSON.stringify({ id, method, params, sessionId })}\0`)
      }),
    listen: (listener) => listeners.add(listener),
  }
}

const sleep = (ms) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms).unref()
  })

export async function readWithChrome(input, { chrome = findChrome(), lookup, limits = LIMITS, request } = {}) {
  if (!chrome) throw new ThemeError('no-chrome')
  const url = parseUrl(input)
  await publicAddress(url.hostname, lookup)
  const profile = await mkdtemp(path.join(tmpdir(), 'phone-theme-'))
  const proxy = await startProxy({ lookup, limits, request })
  const child = spawn(
    chrome,
    [
      '--headless=new',
      '--remote-debugging-pipe',
      `--user-data-dir=${profile}`,
      `--proxy-server=http://127.0.0.1:${proxy.port}`,
      '--proxy-bypass-list=<-loopback>',
      '--force-webrtc-ip-handling-policy=disable_non_proxied_udp',
      '--disable-quic',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-sync',
      '--disable-background-networking',
      '--disable-features=NetworkTimeServiceQuerying,OptimizationHints,MediaRouter',
      '--disable-component-update',
      '--disable-default-apps',
      '--use-mock-keychain',
      '--password-store=basic',
      '--mute-audio',
      '--hide-scrollbars',
      '--blink-settings=imagesEnabled=false',
      '--window-size=1280,900',
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] },
  )
  const { send, listen } = connect(child)
  let timer
  try {
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new ThemeError('timeout', url.host)), limits.timeoutMs * 2)
    })
    return await Promise.race([
      timeout,
      (async () => {
        const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
        const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
        const tab = (method, params) => send(method, params, sessionId)
        await tab('Browser.setDownloadBehavior', { behavior: 'deny' }).catch(() => {})
        await tab('Page.enable')
        await tab('Network.enable')
        await tab('Network.setBlockedURLs', { urls: ['*.woff', '*.woff2', '*.ttf', '*.otf', '*.mp4', '*.webm'] })
        await tab('Emulation.setEmulatedMedia', {
          features: [
            { name: 'prefers-color-scheme', value: 'light' },
            { name: 'prefers-reduced-motion', value: 'reduce' },
          ],
        })
        let status = 0
        let idle
        const settled = new Promise((resolve) => {
          idle = resolve
        })
        listen(({ method, params }) => {
          if (method === 'Network.responseReceived' && params.type === 'Document' && params.frameId === targetId) status = params.response.status
          if (method === 'Page.loadEventFired') idle()
        })
        const { errorText } = await tab('Page.navigate', { url: url.href })
        if (proxy.stopped) throw proxy.stopped
        if (errorText) throw new ThemeError('no-answer', `${url.host} ${errorText}`)
        await Promise.race([settled, sleep(limits.timeoutMs * 0.7)])
        await sleep(1200) // 스크립트로 그리는 페이지는 load 뒤에 채워진다
        if (proxy.stopped) throw proxy.stopped
        if (status >= 400) throw new ThemeError('bad-status', `${status} ${url.host}`)
        const { result, exceptionDetails } = await tab('Runtime.evaluate', { expression: `(${samplePage})()`, returnByValue: true })
        if (exceptionDetails) throw new ThemeError('chrome', exceptionDetails.exception?.description ?? exceptionDetails.text)
        return JSON.parse(result.value)
      })(),
    ])
  } finally {
    clearTimeout(timer)
    child.kill('SIGKILL')
    await Promise.race([new Promise((resolve) => child.once('exit', resolve)), sleep(2000)])
    await proxy.close()
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {})
  }
}
