// README에 쓰는 사진을 찍는다: node promo/film/stills.mjs
// chat.*.png는 글 파일과 나란히 놓을 화면이다.

import fs from 'node:fs'
import path from 'node:path'
import { build } from '../../src/build.js'
import { readWork } from '../../src/work.js'
import { here, launch, root, scratch, serve } from './camera.mjs'

const temp = scratch()

build(readWork(path.join(root, 'demo/swapped')), path.join(temp, 'swapped'))
build(readWork(path.join(root, 'demo/cancel')), path.join(temp, 'cancel'))
build(readWork(path.join(root, 'examples/stage')), path.join(temp, 'stage'))
const server = await serve({ film: here, swapped: path.join(temp, 'swapped'), cancel: path.join(temp, 'cancel'), stage: path.join(temp, 'stage') })
const browser = await launch()
const assets = path.join(root, 'docs/assets')
fs.mkdirSync(assets, { recursive: true })
const id = (name) => `[data-id=${JSON.stringify(name)}]`

for (const lang of ['ko', 'en']) {
  const page = await (await browser.newContext({ viewport: { width: 432, height: 944 }, deviceScaleFactor: 2 })).newPage()
  const advance = (ms) => page.evaluate((ms) => window.phoneAnything.advance(ms), ms)

  const tap = (sel) => page.locator(sel).first().click()
  const until = async (sel) => {
    for (let i = 0; i < 600; i++) {
      if (await page.locator(sel).count()) return
      await advance(100)
    }
    throw new Error(sel)
  }
  const start = async (name) => {
    await page.goto(`${server.url}/${name}/?fresh&clock=manual&lang=${lang}`)
    await tap('[data-do=start]')
  }
  await start('cancel')
  await until('.notice:nth-child(2)')
  await tap('.notice:nth-child(2) button')
  await tap('[data-key="1"]')
  await page.waitForTimeout(350)
  await until('.reply .options')
  await tap('.reply [data-i="0"]')
  await until('.reply .options')
  await page.waitForTimeout(500)
  await page.screenshot({ path: path.join(assets, `chat.${lang}.png`), clip: { x: 16, y: 388, width: 400, height: 451 } })

  // 헌책방에서 두 사람을 만난 뒤 이튿날 밤으로 넘어간다.
  await start('stage')
  await until('.scene-options')
  await tap('.scene-options [data-i="0"]')
  await until('.scene-options')
  await advance(1050)
  await page.waitForTimeout(600)
  const scene = await page.screenshot()
  await tap('.scene-options [data-i="0"]')
  await until('.passage')
  await page.waitForTimeout(500)
  const night = await page.screenshot()
  await page.setViewportSize({ width: 888, height: 944 })
  await page.setContent(`<style>body { margin: 0; display: flex; gap: 24px; background: white } img { width: 432px }</style>
    ${[scene, night].map((png) => `<img src="data:image/png;base64,${png.toString('base64')}">`).join('')}`)
  await page.screenshot({ path: path.join(assets, `novel.${lang}.png`) })

  // 폰에 든 앱을 두 줄로 놓는다
  await page.setViewportSize({ width: 432, height: 944 })
  await start('swapped')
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
  await page.context().close()
}
await browser.close()
server.close()
fs.rmSync(temp, { recursive: true, force: true })
for (const name of fs.readdirSync(assets)) console.log(name, `${Math.round(fs.statSync(path.join(assets, name)).size / 1024)}KB`)
