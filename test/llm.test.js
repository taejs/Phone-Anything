import { looksSecret, readAnswer } from '../src/llm.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import { act, canTalk, choices, load, replay } from '../src/engine.js'
import { decode, encode, translate } from '../src/save.js'
import { build } from '../src/build.js'
import { readWork, playthrough } from '../src/work.js'
import { answer, conversation, converse, consent, forget, setupTalk } from '../src/player/dialogue.js'
import { restore, snapshot } from '../src/player/controller/storage.js'
import { talkSettings } from '../src/player/talk.js'
import { apps, appNames } from '../src/player/registry.js'
import { WORDS } from '../src/player/words.js'
import { read } from './helpers.js'

const body = `## messages
### 연
persona: 짧게 대답해. 오늘은 비가 온다.
연: 어디야?
### 비밀
code: 1234
hint: 문
persona: 숨은 사람
비밀: 숨은 말
## ai
### 질문
persona: 모르는 건 모른다고 해.
me: 비가 올까?
ai: 창밖을 봐.
## notes
### 기록
code: 9876
hint: 숫자
숨긴 기록
## when open 연
연: 올 거야?
if open 기록
  > 숨은 선택
    ending 길
> 갈게
  ending 길
> (기다린다)
  ending 집
## when typed 비
연: 숨은 사건
## ending 길
hint: 출발
숨은 결말
## ending 집
hint: 기다리기
집이다.`
const chat = 'messages/연'
const config = { auth: 'player', model: 'fake', provider: 'openai-compatible', maxTurns: 2, url: 'https://example.test/chat' }

function player(enabled = true) {
  const { story, problems } = read(body)
  assert.deepEqual(problems, [])
  if (enabled) story.llm = config
  const game = load(story)
  const log = [[0, { do: 'open', id: chat }]]
  const s = replay(game, log, 5000)
  const p = { story, game, s, log, now: s.t, ui: { path: chat, on: true }, found: new Set(), words: { ...WORDS.ko, apps: appNames('ko') } }
  setupTalk(p)
  return p
}

test('보이는 방과 선택지만 보낸다. 감춘 선택지의 번호는 건너뛴다', () => {
  const { game, s } = player()
  const { input, options } = conversation(game, s, chat, '오늘 비 와?')
  assert.deepEqual(JSON.parse(input), {
    persona: '짧게 대답해. 오늘은 비가 온다.',
    history: [{ from: '연', text: '어디야?' }, { from: '연', text: '올 거야?' }],
    choices: ['갈게', '기다린다'], text: '오늘 비 와?',
  })
  assert.equal(options[0].i, 1)
  const pick = answer(chat, '응', options, { choice: 1 })
  assert.deepEqual(act(game, s, pick), { ...act(game, s, { do: 'choose', event: pick.event, i: 1 }), turns: 1 })
  for (const choice of [0, -1, 3, 1.5, '1']) assert.equal(answer(chat, '응', options, { choice }), undefined)
  for (const i of [0, 3, -1, 1.5]) assert.equal(act(game, s, { ...pick, i }), s)
  assert.equal(act(game, act(game, s, { do: 'leave' }), pick).ending, null)
  assert.equal(canTalk(game, s, 'messages/비밀'), false)
})

test('모호한 말은 대화만 남기고 선택지와 사건에 손대지 않는다', () => {
  const { game, s } = player()
  const free = answer(chat, '비', conversation(game, s, chat, '비').options, { reply: '바람도 불어.' })
  const next = act(game, s, free)
  assert.deepEqual(choices(game, next), choices(game, s))
  assert.deepEqual(next.facts, s.facts)
  assert.deepEqual(next.typed, [])
  assert.equal(next.chats[chat].log.at(-1).text, '바람도 불어.')
  assert.equal(act(game, next, { ...free, text: '가'.repeat(161) }), next)
  assert.equal(act(game, next, { ...free, reply: '나'.repeat(241) }), next)
  const full = act(game, next, free)
  assert.equal(act(game, full, free), full)
  assert.equal(act(game, full, { do: 'choose', event: choices(game, full)[0].event, i: 2 }).ending, 1)
  const { result } = playthrough(game.story)
  assert.equal(result.complete, true)
  assert.equal(result.ends.size, 2)
})

test('저장, 이어하기, 되감기, 번역은 답을 다시 묻지 않는다', (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail())
  const p = player()
  const { game, s } = p
  const free = { do: 'dialogue', chat, text: '비 ☔', reply: '잠깐만' }
  const pick = answer(chat, '응', conversation(game, s, chat, '').options, { choice: 2 })
  p.log.push([5000, free], [5050, pick])
  p.s = replay(game, p.log)
  const saved = snapshot(p)
  const code = encode(saved)
  const decoded = decode([game], code)
  assert.deepEqual(decoded.log, p.log)
  restore(p, JSON.parse(JSON.stringify(saved)))
  assert.equal(p.s.ending, 1)
  restore(p, decoded)
  assert.equal(p.s.ending, 1)
  restore(p, { t: 5050, log: decoded.log.slice(0, -1) })
  assert.equal(p.s.ending, null)
  assert.equal(p.s.chats[chat].log.at(-1).text, free.reply)
  const translated = translate(game, game, saved)
  assert.deepEqual(translated.log, saved.log)
  assert.equal(fetch.mock.callCount(), 0)
})

