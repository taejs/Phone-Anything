import assert from 'node:assert/strict'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { load, replay } from '../src/engine.js'
import { explore } from '../src/explore.js'
import { decode, encode, mismatch, tick, translate } from '../src/save.js'
import { readWork } from '../src/work.js'
import { game } from './helpers.js'

const hello = readWork(path.join(path.dirname(fileURLToPath(import.meta.url)), '../examples/hello')).stories.map((one) => one.story)
const games = hello.map(load)
const [en, ko] = games
const route = explore(hello[1]).ends.get(1)().route.map(([t, a]) => [tick(t), a])
const t = tick(route.at(-1)[0] - 1000)
const save = { t, log: route.filter(([at]) => at <= t), found: [0, 2] }

test('이어하기 코드는 하던 자리와 도감을 그대로 되살린다', () => {
  const code = encode(save, 1)
  assert.match(code, /^[\w-]+$/)
  assert.ok(code.length < 120, `${code.length}자`)
  const back = decode(games, code)
  assert.equal(back.language, 1)
  assert.deepEqual(back.found, [0, 2])
  assert.deepEqual(replay(ko, back.log, back.t), replay(ko, save.log, save.t))
  assert.deepEqual(decode(games, `https://example.com/a/#code=${code}\n`), back)
})

test('직접 쓴 한글도 코드에 담긴다', () => {
  const log = [[0, { do: 'type', chat: 'messages/수아', text: '빨간 목도리!' }]]
  assert.deepEqual(decode(games, encode({ t: 50, log, found: [] }, 1)).log, log)
})

test('잘못 옮겨 적은 코드는 받지 않는다', () => {
  const code = encode(save, 1)
  assert.equal(decode(games, ''), null)
  assert.equal(decode(games, 'hello'), null)
  assert.equal(decode(games, code.slice(0, -3)), null)
  for (let i = 0; i < code.length; i += 7) assert.equal(decode(games, `${code.slice(0, i)}${code[i] === 'A' ? 'B' : 'A'}${code.slice(i + 1)}`), null)
})

test('언어를 바꿔도 같은 자리에 있다', () => {
  assert.equal(mismatch(...hello), null)
  const there = translate(ko, en, save)
  const [a, b] = [replay(ko, save.log, save.t), replay(en, there.log, save.t)]
  assert.deepEqual(Object.values(b.stats), Object.values(a.stats))
  assert.deepEqual(Object.keys(b.facts).filter((f) => f.startsWith('open:')).length, Object.keys(a.facts).filter((f) => f.startsWith('open:')).length)
  assert.deepEqual(translate(en, ko, there).log.map(([, x]) => x.id), save.log.map(([, x]) => x.id))
})

test('두 언어의 모양이 다르면 어디가 다른지 안다', () => {
  const one = game('## messages\n### 수아\n수아: 안녕\n## when start\n수아: 응\n> 응\n> 아니\n')
  const two = game('## messages\n### 수아\n수아: 안녕\n## when start\n수아: 응\n> 응\n')
  assert.equal(mismatch(one.story, two.story), 'when start')
})

test('글이 바뀌어 할 수 없게 된 행동은 건너뛰고 이어 간다', () => {
  const changed = structuredClone(hello[1])
  changed.apps = changed.apps.filter((app) => app.id !== 'calendar')
  const s = replay(load(changed), save.log, save.t)
  assert.ok('unlock:' in s.facts)
})
