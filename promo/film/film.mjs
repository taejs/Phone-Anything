// 30초 영상과 README용 GIF를 만든다: node promo/film/film.mjs ko|en [gif]
// 장면의 순서와 자막은 모두 이 파일에 있다. 대사와 시각은 demo와 examples의 글 파일에서 읽는다.

import fs from 'node:fs'
import path from 'node:path'
import { build } from '../../src/build.js'
import { advance, begin, load } from '../../src/engine.js'
import { readWork } from '../../src/work.js'
import { Camera, ffmpeg, FPS, here, launch, root, scratch, serve } from './camera.mjs'
import { marks } from './path.mjs'
import { writeSound } from './sound.mjs'

const [lang = 'ko', kind = 'video'] = process.argv.slice(2)
const ko = lang === 'ko'
const WORDS = ko ? {
  small: '실제 플레이 화면을 이어 붙였습니다. 빨리 감은 곳은 없습니다.',
  swapped: '데이트하고 집에 왔는데\n주머니에 든 게 솔의 폰이다', who: '…J가 누군데?', hint: '비밀번호 힌트는 ‘처음 본 날’',
  opened: '열어 버렸다', album: '숨긴 앨범. 힌트는 ‘떠나는 날’', backs: '안에는 내 뒷모습 사진이\n다섯 장 있었다',
  caught: '그런데 솔은\n읽음 표시를 보고 있었다', file: '방금 그 장면은\n글 파일에 이렇게 적혀 있다', apps: '아웃스타그램, Xy, 채찍피티.\n앱이 열 개 들어 있다', novel: '배경과 인물이 나오는\n미연시도 같은 파일로',
  line: '나만의 이야기를\n폰 속에', end: '오픈소스 (MIT)\n브라우저에서 바로 플레이 ↓',
  first: '솔: …너', seen: ['…너', '제이 거 읽었지', '1이 사라졌어'], yes: '응 다 봤어', sol: 'messages/솔',
} : {
  small: 'Real gameplay, cut for length. Nothing is sped up.',
  swapped: "You get home from a date.\nThe phone in your pocket isn't yours.", who: "...who's J?", hint: 'Passcode hint:\n“the first time i saw you”',
  opened: 'So you opened it.', album: 'A hidden album. Hint:\n“the day i leave”', backs: 'Photos of the back of your head.\nFive of them.',
  caught: 'And Sol can see\nwhat you read.', file: 'That scene, as written\nin the story file.', apps: 'Ten apps. You may\nrecognize a few.', novel: 'Visual novels too,\nin the same file.',
  line: 'Turn any story into a\nphone you can snoop through.', end: 'Open source (MIT)\nPlay it in your browser ↓',
  first: 'Sol: ...hey', seen: ['...hey', "you read jay's text", 'it says read'], yes: 'yeah. all of it', sol: 'messages/Sol',
}

const temp = scratch()
const works = { swapped: readWork(path.join(root, 'demo/swapped')), stage: readWork(path.join(root, 'examples/stage')) }
for (const [name, work] of Object.entries(works)) build(work, path.join(temp, name))
const fileOf = (work) => work.stories.find((one) => one.story.lang === lang)
const server = await serve({ film: here, swapped: path.join(temp, 'swapped'), stage: path.join(temp, 'stage') })
const browser = await launch()

/** 첫 메시지들이 오는 이야기 시각(ms). */
function noticeTimes(story, count) {
  const game = load(story)
  const times = []
  let s = begin(game)
  let last = -1
  while (times.length < count) {
    s = advance(game, s, 50)
    const n = s.notices.at(-1)?.n ?? -1
    if (n > last) { last = n; times.push(s.t) }
  }
  return times
}

/** 잠금화면에 메시지 세 개가 온다. */
async function lockScreen(film, [first, second, third], length) {
  let at = 0
  const to = async (t) => { if (t > at) { await film.skip(t - at); at = t } }
  const roll = async (ms) => { await film.play(ms); at += ms }
  await film.load(`swapped/?fresh&lang=${lang}`)
  await film.press('[data-do=start]')
  await to(first - 350)
  await roll(1500)
  await to(second - 400)
  await roll(1700)
  await to(third - 300)
  await roll(450)
  film.say(WORDS.who)
  await roll(length - 3650)
}

