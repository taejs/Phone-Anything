// 화면과 엔진을 잇는다. 플레이어가 한 일을 적어 두고, 시간을 흘리고, 바뀐 것을 그린다.

import { act, advance, begin, clock, codeFits, isOpen, isShown, load, nextWake, replay } from '../engine.js'
import { decode, encode, mismatch, translate } from '../save.js'
import { appThemes, isStock, variables } from '../theme.js'
import { drawCard } from './card.js'
import { render } from './dom.js'
import { PLAIN } from './look.js'
import { lift, move, pull } from './motion.js'
import { view } from './views.js'
import { dayName, time, WORDS } from './words.js'

const { stories, dev = false } = /** @type {any} */ (window).LOREPHONE
const games = stories.map(load)
const skins = appThemes(stories)
const params = new URLSearchParams(location.search)
const root = /** @type {HTMLElement} */ (document.getElementById('app'))
const TICK = 50
const calm = matchMedia('(prefers-reduced-motion: reduce)')

// ── 저장 ──

// 쓰는 중에는 제목을 고쳐도 하던 자리가 남아야 한다
const KEY = `lorephone ${location.pathname.replace(/[^/]*$/, '')} ${dev ? 'dev' : stories[0].title}`
const store = {
  works: true,
  read() {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? 'null')
    } catch {
      return null
    }
  },
  write(value) {
    try {
      localStorage.setItem(KEY, JSON.stringify(value))
      this.works = true
    } catch {
      this.works = false
    }
  },
}

// ── 지금 ──

let kept = params.has('fresh') ? null : store.read()
/** @type {Set<number>} */
let found = new Set(kept?.found ?? [])
let language = Math.max(0, stories.findIndex((one) => one.lang === (params.get('lang') ?? kept?.lang ?? navigator.language.slice(0, 2))))
if (kept?.lang && kept.lang !== stories[language].lang) kept = moveTo(language, kept)

let now = 0
/** @type {[number, any][]} */
let log = []
let s = begin(games[language])
let said = ''
let manual = params.get('clock') === 'manual'
const ui = {
  on: false, path: null, pad: null, sheet: null, reply: null, month: null, confirm: null,
  look: null, lookError: false, torch: false,
  speed: Number(params.get('speed')) || kept?.speed || 1, dismissed: -1, copied: null, badCode: false, card: null, canShare: false,
}

// 잠금화면을 꾸민 것은 이야기가 아니므로 이어하기 코드에 넣지 않고 따로 둔다
const LOOK = `${KEY} look`
/** @type {import('./look.js').Look} */
let look = PLAIN
try {
  if (!params.has('fresh')) look = { ...PLAIN, ...JSON.parse(localStorage.getItem(LOOK) ?? '{}') }
} catch {
  // 저장한 것을 읽을 수 없으면 원래 모양으로 둔다
}
let lookBefore = look
function dress(change) {
  look = { ...look, ...change }
  ui.lookError = false
  try {
    localStorage.setItem(LOOK, JSON.stringify(look))
  } catch {
    ui.lookError = Boolean(change.photo)
  }
  draw()
}

/** 다른 언어로 저장한 것을 옮긴다. 뼈대가 다르면 도감만 남긴다. */
function moveTo(to, save) {
  const from = stories.findIndex((one) => one.lang === save.lang)
  if (from < 0) return { ...save, lang: stories[to].lang, log: [], t: 0 }
  if (from === to) return save
  return mismatch(stories[from], stories[to]) ? { ...save, lang: stories[to].lang, log: [], t: 0 } : { ...translate(games[from], games[to], save), lang: stories[to].lang }
}

const floor = (t) => Math.floor(t / TICK) * TICK
const snapshot = () => ({ lang: stories[language].lang, t: s.ending === null ? floor(now) : s.t, log, found: [...found], speed: ui.speed, path: ui.path })

function save() {
  if (ui.on) store.write(snapshot())
}

/** 적어 둔 일을 다시 돌려 그 지점을 만든다. */
function restore(save) {
  log = save.log
  s = replay(games[language], log, save.t)
  now = s.t
  Object.assign(ui, { path: s.viewing ?? stillThere(save.path), pad: null, reply: null, month: null, dismissed: s.seq })
  noteEnding()
}

/** 보던 화면이 지금도 열 수 있는 곳이면 그대로, 아니면 홈. */
function stillThere(path) {
  const game = games[language]
  const [app] = (path ?? '').split('/')
  const open = (id) => game.items.has(id) && isShown(game, s, id) && isOpen(game, s, id)
  return s.ending === null && isOpen(game, s, '') && open(app) && (path.includes('/~') || open(path)) ? path : null
}

