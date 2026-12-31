import { clock, isShown } from '../../../engine.js'
import { h } from '../../dom.js'
import { icon } from '../../icons.js'
import { deco, glassBack, tools } from '../../ui.js'
import { prose, visible } from '../../bits.js'
import { monthName, parts, shortDay, time, weekdays, yearName } from '../../words.js'

export function screen(app, path, { items }) {
  const { s, ui, words, story } = app
  const now = clock(s)
  const today = parts(now)
  const picked = path === 'calendar' ? null : app.game.items.get(path)
  const { y, m } = ui.month ?? (picked?.at !== undefined ? parts(picked.at) : today)
  const events = visible(app, items).filter((e) => parts(e.at).y === y && parts(e.at).m === m).sort((a, b) => a.at - b.at)
  const first = parts(Date.UTC(y, m, 1) / 60000).w
  const days = parts(Date.UTC(y, m + 1, 0) / 60000).d
  const cells = Array.from({ length: Math.ceil((first + days) / 7) * 7 }, (_, i) => i - first + 1)
  return h('div', { class: 'calendar-app' },
    h('header', { class: 'nav' }, glassBack(app.words, words.home),
      h('div', { class: 'nav-title' }, h('h1', null, story.lang === 'ko' ? [h('span', { class: 'year' }, yearName('ko', y)), ' ', monthName('ko', m)] : [monthName('en', m), ' ', h('span', { class: 'year' }, y)])),
      h('div', { class: 'glass deco', role: 'group' }, h('button', { 'data-do': 'month', 'data-by': '-1', 'aria-label': words.prevMonth }, icon('back')), h('button', { 'data-do': 'month', 'data-by': '1', 'aria-label': words.nextMonth }, icon('next')))),
    h('div', { class: 'grid', 'data-month': `${y}-${m + 1}` },
      weekdays(story.lang).map((name) => h('span', { class: 'weekday' }, name)),
      cells.map((d) => {
        if (d < 1 || d > days) return h('span', { class: 'cell' })
        const here = events.filter((e) => parts(e.at).d === d)
        const isToday = today.y === y && today.m === m && today.d === d
        const kids = [h('span', { class: `date ${isToday ? 'today' : ''}`, 'aria-label': isToday ? `${words.today} ${d}` : undefined }, d), here.length > 0 && h('span', { class: 'chips', 'aria-hidden': 'true' }, here.slice(0, 2).map((e) => h('i', null, e.name)))]
        return here.length
          ? h('button', { class: `cell has ${here.some((e) => e.id === path) ? 'picked' : ''}`, 'data-do': 'open', 'data-id': here[0].id }, kids)
          : h('span', { class: 'cell' }, kids)
      })),
    h('ul', { class: 'agenda' },
      !events.length && h('li', { class: 'dim' }, words.noEvents),
      events.map((e) => {
        const open = e.id === path
        const hasPin = e.spot && app.game.items.has(`map/${e.spot}`) && isShown(app.game, s, `map/${e.spot}`)
        return h('li', { key: e.id, class: open ? 'open' : '' },
          h('button', { 'data-do': 'open', 'data-id': e.id, 'aria-expanded': String(open) },
            h('span', { class: 'agenda-day' }, shortDay(story.lang, e.at)),
            h('span', { class: 'agenda-main' }, h('b', null, e.name), e.spot && e.spot !== e.name && h('span', { class: 'dim' }, e.spot)),
            h('span', { class: 'dim' }, e.allDay ? words.allDay : time(e.at))),
          open && h('div', { class: 'agenda-body' }, prose(app, e), hasPin && h('button', { class: 'text-button', 'data-do': 'open', 'data-id': `map/${e.spot}` }, icon('place'), words.seeOnMap)))
      })),
    tools(h('button', { class: 'glass today-button', 'data-do': 'open', 'data-id': 'calendar', 'aria-label': words.today }, h('small', null, weekdays(story.lang)[today.w]), today.d), h('span', { class: 'grow' }), deco(['calendar', 'tray', 'search'], 'big'), h('span', { class: 'grow' }), deco(['plus'], 'big')))
}

export function month({ root, ui }, { by }) {
  const [y, m] = root.querySelector('[data-month]').dataset.month.split('-').map(Number)
  const day = new Date(Date.UTC(y, m - 1 + Number(by), 1))
  ui.month = { y: day.getUTCFullYear(), m: day.getUTCMonth() }
  ui.path = 'calendar'
}
