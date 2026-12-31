// README에 쓰는 사진을 찍는다: node promo/film/stills.mjs
// chat.*.png는 글 파일과 나란히 놓을 화면, themes.*.png는 앱마다 다른 테마를 입힌 폰이다.

import fs from 'node:fs'
import path from 'node:path'
import { build } from '../../src/build.js'
import { readWork } from '../../src/work.js'
import { here, launch, root, scratch, serve } from './camera.mjs'
import { marks } from './path.mjs'

const temp = scratch()
const moving = readWork(path.join(root, 'examples/moving'))
build(readWork(path.join(root, 'demo/swapped')), path.join(temp, 'swapped'))
build(moving, path.join(temp, 'moving'))
const server = await serve({ film: here, swapped: path.join(temp, 'swapped'), moving: path.join(temp, 'moving') })
const browser = await launch()
const assets = path.join(root, 'docs/assets')
fs.mkdirSync(assets, { recursive: true })
const id = (name) => `[data-id=${JSON.stringify(name)}]`

for (const lang of ['ko', 'en']) {
  const ko = lang === 'ko'
  const page = await (await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2 })).newPage()
  const advance = (ms) => page.evaluate((ms) => window.phoneAnything.advance(ms), ms)

  const { seen } = await marks(browser, server.url, lang)
  await page.goto(`${server.url}/swapped/?clock=manual&lang=${lang}`)
  await page.evaluate((code) => window.phoneAnything.load(code), seen)
  for (let i = 0; i < 600 && !(await page.locator('.options').count()); i++) await advance(100)
  await page.waitForTimeout(600)
  await page.screenshot({ path: path.join(assets, `chat.${lang}.png`), clip: { x: 0, y: 350, width: 360, height: 362 } })

  // 폰에 든 앱을 두 줄로 놓는다
  await page.setViewportSize({ width: 402, height: 874 })
  await page.goto(`${server.url}/swapped/?fresh&clock=manual&lang=${lang}`)
  await page.locator('[data-do=start]').click()
  await advance(9000)
  await page.waitForTimeout(400)
  const tour = [await page.screenshot()]
  await page.locator('[data-do=pad]').click()
  for (const key of '0921') await page.locator(`[data-key="${key}"]`).click()
  await advance(12000)
  await page.waitForTimeout(700)
  tour.push(await page.screenshot())
  for (const app of ['messages', 'insta', 'tweets', 'ai', 'calendar', 'photos', 'map', 'browser']) {
    await page.locator(`.home [data-do=open]${id(app)}`).first().click()
    if (app === 'ai') await page.locator('.stage [data-id^="ai/"]').first().click()
    await page.waitForTimeout(700)
    tour.push(await page.screenshot())
    await page.locator('[data-do=home]').click()
    await page.waitForTimeout(500)
  }
  await page.setViewportSize({ width: 1200, height: 400 })
  await page.setContent(`<style>
    body { margin: 0; padding: 20px; display: grid; grid-template-columns: repeat(5, 1fr); gap: 20px; align-content: start; background: #fff }
    img { width: 100%; display: block; border-radius: 26px; border: 1px solid #d6d6da; box-sizing: border-box }
  </style>${tour.map((png) => `<img src="data:image/png;base64,${png.toString('base64')}">`).join('')}`)
  await page.waitForTimeout(200)
  await page.screenshot({ path: path.join(assets, `apps.${lang}.png`), fullPage: true })
  await page.setViewportSize({ width: 360, height: 740 })

  // 앱마다 한 장씩 찍어 나란히 놓는다
  const inside = ko
    ? { messages: ['messages/실장님'], calendar: [], photos: ['photos/3층 집', 'photos/현관'], notes: ['notes/이삿날 할 일'], map: ['map/새집'] }
    : { messages: ['messages/Mover'], calendar: [], photos: ['photos/Third floor', 'photos/Front door'], notes: ['notes/Moving list'], map: ['map/New place'] }
  await page.goto(`${server.url}/moving/?fresh&clock=manual&lang=${lang}`)
  await page.locator('[data-do=start]').click()
  await advance(20000)
  await page.waitForTimeout(400)
  const shots = [['theme.json', await page.screenshot()]]
  for (const [app, ids] of Object.entries(inside)) {
    if (await page.locator('[data-do=home]:not([disabled])').count()) await page.locator('[data-do=home]').click()
    await page.locator(`[data-do=open]${id(app)}`).click()
    for (const one of ids) await page.locator(id(one)).first().click()
    await page.waitForTimeout(400)
    shots.push([moving.stories[0].story.apps.find((one) => one.id === app).theme, await page.screenshot()])
  }
  await page.setViewportSize({ width: 1200, height: 440 })
  await page.setContent(`<style>
    body { margin: 0; padding: 20px 18px; display: grid; grid-template-columns: repeat(6, 1fr); gap: 18px; background: #fff; font: 11px/1.4 Menlo, monospace; color: #3c3430 }
    img { width: 100%; display: block; border-radius: 12px; border: 1px solid #cfc8c0 } p { margin: 10px 0 0; text-align: center }
  </style>${shots.map(([name, png]) => `<div><img src="data:image/png;base64,${png.toString('base64')}"><p>${name}</p></div>`).join('')}`)
  await page.waitForTimeout(200)
  await page.screenshot({ path: path.join(assets, `themes.${lang}.png`) })
  await page.context().close()
}
await browser.close()
server.close()
fs.rmSync(temp, { recursive: true, force: true })
for (const name of fs.readdirSync(assets)) console.log(name, `${Math.round(fs.statSync(path.join(assets, name)).size / 1024)}KB`)