function noteEnding() {
  if (typeof s.ending === 'number' && !found.has(s.ending)) found = new Set([...found, s.ending])
}

// ── 시간 ──

let lastFrame = 0
function frame(at) {
  const passed = Math.min(at - lastFrame, 250)
  lastFrame = at
  if (!manual) flow(passed * ui.speed)
  requestAnimationFrame(frame)
}

function flow(ms) {
  if (!ui.on || ui.sheet || s.ending !== null) return
  now += ms
  const to = floor(now)
  const next = nextWake(s)
  if ((next !== null && next <= to) || to - s.t >= 1000) settle(advance(games[language], s, to - s.t))
}

/** 새 상태를 받아들이고, 새로 생긴 일을 알린다. */
function settle(next) {
  const before = s
  s = next
  const note = s.notices[s.notices.length - 1]
  if (note && note.n > (before.notices[before.notices.length - 1]?.n ?? -1)) {
    buzz(60)
    said = `${WORDS[stories[language].lang].newMessage}. ${note.from}: ${note.text}`
  }
  if (s.call && !before.call) buzz([400, 200, 400, 200, 400])
  if (s.call && !s.call.active) ui.pad = null
  if (s.ending !== null && before.ending === null) {
    noteEnding()
    said = ''
    Object.assign(ui, { path: null, pad: null, reply: null })
    save()
  }
  draw()
}

