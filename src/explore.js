// 이야기를 스스로 플레이해서 닿을 수 있는 곳을 모두 찾는다. 화면과 같은 엔진을 쓴다.

import { act, advance, begin, choices, holds, isShown, load, moves, nextWake, replay, seenWith } from './engine.js'

/**
 * @typedef {import('./engine.js').State} State
 * @typedef {import('./engine.js').Action} Action
 * @typedef {[number, Action][]} Route 행동과 그때의 플레이 시간(ms)
 * @typedef {{key: string, s: State, moves: (Action | 'wait')[], todo: (Action | 'wait')[], from: Cell | null, by: [number, Action] | null, next: Map<string, Cell>}} Cell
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
export function explore(story, { budget = 24000 } = {}) {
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
    s.stage ? s.stage.place : '',
    readable.map((id) => s.chats[id].unread > 0).join(),
    s.viewing !== null && (readable.includes(s.viewing) || talking(s, s.viewing)) ? s.viewing : '',
    s.ending,
  ].join('/')

  /** 지금 답할 것이 있거나, 써야 할 말이 남은 방인가 */
  const talking = (s, chat) => choices(game, s).some((c) => c.chat === chat) || (openRooms.includes(chat) && typed.some((c) => !holds(s, c)))

  const nameOf = (move) => (move === 'wait' ? move : [move.do, move.id ?? move.event ?? move.chat, move.i ?? move.text].join(' '))

  /** 이야기를 바꿀 수 있는 일만. @returns {(Action | 'wait')[]} */
  function movesAt(s) {
    const out = moves(game, s).filter((a) => {
      if (a.do === 'unlock') return (game.items.get(a.id)?.clue ?? []).every((id) => `open:${id}` in s.facts)
      // 아무 조건도 보지 않고 답할 것도 버튼도 없는 항목은 열어도 이야기가 달라지지 않는다
      if (a.do === 'open') {
        return seenWith(game, a.id).some((id) => (facts.has(`open:${id}`) || game.buttons.get(id)?.length) && !(`open:${id}` in s.facts))
          || readable.includes(a.id) || talking(s, a.id)
      }
      if (a.do === 'leave') return readable.includes(s.viewing ?? '')
      return true
    })
    if (`unlock:` in s.facts || !story.lock?.code) {
      for (const c of typed) if (openRooms.includes(s.viewing ?? '') && !holds(s, c)) out.push({ do: 'type', chat: s.viewing, text: c[1][0] })
    }
    // 이름이 같은 일은 하나로 친다. 둘로 두면 두 번째를 '해 본 일'로 지울 수 없어 탐색이 끝나지 않는다.
    const once = [...new Map(out.map((move) => [nameOf(move), move])).values()]
    return nextWake(s) === null ? once : [...once, 'wait']
  }

  /** @type {Map<string, Cell>} */
  const cells = new Map()
  /** @type {Map<number | 'trial', Cell[]>} 엔딩마다 서로 다른 길 몇 개 */
  const ends = new Map()
  /** @type {Set<string>} */
  const shown = new Set()
  /** @type {Set<string>} */
  const fired = new Set()
  /** @type {Set<string>} */
  const opened = new Set()
  /** @type {Set<string>} */
  const chosen = new Set()
  /** @type {Cell[]} 아직 해 볼 일이 남은 칸 */
  const open = []
  /** @type {Set<string>} 한 번이라도 해 본 일 */
  const tried = new Set()
  let steps = 0

  /** @returns {Cell} 처음 온 칸이면 새로 만들고, 아니면 전에 만든 칸을 준다 */
  function arrive(s, from, by) {
    const key = keyOf(s)
    const known = cells.get(key)
    const cell = known ?? { key, s, moves: s.ending === null ? movesAt(s) : [], todo: [], from, by, next: new Map() }
    if (s.ending !== null) {
      const found = ends.get(s.ending) ?? []
      if (found.length < 12) found.push(known ? { ...cell, s, from, by } : cell)
      ends.set(s.ending, found)
    }
    // 아는 칸이라도 온 길이 다르면 그 길에서 고른 것과 일어난 일은 처음일 수 있다
    for (const fact in s.facts) {
      if (fact.startsWith('event:')) fired.add(fact.slice(6))
      else if (fact.startsWith('unlock:')) opened.add(fact.slice(7))
      else if (fact.startsWith('said:')) chosen.add(fact.slice(5))
    }
    if (known) return known
    cells.set(key, cell)
    cell.todo = cell.moves.slice()
    if (cell.todo.length) open.push(cell)
    for (const id of game.items.keys()) if (!shown.has(id) && isShown(game, s, id)) shown.add(id)
    return cell
  }

  /** 한 칸에서 한 가지 일을 한다. 전에 해 본 일이면 기억해 둔 칸으로 간다. */
  function go(cell, move) {
    const name = nameOf(move)
    const known = cell.next.get(name)
    if (known) return known
    steps++
    tried.add(name)
    cell.todo.splice(cell.todo.indexOf(move), 1)
    let { s } = cell
    if (move === 'wait') {
      do s = advance(game, s, (nextWake(s) ?? s.t) - s.t)
      while (s.ending === null && nextWake(s) !== null && keyOf(s) === cell.key)
    } else s = act(game, s, move)
    const to = arrive(s, cell, move === 'wait' ? null : [s.t, move])
    cell.next.set(name, to)
    return to
  }

  /** 이 일을 하면 곧바로 바뀌는 숫자들 */
  function gains(move) {
    if (move === 'wait' || (move.do !== 'choose' && move.do !== 'press')) return []
    const ops = game.programs.get(move.do === 'press' ? `${move.id}>${move.i}` : move.event)
    const first = move.do === 'press' ? 0 : ops.find((op) => op.k === 'choice' && op.options[move.i]?.text === move.text)?.options[move.i].to ?? ops.length
    const out = []
    for (let i = first; ops[i] && !['goto', 'unless', 'choice', 'ending'].includes(ops[i].k); i++) {
      if (ops[i].k === 'stat' && ops[i].op !== '=') out.push([ops[i].name, ops[i].op === '+' ? ops[i].value : -ops[i].value])
    }
    return out
  }

  // 먼저 사람처럼 처음부터 끝까지 여러 판을 해 본다. 가만히 있는 사람부터 쉬지 않고 누르는 사람까지 섞는다.
  // 판마다 숫자를 올리거나 내리려는 성격도 달리한다. "믿음 4 이상, 들킴 2 이하" 같은 곳은 아무렇게나 골라서는 잘 닿지 않는다.
  const root = arrive(begin(game), null, null)
  function playOnce(round) {
    const eager = [0, 3, 12, 40, 100][round % 5]
    const mood = Object.fromEntries([...counted].map((name) => [name, roll(3) - 1]))
    const liking = (move) => gains(move).reduce((sum, [name, n]) => sum + (mood[name] ?? 0) * n, 0)
    let cell = root
    for (let i = 0; i < 400 && cell.moves.length; i++) {
      const active = cell.moves.filter((move) => move !== 'wait')
      const news = active.filter((move) => !tried.has(nameOf(move)))
      const best = Math.max(...active.map(liking))
      const pool = news.length ? news : active.some((move) => liking(move) < best) ? active.filter((move) => liking(move) === best) : active
      const rest = active.length < cell.moves.length && (!active.length || roll(100) >= eager)
      cell = go(cell, rest ? 'wait' : pool[roll(pool.length)])
    }
  }
  for (let round = 0; round < 300 && steps < budget / 3; round++) playOnce(round)
  // 그다음 남은 일을 하나씩 다 해 본다. 작은 이야기는 여기서 빈틈없이 끝난다.
  let cell = root
  while (open.length && steps < budget) {
    if (!cell.todo.length) {
      const at = roll(open.length)
      cell = open[at]
      if (!cell.todo.length) {
        open[at] = open[open.length - 1]
        open.pop()
        continue
      }
    }
    cell = go(cell, cell.todo[roll(cell.todo.length)])
  }
  // 그래도 못 찾은 엔딩이 있으면 몇 초 더 들여 여러 판을 더 해 본다.
  for (let round = 0; round < 5000 && open.length && ends.size < story.endings.length && steps < budget * 4; round++) playOnce(round)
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
    /** @type {Map<Cell, Cell[]>} */
    const before = new Map()
    for (const c of cells.values()) for (const to of c.next.values()) before.set(to, [...(before.get(to) ?? []), c])
    const alive = new Set([...cells.values()].filter((c) => c.s.ending !== null))
    for (const c of alive) for (const prior of before.get(c) ?? []) alive.add(prior)
    const dead = [...cells.values()].filter((c) => !alive.has(c)).map(routeTo)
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
const isFair = (game, route) => route.every(([, a], i) => a.do !== 'unlock' || (game.items.get(a.id)?.clue ?? []).every((id) => route.slice(0, i).some(([, b]) => b.do === 'open' && seenWith(game, b.id).includes(id))))

/** 길을 그대로 따라간 끝. 그때 할 수 없는 행동이 섞여 있으면 사람이 따라갈 수 없는 길이므로 null이다. @param {Route} route */
function follow(game, route, until) {
  let s = begin(game)
  for (const [t, action] of route) {
    const before = advance(game, s, t - s.t)
    s = act(game, before, action)
    if (s === before) return null
  }
  return advance(game, s, until - s.t)
}

/** 없어도 같은 엔딩에 닿는 행동을 덜어 내고, 할 수 있게 되는 대로 하도록 시간을 당긴다. @param {Route} route @returns {{route: Route, ms: number}} */
export function shorten(game, route, ending, until) {
  const ends = (r, t) => isFair(game, r) && follow(game, r, t)?.ending === ending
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

