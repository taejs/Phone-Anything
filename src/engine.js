// 이야기의 상태. 순수 함수만 있다. 같은 이야기와 같은 행동은 언제나 같은 상태를 만든다.
// 화면, check의 엔딩 탐색, 자동 플레이, 저장(행동을 다시 돌림)이 모두 이 파일을 쓴다.

import { MAX_REPLY, MAX_TEXT, looksSecret } from './llm.js'
import { plain } from './text.js'

/**
 * @typedef {import('./parse.js').Story} Story
 * @typedef {import('./parse.js').Cond} Cond
 * @typedef {import('./parse.js').Item} Item
 *
 * 플레이어가 할 수 있는 일 전부. 저장 파일과 자동 플레이 경로도 이것의 목록이다.
 * @typedef {{do: 'unlock', id: string}      잠금을 푼다. ''은 폰 잠금. 비밀번호는 codeFits로 먼저 확인한다
 *   | {do: 'open', id: string}              앱이나 항목을 연다
 *   | {do: 'leave'}                         보던 대화방에서 나온다
 *   | {do: 'choose', event: string, i: number, text?: string, ai?: boolean} text가 있으면 순서가 바뀌어도 그 글을 고른다
 *   | {do: 'dialogue', chat: string, text: string, reply: string}
 *   | {do: 'type', chat: string, text: string}
 *   | {do: 'press', id: string, i: number}  항목 안의 버튼
 *   | {do: 'answer'} | {do: 'decline'} | {do: 'hangup'}} Action
 *
 * @typedef {{from: string, text?: string, img?: string, alt?: string, spot?: string, at: number, t: number} | {mid: string, t: number}} Message
 * @typedef {{log: Message[], unread: number, seen: number, typing: string | null, holder: number | null, readAt: number, readCount: number}} ChatState
 *   seen은 상대가 읽은 내 메시지의 끝, readAt과 readCount는 마지막으로 "1"이 사라진 때와 개수
 * @typedef {{id: number, event: string, pc: number, phase: number, wake: number | null, waiting: null | 'chat' | 'call' | 'caption' | 'choice' | 'ring' | 'stage', prompt?: string}} Run
 *
 * 무대. 폰을 덮고 서는 한 장면이다. line은 지금 대사 상자에 보이는 줄이고, at은 그 줄이 뜬 때,
 * type은 글자가 다 나올 때까지, hold는 다 읽힐 때까지 걸리는 시간, run은 지금 말하는 사건이다.
 * @typedef {{
 *   place: string, picture: string | null, from: string | null,
 *   cast: {who: string, picture: string | null, at: 'left'|'center'|'right'}[],
 *   line: null | {n: number, from: string, text: string, at: number, type: number, hold: number},
 *   run: number | null
 * }} Stage
 *
 * @typedef {{
 *   turns?: number, t: number, base: number, baseT: number, battery: number,
 *   stats: Record<string, number>, facts: Record<string, number>, typed: string[],
 *   chats: Record<string, ChatState>, viewing: string | null,
 *   runs: Run[], seq: number, dirty: boolean,
 *   call: null | {from: string, run: number, active: boolean, since: number, lines: {from: string, text: string}[]},
 *   calls: {from: string, at: number, kind: 'in' | 'missed', ms: number}[],
 *   caption: null | {run: number, text: string},
 *   passage: null | {text: string},
 *   stage: null | Stage, lines: {from: string, text: string}[],
 *   notices: {n: number, chat?: string, from: string, text: string, img?: boolean, at: number, t: number}[],
 *   ending: null | number | 'trial'
 * }} State
 *
 * @typedef {{story: Story, items: Map<string, any>, programs: Map<string, any[]>, buttons: Map<string, any[]>}} Game
 */