const buzz = (pattern) => {
  if (!calm.matches && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(pattern)
}

/** 플레이어가 한 일. 이야기가 바뀌었으면 적어 둔다. */
function perform(action) {
  now = Math.ceil(now / TICK) * TICK
  s = advance(games[language], s, now - s.t)
  const next = act(games[language], s, action)
  if (next === s) return false
  log = [...log, [now, action]]
  settle(next)
  save()
  return true
}

// ── 그리기 ──

function draw() {
  const game = games[language]
  const story = game.story
  render(root, view({
    game, story, s, ui, look, clockText: time(clock(s)), dayText: dayName(story.lang, clock(s)), now, stories, skins, found, dev, said, words: WORDS[story.lang],
    saved: Boolean(kept?.log?.length || kept?.t > 3000), storage: store.works, code: () => encode(snapshot(), language),
  }))
  follow()
  document.documentElement.lang = story.lang
  document.title = story.title
}

// 대화는 맨 아래를 따라간다. 플레이어가 위로 올려 읽는 동안에만 멈추고, 다시 내려오면 이어서 따라간다.
/** @type {WeakMap<Element, {top: number, away: boolean}>} */
const reading = new WeakMap()
function follow() {
  for (const el of root.querySelectorAll('[data-stick]')) {
    if (reading.get(el)?.away) continue
    el.scrollTop = el.scrollHeight
    reading.set(el, { top: el.scrollTop, away: false })
  }
}
root.addEventListener('scroll', ({ target }) => {
  const el = /** @type {HTMLElement} */ (target)
  if (!el.dataset?.stick) return
  const { top = 0, away = false } = reading.get(el) ?? {}
  const atEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 40
  reading.set(el, { top: el.scrollTop, away: !atEnd && (away || el.scrollTop < top - 4) })
}, true)
// 그림이 늦게 와서 길이가 늘거나 자판이 올라와 창이 줄어도 마지막 말이 보여야 한다
root.addEventListener('load', follow, true)
addEventListener('resize', follow)

/** 화면이 바뀌면 낭독기와 키보드가 새 화면의 처음에서 시작하게 한다. */
function land() {
  draw()
  const target = root.querySelector('[autofocus]') ?? root.querySelector('.sheet, .pad') ?? root.querySelector('[data-stage]')
  if (target && !target.hasAttribute('tabindex') && !/^(INPUT|TEXTAREA|BUTTON)$/.test(target.tagName)) target.setAttribute('tabindex', '-1')
  ;/** @type {HTMLElement | null} */ (target)?.focus({ preventScroll: true })
}

/** 화면이 저절로 흐르지 않을 때(영상, 검사)는 움직임도 없다. */
let quiet = false
const still = () => quiet || manual || params.has('still')

function go(path, pulled = 0) {
  const from = ui.path
  const visible = ui.on && !ui.pad && isOpen(games[language], s, '') && root.querySelector('.phone')?.getAttribute('data-screen') === (from ?? 'home')
  move(root, { from, to: path, still: still() || !visible, pulled }, () => show(path))
}

function show(path) {
  ui.path = path
  ui.pad = null
  if (path !== null && !path.startsWith('calendar')) ui.month = null
  if (s.viewing && s.viewing !== path) perform({ do: 'leave' })
  land()
}

function open(id) {
  const game = games[language]
  if (!isShown(game, s, id)) return
  if (!isOpen(game, s, id)) return showPad(id)
  ui.dismissed = s.notices[s.notices.length - 1]?.n ?? ui.dismissed
  if (id.startsWith('calendar/')) ui.month = null
  perform({ do: 'open', id })
  go(id)
}

function back() {
  const { path } = ui
  if (ui.pad) return go(path)
  if (path === null) return
  const item = games[language].items.get(path)
  go(item?.album ?? (item?.deleted !== undefined ? 'notes/~deleted' : path.includes('/') ? path.split('/')[0] : null))
}

/** then은 폰 잠금을 푼 뒤 바로 갈 곳이다. */
function showPad(id, then = null) {
  ui.pad = { id, input: '', wrong: 0, then }
  land()
}

function tryCode(input) {
  const game = games[language]
  const { id } = ui.pad
  if (!codeFits(game, id, input)) {
    ui.pad = { ...ui.pad, input: '', wrong: ui.pad.wrong + 1 }
    buzz(200)
    return draw()
  }
  const { then } = ui.pad
  const enter = () => {
    Object.assign(ui, { pad: null, torch: false })
    perform({ do: 'unlock', id })
    quiet = id === ''
    if (id !== '') open(id)
    else if (then) open(then)
    else go(null)
    quiet = false
  }
  id === '' ? lift(root, still(), enter) : enter()
}

/** 되돌릴 수 없는 일은 한 번 더 눌러야 한다. */
function sure(what) {
  if (ui.confirm === what) return (ui.confirm = null), true
  ui.confirm = what
  draw()
  return false
}

function startOver() {
  kept = null
  log = []
  now = 0
  s = begin(games[language])
  Object.assign(ui, { on: true, path: null, pad: null, sheet: null, reply: null, month: null, dismissed: -1 })
  save()
  land()
}

function resume(from) {
  found = new Set([...found, ...(from.found ?? [])])
  Object.assign(ui, { on: true, sheet: null })
  restore(from)
  save()
  land()
}

function useCode(text) {
  const back = decode(games, text)
  if (!back) return false
  language = back.language
  resume(back)
  return true
}

async function copyText(what) {
  const code = encode(snapshot(), language)
  const text = what === 'link' ? `${location.href.replace(/[?#].*$/, '')}#code=${code}` : code
  try {
    await navigator.clipboard.writeText(text)
    ui.copied = what
  } catch {
    const box = document.createElement('textarea')
    box.value = text
    document.body.append(box)
    box.select()
    ui.copied = document.execCommand('copy') ? what : 'failed'
    box.remove()
  }
  draw()
}

const cardFile = async () => new File([await (await fetch(ui.card)).blob()], 'lorephone.png', { type: 'image/png' })

const DO = {
  start: () => (kept ? resume(kept) : startOver()),
  restart: () => sure('restart') && startOver(),
  lang({ lang }) {
    const to = stories.findIndex((one) => one.lang === lang)
    if (to === language) return
    const playing = ui.on && log.length > 0
    if (playing && mismatch(stories[language], stories[to]) && !sure(`lang ${lang}`)) return
    const current = ui.on ? snapshot() : kept
    const moved = current && moveTo(to, current)
    language = to
    if (ui.on) restore(moved)
    else {
      kept = moved
      s = begin(games[to])
    }
    save()
    draw()
  },
  sheet({ sheet }) {
    Object.assign(ui, { sheet, confirm: null, copied: null, badCode: false })
    land()
  },
  'close-sheet'() {
    ui.sheet = null
    land()
  },
  pad: ({ id }) => showPad(id),
  'close-pad': back,
  notice: ({ id }) => showPad('', id),
  torch() {
    ui.torch = !ui.torch
    draw()
  },
  look() {
    lookBefore = look
    Object.assign(ui, { sheet: null, look: 'gallery' })
    land()
  },
  'look-edit'() {
    ui.look = 'edit'
    land()
  },
  'look-close'() {
    ui.look = ui.look === 'edit' ? 'gallery' : null
    land()
  },
  'look-cancel'() {
    dress(lookBefore)
    ui.look = 'gallery'
    land()
  },
  paper: ({ paper }) => dress({ paper }),
  'look-set': ({ key, value }) => dress({ [key]: key === 'solid' ? value === '1' : Number(value) }),
  key({ key }) {
    if (!ui.pad) return
    const { code } = ui.pad.id === '' ? stories[language].lock : games[language].items.get(ui.pad.id)
    ui.pad.input = key === 'erase' ? ui.pad.input.slice(0, -1) : (ui.pad.input + key).slice(0, code.length)
    draw()
    if (ui.pad.input.length === code.length) setTimeout(() => ui.pad?.input.length === code.length && tryCode(ui.pad.input), 120)
  },
  code: (_, form) => tryCode(form.elements.code.value),
  reply({ id }) {
    ui.reply = id
    draw()
  },
  choose({ event, i }) {
    const run = s.runs.find((r) => r.event === event)
    const text = run && games[language].programs.get(event)[run.pc]?.options?.[Number(i)]?.text
    ui.reply = null
    perform({ do: 'choose', event, i: Number(i), text })
  },
  type({ id }, form) {
    const box = form.elements.text
    if (box.value.trim() && perform({ do: 'type', chat: id, text: box.value })) box.value = ''
  },
  open({ id }) {
    if (isOpen(games[language], s, '')) open(id)
  },
  go: ({ id }) => go(id),
  back,
  home: () => go(null),
  press: ({ id, i }) => perform({ do: 'press', id, i: Number(i) }),
  answer: () => perform({ do: 'answer' }),
  decline: () => perform({ do: 'decline' }),
  hangup: () => perform({ do: 'hangup' }),
  month({ by }) {
    const [y, m] = /** @type {HTMLElement} */ (root.querySelector('[data-month]')).dataset.month?.split('-').map(Number) ?? []
    const day = new Date(Date.UTC(y, m - 1 + Number(by), 1))
    ui.month = { y: day.getUTCFullYear(), m: day.getUTCMonth() }
    ui.path = 'calendar'
    draw()
  },
  speed({ speed }) {
    ui.speed = Number(speed)
    save()
    draw()
  },
  copy: ({ what }) => copyText(what),
  load(_, form) {
    if (useCode(form.elements.code.value)) return
    ui.badCode = true
    draw()
  },
  card() {
    const canvas = drawCard({ story: stories[language], found, words: WORDS[stories[language].lang], minutes: Math.max(1, Math.round(s.t / 60000)), clock: time(clock(s)), style: getComputedStyle(document.documentElement) })
    Object.assign(ui, { card: canvas.toDataURL('image/png'), sheet: 'card', canShare: Boolean(navigator.share) })
    land()
  },
  'save-card'() {
    const link = document.createElement('a')
    link.href = ui.card
    link.download = 'lorephone.png'
    link.click()
  },
  async 'share-card'() {
    try {
      const file = await cardFile()
      await navigator.share(navigator.canShare?.({ files: [file] }) ? { files: [file] } : { title: stories[language].title, url: location.href.replace(/[?#].*$/, '') })
    } catch {
      // 공유 창을 그냥 닫은 것이다
    }
  },
  /** 마지막으로 고르거나 쓴 자리로 돌아간다. 고르지 않고 끝났으면 30초 전으로 간다. */
  rewind() {
    const at = log.findLastIndex(([, a]) => ['choose', 'type', 'press', 'decline', 'answer'].includes(a.do))
    const t = at < 0 ? Math.max(0, s.t - 30000) : log[at][0]
    restore({ log: at < 0 ? log.filter(([when]) => when < t) : log.slice(0, at), t: floor(t) })
    save()
    land()
  },
}

function handle(target, event) {
  const el = target?.closest?.('[data-do]')
  if (!el || (event.type === 'click') === (el.tagName === 'FORM')) return
  event.preventDefault()
  const what = el.dataset.do
  if (ui.confirm && !ui.confirm.startsWith(what)) ui.confirm = null
  DO[what]?.(el.dataset, el)
}

root.addEventListener('click', (event) => handle(event.target, event))
// 홈 막대는 눌러도 되고 쓸어 올려도 된다. 앱에서는 창이 손가락을 따라 줄어든다.
/** @type {{y: number, inApp: boolean} | null} */
let swipe = null
let hold = 0
const drop = () => clearTimeout(hold)
root.addEventListener('pointerdown', (event) => {
  const at = /** @type {Element} */ (event.target)
  swipe = at.closest('.foot') && ui.on && s.ending === null && !ui.pad && !ui.look ? { y: event.clientY, inApp: isOpen(games[language], s, '') } : null
  if (at.closest('[data-hold]') && !at.closest('button')) hold = window.setTimeout(DO.look, 520)
})
root.addEventListener('pointermove', (event) => {
  if (Math.abs(event.movementX) + Math.abs(event.movementY) > 6) drop()
  if (swipe?.inApp && ui.path !== null) pull(root, Math.min(1, Math.max(0, swipe.y - event.clientY - 6) / 420))
})
addEventListener('pointercancel', () => { drop(); pull(root, 0); swipe = null })
addEventListener('pointerup', (event) => {
  drop()
  if (!swipe) return
  const { y, inApp } = swipe
  const far = y - event.clientY
  swipe = null
  if (far < 30) return pull(root, 0)
  if (!inApp) showPad('')
  else if (ui.path !== null) go(null, Math.min(1, far / 420))
})
root.addEventListener('contextmenu', (event) => { if (/** @type {Element} */ (event.target).closest('[data-hold]')) event.preventDefault() })
root.addEventListener('input', ({ target }) => {
  const el = /** @type {HTMLInputElement} */ (target)
  if (el.dataset.look) dress({ [el.dataset.look]: Number(el.value) })
})
root.addEventListener('change', async ({ target }) => {
  const el = /** @type {HTMLInputElement} */ (target)
  if (!('photo' in el.dataset) || !el.files?.[0]) return
  // 원본은 저장 공간보다 클 수 있어서 폰 화면만 하게 줄여 둔다. 이 브라우저 밖으로 나가지 않는다.
  const picture = await createImageBitmap(el.files[0]).catch(() => null)
  if (!picture) return
  const scale = Math.min(1, 1300 / picture.height)
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(picture.width * scale), height: Math.round(picture.height * scale) })
  canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height)
  dress({ photo: canvas.toDataURL('image/jpeg', 0.8), paper: 'photo' })
})
root.addEventListener('submit', (event) => handle(event.target, event))
addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (ui.sheet) DO['close-sheet']()
    else if (ui.look) DO['look-close']()
    else if (ui.on && s.ending === null) back()
  }
  if (!ui.pad || ui.sheet || /** @type {HTMLElement} */ (event.target).tagName === 'INPUT') return
  if (/^\d$/.test(event.key)) DO.key({ key: event.key })
  if (event.key === 'Backspace') DO.key({ key: 'erase' })
})