/** 영화표를 보고 0921을 눌러 연다. */
async function unlock(film, ticket, foot, top) {
  film.say(WORDS.hint)
  film.pan(ticket, 550)
  await film.play(1350)
  film.pan(foot, 400)
  await film.play(400)
  await film.tap('[data-do=pad]')
  film.pan({ y: 440 }, 300)
  await film.play(400)
  await film.type('0921', 130)
  await film.play(200)
  film.sound('unlock')
  film.pan(top, 600)
}

const film = new Camera({ browser, url: server.url, out: path.join(temp, 'frames'), ...(kind === 'gif' ? { size: [540, 720], view: { left: 270, top: 360 } } : {}) })
await film.open()
const times = noticeTimes(fileOf(works.swapped).story, 3)

if (kind === 'gif') {
  film.cut({ x: 180, y: 500, scale: 1.5 })
  await film.stage('bare')
  await lockScreen(film, times, 4900)
  await unlock(film, { y: 270 }, { y: 520 }, { y: 370 })
  await film.play(1300)
  const out = path.join(root, `docs/assets/hook.${lang}.gif`)
  fs.mkdirSync(path.dirname(out), { recursive: true })
  await ffmpeg(['-framerate', String(FPS), '-i', path.join(film.out, '%05d.png'), '-vf', 'fps=15,scale=540:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', out])
  console.log(out, `${Math.round(fs.statSync(out).size / 1024)}KB`, `${(film.t / 1000).toFixed(1)}s`)
} else {
  const codes = await marks(browser, server.url, lang)
  film.small = WORDS.small

  // 폰이 바뀌었고, 열지 말라고 한다
  film.say(WORDS.swapped)
  film.cut({ x: 180, y: 510, scale: 2.2 })
  await lockScreen(film, times, 4900)
  await unlock(film, { y: 270 }, { y: 540 }, { y: 540 })
  await film.play(750)

  // J와의 대화
  film.say(WORDS.opened)
  await film.tap('[data-do=open][data-id=messages]')
  film.cut({ y: 200 })
  await film.play(250)
  await film.tap('[data-id="messages/J ♥"]')
  film.cut({ y: 520 })
  await film.play(1700)

  // 숨긴 앨범
  await film.load(`swapped/?lang=${lang}`, codes.album)
  await film.press('[data-do=open][data-id=photos]')
  await film.skip(0)
  film.say(WORDS.album)
  film.cut({ y: 200 })
  await film.play(200)
  await film.tap(`[data-id=${JSON.stringify(codes.albumId)}]`)
  film.cut({ y: 440 })
  await film.play(350)
  await film.type('0118', 120)
  await film.play(170)
  film.sound('unlock')
  film.say(WORDS.backs)
  film.cut({ y: 206 })
  await film.play(1000)
  await film.tap('[data-id="photos/09.21"]')
  film.cut({ y: 330 })
  await film.play(850)

  // 1이 사라졌다
  const scene = `swapped/?lang=${lang}`
  const beats = await find(film, scene, codes.seen, WORDS.seen)
  await film.load(scene, codes.seen)
  film.say(WORDS.caught)
  film.quiet = true
  film.cut({ y: 510 })
  film.sound('hush')
  await rollMessages(film, beats, [[beats[0] - 700, beats[2] + 1200]])

  // 같은 장면의 글 파일
  const source = fileOf(works.swapped).source.split('\n')
  const start = source.indexOf(WORDS.first)
  const wanted = [-1, 0, 1, 2, 3, 4, 9, 10, 11].map((n) => start + n)
  if (start < 0 || !source[start + 9].startsWith('> ')) throw new Error('the scene in the story file has moved')
  await film.stage('code', `demo/swapped/story.${lang}.md`, wanted.map((n) => [n + 1, source[n]]))
  await film.load(scene, codes.seen)
  film.say(WORDS.file)
  film.sound('warm')
  film.cut({ left: 816, y: 435, scale: 1.4 })
  const lines = [[0, -1], [beats[0] - 50, 0], [beats[1] - 50, 2], [beats[1] + 450, 3], [beats[2] - 50, 4]]
  await rollMessages(film, beats, [[beats[0] - 350, beats[0] + 450], [beats[1] - 100, beats[1] + 700], [beats[2] - 200, beats[2] + 650]], (now) => film.stage('mark', start + 1 + lines.findLast(([at]) => now >= at)[1]))
  await film.stage('mark', start + 10)
  await film.tap(`[data-do=choose]:nth-child(1)`)
  await film.stage('mark', start + 11)
  await film.play(550)

  // 어디서 본 듯한 앱들
  await film.stage('code', '', null)
  await film.load(`swapped/?lang=${lang}`, codes.home)
  film.say(WORDS.apps)
  film.cut({ left: 540, y: 300, scale: 1.72 })
  await film.skip(300)
  await film.play(500)
  for (const [i, app] of ['insta', 'tweets', 'ai', 'browser'].entries()) {
    if (i) await film.press('[data-do=home]')
    await film.skip(700)
    await film.tap(`[data-do=open][data-id=${app}]`)
    film.touch = null
    await film.play(420)
    if (app === 'ai') await film.press('.stage [data-id^="ai/"]')
    await film.play(app === 'ai' ? 900 : 600)
  }

  // 미연시 장면
  await film.load(`stage/?fresh&lang=${lang}`)
  await film.press('[data-do=start]')
  await film.skip(600)
  film.say(WORDS.novel)
  film.cut({ y: 480, scale: 1.72 })
  await film.play(400)
  for (let i = 0; i < 4 && !(await film.phone.locator('[data-do=choose]').count()); i++) { await film.press('[data-do=tap]'); await film.play(520) }
  await film.play(500)

  // 끝
  await film.stage('code', '', null)
  await film.load(`swapped/?fresh&lang=${lang}`)
  await film.press('[data-do=start]')
  await film.skip(times[2] - 700)
  await film.stage('end', { line: WORDS.line, small: WORDS.end })
  film.quiet = false
  film.cut({ left: 860, top: 540, y: 370, scale: 1.12 })
  await film.play(2700)

  const wav = path.join(temp, 'sound.wav')
  writeSound(wav, film.sounds, film.t)
  const out = path.join(root, `promo/phone-anything-${lang}.mp4`)
  await ffmpeg(['-framerate', String(FPS), '-i', path.join(film.out, '%05d.png'), '-i', wav, '-vf', 'scale=1080:1080:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out])
  console.log(out, `${Math.round(fs.statSync(out).size / 1024)}KB`, `${(film.t / 1000).toFixed(1)}s`)
}
await browser.close()
server.close()
fs.rmSync(temp, { recursive: true, force: true })

/** 대화에 그 말들이 나타나는 때(ms)를 먼저 재어 둔다. */
async function find(film, address, code, texts) {
  await film.load(address, code)
  const found = []
  for (let ms = 0; found.length < texts.length; ms += 50) {
    if (ms > 60000) throw new Error(`never said: ${texts[found.length]}`)
    await film.page.clock.runFor(50)
    if (await film.phone.evaluate((text) => document.querySelector('.stage')?.textContent?.includes(text), texts[found.length])) found.push(ms + 50)
  }
  return found
}

/** 대화에서 [부터, 까지] 구간만 찍는다. 메시지가 뜰 때마다 소리를 낸다. */
async function rollMessages(film, beats, spans, each) {
  let now = 0
  film.watch = async () => {
    const before = now
    now += 1000 / FPS
    const heard = beats.findIndex((at) => before < at && now >= at)
    if (heard >= 0) film.sound(heard === beats.length - 1 ? 'last' : 'message')
    await each?.(now)
  }
  for (const [from, until] of spans) {
    await film.skip(Math.round(from - now))
    now = from
    await film.play(until - from)
    now = until
  }
  film.watch = null
}
