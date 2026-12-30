// 이야기를 스스로 플레이해서 닿을 수 있는 곳을 모두 찾는다. 화면과 같은 엔진을 쓴다.

import { act, advance, begin, holds, isShown, load, moves, nextWake, replay } from './engine.js'

/**
 * @typedef {import('./engine.js').State} State
 * @typedef {import('./engine.js').Action} Action
 * @typedef {[number, Action][]} Route 행동과 그때의 플레이 시간(ms)
 * @typedef {{key: string, s: State, todo: (Action | 'wait')[], from: Cell | null, by: [number, Action] | null, out: Set<string>}} Cell
 */

/** 정해진 씨앗에서 늘 같은 수열이 나온다. check의 결과가 돌릴 때마다 달라지면 안 된다. */
function dice(seed) {
  return (n) => {
    seed = (seed + 0x6d2b79f5) | 0
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x
    return ((x ^ (x >>> 14)) >>> 0) % n
  }
}

function walk(node, visit) {
  if (!node || typeof node !== 'object') return
  visit(node)
  Object.values(node).forEach((child) => walk(child, visit))
}

/**
 * 조건이 보는 것이 모두 같은 상태는 한 칸으로 친다. 칸마다 할 수 있는 일을 하나씩 다 해 본다.
 * @param {import('./parse.js').Story} story
 * @param {{budget?: number}} [options] budget은 해 볼 걸음 수
 */
export function explore(story, { budget = 60000 } = {}) {
  const game = load(story)
  const roll = dice(1)

  /** @type {Set<string>} */
  const facts = new Set()
  const typed = []
  /** @type {Set<string>} */
  const counted = new Set()
  walk([story.apps, story.events], (node) => {
    if (!Array.isArray(node)) return
    if (node[0] === 'f') facts.add(node[1])
    if (node[0] === 't') typed.push(node)
    if (node[0] === 'n') counted.add(node[1])
  })
  const locked = [...game.items.values()].filter((item) => item.code)
  for (const item of locked) {
    facts.add(`unlock:${item.id}`)
    for (const id of item.clue ?? []) facts.add(`open:${id}`)
  }
  facts.add('unlock:')
  const watched = [...facts]
  const readable = watched.filter((f) => f.startsWith('read:')).map((f) => f.slice(5))
  const openRooms = [...game.items.values()].filter((item) => item.input).map((item) => item.id)

  // 메시지 몇 개째인지는 이야기를 바꾸지 않는다. 다음 갈림길이 같으면 같은 자리로 친다.
  const forks = new Map([...game.programs].map(([id, ops]) => {
    const at = Array(ops.length + 1).fill(ops.length)
    for (let i = ops.length - 1; i >= 0; i--) {
      at[i] = ['unless', 'choice', 'ring', 'ending', 'trial'].includes(ops[i].k) ? i : at[ops[i].k === 'goto' ? ops[i].to : i + 1]
    }
    return [id, at]
  }))

  const keyOf = (/** @type {State} */ s) => [
    watched.map((f) => (f in s.facts ? 1 : 0)).join(''),
    typed.map((c) => (holds(s, c) ? 1 : 0)).join(''),
    [...counted].map((name) => s.stats[name]).join(),
    s.runs.map((r) => `${r.event}:${forks.get(r.event)[r.pc]}:${r.waiting === 'choice'}`).sort().join('|'),
    s.call ? s.call.active : '',
    readable.map((id) => `${s.chats[id].unread > 0}${s.viewing === id}`).join(),
    s.ending,
  ].join('/')

  function todoOf(s) {
    const out = moves(game, s).filter((a) => {
      if (a.do === 'unlock') return (game.items.get(a.id)?.clue ?? []).every((id) => `open:${id}` in s.facts)
      // 아무 조건도 보지 않는 항목은 열어도 이야기가 달라지지 않는다
      if (a.do === 'open') return (facts.has(`open:${a.id}`) && !(`open:${a.id}` in s.facts)) || readable.includes(a.id)
      if (a.do === 'leave') return readable.includes(s.viewing ?? '')
      return true
    })
    if (`unlock:` in s.facts || !story.lock?.code) {
      for (const chat of openRooms) for (const c of typed) if (!holds(s, c)) out.push({ do: 'type', chat, text: c[1][0] })
    }
    return nextWake(s) === null ? out : [...out, 'wait']
  }

  /** @type {Map<string, Cell>} */
  const cells = new Map()
  /** @type {Map<number | 'trial', Cell[]>} 엔딩마다 서로 다른 길 몇 개 */
  const ends = new Map()
  const shown = new Set()
  const fired = new Set()
  /** @type {Set<string>} */
  const opened = new Set()
  /** @type {Set<string>} */
  const chosen = new Set()

  function visit(s, from, by) {
    const key = keyOf(s)
    from?.out.add(key)
    const seen = cells.has(key)
    if (s.ending !== null) {
      if (!ends.has(s.ending)) ends.set(s.ending, [])
      const found = ends.get(s.ending)
      if (found.length < 12) found.push({ key, s, todo: [], from, by, out: new Set() })
    }
    if (seen) return null
    for (const fact in s.facts) {
      if (fact.startsWith('event:')) fired.add(fact.slice(6))
      if (fact.startsWith('unlock:')) opened.add(fact.slice(7))
      if (fact.startsWith('said:')) chosen.add(fact.slice(5))
    }
    for (const id of game.items.keys()) if (!shown.has(id) && isShown(game, s, id)) shown.add(id)
    /** @type {Cell} */
    const cell = { key, s, todo: s.ending === null ? todoOf(s) : [], from, by, out: new Set() }
    cells.set(key, cell)
    if (s.ending !== null) return null
    open.push(cell)
    return cell
  }

  /** @type {Cell[]} */
  const open = []
  let cell = visit(begin(game), null, null)
  let steps = 0
  for (; open.length && steps < budget; steps++) {
    if (!cell?.todo.length) {
      const at = roll(open.length)
      cell = open[at]
      if (!cell.todo.length) {
        open[at] = open[open.length - 1]
        open.pop()
        continue
      }
    }
    const [move] = cell.todo.splice(roll(cell.todo.length), 1)
    let s = cell.s
    if (move === 'wait') {
      do s = advance(game, s, (nextWake(s) ?? s.t) - s.t)
      while (s.ending === null && nextWake(s) !== null && keyOf(s) === cell.key)
      cell = visit(s, cell, null)
    } else {
      s = act(game, s, move)
      cell = visit(s, cell, [s.t, move])
    }
  }
  const complete = open.every((c) => !c.todo.length)

  const routeTo = (/** @type {Cell | null} */ end) => {
    /** @type {Route} */
    const route = []
    for (let c = end; c; c = c.from) if (c.by) route.unshift(c.by)
    return route
  }

  /** 다 해 본 뒤에도 어떤 엔딩으로도 이어지지 않는 칸 가운데 가장 가까운 것 */
  function stuck() {
    if (!complete || !ends.size) return null
    const back = new Map()
    for (const c of cells.values()) for (const key of c.out) if (key !== c.key) back.set(key, [...(back.get(key) ?? []), c.key])
    const alive = new Set([...cells.values()].filter((c) => c.s.ending !== null).map((c) => c.key))
    for (const key of alive) for (const before of back.get(key) ?? []) alive.add(before)
    const dead = [...cells.values()].filter((c) => !alive.has(c.key)).map(routeTo)
    return dead.sort((a, b) => a.length - b.length)[0] ?? null
  }

  return {
    game, steps, complete, fired, shown, opened, chosen,
    cells: cells.size,
    ends: new Map([...ends].map(([ending, found]) => [ending, () => found
      .map((end) => shorten(game, routeTo(end), ending, end.s.t))
      .sort((a, b) => effort(a.route) - effort(b.route))[0]])),
    stuck: stuck(),
  }
}