// 폰의 뒤로 가기 단추가 이야기에서 나가 버리지 않고 이야기 속 뒤로 가기가 되게 한다
try {
  history.pushState('inside', '')
  addEventListener('popstate', () => {
    if (!ui.on || (ui.path === null && !ui.pad && !ui.sheet)) return
    history.pushState('inside', '')
    ui.sheet ? DO['close-sheet']() : back()
  })
} catch {
  // 이 브라우저는 기록을 바꾸지 못하게 한다. 뒤로 가기가 그냥 나갈 뿐이다.
}

setInterval(save, 5000)
addEventListener('pagehide', save)
document.addEventListener('visibilitychange', save)

// 글을 쓰면서 보거나, 영상을 찍거나, 자동으로 플레이할 때 쓰는 손잡이
Object.assign(window, {
  lorephone: {
    get story() { return stories[language] },
    get state() { return s },
    get now() { return now },
    get path() { return ui.path },
    get code() { return encode(snapshot(), language) },
    get log() { return log },
    get speed() { return ui.speed },
    set speed(n) { ui.speed = n },
    pause() { manual = true },
    resume() { manual = false },
    advance(ms) { flow(ms); draw() },
    setTheme(theme) {
      // index.html의 :root 규칙을 고친다. 테마를 입은 앱 안의 자막(.skin-0)도 같은 규칙을 쓴다.
      const rules = /** @type {CSSStyleRule[]} */ ([...document.querySelector('style').sheet.cssRules])
      const phone = rules.find((rule) => rule.selectorText?.startsWith(':root'))
      document.documentElement.classList.toggle('stock', isStock(theme))
      for (const [name, value] of Object.entries(variables(theme))) phone.style.setProperty(name, value)
    },
    load: useCode,
    restart: startOver,
  },
})

if (location.hash.startsWith('#code=')) {
  const back = decode(games, location.hash)
  if (back) {
    language = back.language
    kept = { ...back, found: [...new Set([...found, ...back.found])], lang: stories[language].lang }
    found = new Set(kept.found)
    s = begin(games[language])
  }
  try {
    history.replaceState('inside', '', location.pathname + location.search)
  } catch {
    // 주소에 코드가 남을 뿐이다
  }
}
store.write(store.read())
if (dev && kept) resume(kept)
else draw()
requestAnimationFrame((at) => {
  lastFrame = at
  frame(at)
})