const clamp = (low, n, high) => Math.max(low, Math.min(high, n))
const GAP = 450
const RING = 25000
export const PASSAGE = 3200
const typingTime = (step) => (step.text ? clamp(800, 420 + step.text.length * 65, 3400) : 1300)
const voiceTime = (text) => clamp(1500, 900 + text.length * 85, 6500)
const thinkTime = (text) => clamp(2200, 1300 + text.length * 80, 7000)
/** 무대에서 글자가 한 자씩 다 나올 때까지 */
const typeTime = (text = '') => clamp(260, text.length * 38, 1500)
/** 무대에서 한 줄을 읽는 데 드는 시간. 자동으로 넘길 때 이만큼 기다린다. */
const readTime = (text = '') => typeTime(text) + clamp(900, 380 + text.length * 48, 5200)

// ── 준비 ──

/** 나무 모양의 본문을 한 줄로 편다. 갈래는 자리 번호로 뛴다. */
function flatten(body) {
  const ops = []
  const patch = (op, key) => (op[key] = ops.length)
  const add = (steps) => {
    for (const step of steps) {
      if (step.k === 'if') {
        const exits = []
        for (const { cond, body: inner } of step.branches) {
          const test = { k: 'unless', cond, to: 0 }
          ops.push(test)
          add(inner)
          const exit = { k: 'goto', to: 0 }
          ops.push(exit)
          exits.push(exit)
          patch(test, 'to')
        }
        add(step.other)
        exits.forEach((exit) => patch(exit, 'to'))
      } else if (step.k === 'choice') {
        const options = step.options.map(({ body: _, ...o }) => ({ ...o, to: 0 }))
        const op = { ...step, options, end: 0 }
        ops.push(op)
        const exits = step.options.map((o, i) => {
          patch(options[i], 'to')
          add(o.body)
          const exit = { k: 'goto', to: 0 }
          ops.push(exit)
          return exit
        })
        for (const exit of [...exits]) patch(exit, 'to')
        patch(op, 'end')
      } else if (step.k === 'call') {
        const ring = { k: 'ring', from: step.from, hangup: 0, decline: 0 }
        ops.push(ring)
        add(step.answer)
        patch(ring, 'hangup')
        ops.push({ k: 'hangup' })
        const exit = { k: 'goto', to: 0 }
        ops.push(exit)
        patch(ring, 'decline')
        add(step.decline)
        patch(exit, 'to')
      } else ops.push(step)
    }
  }
  add(body)
  return ops
}

/** 항목 본문의 버튼을 적힌 순서대로 모은다. 순서가 곧 번호다. */
export function buttonsOf(body = []) {
  return body.flatMap((step) => (step.k === 'button' ? [step] : step.k === 'if' ? [...step.branches.flatMap((b) => buttonsOf(b.body)), ...buttonsOf(step.other)] : []))
}

/** @param {Story} story @returns {Game} */
export function load(story) {
  const items = new Map()
  const programs = new Map()
  const buttons = new Map()
  for (const app of story.apps) {
    items.set(app.id, app)
    for (const item of app.items) {
      for (const one of [item, ...(item.photos ?? [])]) {
        items.set(one.id, one)
        const list = buttonsOf(one.body)
        buttons.set(one.id, list)
        list.forEach((button, i) => programs.set(`${one.id}>${i}`, flatten(button.body)))
      }
    }
  }
  for (const event of story.events) programs.set(event.id, flatten(event.body))
  return { story, items, programs, buttons }
}

/** @param {Game} game @returns {State} */
export function begin(game) {
  const { story } = game
  /** @type {State} */
  const s = {
    t: 0, base: story.start, baseT: 0, battery: story.battery,
    stats: Object.fromEntries(story.stats.map((x) => [x.name, x.value])), facts: {}, typed: [],
    chats: {}, viewing: null, runs: [], seq: 0, dirty: true,
    call: null, calls: [], caption: null, passage: null, stage: null, lines: [], notices: [], ending: null,
  }
  const rooms = story.apps.find((a) => a.id === 'messages')?.items.slice() ?? []
  if (story.llm) {
    s.turns = 0
    rooms.push(...(story.apps.find((a) => a.id === 'ai')?.items.filter((item) => item.persona) ?? []))
  }
  for (const chat of rooms) {
    s.chats[chat.id] = { log: [], unread: chat.unread ?? 0, seen: 0, typing: null, holder: null, readAt: -1, readCount: 0 }
  }
  settle(game, s)
  return s
}

