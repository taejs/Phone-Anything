import assert from 'node:assert/strict'
import http from 'node:http'
import { test } from 'node:test'
import { proxy } from '../examples/llm-proxy/server.js'
import { act, begin, choices } from '../src/engine.js'
import { ask, consent, converse, setupTalk } from '../src/player/dialogue.js'
import { restore } from '../src/player/controller/storage.js'
import { game } from './helpers.js'

const key = 'fake-only'
const origin = 'https://story.example'
const config = { model: 'fake-model', auth: 'player', maxTurns: 2, provider: 'openai-compatible' }

async function listen(t, server) {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => {
    server.closeAllConnections()
    server.close()
  })
  return 'http://127.0.0.1:' + server.address().port + '/chat'
}

async function mock(t, respond) {
  const seen = []
  const url = await listen(t, http.createServer(async (req, res) => {
    let text = ''
    for await (const chunk of req) text += chunk
    seen.push({ headers: req.headers, url: req.url, body: JSON.parse(text) })
    respond(res)
  }))
  return { url, seen }
}

const reply = (text) => JSON.stringify({ choices: [{ message: { content: text } }] })

for (const provider of ['openai-compatible', 'anthropic']) {
  test(provider + ' 요청과 답', async (t) => {
    const raw = '{"choice":1}'
    const anthropic = provider === 'anthropic'
    const { url, seen } = await mock(t, (res) => res.end(anthropic ? JSON.stringify({ content: [{ type: 'text', text: raw }] }) : reply(raw)))
    assert.deepEqual(await ask({ ...config, url, provider }, 'test', key), { choice: 1 })
    const [{ headers, body, url: path }] = seen
    assert.equal(path, '/chat')
    assert.equal(body.model, 'fake-model')
    assert.equal(body.messages.at(-1).content, 'test')
    assert.ok(!JSON.stringify(body).includes(key))
    if (anthropic) {
      assert.equal(headers['x-api-key'], key)
      assert.equal(headers['anthropic-version'], '2026-10-21')
      assert.equal(headers['anthropic-dangerous-direct-browser-access'], 'true')
      assert.ok(body.system && body.max_tokens)
    } else {
      assert.equal(headers.authorization, 'Bearer ' + key)
      assert.equal(body.messages[0].role, 'system')
      assert.ok(body.max_completion_tokens)
      await ask({ ...config, url, auth: 'none' }, 'test', key)
      assert.equal(seen[1].headers.authorization, undefined)
    }
  })
}

test('연결 끊김, 제한 시간, 키 오류, 한도, 깨진 답을 거절한다', async (t) => {
  const cases = [
    (res) => res.destroy(), () => {}, (res) => res.writeHead(401).end(), (res) => res.writeHead(429).end(),
    (res) => res.end('x'), (res) => res.end(reply('broken')), (res) => res.end('{}'),
  ]
  const { url } = await mock(t, (res) => cases.shift()(res))
  for (const timeout of [1000, 40, 1000, 1000, 1000, 1000, 1000]) {
    await assert.rejects(ask({ ...config, url }, 'test', key, undefined, timeout))
  }
  assert.equal(cases.length, 0)
})

function player(url) {
  const g = game(`## messages
### 연
persona: 반말
연: 갈래?
## when open 연
in 연
> 응
  ending 길
> 아니
  ending 집
## ending 길
길
## ending 집
집`)
  g.story.llm = { ...config, url }
  const chat = 'messages/연'
  const log = [[0, { do: 'open', id: chat }]]
  const p = { game: g, story: g.story, log, s: act(g, begin(g), log[0][1]), ui: { path: chat }, found: new Set() }
  setupTalk(p)
  consent(p, { elements: { agree: { checked: true }, key: { value: key } } })
  const box = { value: '그래' }
  const send = () => converse(p, chat, box, (p, action) => {
    p.s = act(g, p.s, action)
    p.log.push([0, action])
    return true
  }, () => {})
  return { p, box, send }
}

test('실패하면 입력을 남기고 선택지로 끝까지 간다', async (t) => {
  const results = ['{"choice":3}', '{"reply":"fake-only"}', '{"reply":""}', '{"choice":1}']
  const { url, seen } = await mock(t, (res) => res.end(reply(results.shift())))
  const { p, box, send } = player(url)
  for (let i = 0; i < 3; i++) {
    await send()
    assert.equal(p.ui.talk.error, 'failed')
    assert.equal(box.value, '그래')
    assert.equal(choices(p.game, p.s)[0].options.length, 2)
  }
  box.value = key
  await send()
  assert.equal(seen.length, 3)
  box.value = '그래'
  await send()
  assert.equal(p.s.ending, 0)
  assert.equal(box.value, '')
  assert.equal(seen.length, 4)
  assert.ok(!JSON.stringify(p.log).includes(key))
})

for (const how of ['방을 나갔다', '되감았다']) {
  test(how + '가 돌아오면 늦은 답을 버린다', async (t) => {
    let finish
    const ready = new Promise((resolve) => { finish = resolve })
    const { url } = await mock(t, (res) => finish(() => res.end(reply('{"choice":1}'))))
    const { p, send } = player(url)
    const pending = send()
    const respond = await ready
    if (how === '되감았다') restore(p, { t: 0, log: p.log })
    else p.ui.path = null
    respond()
    await pending
    assert.equal(p.s.ending, null)
    assert.equal(p.log.length, 1)
  })
}

test('중계는 허용한 출처, 크기, 모델, 출력, IP별 횟수를 제한한다', async (t) => {
  const upstream = await mock(t, (res) => res.end(reply('{"reply":"안녕"}')))
  const url = await listen(t, proxy({ key, origins: [origin], endpoint: upstream.url }))
  const send = (data, site = origin) => fetch(url, {
    method: 'POST', headers: { origin: site, 'content-type': 'application/json' }, body: JSON.stringify(data),
  })
  const preflight = await fetch(url, { method: 'OPTIONS', headers: { origin } })
  assert.equal(preflight.headers.get('access-control-allow-origin'), origin)
  assert.equal((await send({ input: 'x' }, 'https://other.example')).status, 403)
  assert.equal((await send({ input: '가'.repeat(6000) })).status, 413)
  assert.equal((await send({ input: 'x', model: 'other', max_tokens: 9999 })).status, 400)
  const result = await ask({ ...config, url, auth: 'proxy' }, 'x', key).catch(() => null)
  assert.equal(result, null)
  const good = await send({ input: 'x' })
  assert.deepEqual(await good.json(), { text: '{"reply":"안녕"}' })
  const [{ body, headers }] = upstream.seen
  assert.equal(body.model, 'gpt-5.4-mini')
  assert.equal(body.max_completion_tokens, 2048)
  assert.equal(headers.authorization, 'Bearer ' + key)
  for (let i = 0; i < 7; i++) assert.equal((await send({ input: 'x' })).status, 200)
  assert.equal((await send({ input: 'x' })).status, 429)
  assert.equal(upstream.seen.length, 8)
})
