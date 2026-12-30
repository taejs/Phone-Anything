import assert from 'node:assert/strict'
import { test } from 'node:test'
import { act, advance, begin, choices, clock, moves, nextWake, replay } from '../src/engine.js'
import { game, texts } from './helpers.js'

const LOCK = '## lock\ncode: 1234\nhint: 힌트\n'
const CHAT = '## messages\n### 수아\n[unread]\n수아: 봤어?\n수아: 응?\n### 은재\n은재: 안녕\n'
const END = '\n## ending 끝\nhint: 힌트\n끝.\n## ending 다른 끝\nhint: 힌트\n끝.\n'
const make = (events, front = CHAT) => game(`${front}${events}${END}`)
const open = (id) => ({ do: 'open', id })
const SUA = 'messages/수아'

test('방을 열면 읽지 않은 "1"이 사라지고 read가 맞는다', () => {
  const g = make('## when read 수아\nwait 1s\n수아: 읽었네\n')
  let s = begin(g)
  assert.equal(s.chats[SUA].unread, 2)
  s = act(g, s, open(SUA))
  assert.equal(s.chats[SUA].unread, 0)
  assert.equal(s.chats[SUA].readCount, 2)
  assert.deepEqual(texts(advance(g, s, 60000), '수아'), ['읽었네'])
})

test('입력 중이 먼저 보이고, 보고 있지 않으면 알림과 배지가 생긴다', () => {
  const g = make('## when start\n은재: 지금 어디야\n')
  let s = advance(g, begin(g), 600)
  assert.equal(s.chats['messages/은재'].typing, '은재')
  assert.equal(s.notices.length, 0)
  s = advance(g, s, 10000)
  assert.equal(s.chats['messages/은재'].typing, null)
  assert.deepEqual(s.notices.map((n) => n.text), ['지금 어디야'])
  assert.equal(s.chats['messages/은재'].unread, 1)
  s = act(g, s, open('messages/은재'))
  assert.equal(s.notices.length, 0)
})

test('보고 있는 방에 온 말은 바로 읽은 것이 되고 "1"이 뜨지 않는다', () => {
  const g = make('## when start\nwait 5s\n은재: 있어?\n## when read 은재\n(읽었다)\n')
  const s = advance(g, act(g, begin(g), open('messages/은재')), 7500)
  assert.deepEqual([s.chats['messages/은재'].unread, s.chats['messages/은재'].readCount, s.notices.length], [0, 0, 0])
  assert.equal(s.caption.text, '읽었다')
})

test('사건의 me:는 알림도 배지도 만들지 않는다', () => {
  const g = make('## when start\nin 은재\nme: 나야\n')
  const s = advance(g, begin(g), 10000)
  assert.deepEqual([s.chats['messages/은재'].unread, s.notices.length, texts(s, '은재')], [0, 0, ['나야']])
})

test('시간을 한 번에 흘리든 잘게 흘리든 같다', () => {
  const g = make('## when start\n수아: 하나\nwait 3s\n수아: 둘\ntime +20m\n## when read 수아\n(음)\n은재: 셋\n')
  const whole = replay(g, [[4000, open(SUA)]], 30000)
  let s = begin(g)
  for (let t = 0; t < 4000; t += 16) s = advance(g, s, 16)
  s = act(g, s, open(SUA))
  for (; s.t < 30000; ) s = advance(g, s, Math.min(37, 30000 - s.t))
  assert.deepEqual(s, whole)
})

test('선택지를 고르면 그 말이 나가고 숫자와 갈래가 이어진다', () => {
  const g = game(`stats: 믿음 0\n${CHAT}## when read 수아\n수아: 어때\n> 좋아\n  믿음 +2\n> 싫어\n  믿음 -1\nif 믿음 >= 2\n  수아: 다행\nelse\n  수아: 그래\n${END}`)
  let s = advance(g, act(g, begin(g), open(SUA)), 5000)
  assert.deepEqual(choices(g, s)[0].options.map((o) => o.text), ['좋아', '싫어'])
  s = act(g, s, { do: 'choose', event: 'read 수아', i: 0 })
  assert.equal(choices(g, s).length, 0)
  s = advance(g, s, 10000)
  assert.equal(s.stats['믿음'], 2)
  assert.deepEqual(texts(s, '수아'), ['어때', '좋아', '다행'])
})

test('다른 방에 있으면 그 방의 선택지를 고를 수 없고, 잠금화면에서는 답장할 수 있다', () => {
  const g = make('## when start\n은재: 응?\n> 응\n  은재: 그래\n', LOCK + CHAT)
  const choose = { do: 'choose', event: 'start', i: 0 }
  const locked = advance(g, begin(g), 9000)
  assert.notEqual(act(g, locked, choose), locked)
  const inside = act(g, act(g, locked, { do: 'unlock', id: '' }), open(SUA))
  assert.equal(act(g, inside, choose), inside)
  assert.ok(!moves(g, inside).some((a) => a.do === 'choose'))
})