/** @returns {State} */
function copy(s) {
  const chats = {}
  for (const id in s.chats) chats[id] = { ...s.chats[id], log: s.chats[id].log.slice() }
  return {
    ...s, stats: { ...s.stats }, facts: { ...s.facts }, typed: s.typed.slice(), chats,
    runs: s.runs.map((r) => ({ ...r })), call: s.call && { ...s.call, lines: s.call.lines.slice() },
    calls: s.calls.slice(), notices: s.notices.slice(), lines: s.lines.slice(),
  }
}

// ── 읽기 ──

/** @param {State} s @param {Cond | undefined} cond @returns {boolean} */
export function holds(s, cond) {
  if (cond === undefined) return true
  if (typeof cond === 'boolean') return cond
  switch (cond[0]) {
    case 'and': return cond.slice(1).every((c) => holds(s, c))
    case 'or': return cond.slice(1).some((c) => holds(s, c))
    case 'not': return !holds(s, cond[1])
    case 'f': return cond[1] in s.facts
    case 't': return s.typed.some((text) => cond[1].some((word) => text.includes(word)))
    default: {
      const [, name, op, value] = /** @type {['n', string, string, number]} */ (cond)
      const now = s.stats[name]
      return op === '>=' ? now >= value : op === '<=' ? now <= value : op === '>' ? now > value : op === '<' ? now < value : now === value
    }
  }
}

/** 이야기 안의 지금 시각(분) */
export const clock = (/** @type {State} */ s) => s.base + Math.floor((s.t - s.baseT) / 60000)

/** 잠금이 풀렸는가. ''은 폰 잠금. */
export function isOpen(game, s, id) {
  const target = id === '' ? game.story.lock : game.items.get(id)
  return !target?.code || `unlock:${id}` in s.facts
}

export const codeFits = (game, id, input) => plain((id === '' ? game.story.lock : game.items.get(id))?.code ?? '') === plain(input)

const appOf = (id) => (id.includes('/') ? id.slice(0, id.indexOf('/')) : id)

/** 지금 화면에 보이는 항목인가(잠겨 있어도 이름은 보인다). */
export function isShown(game, s, id) {
  const item = game.items.get(id)
  if (!item || !holds(s, item.show)) return false
  if (item.album) return isShown(game, s, item.album) && isOpen(game, s, item.album)
  return id === appOf(id) || (isShown(game, s, appOf(id)) && isOpen(game, s, appOf(id)))
}

/** 지금 고를 수 있는 선택지. i는 묶음 안의 번호다. */
export function choices(game, s) {
  return s.runs.filter((r) => r.waiting === 'choice').map((run) => {
    const op = game.programs.get(run.event)[run.pc]
    const options = op.options.map((o, i) => ({ ...o, i })).filter((o) => holds(s, o.cond))
    return {
      event: run.event, chat: op.chat, place: op.place, prompt: run.prompt,
      options: options.filter((o) => o.kind === 'say' || o.kind === 'act'),
      typed: options.filter((o) => o.kind === 'type'),
    }
  })
}

/** 보고 있는 이 방에 아무 말이나 써서 보낼 수 있는가. 잠긴 폰에서는 선택지만 고를 수 있다. */
export const canType = (game, s, chat) => s.viewing === chat && (game.items.get(chat)?.input || choices(game, s).some((c) => c.chat === chat && c.typed.length > 0))

/** 대화는 지금 열어 보고 있는 방에서만 한다. 대본의 입력과는 별개다. */
export function canTalk(game, s, chat) {
  return Boolean(game.story.llm && s.turns < game.story.llm.maxTurns && s.viewing === chat &&
    s.chats[chat] && game.items.get(chat)?.persona && s.ending === null && !s.call && !s.stage && !s.passage &&
    isOpen(game, s, '') && isShown(game, s, chat) && isOpen(game, s, chat))
}

