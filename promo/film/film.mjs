// 실제 폰을 눌러 찍는다. node promo/film/film.mjs ko|en [gif]
import fs from 'node:fs'
import path from 'node:path'
import { build } from '../../src/build.js'
import { readWork } from '../../src/work.js'
import { Camera, ffmpeg, FPS, here, launch, root, scratch, serve } from './camera.mjs'
import { writeSound } from './sound.mjs'

const [lang = 'ko', kind = 'video'] = process.argv.slice(2)
const gif = kind === 'gif'
const ko = lang === 'ko'
const work = readWork(path.join(root, 'demo/cancel'))
const { source, story } = work.stories.find((one) => one.story.lang === lang)
const room = story.apps.find((app) => app.id === 'messages').items[0]
const words = ko ? {
  hook: 'AI 구독 넷이 나 빼고\n단톡방을 만들었다',
  pretend: '일단 AI인 척 답장해 보자',
  lunch: '점심에 어디서 먹었더라?',
  reveal: '...사용자님?',
  midnight: '자정에 누구를 남길까?',
  script: '이 대화는 글 파일 한 장에서 시작된다',
} : {
  hook: 'My 4 AI subscriptions have a group chat.\nI got added by mistake.',
  pretend: 'Can I pass for a new AI?',
  lunch: 'Where did I eat lunch today?',
  reveal: '...Wait. Is that you?',
  midnight: 'Who stays at midnight?',
  script: 'Write the chat in story.md.',
}

const temp = scratch()
build(work, path.join(temp, 'cancel'))
const server = await serve({ film: here, cancel: path.join(temp, 'cancel') })
const browser = await launch()
const film = new Camera({
  browser, url: server.url, out: path.join(temp, 'frames'),
  ...(gif ? { size: [432, 944], view: { left: 216, top: 472 } } : {}),
})
const choice = (i) => `[data-do=choose][data-i="${i}"]`
const advance = (ms) => film.phone.evaluate((ms) => window.phoneAnything.advance(ms), ms)
const show = (caption) => film.say(gif ? '' : caption)
const focus = (y, scale = 2.42) => film.cut({ x: 216, y, scale })

// 편집점 사이의 대기는 이야기 시계로 건너뛴다. 화면에 나온 선택지만 누른다.
async function until(selector) {
  const target = film.phone.locator(selector)
  for (let n = 0; n < 900; n++) {
    if (await target.count()) {
      await film.skip(500)
      await film.skip(0)
      return
    }
    await advance(selector === '.caption .options' ? 500 : 100)
  }
  throw new Error(`Missing ${selector}`)
}

async function openRoom() {
  await film.load(`cancel/?fresh&clock=manual&lang=${lang}`)
  await film.press('[data-do=start]')
  await until('.notice:nth-child(2)')
  show(words.hook)
  if (!gif) focus(688)
  film.sound('buzz')
  await film.hold(gif ? 1300 : 1700)
  await film.tap(`[data-do=notice][data-id=${JSON.stringify(room.id)}]`, { lead: 300 })
  show(words.pretend)
  if (!gif) focus(552)
  await film.play(400)
  if (!await film.phone.locator('[data-key]').count()) throw new Error('The room did not open')
  await film.tap('[data-key="1"]', { lead: 300, sound: 'unlock' })
  await film.skip(200)
  if (!gif) focus(706, 2.22)
  await until('.reply .options')
}

async function chat() {
  await openRoom()
  const code = await film.phone.evaluate(() => window.phoneAnything.code)
  film.touch = null
  await film.hold(gif ? 900 : 1050)
  await film.tap(choice(0), { lead: 300 })
  await until('.message.mine')
  await film.play(500)
  await until(choice(0))
  film.sound('message')
  if (!gif) focus(693, 2.1)
  await film.hold(gif ? 500 : 900)
  await film.tap(choice(0), { lead: 200 })
  await film.play(300)
  await until(choice(2))
  film.touch = null
  if (!gif) focus(706, 2.22)
  await film.hold(gif ? 400 : 800)
  await film.tap(choice(2), { lead: 200 })
  await film.play(300)
  film.touch = null
  await until(choice(1))
  show(words.lunch)
  await film.hold(gif ? 900 : 1400)
  await film.tap(choice(1), { lead: 300 })
  await film.play(300)
  await until(`.bubble:text-is(${JSON.stringify(words.reveal)})`)
  show(words.reveal)
  film.sound('hush')
  film.sound('last')
  await film.play(500)
  await film.hold(gif ? 1500 : 1900)
  return code
}

async function guests() {
  await until('.caption .options')
  const code = await film.phone.evaluate(() => window.phoneAnything.code)
  for (const [i, name] of room.with.entries()) {
    if (i) await film.phone.evaluate((code) => window.phoneAnything.load(code), code)
    await film.press(choice(i))
    await until('.figure img')
    const reveal = await film.phone.evaluate(() => window.phoneAnything.state.stage.line.type)
    await advance(reveal)
    await film.skip(650)
    show(name)
    focus(620, 1.58)
    film.sound('message')
    await film.hold(1900)
  }
  await until('.caption .options')
  show(words.midnight)
  focus(692, 1.84)
  await film.hold(2600)
}

// 첫 질문과 두 답장을 실제 원문에서 읽고, 눌렀을 때 나오는 줄을 짚는다.
async function script(code) {
  const lines = source.split('\n')
  const start = lines.indexOf(`## when open ${room.name}`)
  const excerpt = lines.slice(start, start + 8).map((line, i) => [start + i + 1, line])
  await film.stage('code', `demo/cancel/story.${lang}.md`, excerpt)
  await film.phone.evaluate((code) => window.phoneAnything.load(code), code)
  await advance(600)
  await film.skip(650)
  film.cut({ left: 816, y: 615, scale: 1.24 })
  show(words.script)
  film.sound('warm')
  await film.stage('mark', start + 3)
  await film.hold(1800)
  await film.stage('mark', start + 4)
  await film.tap(choice(0), { lead: 450 })
  await film.play(300)
  await until(choice(0))
  film.touch = null
  await film.stage('mark', start + 5)
  await film.hold(2100)
  await film.stage('end', { line: story.title, small: `taejs.github.io/Phone-Anything/?lang=${lang}` })
  await film.hold(3000)
}

async function encode() {
  const input = ['-framerate', String(FPS), '-i', path.join(film.out, '%05d.png')]
  const out = path.join(root, gif ? `docs/assets/hook.${lang}.gif` : `promo/phone-anything-${lang}.mp4`)
  if (gif) {
    await ffmpeg([...input, '-vf', 'fps=15,scale=360:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', '-loop', '0', out])
  } else {
    const wav = path.join(temp, 'sound.wav')
    writeSound(wav, film.sounds, film.t)
    await ffmpeg([...input, '-i', wav, '-c:v', 'libx264', '-preset', 'fast', '-crf', '17', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out])
  }
  console.log(out, fs.statSync(out).size, film.t / 1000)
}

try {
  await film.open()
  if (gif) {
    await film.stage('bare')
    film.cut({ x: 216, y: 472, scale: 1 })
  }
  const code = await chat()
  if (!gif) {
    await guests()
    await script(code)
  }
  await encode()
} finally {
  await browser.close()
  server.close()
  fs.rmSync(temp, { recursive: true, force: true })
}
