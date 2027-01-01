import { begin, clock, isOpen, nextWake } from '../../engine.js'
import { decode, encode, mismatch } from '../../save.js'
import { cancelTalk, consent, converse, forget, hasKey } from '../dialogue.js'
import { drawCard } from '../card.js'
import { appOf } from '../bits.js'
import { apps } from '../registry.js'
import { sceneAsks, sceneTyping } from '../stage.js'
import { time, WORDS } from '../words.js'
import { draw, land } from './display.js'
import { flow, perform } from './flow.js'
import { back, go, open, showPad, tryCode } from './navigation.js'
import { floor, moveTo, restore, save, saveLook, snapshot } from './storage.js'

/** 되돌릴 수 없는 일은 한 번 더 눌러야 한다. */
function sure(p, what) {
  if (p.ui.confirm === what) {
    p.ui.confirm = null
    return true
  }
  p.ui.confirm = what
  draw(p)
  return false
}

export function startOver(p) {
  cancelTalk(p)
  p.kept = null
  p.log = []
  p.now = 0
  p.s = begin(p.game)
  Object.assign(p.ui, { on: true, path: null, pad: null, sheet: null, reply: null, month: null, dismissed: -1, backlog: false, revealed: -1 })
  save(p)
  land(p)
}

export function resume(p, from) {
  p.found = new Set([...p.found, ...(from.found ?? [])])
  Object.assign(p.ui, { on: true, sheet: null, backlog: false, revealed: -1 })
  restore(p, from)
  save(p)
  land(p)
}

export function useCode(p, text) {
  const back = decode(p.games, text)
  if (!back) return false
  p.language = back.language
  resume(p, back)
  return true
}

async function copyText(p, what) {
  const code = encode(snapshot(p), p.language)
  const text = what === 'link' ? `${location.href.replace(/[?#].*$/, '')}#code=${code}` : code
  try {
    await navigator.clipboard.writeText(text)
    p.ui.copied = what
  } catch {
    const box = document.createElement('textarea')
    box.value = text
    document.body.append(box)
    box.select()
    p.ui.copied = document.execCommand('copy') ? what : 'failed'
    box.remove()
  }
  draw(p)
}

const cardFile = async (card) => new File([await (await fetch(card)).blob()], 'phone-anything.png', { type: 'image/png' })

export function dress(p, change) {
  saveLook(p, change)
  draw(p)
}

