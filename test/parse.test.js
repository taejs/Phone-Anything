import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import { MESSAGES } from '../src/messages.js'
import { format } from '../src/work.js'
import { parse, readDate } from '../src/parse.js'
import { read } from './helpers.js'

const CHAT = '## messages\n### 수아\n수아: 안녕\n'
const END = '\n## ending 끝\nhint: 힌트\n끝.\n'
/** [줄, 코드]만 뽑는다 */
const errors = (body) => read(body).problems.filter((p) => p.level === 'error').map((p) => [p.line, p.code])

test('틀린 줄은 줄 번호와 고칠 말을 두 언어로 알려 준다', () => {
  const { problems } = read(`${CHAT}\n## when start\n수야: 어디야\n${END}`)
  assert.equal(problems.length, 1)
  assert.equal(format('story.md', problems[0], 'ko'), 'story.md:9  오류  “수야”라는 사람이 없습니다. 혹시 “수아”인가요? 대화방 이름이나 `with:`에 있는 이름만 말할 수 있습니다: 수아')
  assert.match(format('story.md', problems[0], 'en'), /^story\.md:9 {2}error {2}There is no one called "수야"\. Did you mean "수아"\?/)
})

test('흔한 실수를 저마다의 줄에서 찾는다', () => {
  const at = (line, code, event) => assert.deepEqual(errors(`${CHAT}## when start\n${event}\n${END}`), [[line, code]], event)
  at(8, 'unknownLine', '그냥 적은 글')
  at(8, 'badWait', 'wait 조금')
  at(8, 'unknownEnding', 'ending 없는 엔딩')
  at(8, 'unknownStat', '믿음 +1')
  at(8, 'badTime', 'time 언젠가')
  at(8, 'strayElse', 'else\n  수아: 응')
  at(8, 'emptyBranch', 'if open 수아')
  at(8, 'strayAnswer', '> answer\n  수아: 응')
  at(9, 'strayIndent', 'wait 3s\n  수아: 응')
  at(10, 'callInCall', 'call 수아\n> answer\n  call 수아')
  at(8, 'typeWithoutChat', '> type: 응\n  수아: 응')
  at(8, 'meWithoutChat', 'me: 응')
  at(8, 'unknownPlace', '수아: @ 없는 곳')
})

test('제목과 설정의 실수를 찾는다', () => {
  assert.deepEqual(errors('## mesages\n### 수아'), [[4, 'unknownSection']])
  assert.deepEqual(errors('## messages\n수아: 안녕'), [[5, 'needHeading']])
  assert.deepEqual(errors('## map\n가게 @ 1, 3'), [[5, 'needDash']])
  assert.deepEqual(errors('## notes\ncoed: 1234\n### 일기'), [[5, 'unknownSetting']])
  assert.deepEqual(errors('## notes\n### 일기\nimage: x'), [])
  assert.deepEqual(errors('## calendar\n- 언젠가 모임'), [[5, 'badDate']])
  assert.deepEqual(errors('## map\n- 가게 @ 120, 3'), [[5, 'badPin']])
  assert.deepEqual(errors('## phone\n- 엄마, 어제'), [[5, 'badCall']])
  assert.deepEqual(errors('## notes\n### 일기\npicture: ../secret.png').map(([, c]) => c), ['settingNotHere'])
  assert.deepEqual(errors(`${CHAT}## home\npicture: https://example.com/a.png`), [[8, 'outsidePicture']])
})

test('조건의 이름이 틀리면 알려 준다', () => {
  const when = (condition) => errors(`${CHAT}## when ${condition}\n수아: 응\n${END}`).map(([line, code]) => `${line} ${code}`)
  assert.deepEqual(when('open 수야'), ['7 unknownName'])
  assert.deepEqual(when('unlock 수아'), ['7 notLocked'])
  assert.deepEqual(when('unlock'), ['7 noLock'])
  assert.deepEqual(when('said 없는 말'), ['7 unknownSaid'])
  assert.deepEqual(when('answer 엄마'), ['7 unknownCall'])
  assert.deepEqual(when('opne 수아'), ['7 badCondition'])
  assert.deepEqual(when('not open 수아 and read 수아 or start'), [])
})

test('이름이 여러 앱에 있으면 앱을 붙이라고 한다', () => {
  const body = (condition) => `${CHAT}## notes\n### 수아\n글\n## when open ${condition}\n수아: 응\n${END}`
  assert.deepEqual(errors(body('수아')), [[10, 'ambiguous']])
  assert.deepEqual(errors(body('notes/수아')), [])
})

