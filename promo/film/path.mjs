// 영상에 나오는 자리까지 먼저 플레이하고, 그 자리의 이어하기 코드를 받아 온다. 이야기를 고치면 코드도 새로 나온다.

const SAY = {
  ko: { sol: 'messages/솔', no: '장담은 못 해', up: '아니', pics: '아무것도 열지 말라며', opened: '열었어', codes: 'notes/비번 모음', album: 'photos/숨긴 앨범', jay: '저 솔 아니에요', heart: '하트는 뭔데요', why: '왜 말을 안 했대요', draft: 'notes/같이 가자고 하면 이기적일까' },
  en: { sol: 'messages/Sol', no: 'no promises', up: 'no', pics: "you said don't open anything", opened: 'i opened it', codes: 'notes/Passwords', album: 'photos/Hidden album', jay: "This isn't Sol.", heart: "What's with the heart?", why: "Why didn't Sol just tell me?", draft: 'notes/would it be selfish to ask you to come' },
}

/** @returns {Promise<{home: string, album: string, seen: string, albumId: string}>} */
export async function marks(browser, url, lang) {
  const words = SAY[lang]
  const page = await (await browser.newContext({ viewport: { width: 360, height: 740 } })).newPage()
  await page.goto(`${url}/swapped/?fresh&clock=manual&lang=${lang}`)
  const advance = (ms) => page.evaluate((ms) => window.phoneAnything.advance(ms), ms)
  const code = () => page.evaluate(() => window.phoneAnything.code)
  const id = (name) => JSON.stringify(name)
  const until = async (selector) => {
    for (let i = 0; i < 3000; i++) {
      if (await page.locator(selector).count()) return
      await advance(100)
    }
    throw new Error(`never happened: ${selector}`)
  }
  const tap = async (selector) => { await until(selector); await page.locator(selector).first().click() }
  const app = async (name) => {
    if (await page.locator('[data-do=home]:not([disabled])').count()) await tap('[data-do=home]')
    await tap(`[data-do=open][data-id=${id(name)}]`)
  }
  const choose = async (text) => tap(`[data-do=choose]:text-is(${id(text)})`)
  const type = async (digits) => { for (const digit of digits) await tap(`[data-key="${digit}"]`); await page.waitForTimeout(700) }

  await tap('[data-do=start]')
  await tap('[data-do=reply]')
  await choose(words.no)
  await advance(4000)
  await tap('[data-do=pad]')
  await type('0921')
  const home = await code()
  await app('messages'); await tap(`[data-id="messages/J ♥"]`); await advance(9000)
  await app('messages'); await tap(`[data-id=${id(words.sol)}]`)
  await choose(words.up); await choose(words.pics); await choose(words.opened)
  await advance(7000)
  await until('.passage')
  await advance(8000)
  await app('notes'); await tap(`[data-id=${id(words.codes)}]`); await advance(3000)
  await app('calendar'); await tap('.agenda [data-id="calendar/✈"]'); await advance(2000)
  await app('photos')
  const album = await code()
  await tap(`[data-id=${id(words.album)}]`); await type('0118')
  await until('.call'); await tap('[data-do=answer]')
  await choose(words.jay); await choose(words.heart); await choose(words.why)
  for (let i = 0; i < 1200 && await page.locator('.call').count(); i++) await advance(100)
  await advance(3500)
  await app('notes'); await tap('[data-id="notes/~deleted"]'); await tap(`[data-id=${id(words.draft)}]`)
  await app('messages'); await tap(`[data-id=${id(words.sol)}]`)
  await until('.dots')
  const seen = await code()
  await page.context().close()
  return { home, album, seen, albumId: words.album }
}
