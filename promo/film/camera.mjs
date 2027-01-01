// 진짜 플레이어를 한 프레임씩 찍는다. 시계를 우리가 돌리므로 컴퓨터가 느려도 영상은 실제 속도로 나온다.

import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const here = path.dirname(fileURLToPath(import.meta.url))
export const root = path.join(here, '../..')
export const FPS = 30

/** Playwright는 레포에 두지 않는다. PLAYWRIGHT_DIR은 `npm i playwright`를 한 폴더다. */
export async function launch() {
  const dir = process.env.PLAYWRIGHT_DIR
  if (!dir) throw new Error('PLAYWRIGHT_DIR=<npm i playwright를 한 폴더>를 앞에 붙이세요. promo/README.md에 적혀 있습니다.')
  const { chromium } = createRequire(path.join(path.resolve(dir), 'x.js'))('playwright')
  return chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
}

/** @param {Record<string, string>} folders 주소의 첫 마디 → 폴더 */
export async function serve(folders) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' }
  const server = http.createServer((request, response) => {
    const [, first, ...rest] = decodeURIComponent(new URL(request.url ?? '/', 'http://x').pathname).split('/')
    const file = folders[first] && path.join(folders[first], rest.join('/') || 'index.html')
    if (!file || !fs.existsSync(file)) return response.writeHead(404).end()
    response.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' }).end(fs.readFileSync(file))
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', () => done(null)))
  return { url: `http://127.0.0.1:${/** @type {any} */ (server.address()).port}`, close: () => server.close() }
}

const ease = (t) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
const mix = (a, b, t) => Object.fromEntries(Object.keys(b).map((key) => [key, a[key] + (b[key] - a[key]) * t]))

/** 화면의 움직임을 우리 시계에 맞춘다. 브라우저의 시계로 두면 찍는 동안 다 지나가 버린다. */
const stepAnimations = (ms) => {
  const seen = window['seenAnimations'] ??= new Map()
  const live = document.getAnimations()
  for (const one of seen.keys()) if (!live.includes(one)) seen.delete(one)
  for (const one of live) {
    const at = seen.has(one) ? seen.get(one) + ms : 0
    seen.set(one, at)
    one.pause()
    if (at >= one.effect.getComputedTiming().endTime) one.finish()
    else one.currentTime = at
  }
}

export class Camera {
  /** @param {{browser: any, url: string, out: string, size?: [number, number], view?: {left: number, top: number}}} options */
  constructor({ browser, url, out, size = [1080, 1080], view = { left: 540, top: 445 } }) {
    Object.assign(this, { browser, url, out, size, frames: 0, sounds: [], caption: '', small: '' })
    this.cam = { x: 180, y: 200, scale: 2.2, ...view }
    this.move = null
    this.touch = null
    this.buzzAt = -1e9
    this.fade = null
    this.notice = -1
    this.watch = null
    this.quiet = false
  }

  get t() { return (this.frames * 1000) / FPS }

  async open() {
    const [width, height] = this.size
    const context = await this.browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })
    this.page = await context.newPage()
    this.page.on('pageerror', (error) => { throw error })
    await this.page.clock.install({ time: new Date('2026-01-07T23:40:00') })
    await this.page.goto(`${this.url}/film/stage.html`)
    await this.page.clock.pauseAt(new Date('2026-01-07T23:40:01'))
    this.cdp = await context.newCDPSession(this.page)
    fs.rmSync(this.out, { recursive: true, force: true })
    fs.mkdirSync(this.out, { recursive: true })
  }

  get phone() { return this.page.frames()[1] }

  /** 작품을 연다. code가 있으면 그 자리에서 잇는다. */
  async load(address, code) {
    await this.page.evaluate((src) => window['stage'].open(src), `${this.url}/${address}`)
    await this.phone.waitForFunction(() => window.phoneAnything, null, { polling: 50 })
    if (code) await this.phone.evaluate((code) => { if (!window.phoneAnything.load(code)) throw new Error('bad code') }, code)
    await this.skip(0)
    this.notice = await this.lastNotice()
  }

  lastNotice() { return this.phone.evaluate(() => window.phoneAnything.state.notices.at(-1)?.n ?? -1) }

  /** 찍지 않고 이야기 시간을 흘린다. */
  async skip(ms) {
    if (ms) await this.page.clock.runFor(ms)
    for (const frame of this.page.frames()) await frame.evaluate(stepAnimations, ms + 5000)
    if (ms) this.notice = await this.lastNotice()
  }

  /** ms 동안 찍는다. */
  async play(ms) {
    const until = this.t + ms
    while (this.t < until - 1) await this.frame()
  }

  /** 움직임이 끝난 화면은 한 장만 찍어 그대로 둔다. */
  async hold(ms) {
    await this.skip(500)
    await this.frame()
    const file = (n) => path.join(this.out, `${String(n).padStart(5, '0')}.png`)
    const still = file(this.frames - 1)
    for (let i = 1; i < Math.round(ms * FPS / 1000); i++) fs.linkSync(still, file(this.frames++))
  }

  async frame() {
    const dt = Math.round(((this.frames + 1) * 1000) / FPS) - Math.round((this.frames * 1000) / FPS)
    await this.page.clock.runFor(dt)
    const notice = await this.lastNotice()
    if (notice > this.notice) {
      this.notice = notice
      if (!this.quiet) {
        this.buzzAt = this.t
        this.sound('buzz')
      }
    }
    await this.watch?.()
    if (this.move) {
      const t = Math.min(1, (this.t - this.move.at) / this.move.ms)
      this.cam = mix(this.move.from, this.move.to, ease(t))
      if (t === 1) this.move = null
    }
    const since = this.t - this.buzzAt
    const shake = since < 380 ? 7 * Math.sin(since / 9) * (1 - since / 380) : 0
    const black = this.fade ? this.fade.from + (this.fade.to - this.fade.from) * Math.min(1, (this.t - this.fade.at) / this.fade.ms) : 0
    for (const frame of this.page.frames()) await frame.evaluate(stepAnimations, dt)
    await this.page.evaluate(({ cam, touch, caption, small, black }) => {
      const { stage } = /** @type {any} */ (window)
      stage.cam(cam)
      stage.finger(touch)
      stage.words(caption, small)
      stage.black(black)
    }, { cam: { ...this.cam, shake }, touch: this.finger(), caption: this.caption, small: this.small, black })
    const { data } = await this.cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true })
    fs.writeFileSync(path.join(this.out, `${String(this.frames).padStart(5, '0')}.png`), Buffer.from(data, 'base64'))
    this.frames++
  }

  finger() {
    if (!this.touch) return null
    const { x, y, at, press } = this.touch
    if (press === null) {
      const t = Math.min(1, (this.t - at) / 160)
      return { x, y, opacity: t, size: 1.5 - .5 * t }
    }
    const t = (this.t - press) / 260
    if (t >= 1) return (this.touch = null)
    return { x, y, opacity: 1 - t, size: .82 + .5 * t }
  }

  sound(kind) { this.sounds.push({ at: this.t, kind }) }
  say(caption) { this.caption = caption }
  cut(to) { this.move = null; Object.assign(this.cam, to) }
  pan(to, ms) { this.move = { from: { ...this.cam }, to: { ...this.cam, ...to }, at: this.t, ms } }
  black(from, to, ms) { this.fade = { from, to, ms, at: this.t } }

  /** 손가락을 보여 주고 실제 마우스로 누른다. */
  async tap(selector, { lead = 260, sound = 'tap' } = {}) {
    const box = await this.phone.evaluate((selector) => {
      const element = document.querySelector(selector)
      if (!element) throw new Error(`not on screen: ${selector}`)
      const { x, y, width, height } = element.getBoundingClientRect()
      return { x: x + width / 2, y: y + height / 2 }
    }, selector)
    this.touch = { ...box, at: this.t, press: null }
    await this.play(lead)
    const { left, top, x, y, scale } = this.cam
    const at = [left + (box.x - x) * scale, top + (box.y - y) * scale]
    if (at[0] > 0 && at[1] > 0 && at[0] < this.size[0] && at[1] < this.size[1]) await this.page.mouse.click(at[0], at[1])
    else throw new Error(`outside the picture: ${selector}`)
    this.touch = { ...box, at: 0, press: this.t }
    this.sound(sound)
  }

  /** 찍지 않는 동안 누른다. */
  async press(selector) {
    await this.phone.evaluate((selector) => {
      const element = /** @type {HTMLElement} */ (document.querySelector(selector))
      if (!element) throw new Error(`not on screen: ${selector}`)
      element.click()
    }, selector)
  }

  async type(code, gap) {
    for (const digit of code) await this.tap(`[data-key="${digit}"]`, { lead: gap, sound: 'key' })
  }

  /** 다음 화면을 찍을 때 쓸 값을 무대에 바로 보낸다. */
  stage(name, ...args) { return this.page.evaluate(({ name, args }) => window['stage'][name](...args), { name, args }) }

  close() { return this.page.context().close() }
}

/** 프레임과 소리를 묶는다. */
export function ffmpeg(args) {
  return new Promise((done, fail) => {
    const run = spawn('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' })
    run.on('close', (code) => (code ? fail(new Error(`ffmpeg ${code}`)) : done(null)))
  })
}

export const scratch = () => fs.mkdtempSync(path.join(os.tmpdir(), 'phone-anything-film-'))
