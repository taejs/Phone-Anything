// 저장과 이어하기 코드. 상태가 아니라 플레이어가 한 일을 적어 두고 다시 돌린다.
// 그래서 글 파일을 고친 뒤에도, 다른 언어로 바꾼 뒤에도 같은 지점으로 돌아온다.

/**
 * @typedef {import('./engine.js').Action} Action
 * @typedef {import('./engine.js').Game} Game
 * @typedef {{t: number, log: [number, Action][], found: number[]}} Save t는 플레이 시간(ms), found는 도감에 모은 엔딩 번호
 */

import { MAX_REPLY, MAX_TEXT } from './llm.js'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const KINDS = ['unlock', 'open', 'leave', 'choose', 'type', 'press', 'answer', 'decline', 'hangup', 'dialogue', 'ai-choice']
const TICK = 50

/** 6비트씩 쓴다. 32 이상이면 다음 글자로 이어진다. */
function number(n) {
  let out = ''
  do {
    const low = n % 32
    n = Math.floor(n / 32)
    out += ALPHABET[n ? low + 32 : low]
  } while (n)
  return out
}

/** 이름은 네 글자(24비트)로 줄인다. */
function short(name) {
  let h = 0x811c9dc5
  for (const byte of new TextEncoder().encode(name)) h = Math.imul(h ^ byte, 0x01000193) >>> 0
  h = (h ^ (h >>> 15)) >>> 0
  return [0, 6, 12, 18].map((shift) => ALPHABET[(h >>> shift) & 63]).join('')
}

const check = (text) => short(text).slice(0, 2)

/** 다음에 시간을 이만큼 단위로 자른다. 코드에 적은 때와 실제로 한 때가 같아야 다시 돌려도 같다. */
export const tick = (/** @type {number} */ t) => Math.ceil(t / TICK) * TICK

function pack(text) {
  const bytes = [...new TextEncoder().encode(text)]
  return number(bytes.length) + bytes.map((b) => ALPHABET[b >> 6] + ALPHABET[b & 63]).join('')
}

/** @param {Save} save @param {number} [language] 몇 번째 언어로 하던 이야기인가 */
export function encode(save, language = 0) {
  let out = number(language) + number(save.found.reduce((sum, i) => sum + 2 ** i, 0))
  let before = 0
  for (const [t, a] of save.log) {
    const kind = a.do === 'choose' && a.ai ? 'ai-choice' : a.do
    out += number(Math.round((t - before) / TICK)) + ALPHABET[KINDS.indexOf(kind)]
    before = t
    if (a.do === 'unlock' || a.do === 'open') out += short(a.id)
    if (a.do === 'choose') out += short(a.event) + number(a.i)
    if (a.do === 'press') out += short(a.id) + number(a.i)
    if (a.do === 'type' || a.do === 'dialogue') out += short(a.chat) + pack(a.text)
    if (a.do === 'dialogue') out += pack(a.reply)
  }
  out += number(Math.round((save.t - before) / TICK)) + ALPHABET[63]
  return `L1${check(out)}${out}`
}

