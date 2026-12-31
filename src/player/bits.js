import { branchOf, canPress, isOpen, isShown } from '../engine.js'
import { h } from './dom.js'
import { icon } from './icons.js'
import { img, nav } from './ui.js'

export const appOf = (path) => path?.split('/')[0]
export const visible = (app, items) => items.filter((item) => isShown(app.game, app.s, item.id))
export const how = (app, item) => ({ 'data-do': isOpen(app.game, app.s, item.id) ? 'open' : 'pad', 'data-id': item.id })

export const optionButtons = (choice) => h('div', { class: 'options' }, choice.options.map((o) =>
  h('button', { key: `${choice.event}${o.i}`, class: o.kind, 'data-do': 'choose', 'data-event': choice.event, 'data-i': o.i }, o.text)))
export const dots = () => h('span', { class: 'dots', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'))

/** 앱 안의 글(메모, 일정, 장소, 사진, 통화 기록) */
export function prose(app, item) {
  const { s, game } = app
  const all = game.buttons.get(item.id) ?? []
  const draw = (body) => body.map((step) => {
    switch (step.k) {
      case 'if': return draw(branchOf(s, step))
      case 'check': return h('p', { class: `check ${step.done ? 'done' : ''}` }, h('span', { class: 'box', role: 'img', 'aria-label': step.done ? app.words.done : app.words.todo }, step.done && icon('check')), h('span', null, step.text))
      case 'image': return h('figure', null, img(step.img, step.alt), step.text && h('figcaption', null, step.text))
      case 'button': {
        const i = all.indexOf(step)
        return h('button', { class: 'act', 'data-do': 'press', 'data-id': item.id, 'data-i': i, disabled: !canPress(game, s, item.id, i) }, step.text)
      }
      default: return h('p', null, step.text || '\u00a0')
    }
  })
  return draw(item.body ?? [])
}

/** 잠긴 앱은 이름만 보인다. */
export function locked(app, id, name) {
  return h('div', { class: 'gated' }, id.includes('/') && nav(app.words, app.words.apps[appOf(id)]), h('div', { class: 'gate' }, icon('lock'), h('h1', null, name), h('button', { class: 'main', 'data-do': 'pad', 'data-id': id }, app.words.unlock)))
}