export const canPress = (game, s, id, i) => `open:${id}` in s.facts && isShown(game, s, id) && isOpen(game, s, id) && !(`press:${id}>${i}` in s.facts) && reachable(s, game.items.get(id).body, game.buttons.get(id)[i])
const reachable = (s, body, button) => body.some((step) => step === button || (step.k === 'if' && reachable(s, branchOf(s, step), button)))
/** 조건에 맞는 갈래의 본문 */
export const branchOf = (s, step) => step.branches.find((b) => holds(s, b.cond))?.body ?? step.other

/**
 * 이것을 열면 함께 본 것이 되는 것들. 앨범 속 사진을 보면 앨범과 앱도 연 것이고,
 * 딸린 글이 없는 통화 기록은 전화 앱을 열면 이미 다 보인다.
 */
export function seenWith(game, id) {
  const item = game.items.get(id)
  const bare = id === 'phone' ? item.items.filter((call) => !call.body?.length).map((call) => call.id) : []
  return [...new Set([appOf(id), item.album ?? id, id, ...bare])]
}

/** 저절로 일어날 다음 일의 때. 없으면 null. */
export function nextWake(s) {
  let next = null
  for (const run of s.runs) if (run.wake !== null && (next === null || run.wake < next)) next = run.wake
  return next
}

// ── 바꾸기 ──

/** 시간을 흘린다. 한 번에 흘리든 나눠 흘리든 결과가 같다. @returns {State} */
export function advance(game, state, ms) {
  const s = copy(state)
  const to = s.t + Math.max(0, ms)
  while (s.ending === null) {
    const next = nextWake(s)
    if (next === null || next > to) break
    s.t = next
    settle(game, s)
  }
  if (s.ending === null) s.t = to
  return s
}

/** 할 수 없는 행동이면 받은 상태를 그대로 돌려준다. @param {Game} game @param {State} state @param {Action} action @returns {State} */
export function act(game, state, action) {
  if (state.ending !== null || !inReach(game, state, action)) return state
  const s = copy(state)
  if (!apply(game, s, action)) return state
  settle(game, s)
  return s
}

const CALLING = ['answer', 'decline', 'hangup']

/** 그 자리의 선택지를 고르는 행동인가 */
const answering = (game, s, action, place) => action.do === 'choose' && choices(game, s).some((c) => c.event === action.event && c.place === place)

/**
 * 시간이 건너뛰는 화면에서는 아무것도 누를 수 없고, 전화가 오면 전화 화면만 누를 수 있다.
 * 무대도 폰을 덮는다. 무대에서는 무대의 선택지와 전화만 된다.
 */
function inReach(game, s, action) {
  if (s.passage) return false
  if (s.call) return CALLING.includes(action.do) || answering(game, s, action, 'call')
  if (s.stage) return answering(game, s, action, 'stage')
  return true
}

