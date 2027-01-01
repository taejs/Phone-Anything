import { canTalk, choices } from '../engine.js'
import { MAX_REPLY, MAX_TEXT, MAX_TOKENS, instructions, looksSecret, readAnswer } from '../llm.js'

// 대본 전체를 넘기지 않는다. 화면의 말과 지금 누를 수 있는 단추만 뽑는다.
function available(game, s, chat) {
  return choices(game, s).filter((c) => c.chat === chat).flatMap((c) =>
    c.options.map((o) => ({ event: c.event, i: o.i, text: o.text })))
}

export function conversation(game, s, chat, text) {
  const item = game.items.get(chat)
  const room = s.chats[chat]
  const history = [...(item.log ?? item.turns), ...room.log]
    .filter((m) => m.from)
    .map((m) => ({ from: m.from, text: m.text ?? m.spot ?? m.alt ?? '' }))
  const options = available(game, s, chat)
  const input = JSON.stringify({ persona: item.persona, history, choices: options.map((o) => o.text), text })
  return { input, options }
}

function request(config, input, key) {
  const { provider, model, auth } = config
  const headers = { 'Content-Type': 'application/json' }
  const messages = [{ role: 'user', content: input }]
  if (auth === 'proxy') return { headers, body: { input } }
  if (provider === 'anthropic') {
    headers['anthropic-version'] = '2026-10-21'
    headers['anthropic-dangerous-direct-browser-access'] = 'true'
    headers['x-api-key'] = key
    return { headers, body: { model, system: instructions, messages, max_tokens: MAX_TOKENS } }
  }
  if (auth === 'player') headers.Authorization = 'Bearer ' + key
  messages.unshift({ role: 'system', content: instructions })
  return { headers, body: { model, messages, [auth === 'none' ? 'max_tokens' : 'max_completion_tokens']: MAX_TOKENS } }
}

export async function ask(config, input, key, signal, timeout = 18000) {
  if (config.auth === 'player' && !key) throw new Error('key')
  const { headers, body } = request(config, input, key)
  const controller = new AbortController()
  const cancel = () => controller.abort()
  signal?.addEventListener('abort', cancel)
  const timer = setTimeout(cancel, timeout)
  try {
    if (signal?.aborted) throw new Error('cancelled')
    const response = await fetch(config.url, {
      method: 'POST', headers, body: JSON.stringify(body), signal: controller.signal,
      credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', cache: 'no-store',
    })
    if (!response.ok) throw new Error('request')
    const result = await response.json()
    const raw = config.auth === 'proxy' ? result.text : config.provider === 'anthropic'
      ? result.content?.find((part) => part.type === 'text')?.text : result.choices?.[0]?.message?.content
    if (typeof raw !== 'string' || raw.length > 4096 || controller.signal.aborted) throw new Error('answer')
    return readAnswer(raw)
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', cancel)
  }
}

export function answer(chat, text, options, result, key) {
  if (!result || Object.keys(result).length !== 1) return
  if (Number.isInteger(result.choice) && result.choice > 0 && result.choice <= options.length) {
    const { event, i } = options[result.choice - 1]
    return { do: 'choose', event, i, ai: true }
  }
  const reply = typeof result.reply === 'string' && result.reply.trim()
  if (reply && reply.length <= MAX_REPLY && !looksSecret(reply) && (!key || !reply.includes(key))) {
    return { do: 'dialogue', chat, text, reply }
  }
}

// 키는 설정 화면이나 저장할 상태에 넣지 않는다.
const keys = new WeakMap()
const slot = (p) => 'phone-anything AI ' + p.story.llm.url

export function hasKey(p, text) {
  const key = keys.get(p)
  return Boolean(key && text.includes(key))
}

export function consent(p, form) {
  const { talk } = p.ui
  const key = form.elements.key?.value.trim() || keys.get(p)
  if (!form.elements.agree.checked || (p.story.llm.auth === 'player' && !key)) {
    talk.error = 'consent'
    return
  }
  if (key) {
    form.elements.key.value = ''
    keys.set(p, key)
    try {
      sessionStorage.setItem(slot(p), key)
    } catch {
      // 이 페이지를 닫을 때까지만 기억한다.
    }
  }
  Object.assign(talk, { on: true, error: null, remembered: Boolean(key) })
}

export function forget(p) {
  keys.delete(p)
  try {
    sessionStorage.removeItem(slot(p))
  } catch {
    // 저장소를 쓸 수 없는 브라우저에서도 지금 쓰는 키는 지운다.
  }
  Object.assign(p.ui.talk, { on: false, remembered: false, error: null })
}

export function setupTalk(p) {
  if (!p.story.llm) return
  if (p.story.llm.auth === 'player') {
    try {
      const key = sessionStorage.getItem(slot(p))
      if (key) keys.set(p, key)
    } catch {
      // 탭 저장소가 없어도 입력할 수 있다.
    }
  }
  p.ui.talk = { on: false, remembered: keys.has(p), pending: null, error: null }
}

export function cancelTalk(p) {
  const talk = p.ui.talk
  if (!talk) return
  talk.pending?.controller.abort()
  Object.assign(talk, { pending: null, error: null })
}

export function current(p) {
  const pending = p.ui.talk?.pending
  if (!pending) return false
  const { chat, game, log, options } = pending
  return p.ui.path === chat && !p.ui.pad && !p.ui.sheet && !p.ui.look && p.game === game && p.log === log &&
    canTalk(game, p.s, chat) && JSON.stringify(available(game, p.s, chat)) === JSON.stringify(options)
}

export async function converse(p, chat, box, perform, draw) {
  const { talk } = p.ui
  const text = box.value.trim()
  if (!text || talk?.pending || !talk?.on || p.ui.path !== chat || !canTalk(p.game, p.s, chat)) return
  const key = keys.get(p)
  const { input, options } = conversation(p.game, p.s, chat, text)
  if (text.length > MAX_TEXT || looksSecret(text) || (key && input.includes(key))) {
    talk.error = 'text'
    return draw(p)
  }
  const pending = { chat, game: p.game, log: p.log, options, controller: new AbortController() }
  Object.assign(talk, { pending, error: null })
  draw(p)
  try {
    const result = await ask(p.story.llm, input, key, pending.controller.signal)
    if (talk.pending !== pending || !current(p)) return
    const action = answer(chat, text, options, result, key)
    if (!action || !perform(p, action)) throw new Error('answer')
    box.value = ''
  } catch {
    if (talk.pending === pending && current(p)) talk.error = 'failed'
  } finally {
    if (talk.pending === pending) {
      talk.pending = null
      draw(p)
    }
  }
}
