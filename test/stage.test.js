import assert from 'node:assert/strict'
import { test } from 'node:test'
import { act, advance, begin, choices, load, moves, nextWake, replay } from '../src/engine.js'
import { playthrough } from '../src/work.js'
import { parse } from '../src/parse.js'
import { game, read } from './helpers.js'

const CHAT = '## messages\n### 솔\n솔: 어제 고마웠어\n'
const END = '\n## ending 끝\nhint: 힌트\n끝.\n'
const make = (events, front = CHAT) => game(`${front}${events}${END}`)
const SCENE = '## when start\nscene 카페 images/cafe.svg\nstand 료 images/ryo.svg left\n'
const line = (s) => s.stage?.line?.text
const cast = (s) => s.stage.cast.map((one) => `${one.who} ${one.at} ${one.picture ?? ''}`.trim())
/** 다음 깨어날 때까지 간다. 더 할 일이 없으면 그대로 둔다. */
const tick = (g, s) => (nextWake(s) === null ? s : advance(g, s, nextWake(s) - s.t))
const runTo = (g, s, want, limit = 60) => {
  for (let i = 0; i < limit && line(s) !== want; i++) s = tick(g, s)
  assert.equal(line(s), want, `"${want}"까지 가지 못했다`)
  return s
}

test('scene은 장소와 배경을 세우고, scene off는 폰으로 돌려보낸다', () => {
  const g = make(`${SCENE}료: 왔구나.\nscene off\n솔: 끝났어?\n`)
  let s = advance(g, begin(g), 10)
  assert.equal(s.stage.place, '카페')
  assert.match(s.stage.picture, /cafe\.svg$/)
  assert.deepEqual(cast(s), ['료 left images/ryo.svg'])
  s = runTo(g, s, '왔구나.')
  for (let i = 0; i < 20 && s.stage; i++) s = tick(g, s)
  assert.equal(s.stage, null)
  assert.deepEqual(advance(g, s, 60000).chats['messages/솔'].log.at(-1).text, '끝났어?')
})

test('무대의 말은 이름과 함께 상자에 오르고, 괄호는 이름 없는 지문이 된다', () => {
  const g = make(`${SCENE}료: 손이 차네.\n(창밖은 아직 밝다.)\n`)
  let s = runTo(g, begin(g), '손이 차네.')
  assert.equal(s.stage.line.from, '료')
  s = runTo(g, s, '창밖은 아직 밝다.')
  assert.equal(s.stage.line.from, '')
  assert.deepEqual(s.lines.map((one) => one.from), ['료', ''])
})

test('다음 줄은 앞의 줄을 읽을 만큼 기다린다', () => {
  const g = make(`${SCENE}료: 짧다.\n료: 이번 줄은 앞 줄보다 훨씬 길어서 읽는 데 시간이 더 걸린다.\n료: 끝.\n`)
  let s = runTo(g, begin(g), '짧다.')
  const first = s.t
  s = runTo(g, s, '이번 줄은 앞 줄보다 훨씬 길어서 읽는 데 시간이 더 걸린다.')
  const second = s.t
  s = runTo(g, s, '끝.')
  assert.ok(second - first > 1000, '짧은 줄도 읽을 틈이 있다')
  assert.ok(s.t - second > second - first, '긴 줄이 더 오래 머문다')
})

test('무대가 서 있으면 폰은 굳는다. 할 수 있는 일은 무대의 선택지뿐이다', () => {
  const g = make(`${SCENE}료: 고를래?\n> 응\n  료: 좋아.\n> 아니\n  료: 알았어.\n`)
  let s = runTo(g, begin(g), '고를래?')
  s = tick(g, s)
  const list = moves(g, s)
  assert.deepEqual([...new Set(list.map((m) => m.do))], ['choose'])
  assert.deepEqual(list.map((m) => m.text), ['응', '아니'])
  assert.equal(choices(g, s)[0].place, 'stage')
  // 폰을 여는 행동은 받아 주지 않는다
  assert.equal(act(g, s, { do: 'open', id: 'messages/솔' }), s)
})

test('고른 말도 한 줄이고, 그 아래 적은 일은 바로 일어난다', () => {
  const { story, problems } = parse(`# 시험\nlang: ko\nstart: 2026-04-10 20:05\nstats: 믿음 0\n\n${CHAT}${SCENE}료: 고를래?\n> 응\n  믿음 +1\n  stand 료 images/ryo-smile.svg left\n  료: 좋아.\n${END}`)
  assert.deepEqual(problems.filter((p) => p.level === 'error'), [])
  const g = load(story)
  let s = runTo(g, begin(g), '고를래?')
  s = tick(g, s)
  s = act(g, s, moves(g, s)[0])
  assert.equal(line(s), '응')
  assert.equal(s.stage.line.from, 'me')
  // 숫자와 표정은 고르는 순간 바뀐다. 탐색이 두 갈래를 한 칸으로 치지 않으려면 이래야 한다.
  assert.equal(s.stats.믿음, 1)
  assert.deepEqual(cast(s), ['료 left images/ryo-smile.svg'])
  assert.equal(line(runTo(g, s, '좋아.')), '좋아.')
})