function apply(game, s, action) {
  switch (action.do) {
    case 'unlock':
      if (action.id !== '' && (!isOpen(game, s, '') || !isShown(game, s, action.id))) return false
      s.viewing = null
      return !isOpen(game, s, action.id) && know(s, `unlock:${action.id}`)
    case 'open': {
      const { id } = action
      if (!isOpen(game, s, '') || !isShown(game, s, id) || !isOpen(game, s, id)) return false
      let news = seenWith(game, id).filter((one) => isShown(game, s, one)).map((one) => know(s, `open:${one}`)).includes(true)
      if (id === 'phone' && s.notices.some((n) => !n.chat)) {
        s.notices = s.notices.filter((n) => n.chat)
        news = true
      }
      if (s.viewing === id) return news
      if (!s.chats[id]) {
        const left = s.viewing !== null
        s.viewing = null
        return news || left
      }
      s.viewing = id
      if (id.startsWith('messages/')) read(s, id)
      return true
    }
    case 'leave':
      if (s.viewing === null) return false
      s.viewing = null
      return true
    case 'dialogue': {
      const { chat, text, reply } = action
      if (!canTalk(game, s, chat)) return false
      if (typeof text !== 'string' || typeof reply !== 'string' || !text.trim() || !reply.trim() ||
        text.length > MAX_TEXT || reply.length > MAX_REPLY || looksSecret(text) || looksSecret(reply)) return false
      const room = s.chats[chat]
      const item = game.items.get(chat)
      const from = item.turns ? 'ai' : item.with[0] ?? item.name
      // 답을 받아도 read, typed, said 조건은 생기지 않는다.
      room.log.push({ from: 'me', text, at: clock(s), t: s.t }, { from, text: reply, at: clock(s), t: s.t })
      room.seen = room.log.length
      s.turns++
      return true
    }
    case 'choose': {
      const run = s.runs.find((r) => r.waiting === 'choice' && r.event === action.event)
      const op = run && game.programs.get(run.event)[run.pc]
      if (action.ai && (!canTalk(game, s, op?.chat) || !Number.isInteger(action.i))) return false
      const option = action.ai ? op.options[action.i] : op?.options.find((o) => o.text !== undefined && o.text === action.text) ?? op?.options[action.i]
      if (!option || !['say', 'act'].includes(option.kind) || !holds(s, option.cond) || !canAnswer(game, s, op)) return false
      if (action.ai) s.turns++
      const aloud = option.kind === 'say'
      if (op.place === 'call') s.call?.lines.push({ from: 'me', text: option.text })
      else if (op.place === 'stage') aloud && speak(s, 'me', option.text)
      else if (aloud) send(s, op.chat, { from: 'me', text: option.text })
      know(s, `said:${option.text}`)
      resume(s, run, option.to, op.place === 'call' ? 700 : 0)
      return true
    }
    case 'type': {
      const text = action.text.trim()
      if (!text || !s.chats[action.chat] || !canType(game, s, action.chat)) return false
      if (game.story.llm && (!action.chat.startsWith('messages/') || looksSecret(text))) return false
      send(s, action.chat, { from: 'me', text })
      s.typed.push(plain(text))
      s.dirty = true
      for (const run of s.runs) {
        const op = run.waiting === 'choice' ? game.programs.get(run.event)[run.pc] : null
        if (op?.chat !== action.chat) continue
        const open = op.options.filter((o) => o.kind === 'type' && holds(s, o.cond))
        const hit = open.find((o) => o.words.some((w) => plain(text).includes(w))) ?? open.find((o) => !o.words.length)
        if (hit) resume(s, run, hit.to, 0)
      }
      return true
    }
    case 'press':
      if (!game.buttons.get(action.id)?.[action.i] || !canPress(game, s, action.id, action.i)) return false
      know(s, `press:${action.id}>${action.i}`)
      know(s, `said:${game.buttons.get(action.id)[action.i].text}`)
      spawn(s, `${action.id}>${action.i}`)
      return true
    case 'answer':
    case 'decline': {
      if (!s.call || s.call.active) return false
      const run = s.runs.find((r) => r.id === s.call.run)
      if (action.do === 'answer') pickUp(s, run)
      else giveUp(game, s, run)
      return true
    }
    case 'hangup': {
      if (!s.call?.active) return false
      const run = s.runs.find((r) => r.id === s.call.run)
      resume(s, run, s.call.hangup, 0)
      return true
    }
  }
}

/** 대화방의 선택지는 그 방에서, 또는 잠금화면의 알림에서 고른다. */
const canAnswer = (game, s, choice) => !choice.chat || s.viewing === choice.chat || !isOpen(game, s, '')

function know(s, fact) {
  if (fact in s.facts) return false
  s.facts[fact] = s.t
  s.dirty = true
  return true
}

function resume(s, run, pc, delay) {
  Object.assign(run, { pc, phase: 0, waiting: null, wake: s.t + delay })
}

function spawn(s, event) {
  s.runs.push({ id: s.seq++, event, pc: 0, phase: 0, wake: s.t, waiting: null })
}

function read(s, id) {
  const chat = s.chats[id]
  s.notices = s.notices.filter((n) => n.chat !== id)
  if (!chat.unread) return
  Object.assign(chat, { readAt: s.t, readCount: chat.unread, unread: 0 })
  know(s, `read:${id}`)
}

