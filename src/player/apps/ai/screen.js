import { isOpen } from '../../../engine.js'
import { h } from '../../dom.js'
import { icon } from '../../icons.js'
import { glassBack, lines } from '../../ui.js'
import { locked, visible, how } from '../../bits.js'

const askBar = (app) => h('div', { class: 'ask', 'aria-hidden': 'true' }, icon('plus'), h('span', { class: 'grow' }, app.words.askAi), icon('mic'), h('i', null, icon('wave')))

export function screen(app, path, own) {
  const { words } = app
  const item = app.game.items.get(path)
  if (path !== 'ai' && item) {
    if (!isOpen(app.game, app.s, item.id)) return locked(app, item.id, item.name)
    return h('div', { class: 'gpt', key: item.id },
      h('header', { class: 'nav' }, glassBack(app.words, words.apps.ai), h('h1', { class: 'glass gpt-name' }, item.name), h('span', { class: 'glass round-button', 'aria-hidden': 'true' }, icon('compose'))),
      h('div', { class: 'turns' }, item.turns.map((turn, i) => h('div', { key: String(i), class: `turn ${turn.from}` }, h('p', null, lines(turn.text)), turn.from === 'ai' && h('span', { class: 'turn-acts', 'aria-hidden': 'true' }, ['copy', 'heart', 'wave', 'share'].map((name) => icon(name)))))),
      askBar(app), h('p', { class: 'gpt-note' }, words.aiNote))
  }
  return h('div', { class: 'gpt' },
    h('header', { class: 'app-head' }, h('h1', null, words.apps.ai), h('span', { class: 'glass round-button', 'aria-hidden': 'true' }, icon('compose'))),
    h('ul', { class: 'gpt-list' }, visible(app, own.items).map((one) => h('li', { key: one.id }, h('button', how(app, one), !isOpen(app.game, app.s, one.id) && icon('lock'), h('span', { class: 'grow' }, one.name), one.date && h('small', null, one.date))))),
    askBar(app), h('p', { class: 'gpt-note' }, words.aiNote))
}