test('장면 중에 방 이름을 적으면 메시지는 폰으로 가고, in stage로 돌아온다', () => {
  const g = make(`${SCENE}료: 잠깐만.\nin 솔\n솔: 어디야?\nin stage\n료: 봤어?\n`)
  let s = runTo(g, begin(g), '잠깐만.')
  for (let i = 0; i < 40 && !s.chats['messages/솔'].log.some((m) => m.text === '어디야?'); i++) s = tick(g, s)
  assert.equal(s.stage.place, '카페', '메시지가 와도 무대는 그대로다')
  assert.equal(s.chats['messages/솔'].unread, 1)
  assert.equal(s.notices.at(-1).text, '어디야?')
  assert.equal(line(runTo(g, s, '봤어?')), '봤어?')
})

test('같은 사람을 다시 세우면 자리를 지키고, off면 내려간다', () => {
  const g = make(`${SCENE}stand 솔 images/sol.svg right\nstand 료 images/ryo-smile.svg\nstand 솔 off\n료: 둘만 남았네.\n`)
  const s = runTo(g, begin(g), '둘만 남았네.')
  assert.deepEqual(cast(s), ['료 left images/ryo-smile.svg'])
})

test('엔딩은 마지막 줄을 읽고 나서 온다', () => {
  const g = make(`${SCENE}료: 마지막으로 하고 싶은 말이 있어. 오래 생각했어.\nending 끝\n`)
  let s = runTo(g, begin(g), '마지막으로 하고 싶은 말이 있어. 오래 생각했어.')
  const at = s.t
  for (let i = 0; i < 20 && s.ending === null; i++) s = tick(g, s)
  assert.equal(s.ending, 0)
  assert.ok(s.t - at > 2000, '읽을 틈 없이 끝나지 않는다')
  assert.equal(s.stage, null)
})

test('잠금도 앱도 없이 무대로 시작하는 글도 문제없이 읽힌다', () => {
  const { story, problems } = read('## when start\nscene 길 images/road.svg\n료: 가자.\nending 끝\n\n## ending 끝\nhint: 힌트\n끝.\n')
  assert.deepEqual(problems.filter((p) => p.level === 'error'), [])
  assert.deepEqual(story.apps, [])
  assert.equal(story.lock, undefined)
})

test('무대 말에 그림이나 자리를 붙이면 알려 준다', () => {
  const { problems } = read(`${CHAT}${SCENE}료: ![웃는 얼굴](images/ryo.svg)\n${END}`)
  assert.deepEqual(problems.filter((p) => p.level === 'error').map((p) => p.code), ['stagePicture'])
})

test('저장한 기록을 되돌리면 무대도 그대로 돌아온다', () => {
  const g = make(`${SCENE}료: 고를래?\n> 응\n  료: 좋아.\n`)
  let s = runTo(g, begin(g), '고를래?')
  s = tick(g, s)
  const action = moves(g, s)[0]
  const log = [[s.t, action]]
  s = advance(g, act(g, s, action), 4000)
  const again = replay(g, log, s.t)
  assert.equal(line(again), line(s))
  assert.deepEqual(cast(again), cast(s))
  assert.equal(again.stage.place, '카페')
})

test('무대를 오가는 이야기도 엔딩까지 다 훑는다', () => {
  const source = `# 시험\nlang: ko\nstart: 2026-04-10 20:05\n${CHAT}
## when start
scene 카페 images/cafe.svg
료: 갈래?
> 응
  ending 함께
> 아니
  scene off
  솔: 왜 혼자 왔어?

## when read 솔
scene 카페 images/cafe.svg
료: 다시 왔네.
ending 혼자

## ending 함께
hint: 힌트
끝.

## ending 혼자
hint: 힌트
끝.
`
  const { story, problems } = parse(source)
  assert.deepEqual(problems.filter((p) => p.level === 'error'), [])
  const found = playthrough(story, { budget: 8000 })
  assert.deepEqual(found.problems.filter((p) => p.level === 'error'), [])
  assert.equal(found.result.ends.size, 2)
  assert.ok(found.result.complete)
})

test('무대가 있는 이야기는 story.stage로 표시한다', () => {
  const { story } = parse(`# 무대\nlang: ko\nstart: 2026-04-10 20:05\n\n${SCENE}료: 왔구나.\n${END}`)
  assert.equal(story.stage, true)
  const { story: plain } = parse(`# 폰\nlang: ko\nstart: 2026-04-10 20:05\n\n${CHAT}\n## when start\n솔: 안녕\n${END}`)
  assert.equal(plain.stage, false)
})