export function actions(p) {
  const { ui, stories, games } = p
  const DO = {
    start: () => (p.kept ? resume(p, p.kept) : startOver(p)),
    restart: () => sure(p, 'restart') && startOver(p),
    lang({ lang }) {
      const to = stories.findIndex((one) => one.lang === lang)
      if (to === p.language) return
      const playing = ui.on && p.log.length > 0
      if (playing && mismatch(p.story, stories[to]) && !sure(p, `lang ${lang}`)) return
      const current = ui.on ? snapshot(p) : p.kept
      const moved = current && moveTo(p, to, current)
      p.language = to
      if (ui.on) restore(p, moved)
      else {
        p.kept = moved
        p.s = begin(games[to])
      }
      save(p)
      draw(p)
    },
    sheet({ sheet }) {
      Object.assign(ui, { sheet, confirm: null, copied: null, badCode: false })
      land(p)
    },
    'close-sheet'() {
      ui.sheet = null
      land(p)
    },
    pad: ({ id }) => showPad(p, id),
    'close-pad': () => back(p),
    notice: ({ id }) => showPad(p, '', id),
    torch() {
      ui.torch = !ui.torch
      draw(p)
    },
    look() {
      p.lookBefore = p.look
      Object.assign(ui, { sheet: null, look: 'gallery' })
      land(p)
    },
    'look-edit'() {
      ui.look = 'edit'
      land(p)
    },
    'look-close'() {
      ui.look = ui.look === 'edit' ? 'gallery' : null
      land(p)
    },
    'look-cancel'() {
      dress(p, p.lookBefore)
      ui.look = 'gallery'
      land(p)
    },
    paper: ({ paper }) => dress(p, { paper }),
    'look-set': ({ key, value }) => dress(p, { [key]: key === 'solid' ? value === '1' : Number(value) }),
    key({ key }) {
      if (!ui.pad) return
      const { code } = ui.pad.id === '' ? p.story.lock : p.game.items.get(ui.pad.id)
      ui.pad.input = key === 'erase' ? ui.pad.input.slice(0, -1) : (ui.pad.input + key).slice(0, code.length)
      draw(p)
      if (ui.pad.input.length === code.length) setTimeout(() => ui.pad?.input.length === code.length && tryCode(p, ui.pad.input), 120)
    },
    code: (_, form) => tryCode(p, form.elements.code.value),
    reply({ id }) {
      ui.reply = id
      draw(p)
    },
    choose({ event, i }) {
      const run = p.s.runs.find((r) => r.event === event)
      const text = run && p.game.programs.get(event)[run.pc]?.options?.[Number(i)]?.text
      ui.reply = null
      ui.skip = false
      perform(p, { do: 'choose', event, i: Number(i), text })
    },
    auto() {
      ui.auto = !ui.auto
      ui.skip = false
      draw(p)
    },
    skip() {
      ui.skip = !ui.skip
      draw(p)
    },
    backlog() {
      ui.backlog = !ui.backlog
      land(p)
    },
    /** 무대를 눌렀다. 한 번은 글자를 다 보여 주고, 그다음은 다음 줄로 간다. */
    tap() {
      const line = p.s.stage?.line
      if (!line || sceneAsks(p.game, p.s).length) return
      if (sceneTyping(p.s, ui, p.now)) {
        ui.revealed = line.n
        return draw(p)
      }
      const next = nextWake(p.s)
      if (next !== null) flow(p, next - p.now + 50, true)
      draw(p)
    },
    'ai-on'(_, form) {
      consent(p, form)
      draw(p)
    },
    'ai-off'() {
      cancelTalk(p)
      ui.talk.on = false
      draw(p)
    },
    'forget-key'() {
      cancelTalk(p)
      forget(p)
      draw(p)
    },
    dialogue({ id }, form) {
      return converse(p, id, form.elements.text, perform, draw)
    },
    type({ id }, form) {
      const box = form.elements.text
      if (box.value.trim() && !hasKey(p, box.value) && perform(p, { do: 'type', chat: id, text: box.value })) box.value = ''
    },
    open({ id }) {
      if (isOpen(p.game, p.s, '')) open(p, id)
    },
    go: ({ id }) => go(p, id),
    back: () => back(p),
    home: () => go(p, null),
    press: ({ id, i }) => perform(p, { do: 'press', id, i: Number(i) }),
    answer: () => perform(p, { do: 'answer' }),
    decline: () => perform(p, { do: 'decline' }),
    hangup: () => perform(p, { do: 'hangup' }),
    month(data) {
      apps[appOf(ui.path)].month(p, data)
      draw(p)
    },
    speed({ speed }) {
      ui.speed = Number(speed)
      save(p)
      draw(p)
    },
    copy: ({ what }) => copyText(p, what),
    load(_, form) {
      if (useCode(p, form.elements.code.value)) return
      ui.badCode = true
      draw(p)
    },
    card() {
      const canvas = drawCard({ story: p.story, found: p.found, words: WORDS[p.story.lang], minutes: Math.max(1, Math.round(p.s.t / 60000)), clock: time(clock(p.s)), style: getComputedStyle(document.documentElement) })
      Object.assign(ui, { card: canvas.toDataURL('image/png'), sheet: 'card', canShare: Boolean(navigator.share) })
      land(p)
    },
    'save-card'() {
      const link = document.createElement('a')
      link.href = ui.card
      link.download = 'phone-anything.png'
      link.click()
    },
    async 'share-card'() {
      try {
        const file = await cardFile(ui.card)
        await navigator.share(navigator.canShare?.({ files: [file] }) ? { files: [file] } : { title: p.story.title, url: location.href.replace(/[?#].*$/, '') })
      } catch {
        // 공유 창을 그냥 닫은 것이다
      }
    },
    /** 마지막으로 고르거나 쓴 자리로 돌아간다. 고르지 않고 끝났으면 30초 전으로 간다. */
    rewind() {
      const at = p.log.findLastIndex(([, a]) => ['choose', 'type', 'dialogue', 'press', 'decline', 'answer'].includes(a.do))
      const t = at < 0 ? Math.max(0, p.s.t - 30000) : p.log[at][0]
      restore(p, { log: at < 0 ? p.log.filter(([when]) => when < t) : p.log.slice(0, at), t: floor(t) })
      save(p)
      land(p)
    },
  }
  return DO
}

export function bindActions(root, ui, DO) {
  function handle(target, event) {
    const el = target?.closest?.('[data-do]')
    if (!el || (event.type === 'click') === (el.tagName === 'FORM')) return
    event.preventDefault()
    const what = el.dataset.do
    if (ui.confirm && !ui.confirm.startsWith(what)) ui.confirm = null
    DO[what]?.(el.dataset, el)
  }

  root.addEventListener('click', (event) => handle(event.target, event))
  root.addEventListener('submit', (event) => handle(event.target, event))
}