test('직접 쓴 말은 낱말로 알아듣고, 알아듣지 못하면 > type: 이 받는다', () => {
  const g = make('## when read 수아\n수아: 누구 생일?\n> type: 보리, 고양이\n  수아: 맞아\n> type:\n  수아: 아니\n## when typed 보리\n은재: 들었어\n')
  const asked = advance(g, act(g, begin(g), open(SUA)), 5000)
  const say = (text) => advance(g, act(g, asked, { do: 'type', chat: SUA, text }), 10000)
  assert.deepEqual(texts(say('보리 생일!'), '수아'), ['누구 생일?', '보리 생일!', '맞아'])
  assert.deepEqual(texts(say('보리 생일!'), '은재'), ['들었어'])
  assert.deepEqual(texts(say('몰라'), '수아'), ['누구 생일?', '몰라', '아니'])
})

test('고르지 않고 기다리면 > wait 가 일어난다', () => {
  const g = make('## when start\n수아: 응?\n> 응\n> wait 40s\n  수아: 바쁘구나\n')
  const s = advance(g, begin(g), 60000)
  assert.deepEqual(texts(s, '수아'), ['응?', '바쁘구나'])
  assert.equal(choices(g, s).length, 0)
})

test('같은 방에 새 선택지가 뜨면 옛 선택지와 그 사건은 끝난다', () => {
  const g = make('## when start\n수아: 하나?\n> 응 하나\n수아: 하나 끝\n## when start and not open map\nwait 20s\n수아: 둘?\n> 응 둘\n', `${CHAT}## map\n- 집 @ 1, 1\n`)
  const s = advance(g, begin(g), 60000)
  assert.deepEqual(choices(g, s).map((c) => c.options[0].text), ['응 둘'])
  assert.deepEqual(texts(s, '수아'), ['하나?', '둘?'])
})

test('전화는 받거나 거절할 수 있고, 두면 25초 뒤에 거절이 된다', () => {
  const g = make('## when start\ncall 엄마\n> answer\n  엄마: 여보세요\n  엄마: 밥은?\n> decline\n  (안 받았다)\n## when answer 엄마\n은재: 받았네\n')
  const ringing = advance(g, begin(g), 1000)
  assert.equal(ringing.call.active, false)
  assert.deepEqual(moves(g, ringing).map((a) => a.do), ['answer', 'decline'])
  assert.equal(act(g, ringing, open(SUA)), ringing, '전화 화면 뒤의 앱은 누를 수 없다')

  const talking = advance(g, act(g, ringing, { do: 'answer' }), 3000)
  assert.deepEqual(talking.call.lines.map((l) => l.text), ['여보세요', '밥은?'])
  assert.equal(advance(g, talking, 20000).call, null)
  assert.equal(act(g, talking, { do: 'hangup' }).t, talking.t)

  const missed = advance(g, ringing, 26000)
  assert.deepEqual(missed.calls.map((c) => c.kind), ['missed'])
  assert.equal(missed.caption.text, '안 받았다')
  assert.ok('decline:엄마' in missed.facts)
})

test('time은 시계를 옮기고, 화면이 넘어가는 동안에는 누를 수 없다', () => {
  const g = make('## when start\nbattery 11%\ntime 02:10 새벽\n수아: 자?\n')
  const s = advance(g, begin(g), 100)
  assert.equal(s.passage.text, '새벽')
  assert.equal(s.battery, 11)
  assert.equal(new Date(clock(s) * 60000).toISOString().slice(0, 16), '2026-04-11T02:10')
  assert.equal(act(g, s, open(SUA)), s)
  assert.equal(advance(g, s, 5000).passage, null)
})

test('숨긴 것은 조건이 맞을 때 나타나고, 잠긴 것은 풀기 전에 열리지 않는다', () => {
  const g = make('', `${CHAT}## notes\n### 일기\ncode: 봄\nhint: 계절\nshow: read 수아\n글\n> 보내기\n  ending 끝\n`)
  let s = begin(g)
  const id = 'notes/일기'
  assert.equal(act(g, s, { do: 'unlock', id }), s)
  s = act(g, s, open(SUA))
  assert.equal(act(g, s, open(id)), s)
  s = act(g, s, { do: 'unlock', id })
  assert.equal(act(g, s, { do: 'press', id, i: 0 }), s, '열어 보기 전에는 버튼이 보이지 않는다')
  s = act(g, act(g, s, open(id)), { do: 'press', id, i: 0 })
  assert.equal(s.ending, 0)
  assert.deepEqual(moves(g, s), [])
})

test('딸린 글이 없는 통화 기록은 전화 앱을 열면 함께 본 것이 된다', () => {
  const g = make('', `${CHAT}## phone\n- 엄마, 어제, missed\n- 수아, 어제, voicemail\n  자니?\n`)
  const s = act(g, begin(g), open('phone'))
  assert.ok('open:phone/엄마' in s.facts)
  assert.ok(!('open:phone/수아' in s.facts))
})

test('한 방에서 두 사건이 동시에 말하지 않는다', () => {
  const g = make('## when start\n수아: 하나\n수아: 둘\n## when start and not read 은재\n수아: 셋\n수아: 넷\n')
  assert.deepEqual(texts(advance(g, begin(g), 60000), '수아'), ['하나', '둘', '셋', '넷'])
})

test('엔딩 뒤에는 아무 일도 일어나지 않는다', () => {
  const g = make('## when start\nending 다른 끝\n## when read 수아\n수아: 응\n')
  const s = advance(g, begin(g), 1000)
  assert.equal(s.ending, 1)
  assert.equal(nextWake(s), null)
  assert.equal(act(g, s, open(SUA)), s)
})
