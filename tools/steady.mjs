// 실제 데모와 짧은 이야기를 브라우저에서 돌려 프레임마다 자리를 잰다.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { launch, root, serve } from '../promo/film/camera.mjs'
import { build } from '../src/build.js'
import { readWork } from '../src/work.js'

const sizes = [[1512, 742], [1440, 900], [1280, 620], [1024, 540], [820, 1180],
  [430, 932], [390, 844], [390, 664], [375, 600], [700, 700], [640, 360], [360, 740]]
const story = `# 창가
lang: ko
## messages
### 수아
수아: 기다릴게
## when start
wait 1s
수아: 도착했어
## when read 수아
typing 수아 2s
수아: 어디야?
> 창가
  scene 카페
  수아: 여기 있었구나.
  me: 먼저 와서 기다리고 있었어.
  ending 만남
## ending 만남
창가에 나란히 앉았다.
`

// 움직이는 창과 그 뒤의 홈은 서로 다른 노드다. 둘 다 기록한다.
function record() {
  const selectors = ['.phone', '.body', '.lock-time', '.notices', '.notice', '.apps', '.dock',
    '.bar', '.log', '.typing', '.banner', '.scene-box', '.window-icon', '.ghost .apps', '.ghost .dock']
  window.framesSeen = []
  const sample = () => {
    const frame = { at: performance.now(), phase: window.phase, screen: document.querySelector('.phone').dataset.screen }
    for (const selector of selectors) {
      const el = [...document.querySelectorAll(selector)].find(el => selector.startsWith('.ghost') || !el.parentElement.closest('.ghost'))
      if (!el) continue
      const { x, y, width, height } = el.getBoundingClientRect()
      frame[selector] = [x, y, width, height]
    }
    frame.target = window.target
    frame.returning = document.querySelector('.ghost .window-icon') !== null
    frame.moving = document.querySelector('.notices')?.getAnimations().length > 0
    frame.notes = window.phoneAnything.state.notices.length
    frame.choices = !!document.querySelector('.reply .options')
    frame.typing = !!document.querySelector('.typing-line')
    window.framesSeen.push(frame)
    requestAnimationFrame(sample)
  }
  requestAnimationFrame(sample)
}

function checkControls(selectors) {
  const phone = document.querySelector('.phone')
  const box = phone.getBoundingClientRect()
  const scale = box.width / phone.offsetWidth
  const errors = []
  const check = (ok, message) => { if (!ok) errors.push(message) }
  const framed = window.self !== window.top || !matchMedia("(pointer: coarse) and (orientation: portrait) and (max-width: 540px)").matches
  check(framed ? phone.clientWidth === 402 && phone.clientHeight === 874 : phone.clientWidth === innerWidth && phone.clientHeight === innerHeight, 'screen size')
  check(scale <= 1.0001 && Math.abs(box.height - phone.offsetHeight * scale) < .05, 'ratio')
  check(box.left >= -1 && box.top >= -1 && box.right <= innerWidth + 1 && box.bottom <= innerHeight + 1, 'frame cut off')
  for (const el of [document.documentElement, ...document.querySelectorAll('.in-home, .pad, .home, .start, .ending, .scene, .reply, .notices')]) {
    if (el.closest('.ghost')) continue
    check(el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1,
      `${el.className} overflow ${el.scrollWidth - el.clientWidth},${el.scrollHeight - el.clientHeight}`)
  }
  for (const selector of selectors) {
    const nodes = document.querySelectorAll(selector)
    check(nodes.length, 'missing ' + selector)
    for (const el of nodes) {
      const r = el.getBoundingClientRect()
      check(r.width > 2 && r.height > 2 && getComputedStyle(el).visibility === 'visible', 'hidden ' + selector)
      check(el.scrollWidth <= el.clientWidth + 1, 'text overflow ' + selector)
      for (let parent = el.parentElement; parent; parent = parent.parentElement) {
        if (getComputedStyle(parent).overflowY === 'visible') continue
        const bounds = parent.getBoundingClientRect()
        check(r.left >= bounds.left - 1 && r.right <= bounds.right + 1 && r.top >= bounds.top - 1 && r.bottom <= bounds.bottom + 1, 'clipped ' + selector)
      }
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
      if (el.matches('button')) check(el.contains(hit), 'covered ' + selector)
    }
  }
  return errors
}