const ROOMS = '## messages\n### 수아\n수아: 안녕\n### 은재\n은재: 안녕\n'
const places = (event) => {
  const { story, problems } = read(`${ROOMS}## when start\n${event}\n${END}`)
  const walk = (body) => body.flatMap((s) => (s.k === 'choice' ? [s.chat ?? s.place] : s.k === 'if' ? [...s.branches.flatMap((b) => walk(b.body)), ...walk(s.other)] : []))
  return [walk(story.events[0].body), problems.map((p) => p.code)]
}

test('선택지는 바로 앞의 말이 끝난 방에 뜬다', () => {
  assert.deepEqual(places('은재: 응\n> 그래'), [['messages/은재'], []])
  assert.deepEqual(places('은재: 응\n(음)\n> 그래'), [['caption'], []])
  assert.deepEqual(places('은재: 응\nin 수아\n> 그래'), [['messages/수아'], []])
  assert.deepEqual(places('수아: 응\nif open 수아\n  은재: 하나\nelse\n  은재: 둘\n> 그래'), [['messages/은재'], []])
  assert.deepEqual(places('수아: 응\nif open 수아\n  (음)\n> 그래'), [['messages/수아'], []])
})

test('갈래마다 방이 다르면 어느 방인지 적으라고 한다', () => {
  assert.deepEqual(places('수아: 응\nif open 수아\n  은재: 하나\n> 그래'), [['messages/수아'], ['whichRoom']])
  assert.deepEqual(places('수아: 응\nif open 수아\n  은재: 하나\nin 은재\n> 그래'), [['messages/은재'], []])
  assert.deepEqual(places('수아: 응\nif open 수아\n  은재: 하나\n  ending 끝\n> 그래'), [['messages/수아'], []])
})

test('날짜는 사람이 쓰는 대로 읽는다', () => {
  const near = Date.UTC(2026, 0, 3) / 60000
  const day = (text) => new Date(readDate(text, near).at * 60000).toISOString().slice(0, 16)
  assert.equal(day('4월 9일 목요일 21:14'), '2026-04-09T21:14')
  assert.equal(day('12/30'), '2025-12-30T00:00')
  assert.equal(day('April 9'), '2026-04-09T00:00')
  assert.equal(readDate('2026-02-30', near), null)
})

test('체험판에는 ## trial 아래의 글이 하나도 없다', () => {
  const body = `${CHAT}## when start\n수아: 볼래?\n> 응\n  ending 비밀 결말\n> 아니\n  수아: 그래\n## trial\n여기까지입니다.\n## notes\n### 비밀 메모\n비밀 글\n## when open 비밀 메모\n수아: 비밀 말\n## ending 비밀 결말\nhint: 비밀 힌트\n비밀 끝`
  assert.deepEqual(read(body).problems, [])
  const { story } = read(body, { trial: true })
  assert.doesNotMatch(JSON.stringify(story), /비밀/)
  assert.deepEqual(story.trial, ['여기까지입니다.'])
  assert.deepEqual(story.endings, [])
})

test('코드가 내는 모든 문제에 한국어와 영어 문장이 있다', () => {
  const source = ['parse', 'work', 'theme'].map((name) => fs.readFileSync(new URL(`../src/${name}.js`, import.meta.url), 'utf8')).join('\n')
  const used = [...source.matchAll(/(?:error|warn|bad)\([^'()]*(?:\([^()]*\)[^'()]*)*'([a-z]+[A-Z]\w*)'|code: (?:complete \? )?'(\w+)'(?: : '(\w+)')?|report\('\w+', [^,]+, '(\w+)'/g)].flatMap((m) => m.slice(1).filter(Boolean))
  assert.ok(used.length > 40)
  for (const code of used) assert.ok(MESSAGES[code], code)
  for (const pair of Object.values(MESSAGES)) for (const say of pair) assert.ok(say({ word: '가', list: ['나'], near: '다', kb: 1, steps: 1 }).length > 5)
})

test('예제는 두 언어 모두 고칠 것이 없다', () => {
  for (const lang of ['ko', 'en']) {
    const { story, problems } = parse(fs.readFileSync(new URL(`../examples/hello/story.${lang}.md`, import.meta.url), 'utf8'))
    assert.deepEqual(problems, [])
    assert.equal(story.lang, lang)
  }
})