function send(s, id, message) {
  const chat = s.chats[id]
  const { from, text, img, alt, spot, mid } = message
  if (mid !== undefined) return void chat.log.push({ mid, t: s.t })
  chat.log.push({ from, text, img, alt, spot, at: clock(s), t: s.t })
  if (from === 'me') return
  // 보고 있는 방에 온 말은 오자마자 읽은 것이다. "1"이 떴다 사라지지 않는다.
  if (s.viewing === id) return void know(s, `read:${id}`)
  chat.unread++
  s.notices.push({ n: s.seq++, chat: id, from, text: text ?? spot ?? alt ?? '', img: Boolean(img), at: clock(s), t: s.t })
}

function pickUp(s, run) {
  s.call.active = true
  s.call.since = s.t
  know(s, `answer:${s.call.from}`)
  resume(s, run, run.pc + 1, 500)
}

function giveUp(game, s, run) {
  const { from } = s.call
  s.calls.push({ from, at: clock(s), kind: 'missed', ms: 0 })
  s.notices.push({ n: s.seq++, from, text: '', at: clock(s), t: s.t })
  know(s, `decline:${from}`)
  resume(s, run, game.programs.get(run.event)[run.pc].decline, 0)
  s.call = null
}

/** 지금 때에 일어날 수 있는 일을 다 일어나게 한다. */
function settle(game, s) {
  for (;;) {
    if (s.ending !== null) return
    if (s.dirty) {
      s.dirty = false
      for (const event of game.story.events) {
        if (!(`event:${event.id}` in s.facts) && holds(s, event.when)) {
          s.facts[`event:${event.id}`] = s.t
          spawn(s, event.id)
        }
      }
    }
    const run = s.runs.find((r) => isReady(game, s, r))
    if (!run) return
    step(game, s, run)
  }
}

function isReady(game, s, run) {
  if (run.waiting === 'chat') return s.chats[game.programs.get(run.event)[run.pc].chat].holder === null
  if (run.waiting === 'call') return s.call === null
  if (run.waiting === 'caption') return s.caption === null
  if (run.waiting === 'stage') return s.stage === null || s.stage.run === null
  return run.wake !== null && run.wake <= s.t
}

function release(s, run) {
  for (const id in s.chats) if (s.chats[id].holder === run.id) Object.assign(s.chats[id], { holder: null, typing: null })
  if (s.stage?.run === run.id) s.stage = { ...s.stage, run: null }
}

/** 무대에도 한 사건만 말한다. 다른 사건이 말하는 중이면 끝날 때까지 기다린다. */
function takeStage(s, run) {
  if (s.stage.run === run.id) return true
  release(s, run)
  if (s.stage.run !== null) return block(run, 'stage')
  s.stage = { ...s.stage, run: run.id }
  return true
}

/** 무대의 대사 상자에 한 줄을 올린다. 이름이 비어 있으면 지문이다. */
function speak(s, from, text) {
  s.lines.push({ from, text })
  if (s.stage) s.stage = { ...s.stage, line: { n: s.seq++, from, text, at: s.t, type: typeTime(text), hold: readTime(text) } }
}

/** 한 방에는 한 사건만 말한다. 다른 사건이 말하는 중이면 끝날 때까지 기다린다. */
function takeChat(s, run, id) {
  const chat = s.chats[id]
  if (chat.holder === run.id) return true
  release(s, run)
  if (chat.holder !== null) return block(run, 'chat')
  chat.holder = run.id
  return true
}

function block(run, waiting) {
  Object.assign(run, { waiting, wake: null })
  return false
}

const samePlace = (a, b) => a.place === b.place && a.chat === b.chat

const QUIET = ['goto', 'unless', 'stat', 'choice', 'think']

