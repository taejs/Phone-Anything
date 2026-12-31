import { clock } from '../engine.js'
import { h } from './dom.js'
import { icon } from './icons.js'
import { visible } from './bits.js'
import { dayName, monthName, parts, weekdays } from './words.js'
import { skin } from './skin.js'
import { apps } from './registry.js'
import { icon as settingsIcon } from './settings.js'

const isNight = (at) => parts(at).hh >= 20 || parts(at).hh < 6

/** 색이 있는 앱 아이콘. 테마를 따로 입힌 앱은 그 테마의 강조색으로 칠한다. */
export const tile = (app, id) => {
  const at = parts(clock(app.s))
  return h('span', { class: `app-icon icon-${id} ${skin(app, id)}` }, apps[id].icon({ day: at.d, week: weekdays(app.story.lang)[at.w] + (app.story.lang === 'ko' ? '요일' : '') }))
}

export function homeScreen(app) {
  const { s, story, words } = app
  const at = clock(s)
  const shown = visible(app, story.apps).map(({ id }) => id)
  const dock = shown.filter((id) => apps[id].dock).sort((a, b) => apps[a].dock - apps[b].dock).slice(0, 4)
  const one = (id) => {
    const badge = apps[id].badge?.(app)
    const label = badge > 0 && apps[id].badgeLabel?.(words, badge)
    return h('li', { key: id }, h('button', { 'data-do': 'open', 'data-id': id },
      h('span', { class: 'app-tile' }, tile(app, id), badge > 0 && h('span', { class: 'badge', 'aria-hidden': 'true' }, badge)),
      h('span', { class: 'app-name' }, words.apps[id]),
      label && h('span', { class: 'sr-only' }, label)))
  }
  const { y, m, d, hh, mm } = parts(at)
  const hand = (turn, to) => h('path', { d: `M50 50V${to}`, transform: `rotate(${turn} 50 50)` })
  return h('div', { class: 'home' }, h('h1', { class: 'sr-only' }, dayName(story.lang, at)),
    h('div', { class: 'widgets', 'aria-hidden': 'true' },
      h('figure', null, h('div', { class: 'widget day-widget' }, h('b', null, monthName(story.lang, m)),
        h('div', null, weekdays(story.lang).map((name, i) => h('i', { key: `w${i}` }, story.lang === 'ko' ? name : name[0])),
          Array.from({ length: parts(Date.UTC(y, m, 1) / 60000).w }, (_, i) => h('i', { key: `b${i}` })),
          Array.from({ length: parts(Date.UTC(y, m + 1, 0) / 60000).d }, (_, i) => h('i', { key: `d${i}`, class: i + 1 === d ? 'now' : '' }, i + 1)))), h('figcaption', { class: 'app-name' }, words.apps.calendar)),
      h('figure', null, h('div', { class: `widget clock-widget ${isNight(at) ? 'night' : ''}` }, h('svg', { viewBox: '0 0 100 100' },
        h('circle', { cx: 50, cy: 50, r: 47 }),
        Array.from({ length: 12 }, (_, i) => h('text', { x: 50 + 37 * Math.sin((i + 1) * Math.PI / 6), y: 50 - 37 * Math.cos((i + 1) * Math.PI / 6) }, i + 1)),
        h('g', { class: 'hands' }, hand(hh * 30 + mm / 2, 28), hand(mm * 6, 14)), h('circle', { class: 'hub', cx: 50, cy: 50, r: 2.4 }))), h('figcaption', { class: 'app-name' }, words.clockApp))),
    h('ul', { class: 'apps' }, shown.filter((id) => !dock.includes(id)).map(one),
      h('li', { key: 'settings' }, h('button', { 'data-do': 'sheet', 'data-sheet': 'menu' }, h('span', { class: 'app-tile' }, h('span', { class: 'app-icon icon-settings' }, settingsIcon())), h('span', { class: 'app-name' }, words.settings)))),
    h('span', { class: 'spotlight glass-dark', 'aria-hidden': 'true' }, icon('search'), words.search),
    h('ul', { class: 'dock' }, dock.map(one)))
}
