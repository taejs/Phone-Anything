// 내보낸 이야기를 실제 클릭으로 플레이한다. 영상 녹화와 브라우저 검사에 쓴다.
// Playwright의 page를 받을 뿐 의존하지 않는다. 경로는 `phone-anything check <폴더> --json`의 endings[].route다.
//
//   const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
//   await page.goto('file:///…/dist/index.html?fresh&lang=ko')
//   await autoplay(page, route, { pace: 900 })
//
// 주소에 clock=manual이 있으면 이야기 시간은 autoplay가 직접 흘린다. 그러면 몇 분짜리 이야기도 몇 초에 끝난다.

/**
 * @typedef {{
 *   pace?: number,                              누르기 전에 쉬는 시간(ms). 이야기 시간이 아니라 실제 시간이다
 *   onTap?: (locator: any) => Promise<void>,    누르기 직전에 불린다. 손가락 표시를 그릴 때 쓴다
 *   onStep?: (action: any, index: number) => Promise<void> | void
 * }} Options
 */

/**
 * @param {any} page Playwright의 Page
 * @param {[number, import('./engine.js').Action][]} route
 * @param {Options} [options]
 * @returns {Promise<number | 'trial' | null>} 닿은 엔딩의 번호
 */
export async function autoplay(page, route, { pace = 0, onTap, onStep } = {}) {
  const manual = new URL(page.url()).searchParams.get('clock') === 'manual'
  const read = (/** @type {string} */ what) => page.evaluate(`(() => { const p = window.phoneAnything, s = p.state; return ${what} })()`)
  const flow = (ms) => (manual ? page.evaluate((n) => window.phoneAnything.advance(n), ms) : page.waitForTimeout(Math.min(ms, 100)))

  /** 이야기 시간이 t가 될 때까지 기다린다. 수동 시계는 넘치지 않게 딱 그때까지만 흘린다. */
  async function reach(t) {
    for (let now = await read('p.now'); now < t; now = await read('p.now')) {
      if ((await read('s.ending')) !== null) throw new Error(`the story ended before ${t} ms`)
      await flow(Math.min(100, t - now))
    }
  }
  /** 조건이 될 때까지 이야기 시간을 흘린다. */
  async function until(what, story = 600000) {
    const limit = (await read('p.now')) + story
    while (!(await read(what))) {
      if ((await read('s.ending')) !== null) throw new Error(`the story ended before: ${what}`)
      if ((await read('p.now')) > limit) throw new Error(`never happened: ${what}`)
      await flow(100)
    }
  }
  /**
   * 누른다. 아직 없거나 전화와 시간 넘김에 가려 있으면, 누를 수 있을 때까지 이야기 시간을 흘린다.
   * 클릭은 경로보다 조금씩 늦어지므로, 누르려는 사이에 전화가 와서 가릴 수도 있다. 그러면 다시 기다린다.
   * text를 주면 그 글이 적힌 단추일 때만 누른다.
   */
  async function tap(selector, text = null) {
    const ready = `(() => {
      const el = document.querySelector(${JSON.stringify(selector)})
      return el !== null && el.closest('[inert]') === null && s.passage === null && [null, el.textContent].includes(${JSON.stringify(text)})
    })()`
    const target = page.locator(selector).first()
    for (let left = 3; ; left--) {
      await until(ready, 60000)
      await target.scrollIntoViewIfNeeded()
      if (pace) await page.waitForTimeout(pace)
      if (!(await read(ready))) continue
      await onTap?.(target)
      try {
        return await target.click({ timeout: 2000 })
      } catch (cause) {
        if (!left) throw cause
      }
    }
  }
  const q = (text) => JSON.stringify(String(text))
  const item = (id) => page.evaluate((id) => {
    const { story } = window.phoneAnything
    if (id === '') return story.lock
    const app = story.apps.find((one) => one.id === id.split('/')[0])
    const own = [app, ...app.items.flatMap((one) => [one, ...(one.photos ?? [])])].find((one) => one.id === id)
    return own && { code: own.code, album: own.album, deleted: own.deleted !== undefined, at: own.at, bare: app.id === 'phone' && own !== app && !own.body?.length }
  }, id)

  /** 홈에서부터 사람이 가는 길로 간다. 이미 가는 길 위에 있으면 거기서 이어 간다. */
  async function go(id, last = 'open') {
    const app = id.split('/')[0]
    const { album, deleted, at, bare } = await item(id)
    // 딸린 글이 없는 통화 기록은 목록에서 이미 다 보인다
    const steps = bare ? [app] : [...new Set([app, album ?? (deleted ? 'notes/~deleted' : app), id])]
    const from = steps.lastIndexOf(await read('p.path'))
    if (from === steps.length - 1) return
    if (from < 0 && (await read('p.path')) !== null) await tap('[data-do="home"]')
    for (const step of steps.slice(from + 1)) {
      const isDay = step.startsWith('calendar/')
      if (isDay) {
        const wanted = new Date(at * 60000).getUTCFullYear() * 12 + new Date(at * 60000).getUTCMonth() + 1
        for (let i = 0; i < 24; i++) {
          const [y, m] = (await page.locator('[data-month]').getAttribute('data-month')).split('-').map(Number)
          if (y * 12 + m === wanted) break
          await tap(`[data-by="${y * 12 + m < wanted ? 1 : -1}"]`)
        }
      }
      const how = step === 'notes/~deleted' ? 'go' : step === id ? last : 'open'
      await tap(`${isDay ? '.agenda ' : ''}[data-do="${how}"][data-id=${q(step)}]`)
    }
  }
  async function enter(id) {
    const { code } = await item(id)
    if (/^\d+$/.test(code)) for (const digit of code) await tap(`[data-key="${digit}"]`)
    else {
      await page.locator('.pad input').pressSequentially(code, { delay: pace / 6 })
      await tap('.pad .main')
    }
    await page.waitForFunction((fact) => fact in window.phoneAnything.state.facts, `unlock:${id}`, { timeout: 5000 })
  }

  /** 선택지가 뜬 대화방. 자막과 통화의 선택지면 null. */
  const roomOf = (action) => page.evaluate(({ event, i, text }) => {
    const find = (body) => body.flatMap((step) => {
      if (step.k === 'choice') return [...(step.options[i]?.text === text && step.chat ? [step.chat] : []), ...step.options.flatMap((o) => find(o.body))]
      if (step.k === 'if') return [...step.branches.flatMap((b) => find(b.body)), ...find(step.other)]
      return step.k === 'call' ? [...find(step.answer), ...find(step.decline)] : []
    })
    const own = window.phoneAnything.story.events.find((one) => one.id === event)
    return own ? find(own.body)[0] ?? null : null
  }, action)

  if (await page.locator('[data-do="start"]').count()) await tap('[data-do="start"]')
  // 앞의 클릭이 경로보다 늦었으면 그 뒤의 이야기도 그만큼 늦게 온다. 남은 행동도 같이 늦춘다.
  let late = 0
  for (const [index, [t, action]] of route.entries()) {
    await reach(t + late)
    await until('s.passage === null')
    // 전화와 무대는 폰을 덮는다. 폰을 눌러야 하는 행동은 덮개가 걷힐 때까지 기다린다.
    if (!['choose', 'answer', 'decline', 'hangup'].includes(action.do)) await until('s.call === null && s.stage === null')
    await onStep?.(action, index)
    switch (action.do) {
      case 'unlock':
        if (action.id === '') await tap('[data-do="pad"][data-id=""]')
        else await go(action.id, 'pad')
        await enter(action.id)
        break
      case 'open':
        await go(action.id)
        break
      case 'leave':
        await tap('[data-do="back"]')
        break
      case 'press':
        await go(action.id)
        await tap(`[data-do="press"][data-id=${q(action.id)}][data-i="${action.i}"]`)
        break
      case 'type':
        await go(action.chat)
        await until("document.querySelector('.reply input') !== null", 60000)
        await page.locator('.reply input').pressSequentially(action.text, { delay: pace / 6 })
        await tap('.reply form button')
        break
      case 'choose': {
        await until(`s.runs.some((r) => r.event === ${q(action.event)} && r.waiting === 'choice')`)
        const option = `[data-do="choose"][data-event=${q(action.event)}][data-i="${action.i}"]`
        const chat = await roomOf(action)
        if (chat && !(await page.locator(option).count())) {
          if ((await page.locator('.phone').getAttribute('data-screen')) === 'lock') await tap(`[data-do="reply"][data-id=${q(chat)}]`)
          else await go(chat)
        }
        await tap(option, action.text)
        break
      }
      default:
        await until(action.do === 'hangup' ? 's.call?.active === true' : 's.call?.active === false')
        await tap(`[data-do="${action.do}"]`)
    }
    late = Math.max(late, (await read('p.log.at(-1)[0]')) - t)
  }
  // 마지막 행동 뒤에도 한참 기다려야 닿는 엔딩이 있다
  const limit = (await read('p.now')) + 1800000
  while ((await read('s.ending')) === null && (await read('p.now')) < limit) await flow(100)
  return read('s.ending')
}