function step(game, s, run) {
  const op = game.programs.get(run.event)[run.pc]
  run.waiting = run.waiting === 'choice' || run.waiting === 'ring' ? run.waiting : null
  if (s.caption?.run === run.id && !QUIET.includes(op?.k)) s.caption = null
  const next = (delay = 0) => resume(s, run, run.pc + 1, delay)
  const later = (delay) => Object.assign(run, { phase: run.phase + 1, wake: s.t + delay })
  // 무대에 떠 있는 말은 다 읽히고 나서 다음 일이 일어난다. 고른 말도 한 줄이라 같은 시간을 가진다.
  const reading = () => {
    const left = s.stage?.line ? s.stage.line.at + s.stage.line.hold - s.t : 0
    if (left > 0) run.wake = s.t + left
    return left > 0
  }

  if (!op) {
    release(s, run)
    s.runs = s.runs.filter((r) => r !== run)
    return
  }
  switch (op.k) {
    case 'goto': return resume(s, run, op.to, 0)
    case 'unless': return resume(s, run, holds(s, op.cond) ? run.pc + 1 : op.to, 0)
    case 'stat':
      s.stats[op.name] = op.op === '=' ? op.value : s.stats[op.name] + (op.op === '+' ? op.value : -op.value)
      s.dirty = true
      return next()
    case 'say':
      if (!takeChat(s, run, op.chat)) return
      if (run.phase === 0) return later(GAP)
      if (run.phase === 1 && op.from !== 'me') {
        s.chats[op.chat].typing = op.from
        s.chats[op.chat].seen = s.chats[op.chat].log.length
        return later(typingTime(op))
      }
      s.chats[op.chat].typing = null
      send(s, op.chat, op)
      return next()
    case 'typing':
      if (!takeChat(s, run, op.chat)) return
      s.chats[op.chat].typing = run.phase === 0 ? op.from : null
      if (run.phase === 0) s.chats[op.chat].seen = s.chats[op.chat].log.length
      return run.phase === 0 ? later(op.ms) : next()
    case 'mid':
      if (!takeChat(s, run, op.chat)) return
      send(s, op.chat, { mid: op.text })
      return next(GAP)
    case 'wait':
      release(s, run)
      return next(op.ms)
    case 'think':
      if (run.phase === 1) return next()
      if (s.caption && s.caption.run !== run.id) return void block(run, 'caption')
      s.caption = { run: run.id, text: op.text }
      return later(thinkTime(op.text))
    case 'scene':
      if (reading()) return
      // 장소가 바뀌면 사람은 다시 세운다. from은 넘어가는 동안 겹쳐 보일 앞 배경이다.
      s.stage = op.off ? null : { place: op.place, picture: op.img ?? null, from: s.stage?.picture ?? null, cast: [], line: null, run: s.stage?.run ?? null }
      return next()
    case 'stand': {
      if (!s.stage) return next()
      const was = s.stage.cast.find((one) => one.who === op.who)
      const made = { who: op.who, picture: op.img ?? was?.picture ?? null, at: op.at ?? was?.at ?? 'center' }
      // 같은 사람을 다시 세우면 서 있던 자리를 지킨다. 표정만 바꿀 때 자리가 튀지 않는다.
      const cast = op.off ? s.stage.cast.filter((one) => one.who !== op.who) : was ? s.stage.cast.map((one) => (one.who === op.who ? made : one)) : [...s.stage.cast, made]
      s.stage = { ...s.stage, cast }
      return next()
    }
    case 'line':
      if (!s.stage) return next()
      if (!takeStage(s, run)) return
      if (reading()) return
      speak(s, op.from, op.text)
      return next()
    case 'voice':
      s.call.lines.push({ from: op.from, text: op.text ?? op.alt ?? op.spot })
      return next(voiceTime(op.text ?? ''))
    case 'battery':
      s.battery = op.value
      return next()
    case 'unlock':
      know(s, `unlock:${op.id}`)
      return next()
    case 'time': {
      if (run.phase === 0 && reading()) return
      if (run.phase === 1) {
        s.passage = null
        return next(300)
      }
      const now = clock(s)
      const today = Math.floor(now / 1440) * 1440
      const at = op.add !== undefined ? now + op.add : op.at ?? today + op.clock + (today + op.clock <= now ? 1440 : 0)
      Object.assign(s, { base: at, baseT: s.t })
      if (op.add !== undefined) return next()
      release(s, run)
      s.passage = { text: op.text }
      return later(PASSAGE)
    }
    case 'choice': {
      if (run.waiting === 'choice') {
        const timer = op.options.find((o) => o.kind === 'wait' && holds(s, o.cond))
        return resume(s, run, timer ? timer.to : op.end, 0)
      }
      const open = op.options.filter((o) => holds(s, o.cond))
      if (!open.length) return resume(s, run, op.end, 0)
      if (op.chat && !takeChat(s, run, op.chat)) return
      // 기다리는 동안에도 다른 사건은 말할 수 있다. 같은 자리에 새 선택지가 뜨면 옛 선택지와 그 사건은 끝난다.
      release(s, run)
      s.runs = s.runs.filter((r) => r === run || r.waiting !== 'choice' || !samePlace(op, game.programs.get(r.event)[r.pc]))
      run.prompt = s.caption?.run === run.id ? s.caption.text : ''
      if (run.prompt) s.caption = null
      const timer = open.find((o) => o.kind === 'wait')
      Object.assign(run, { waiting: 'choice', wake: timer ? s.t + timer.ms : null })
      return
    }
    case 'ring':
      if (run.waiting === 'ring') return giveUp(game, s, run)
      if (s.call) return void block(run, 'call')
      release(s, run)
      s.call = { from: op.from, run: run.id, active: false, since: s.t, lines: [], hangup: op.hangup }
      Object.assign(run, { waiting: 'ring', wake: s.t + RING })
      return
    case 'hangup':
      s.calls.push({ from: s.call.from, at: clock(s), kind: 'in', ms: s.t - s.call.since })
      s.call = null
      return next(400)
    case 'ending':
    case 'trial':
      if (reading()) return
      s.ending = op.k === 'trial' ? 'trial' : game.story.endings.findIndex((e) => e.name === op.name)
      Object.assign(s, { runs: [], call: null, caption: null, passage: null, stage: null, viewing: null })
      return
  }
  throw new Error(`unknown step ${op.k}`)
}