test('메시지와 챗봇 모두 태그를 글자로 그린다', () => {
  const p = player()
  const reply = '<img src=x onerror=alert(1)>'
  p.ui.talk.on = true
  for (const id of [chat, 'ai/질문']) {
    p.s = act(p.game, p.s, { do: 'open', id })
    p.s = act(p.game, p.s, { do: 'dialogue', chat: id, text: '안녕', reply })
    const app = id.split('/')[0]
    const tree = apps[app].screen(p, id, p.game.items.get(app))
    assert.ok(JSON.stringify(tree).includes(reply))
    assert.doesNotMatch(JSON.stringify(tree), /"tag":"img"/)
  }
})

test('설정이 없으면 persona가 있어도 화면과 요청은 그대로다', (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail())
  const p = player(false)
  assert.equal(talkSettings(p), undefined)
  assert.equal(canTalk(p.game, p.s, chat), false)
  const view = () => apps.messages.screen(p, chat, p.game.items.get('messages'))
  const before = view()
  delete p.game.items.get(chat).persona
  assert.deepEqual(view(), before)
  assert.equal(fetch.mock.callCount(), 0)
})

test('키는 동의한 탭에만 남고 지울 수 있다', (t) => {
  const data = new Map()
  globalThis.sessionStorage = { getItem: (id) => data.get(id), setItem: (id, val) => data.set(id, val), removeItem: (id) => data.delete(id) }
  t.after(() => delete globalThis.sessionStorage)
  const p = player()
  const key = 'fake-only'
  const form = { elements: { agree: { checked: false }, key: { value: key } } }
  const settings = JSON.stringify(talkSettings(p))
  assert.match(settings, /example.test/)
  assert.match(settings, /"type":"password"/)
  assert.match(settings, /"autocomplete":"off"/)
  consent(p, form)
  assert.equal(p.ui.talk.on, false)
  assert.equal(data.size, 0)
  form.elements.agree.checked = true
  consent(p, form)
  assert.equal(p.ui.talk.on, true)
  assert.equal(data.size, 1)
  assert.ok(!JSON.stringify(p).includes(key))
  assert.ok(!encode(snapshot(p)).includes(key))
  assert.equal(player().ui.talk.on, false)
  forget(p)
  assert.equal(data.size, 0)
  assert.equal(p.ui.talk.on, false)
})

test('build는 공개 설정만 넣고 키를 닮은 값은 출력 전에 막는다', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'phone-llm-'))
  t.after(() => fs.rmSync(dir, { recursive: true }))
  fs.writeFileSync(path.join(dir, 'story.md'), '# 시험\nstart: 2026-01-01 00:00\n' + body)
  const file = path.join(dir, 'llm.json')
  const out = path.join(dir, 'dist')
  const fake = 'sk-fake-' + 'x'.repeat(30)
  for (const bad of [{ key: fake }, { model: fake }, { url: config.url + '?key=' + fake }, { url: config.url + '/' + fake }, { maxTurns: 21 }]) {
    fs.writeFileSync(file, JSON.stringify({ ...config, ...bad }))
    const run = spawnSync(process.execPath, ['bin/phone-anything.js', 'build', dir], { encoding: 'utf8' })
    assert.equal(run.status, 1)
    assert.ok(!(run.stdout + run.stderr).includes(fake))
    assert.ok(!fs.existsSync(out))
  }
  fs.writeFileSync(file, JSON.stringify(config))
  const work = readWork(dir)
  build(work, out)
  assert.match(fs.readFileSync(path.join(out, 'story.js'), 'utf8'), /"llm":/)
  assert.ok(!fs.existsSync(path.join(out, 'llm.json')))
})

test('보통 말은 키로 보지 않고 진짜 키 모양은 막는다', () => {
  for (const text of ['a risk-free trial', 'our task-force', 'bearer of bad news', 'what is your api key for', '비밀번호가 뭐야?']) assert.equal(looksSecret(text), false, text)
  for (const text of ['sk-' + 'a1'.repeat(10), 'Bearer ' + 'b2'.repeat(10), 'api_key=' + 'c3'.repeat(6)]) assert.equal(looksSecret(text), true, text)
})

test('코드 블록에 싸인 답도 읽는다', () => {
  assert.deepEqual(readAnswer('```json\n{"choice":1}\n```'), { choice: 1 })
  assert.deepEqual(readAnswer('{"reply":"hi"}'), { reply: 'hi' })
  assert.throws(() => readAnswer('hi'))
})