const delta = (a, b) => Math.max(...a.map((n, i) => Math.abs(n - b[i])))
function inspect(frames, errors) {
  let jump = 0, idle = 0, noticeStep = 0, iconError = 0, opens = 0, closes = 0
  const first = frames[0]
  const fixed = (a, b, name) => {
    if (!a[name] || !b[name]) return
    const movement = delta(a[name], b[name])
    if (movement > .1) errors.add(`${b.phase} ${name} drift ${movement.toFixed(2)}`)
    idle = Math.max(idle, movement)
  }
  for (const [i, frame] of frames.entries()) {
    const prev = frames[i - 1]
    fixed(first, frame, '.phone')
    if (frame.phase === 'open' && frame['.window-icon'] && !prev?.['.window-icon']) {
      opens++
      iconError = Math.max(iconError, delta(frame['.window-icon'], frame.target))
    }
    if (frame.phase === 'close' && frame.returning && !prev?.returning) closes++
    if (!prev || frame.phase !== prev.phase || frame.screen !== prev.screen) continue
    const phase = frame.phase
    if (phase === 'lock') {
      for (const name of ['.body', '.lock-time', '.bar']) fixed(prev, frame, name)
      const step = Math.abs(frame['.notices'][1] - prev['.notices'][1])
      jump = Math.max(jump, step)
      if (frame.notes === prev.notes && frame.typing === prev.typing) {
        if (prev['.notice']) noticeStep = Math.max(noticeStep, Math.abs(frame['.notice'][3] - prev['.notice'][3]))
        if (!frame.moving && !prev.moving) fixed(prev, frame, '.notices')
      }
    }
    if (['idle', 'chat', 'scene'].includes(phase) && frame.choices === prev.choices) {
      for (const name of ['.body', '.apps', '.dock', '.bar', '.log', '.scene-box']) fixed(prev, frame, name)
    }
    if (phase === 'open') {
      for (const name of ['.ghost .apps', '.ghost .dock']) fixed(prev, frame, name)
    }
    if (phase === 'close') {
      for (const name of ['.apps', '.dock']) fixed(prev, frame, name)
    }
  }
  if (opens !== 3 || closes !== 3) errors.add(`window transitions ${opens} open, ${closes} close`)
  if (noticeStep > .1) errors.add('notice changed height between events')
  if (iconError > 1) errors.add('window missed icon')
  return { frames: frames.length, idle, jump, noticeStep, iconError }
}

