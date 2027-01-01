import { codeFits, isOpen, isShown } from '../../engine.js'
import { cancelTalk } from '../dialogue.js'
import { appOf } from '../bits.js'
import { lift, move } from '../motion.js'
import { apps } from '../registry.js'
import { draw, land } from './display.js'
import { buzz, perform } from './flow.js'

/** 화면이 저절로 흐르지 않을 때(영상, 검사)는 움직임도 없다. */
const still = (p) => p.quiet || p.manual || p.params.has('still')

export function go(p, path, pulled = 0) {
  const from = p.ui.path
  if (from !== path) cancelTalk(p)
  const visible = p.ui.on && !p.ui.pad && isOpen(p.game, p.s, '') && p.root.querySelector('.phone')?.getAttribute('data-screen') === (from ?? 'home')
  move(p.root, { from, to: path, still: still(p) || !visible, inline: apps[appOf(path)]?.inline, pulled }, () => show(p, path))
}

function show(p, path) {
  p.ui.path = path
  p.ui.pad = null
  if (path !== null && !apps[appOf(path)]?.month) p.ui.month = null
  if (p.s.viewing && p.s.viewing !== path) perform(p, { do: 'leave' })
  land(p)
}

export function open(p, id) {
  const game = p.game
  if (!isShown(game, p.s, id)) return
  if (!isOpen(game, p.s, id)) return showPad(p, id)
  p.ui.dismissed = p.s.notices[p.s.notices.length - 1]?.n ?? p.ui.dismissed
  if (id.includes('/') && apps[appOf(id)]?.month) p.ui.month = null
  perform(p, { do: 'open', id })
  go(p, id)
}

export function back(p) {
  const { path } = p.ui
  if (p.ui.backlog) {
    p.ui.backlog = false
    return land(p)
  }
  if (p.s.stage) return
  if (p.ui.pad) return go(p, path)
  if (path === null) return
  const item = p.game.items.get(path)
  const id = appOf(path)
  go(p, item?.album ?? apps[id].parent?.(item) ?? (path === id ? null : id))
}

/** then은 폰 잠금을 푼 뒤 바로 갈 곳이다. */
export function showPad(p, id, then = null) {
  p.ui.pad = { id, input: '', wrong: 0, then }
  land(p)
}

export function tryCode(p, input) {
  const game = p.game
  const { id } = p.ui.pad
  if (!codeFits(game, id, input)) {
    p.ui.pad = { ...p.ui.pad, input: '', wrong: p.ui.pad.wrong + 1 }
    buzz(200)
    return draw(p)
  }
  const { then } = p.ui.pad
  const enter = () => {
    Object.assign(p.ui, { pad: null, torch: false })
    perform(p, { do: 'unlock', id })
    p.quiet = id === ''
    if (id !== '') open(p, id)
    else if (then) open(p, then)
    else go(p, null)
    p.quiet = false
  }
  id === '' ? lift(p.root, still(p), enter) : enter()
}
