// 여러 화면이 함께 쓰는 조각

import { branchOf, canPress, isShown } from '../engine.js'
import { h } from './dom.js'
import { icon } from './icons.js'

const src = (file) => file.split('/').map(encodeURIComponent).join('/')
export const img = (file, alt, props = {}) => h('img', { src: src(file), alt, draggable: 'false', ...props })
export const appOf = (path) => path?.split('/')[0]
export const lines = (text) => text.split('\n').flatMap((line, i) => (i ? [h('br'), line] : [line]))
export const visible = (app, items) => items.filter((item) => isShown(app.game, app.s, item.id))

/** 유리 단추 하나. 글자 없이 그림만 있다. */
export const bare = (name, label, props) => h('button', { class: 'bare', 'aria-label': label, ...props }, icon(name))
export const glassBack = (app, backTo, text = '') => h('button', { class: `glass nav-back ${text ? 'worded' : ''}`, 'data-do': 'back', 'aria-label': `${app.words.back}, ${backTo}` }, icon('back'), text && h('span', null, text))
/** 보기만 하는 유리 단추 묶음. 누를 수 없으니 낭독기에는 알리지 않는다. */
export const deco = (names, kind = '') => h('span', { class: `glass deco ${kind}`, 'aria-hidden': 'true' }, names.map((name) => icon(name)))
/** 화면 아래에 떠 있는 줄 */
export const tools = (...kids) => h('div', { class: 'tools' }, kids)
export const searchBar = (app) => h('span', { class: 'glass search-bar', 'aria-hidden': 'true' }, icon('search'), h('span', { class: 'grow' }, app.words.search), icon('mic'))

/** 화면 맨 위의 줄. 단추는 유리처럼 떠 있고 글이 그 밑으로 지나간다. */
export const nav = (app, backTo, middle, right) => h('header', { class: 'nav' }, glassBack(app, backTo), h('div', { class: 'nav-title' }, middle), h('div', { class: 'nav-right' }, right))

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
  return h('div', { class: 'gated' }, id.includes('/') && nav(app, app.words.apps[appOf(id)]), h('div', { class: 'gate' }, icon('lock'), h('h1', null, name), h('button', { class: 'main', 'data-do': 'pad', 'data-id': id }, app.words.unlock)))
}