// ── 다시 돌리기 ──

/** 행동을 적은 때에 차례로 다시 한다. 글 파일이 바뀌어 할 수 없게 된 행동은 건너뛴다. @param {Game} game @param {[number, Action][]} log @param {number} [until] */
export function replay(game, log, until = 0) {
  let s = begin(game)
  for (const [t, action] of log) s = act(game, advance(game, s, t - s.t), action)
  return advance(game, s, until - s.t)
}

/** 지금 화면에서 할 수 있는 새로운 행동을 모두 준다. 이미 본 것을 다시 여는 것처럼 아무것도 바꾸지 않는 행동은 뺀다. @returns {Action[]} */
export function moves(game, s) {
  if (s.ending !== null || s.passage) return []
  /** @type {Action[]} */
  const out = []
  const pick = (c) => c.options.map((o) => ({ do: 'choose', event: c.event, i: o.i, text: o.text }))
  if (s.call) {
    out.push(...(s.call.active ? [{ do: 'hangup' }] : [{ do: 'answer' }, { do: 'decline' }]))
    for (const c of choices(game, s)) if (c.place === 'call') out.push(...pick(c))
    return out
  }
  if (s.stage) {
    for (const c of choices(game, s)) if (c.place === 'stage') out.push(...pick(c))
    return out
  }
  for (const c of choices(game, s)) {
    if (!canAnswer(game, s, c)) continue
    out.push(...pick(c))
    if (c.chat && canType(game, s, c.chat)) out.push(...c.typed.map((o) => ({ do: 'type', chat: c.chat, text: o.words[0] ?? '…' })))
  }
  if (!isOpen(game, s, '')) return [...out, { do: 'unlock', id: '' }]
  for (const [id] of game.items) {
    if (!isShown(game, s, id)) continue
    if (!isOpen(game, s, id)) {
      out.push({ do: 'unlock', id })
      continue
    }
    if (id.startsWith('phone/') && !game.items.get(id).body?.length) continue
    if (s.chats[id] ? s.viewing !== id : seenWith(game, id).some((one) => !(`open:${one}` in s.facts) && isShown(game, s, one))) out.push({ do: 'open', id })
    game.buttons.get(id)?.forEach((_, i) => canPress(game, s, id, i) && out.push({ do: 'press', id, i }))
  }
  if (s.viewing) out.push({ do: 'leave' })
  return out
}
