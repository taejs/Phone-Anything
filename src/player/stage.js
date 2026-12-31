// 무대 화면. 폰을 덮고 배경, 선 사람들, 대사 상자를 그린다. 상태를 바꾸지 않는다.
// 누를 수 있는 것에는 모두 data-do가 있고, 컨트롤러가 그것만 듣는다.

import { choices, clock } from '../engine.js'
import { h } from './dom.js'
import { icon } from './icons.js'
import { img, lines } from './ui.js'
import { optionButtons } from './bits.js'
import { time } from './words.js'

const pic = (file, props = {}) => img(file, '', props)

/** 지금 무대에 뜬 선택지 */
export const sceneAsks = (game, s) => choices(game, s).filter((c) => c.place === 'stage' && c.options.length)

/** 지금 줄의 글자가 아직 다 나오지 않았는가 */
export const sceneTyping = (s, ui, now) => Boolean(s.stage?.line) && !ui.calm && ui.revealed !== s.stage.line.n && now - s.stage.line.at < s.stage.line.type

/** 자동이 꺼져 있으면 지금 줄을 다 보여 준 뒤 이야기 시간이 멈춘다. 선택지가 떠 있으면 멈추지 않는다. */
export const sceneHolds = (game, s, ui, now) => Boolean(s.stage?.line) && !ui.auto && !ui.skip && !sceneTyping(s, ui, now) && sceneAsks(game, s).length === 0

/** 글자는 한 자씩 나온다. [나온 글, 아직 안 나온 글] */
function reveal(app, line) {
  if (!sceneTyping(app.s, app.ui, app.now)) return [line.text, '']
  const all = [...line.text]
  const at = Math.ceil(all.length * Math.min(1, (app.now - line.at) / Math.max(1, line.type)))
  return [all.slice(0, at).join(''), all.slice(at).join('')]
}

const nameOf = (app, from) => (from === 'me' ? app.words.me : from)

export function sceneView(app) {
  const { s, ui, game } = app
  const { place, picture, from, cast, line } = s.stage
  const asked = sceneAsks(game, s)
  // 지문과 내 말에는 무대 위에 말하는 사람이 없다. 그때는 아무도 흐려지지 않는다.
  const talker = line && line.from && line.from !== 'me' ? line.from : null
  return h('section', { class: 'scene', key: 'scene', tabindex: '-1', 'aria-label': place },
    h('div', { class: 'scene-art', 'aria-hidden': 'true' },
      from && pic(from, { key: `from ${from}`, class: 'back gone' }),
      picture && pic(picture, { key: `now ${picture}`, class: 'back' }),
      h('div', { class: 'cast' }, cast.map((one) => h('div', {
        key: one.who, class: `figure ${one.at} ${talker === null ? '' : talker === one.who ? 'talking' : 'quiet'}`,
      }, one.picture && pic(one.picture))))),
    h('button', { class: 'scene-tap', key: 'tap', 'data-do': 'tap', tabindex: '-1', 'aria-hidden': 'true' }),
    hud(app),
    note(app),
    h('div', { class: 'grow' }),
    asked.map((c) => h('div', { class: 'scene-options', key: c.event }, optionButtons(c))),
    line && box(app, line, asked.length > 0),
    ui.backlog && backlog(app))
}

/** 장소와 시각, 그리고 자동, 스킵, 지나간 말, 이야기 메뉴 */
function hud(app) {
  const { s, ui, words } = app
  const toggle = (what, text) => h('button', { key: what, 'data-do': what, 'aria-pressed': String(Boolean(ui[what])) }, text)
  return h('header', { class: 'scene-hud', key: 'scene-hud' },
    h('p', { class: 'scene-where' }, s.stage.place),
    h('p', { class: 'scene-clock' }, time(clock(s))),
    h('div', { class: 'grow' }),
    toggle('auto', words.auto),
    toggle('skip', words.skip),
    toggle('backlog', words.backlog),
    h('button', { class: 'scene-menu', 'data-do': 'sheet', 'data-sheet': 'menu', 'aria-label': words.menu }, icon('more')))
}

/** 장면 중에 폰으로 온 것. 무대에서는 알리기만 하고 누를 수 없다. */
function note(app) {
  const { s, now, ui, words, game } = app
  const last = s.notices[s.notices.length - 1]
  if (!last || now - last.t > 5200 || last.n <= ui.dismissed) return null
  return h('div', { class: 'scene-note', key: `note ${last.n}`, role: 'status' },
    h('span', { class: 'scene-note-icon' }, icon(last.chat ? 'messages' : 'phone')),
    h('span', { class: 'scene-note-text' },
      h('b', null, last.chat ? game.items.get(last.chat).name : last.from),
      h('span', null, last.chat ? last.text || words.picture : words.calls.missed)),
    h('span', { class: 'dim' }, words.now))
}

/** 대사 상자. 이름패와 글, 그리고 다음으로 넘기는 단추. */
function box(app, line, asked) {
  const { words } = app
  const [said, rest] = reveal(app, line)
  return h('div', { class: `scene-box ${line.from ? '' : 'told'}`, key: 'scene-box', 'data-do': 'tap' },
    line.from && h('b', { class: 'scene-name' }, nameOf(app, line.from)),
    h('p', { class: 'scene-text', 'aria-hidden': 'true' }, lines(said), rest && h('span', { class: 'rest' }, lines(rest))),
    h('p', { class: 'sr-only', role: 'status' }, `${line.from ? `${nameOf(app, line.from)}. ` : ''}${line.text}`),
    !asked && h('button', { class: 'scene-next', 'data-do': 'tap', 'aria-label': words.next }, h('i')))
}

/** 지나간 말. 무대 위에 덮는다. */
function backlog(app) {
  const { s, words } = app
  return h('div', { class: 'scene-log', key: 'scene-log', role: 'dialog', 'aria-modal': 'true', 'aria-label': words.backlog },
    h('header', { class: 'scene-log-head' },
      h('h2', null, words.backlog),
      h('button', { class: 'round-close', 'data-do': 'backlog', 'aria-label': words.close }, icon('close'))),
    h('div', { class: 'scene-log-body', 'data-stick': 'scene-log', tabindex: '0' },
      !s.lines.length && h('p', { class: 'dim' }, words.nothingYet),
      s.lines.map((one, i) => h('p', { key: `l${i}`, class: one.from ? '' : 'told' },
        one.from && h('b', null, nameOf(app, one.from)),
        h('span', null, lines(one.text))))))
}