/** 읽을 수 없는 코드면 null. @param {Game[]} games 언어마다 하나 @param {string} code @returns {Save & {language: number} | null} */
export function decode(games, code) {
  const text = code.replace(/\s/g, '').replace(/^.*#code=/, '')
  const body = text.slice(4)
  if (!text.startsWith('L1') || check(body) !== text.slice(2, 4)) return null
  let at = 0
  const read = () => {
    let n = 0
    for (let scale = 1; ; scale *= 32) {
      const digit = ALPHABET.indexOf(body[at++] ?? '')
      if (digit < 0) throw new Error('short code')
      n += (digit & 31) * scale
      if (digit < 32) return n
    }
  }
  function unpack(limit = Infinity) {
    const length = read()
    if (length > limit * 3 || length > (body.length - at) / 2) throw new Error('long text')
    const bytes = Array.from({ length }, () => ALPHABET.indexOf(body[at++]) * 64 + ALPHABET.indexOf(body[at++]))
    const text = new TextDecoder().decode(new Uint8Array(bytes))
    if (text.length > limit) throw new Error('long text')
    return text
  }
  const language = read()
  const game = games[language]
  if (!game) return null
  const names = new Map([...game.items.keys(), '', ...game.story.events.map((e) => e.id), ...game.programs.keys()].map((name) => [short(name), name]))
  // 글 파일이 바뀌어 없어진 이름은 그대로 둔다. 다시 돌릴 때 건너뛴다.
  const name = () => names.get(body.slice(at, (at += 4))) ?? '?'
  const bits = read()
  const found = game.story.endings.map((_, i) => i).filter((i) => Math.floor(bits / 2 ** i) % 2)
  /** @type {[number, any][]} */
  const log = []
  let t = 0
  try {
    for (;;) {
      t += read() * TICK
      const kind = body[at++]
      if (kind === ALPHABET[63]) return { language, t, log, found }
      const action = { do: KINDS[ALPHABET.indexOf(kind)] }
      if (action.do === 'unlock' || action.do === 'open') Object.assign(action, { id: name() })
      if (action.do === 'ai-choice') Object.assign(action, { do: 'choose', ai: true })
      if (action.do === 'choose') Object.assign(action, { event: name(), i: read() })
      if (action.do === 'press') Object.assign(action, { id: name(), i: read() })
      if (action.do === 'type') Object.assign(action, { chat: name(), text: unpack() })
      if (action.do === 'dialogue') Object.assign(action, { chat: name(), text: unpack(MAX_TEXT), reply: unpack(MAX_REPLY) })
      log.push([t, action])
    }
  } catch {
    return null
  }
}

/**
 * 이야기의 뼈대. 두 언어의 뼈대가 같으면 순서로 짝을 지어 플레이 도중에 언어를 바꿀 수 있다.
 * @param {import('./parse.js').Story} story @returns {[string, string][]} [무엇, 모양]
 */
export function shape(story) {
  const of = (body = []) => body.map((s) => s.k + (s.k === 'choice' ? s.options.map((o) => `${o.kind}(${of(o.body)})`) : s.k === 'if' ? [...s.branches.map((b) => b.body), s.other].map((b) => `(${of(b)})`) : s.k === 'call' ? `(${of(s.answer)})(${of(s.decline)})` : s.k === 'button' ? `(${of(s.body)})` : '')).join()
  return [
    ...story.apps.map((app) => /** @type {[string, string]} */ ([app.id, app.items.map((item) => `${Boolean(item.code)}${[item.photos, item.log, item.pictures, item.comments, item.turns].map((list) => list?.length ?? '').join('.')}${of((item.body ?? []).filter((s) => s.k === 'button' || s.k === 'if'))}`).join(';')])),
    ...story.events.map((event, i) => /** @type {[string, string]} */ ([`when ${event.id}`, `${i}${of(event.body)}`])),
    ['ending', String(story.endings.length)],
    ['stats', String(story.stats.length)],
  ]
}

/** 두 이야기가 처음으로 어긋나는 곳. 같으면 null. */
export function mismatch(a, b) {
  const [x, y] = [shape(a), shape(b)]
  for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i]?.[1] !== y[i]?.[1]) return (y[i] ?? x[i])[0]
  return null
}

/** 한 언어에서 한 일을 다른 언어에서 한 일로 옮긴다. 뼈대가 같아야 한다. @param {Game} from @param {Game} to @param {Save} save @returns {Save} */
export function translate(from, to, save) {
  const pair = (/** @type {Map<string, any>} */ a, /** @type {Map<string, any>} */ b) => {
    const names = [...b.keys()]
    return new Map([...a.keys()].map((name, i) => [name, names[i]]))
  }
  const items = pair(from.items, to.items)
  const events = pair(from.programs, to.programs)
  return {
    ...save,
    log: save.log.map(([t, a]) => {
      const { text, ...rest } = /** @type {any} */ (a)
      if (a.do === 'choose') return [t, { ...rest, event: events.get(a.event) }]
      if (a.do === 'type' || a.do === 'dialogue') return [t, { ...a, chat: items.get(a.chat) }]
      return [t, 'id' in a && a.id ? { ...a, id: items.get(a.id) } : a]
    }),
  }
}