async function run(browser, url, [width, height]) {
  const mobile = width < 540
  const embedded = width === 360
  const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile })
  const tab = await context.newPage()
  if (mobile && !embedded) {
    const session = await context.newCDPSession(tab)
    await session.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: 34 } })
  }
  if (embedded) await tab.setContent('<iframe style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe>')
  const page = embedded ? tab.frames()[1] : tab
  tab.setDefaultTimeout(4000)
  const errors = new Set()
  const size = width + 'x' + height
  tab.on('pageerror', e => errors.add(e.message))
  const wait = ms => tab.waitForTimeout(ms)
  const click = selector => page.locator(selector).first().click()
  const phase = name => page.evaluate(name => { window.phase = name }, name)
  const check = async (...selectors) => {
    for (const error of await page.evaluate(checkControls, selectors)) errors.add(error)
  }
  const start = async name => {
    await page.goto(url + '/' + name + '/?fresh&lang=ko')
    await page.evaluate(record)
    await check('.start-buttons .main')
    await click('[data-do=start]')
  }
  const frames = []
  try {
    await start('demo')
    await phase('lock')
    await wait(10000)
    await check('.lock-time', '.notice:last-child', '.unlock')
    await phase('reply')
    await click('.notice .text-button')
    await wait(400)
    await check('.notice .options button', '.unlock', '.lock-time')
    await phase('pad')
    await click('.unlock')
    await wait(400)
    await check('.keys button', '.pad-foot button')
    await phase('lift')
    for (const key of '0921') await click('[data-key="' + key + '"]')
    await wait(800)
    await phase('idle')
    await check('.apps .app-name', '.dock .app-name', '.dock button')
    await wait(1500)
    for (const app of ['insta', 'notes', 'messages']) {
      const selector = '[data-id="' + app + '"]'
      await page.evaluate(selector => {
        const { x, y, width, height } = document.querySelector(selector + ' .app-icon').getBoundingClientRect()
        window.target = [x, y, width, height]
        window.phase = 'open'
      }, selector)
      await click(selector)
      await wait(600)
      await check('.home-bar')
      await phase('close')
      if (app === 'notes' && !embedded) {
        const bar = await page.locator('.home-bar').boundingBox()
        const scale = bar.height / 26
        const x = bar.x + bar.width / 2, y = bar.y + bar.height / 2
        await tab.mouse.move(x, y)
        await tab.mouse.down()
        await tab.mouse.move(x, y - 216 * scale, { steps: 5 })
        const pulled = await page.evaluate(() => {
          const phone = document.querySelector('.phone')
          const scale = phone.getBoundingClientRect().width / phone.offsetWidth
          return document.querySelector('.body').getBoundingClientRect().width / (phone.clientWidth * scale)
        })
        if (Math.abs(pulled - .775) > .01) errors.add('wrong pull distance')
        await tab.mouse.up()
      } else await click('.home-bar')
      await wait(650)
      const returned = await page.evaluate(selector => {
        const { x, y, width, height } = document.querySelector(selector + ' .app-icon').getBoundingClientRect()
        return [x, y, width, height]
      }, selector)
      if (delta(returned, await page.evaluate(() => window.target)) > .1) errors.add('icon moved on return')
    }
    frames.push(...await page.evaluate(() => window.framesSeen))
    await start('story')
    await phase('banner')
    await page.locator('.banner').waitFor()
    await wait(700)
    await check('.banner')
    await click('.banner')
    await page.locator('.typing').waitFor()
    await wait(600)
    await phase('chat')
    await check('.log', '.typing')
    await page.locator('.reply .options button').first().waitFor()
    await phase('choices')
    await check('.reply .options button')
    await click('.reply .options button')
    await wait(500)
    await phase('scene')
    await check('.scene-box', '.scene-hud button')
    await click('.scene-box')
    await wait(500)
    await check('.scene-box')
    await click('.scene-box')
    await page.locator('.ending-buttons').waitFor()
    await wait(400)
    await check('.ending-buttons button')
    frames.push(...await page.evaluate(() => window.framesSeen))
    const result = inspect(frames, errors)
    for (const name of ['.banner', '.typing', '.scene-box', '.log']) {
      if (!frames.some(f => f[name])) errors.add('missing frames for ' + name)
    }
    console.log(size, JSON.stringify(result))
  } catch (error) {
    errors.add(error.message)
  } finally {
    if (errors.size) {
      process.exitCode = 1
      console.error(size, [...errors].join('\n'))
    }
    await context.close()
  }
}

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'steady-'))
const demo = path.join(temp, 'demo'), fixture = path.join(temp, 'fixture'), out = path.join(temp, 'story')
fs.mkdirSync(fixture)
fs.writeFileSync(path.join(fixture, 'story.md'), story)
build(readWork(path.join(root, 'demo/swapped')), demo)
build(readWork(fixture), out)
const server = await serve({ demo, story: out })
let browser
try {
  browser = await launch()
  for (let i = 0; i < sizes.length; i += 4) {
    await Promise.all(sizes.slice(i, i + 4).map(size => run(browser, server.url, size)))
  }
} finally {
  await browser?.close()
  server.close()
  fs.rmSync(temp, { recursive: true, force: true })
}
