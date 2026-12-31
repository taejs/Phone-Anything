import { clock, isOpen, isShown } from '../../../engine.js'
import { h } from '../../dom.js'
import { icon } from '../../icons.js'
import { avatar, glassButton, tools } from '../../ui.js'
import { locked, prose, visible, how } from '../../bits.js'
import { shortDay, time } from '../../words.js'

const siteBar = (app, text, back) => tools(glassButton('back', app.words.back, { class: 'glass round-button big', 'data-do': 'back', disabled: !back }), h('span', { class: 'glass site' }, icon(text ? 'lock' : 'search'), h('span', { class: 'grow' }, text ?? app.words.searchOrType), icon(text ? 'repost' : 'mic')), h('span', { class: 'glass round-button big', 'aria-hidden': 'true' }, icon('more')))

export function screen(app, path, own) {
  const { words, story, s } = app
  const item = app.game.items.get(path)
  if (path !== 'browser' && item && isShown(app.game, s, item.id)) {
    if (!isOpen(app.game, s, item.id)) return locked(app, item.id, item.name)
    return h('div', { class: 'web page', key: item.id },
      !item.site && h('div', { class: 'query' }, icon('search'), h('span', { class: 'grow' }, item.name), icon('close')),
      h('article', { class: item.site ? '' : 'results' }, item.site && h('h1', null, item.name), item.body?.length ? prose(app, item) : h('p', { class: 'soft' }, words.noPage)),
      siteBar(app, item.site ?? item.name, true))
  }
  const rows = visible(app, own.items).sort((a, b) => b.at - a.at)
  const days = [...new Set(rows.map((one) => shortDay(story.lang, one.at)))]
  const today = shortDay(story.lang, clock(s))
  const sites = [...new Map(rows.filter((one) => one.site).map((one) => [one.site, one])).values()].slice(0, 4)
  return h('div', { class: 'web' },
    sites.length > 0 && [h('h1', { class: 'web-title' }, words.favorites), h('ul', { class: 'favs' }, sites.map((one) => h('li', { key: one.id }, h('button', how(app, one), avatar(one.site.replace(/^www\./, '')), h('span', null, one.site.replace(/^www\.|\.[a-z.]+(\/.*)?$/g, ''))))))],
    h('h2', { class: 'web-title' }, words.history),
    days.map((day) => h('section', { key: day }, h('h3', null, day === today ? words.today : day), h('ul', { class: 'papers' }, rows.filter((one) => shortDay(story.lang, one.at) === day).map((one) => h('li', { key: one.id }, h('button', { class: 'visit', ...how(app, one) }, icon(isOpen(app.game, s, one.id) ? (one.site ? 'browser' : 'search') : 'lock'), h('span', { class: 'grow' }, h('b', null, one.name), h('small', null, one.site ?? words.searched)), !one.allDay && h('small', null, time(one.at)))))))),
    siteBar(app, null, false))
}