/** 사람이 따라 하기 쉬운 길을 고른다. 직접 쓰는 말은 떠올리기 어렵다. */
const effort = (/** @type {Route} */ route) => route.reduce((sum, [, a]) => sum + (a.do === 'type' ? 4 : a.do === 'hangup' || a.do === 'decline' ? 2 : 1), 0)

/** 비밀번호는 단서를 본 뒤에만 푼다. */
const isFair = (game, route) => route.every(([, a], i) => a.do !== 'unlock' || (game.items.get(a.id)?.clue ?? []).every((id) => route.slice(0, i).some(([, b]) => b.do === 'open' && b.id === id)))

/** 없어도 같은 엔딩에 닿는 행동을 덜어 내고, 할 수 있게 되는 대로 하도록 시간을 당긴다. @param {Route} route @returns {{route: Route, ms: number}} */
export function shorten(game, route, ending, until) {
  const ends = (r, t) => isFair(game, r) && replay(game, r, t).ending === ending
  let best = route
  for (let i = best.length - 1; i >= 0; i--) {
    const without = best.filter((_, j) => j !== i)
    if (ends(without, until)) best = without
  }
  const quick = hurry(game, best.map(([, action]) => action))
  if (quick && ends(quick.route, quick.ms)) return quick
  const s = replay(game, best, until)
  return { route: best, ms: s.t }
}

/** 행동마다 처음 할 수 있게 되는 때를 찾는다. */
function hurry(game, actions) {
  let s = begin(game)
  /** @type {Route} */
  const route = []
  for (const action of actions) {
    let after = act(game, s, action)
    while (after === s) {
      const next = nextWake(s)
      if (next === null || s.ending !== null) return null
      s = advance(game, s, next - s.t)
      after = act(game, s, action)
    }
    s = after
    route.push([s.t, action])
  }
  while (s.ending === null && nextWake(s) !== null) s = advance(game, s, nextWake(s) - s.t)
  return { route, ms: s.t }
}

