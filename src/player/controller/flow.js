import { act, advance, nextWake } from '../../engine.js'
import { tick } from '../../save.js'
import { WORDS } from '../words.js'
import { draw } from './display.js'
import { floor, noteEnding, save } from './storage.js'

export function startClock(p) {
  let lastFrame = 0
  function frame(at) {
    const passed = Math.min(at - lastFrame, 250)
    lastFrame = at
    if (!p.manual) flow(p, passed * p.ui.speed)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame((at) => {
    lastFrame = at
    frame(at)
  })
}

export function flow(p, ms) {
  if (!p.ui.on || p.ui.sheet || p.s.ending !== null) return
  p.now += ms
  const to = floor(p.now)
  const next = nextWake(p.s)
  if ((next !== null && next <= to) || to - p.s.t >= 1000) settle(p, advance(p.game, p.s, to - p.s.t))
}

/** 새 상태를 받아들이고, 새로 생긴 일을 알린다. */
function settle(p, next) {
  const before = p.s
  p.s = next
  const note = p.s.notices[p.s.notices.length - 1]
  if (note && note.n > (before.notices[before.notices.length - 1]?.n ?? -1)) {
    buzz(60)
    p.said = `${WORDS[p.story.lang].newMessage}. ${note.from}: ${note.text}`
  }
  if (p.s.call && !before.call) buzz([400, 200, 400, 200, 400])
  if (p.s.call && !p.s.call.active) p.ui.pad = null
  if (p.s.ending !== null && before.ending === null) {
    noteEnding(p)
    p.said = ''
    Object.assign(p.ui, { path: null, pad: null, reply: null })
    save(p)
  }
  draw(p)
}

export const buzz = (pattern) => {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(pattern)
}

/** @param {import('./storage.js').Player} p @param {import('../../engine.js').Action} action */
export function perform(p, action) {
  p.now = tick(p.now)
  p.s = advance(p.game, p.s, p.now - p.s.t)
  const next = act(p.game, p.s, action)
  if (next === p.s) return false
  p.log = [...p.log, [p.now, action]]
  settle(p, next)
  save(p)
  return true
}
