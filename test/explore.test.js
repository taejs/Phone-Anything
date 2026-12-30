import assert from 'node:assert/strict'
import { test } from 'node:test'
import { replay } from '../src/engine.js'
import { script } from '../src/script.js'
import { playthrough } from '../src/work.js'
import { read } from './helpers.js'

const CHAT = '## messages\n### 수아\n[unread]\n수아: 안녕\n'
const NOTES = '## notes\n### 달력 메모\n생일은 0418\n### 일기\ncode: 0418\nhint: 생일\nclue: 달력 메모\n비밀\n'
const END = '\n## ending 끝\nhint: 힌트\n끝.\n## ending 비밀\nhint: 힌트\n끝.\n'
function check(body, options) {
  const { story, problems } = read(body + END)
  assert.deepEqual(problems, [])
  const { problems: found, result } = playthrough(story, options)
  return { codes: found.map((p) => `${p.level} ${p.code}`), result, found }
}
const BOTH = '## when read 수아\n수아: 응?\n> 응\n  ending 끝\n## when unlock 일기\nending 비밀\n'

test('모든 엔딩에 닿으면 가는 길을 준다. 그 길은 다시 해도 같은 엔딩에 닿는다', () => {
  const { codes, result } = check(CHAT + NOTES + BOTH)
  assert.deepEqual(codes, [])
  assert.equal(result.complete, true)
  for (const ending of [0, 1]) {
    const { route, ms } = result.ends.get(ending)()
    assert.equal(replay(result.game, route, ms).ending, ending)
  }
  assert.deepEqual(result.ends.get(1)().route.map(([, a]) => a), [{ do: 'open', id: 'notes/달력 메모' }, { do: 'unlock', id: 'notes/일기' }])
})

test('가는 길에는 그때 할 수 있는 행동만 있다. 잠긴 앨범 속 단서를 보려면 앨범부터 푼다', () => {
  const album = '## photos\n### 상자\ncode: 1234\nhint: 넷\n![쪽지](images/a.png) 0418\n'
  const { result } = check(CHAT + album + NOTES.replace('clue: 달력 메모', 'clue: 쪽지') + BOTH)
  const { route } = result.ends.get(1)()
  assert.deepEqual(route.map(([, a]) => `${a.do} ${a.id}`), ['unlock photos/상자', 'open photos/쪽지', 'unlock notes/일기'])
})

test('닿을 수 없는 엔딩과 쓰지 않은 엔딩은 오류다', () => {
  const { codes, found } = check(`${CHAT}## when read 수아 and not open 수아\nending 끝\n## when open 수아\n수아: 응\n`)
  assert.ok(codes.includes('error endingUnreachable'))
  assert.ok(codes.includes('error endingUnused'))
  assert.ok(codes.includes('warn eventNever'))
  assert.equal(found.find((p) => p.code === 'endingUnreachable').word, '끝')
})

test('단서가 잠긴 곳 안에 있으면 끊긴 사슬이라고 알린다', () => {
  const looped = NOTES.replace('### 달력 메모\n', '### 달력 메모\ncode: 1111\nhint: 일기 안에\nclue: 일기\n')
  const { codes } = check(CHAT + looped + BOTH)
  assert.equal(codes.filter((c) => c === 'error clueBroken').length, 2)
  assert.ok(codes.includes('error endingUnreachable'))
})

test('더 할 일이 없는데 엔딩도 없는 길을 찾는다', () => {
  const { codes, found } = check(`${CHAT}## when read 수아\n수아: 갈래?\n> 응\n  ending 끝\n> 아니\n  수아: 그래\n> 비밀이야\n  ending 비밀\n`)
  assert.deepEqual(codes, ['warn stuck'])
  assert.match(found[0].route, /“아니” 고르기$/)
})

test('한 번도 고를 수 없는 선택지만 알린다', () => {
  const event = (when) => `${CHAT}## when read 수아\n수아: 어디\n> 여기\n> 저기\nif ${when}\n  > 거기\nending 끝\n## when read 수아 and said 없음\nending 비밀\n`
  const never = (when) => {
    const { story } = read(event(when) + END)
    return playthrough(story).problems.filter((p) => p.code === 'choiceNever').map((p) => p.word)
  }
  assert.deepEqual(never('not open 수아'), ['거기'])
  assert.deepEqual(never('open 수아'), [])
})

test('숫자 여러 개를 맞춰야 하는 엔딩도 찾는다', () => {
  const rounds = Array.from({ length: 6 }, (_, i) => `수아: ${i}?\n> 믿는다 ${i}\n  믿음 +1\n> 들킨다 ${i}\n  들킴 +1\n> 둘 다 ${i}\n  믿음 +1\n  들킴 +2\n`).join('')
  const { codes } = check(`stats: 믿음 0, 들킴 0\n${CHAT}## when read 수아\n${rounds}if 믿음 >= 6 and 들킴 <= 0\n  ending 비밀\nending 끝\n`)
  assert.deepEqual(codes.filter((c) => c.includes('ending')), [])
})

test('같은 낱말로 시작하는 typed 조건이 둘이어도 탐색이 끝난다', { timeout: 10000 }, () => {
  const { codes, result } = check(`${CHAT}## when read 수아\n수아: 누구?\n> type: 제이\n> type:\nif typed 제이, 쌍둥이\n  ending 비밀\nending 끝\n## when typed 제이, 바람\n수아: 응\n`.replace('[unread]', 'input: yes\n[unread]'))
  assert.deepEqual(codes.filter((c) => c.startsWith('error')), [])
  assert.equal(result.complete, true)
})

test('다 해 보지 못했으면 오류라고 말하지 않는다', () => {
  const { codes, result } = check(`${CHAT}${NOTES}${BOTH}`, { budget: 2 })
  assert.equal(result.complete, false)
  assert.ok(codes.every((c) => !c.startsWith('error')), codes.join())
})

test('대본은 화면에 나온 말을 시각과 방 이름과 함께 적는다', () => {
  const { result } = check(CHAT + NOTES + BOTH)
  const text = script(result.game, result.ends.get(0)().route, 'ko', '끝')
  assert.match(text, /0:0\d {3}\[수아\] 수아: 응\?/)
  assert.match(text, /0:0\d \? \[수아\] 응/)
  assert.match(text, /0:0\d \* 엔딩: 끝$/)
  assert.match(script(result.game, [], 'en', 'none'), /It stops here/)
})
