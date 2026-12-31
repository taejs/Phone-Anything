import { h } from './dom.js'
import { icon } from './icons.js'

const src = (file) => file.split('/').map(encodeURIComponent).join('/')
export const img = (file, alt, props = {}) => h('img', { src: src(file), alt, draggable: 'false', ...props })
export const lines = (text) => text.split('\n').flatMap((line, i) => (i ? [h('br'), line] : [line]))

/** 유리 단추 하나. 글자 없이 그림만 있다. */
export const bare = (name, label, props) => h('button', { class: 'bare', 'aria-label': label, ...props }, icon(name))
export const glassButton = (name, label, props) => bare(name, label, { class: 'glass round-button', ...props })
export const glassBack = (words, backTo, text = '') => h('button', { class: `glass nav-back ${text ? 'worded' : ''}`, 'data-do': 'back', 'aria-label': `${words.back}, ${backTo}` }, icon('back'), text && h('span', null, text))
/** 보기만 하는 유리 단추 묶음. 누를 수 없으니 낭독기에는 알리지 않는다. */
export const deco = (names, kind = '') => h('span', { class: `glass deco ${kind}`, 'aria-hidden': 'true' }, names.map((name) => icon(name)))
/** 화면 아래에 떠 있는 줄 */
export const tools = (...kids) => h('div', { class: 'tools' }, kids)
export const searchBar = (text) => h('span', { class: 'glass search-bar', 'aria-hidden': 'true' }, icon('search'), h('span', { class: 'grow' }, text), icon('mic'))

/** 화면 맨 위의 줄. 단추는 유리처럼 떠 있고 글이 그 밑으로 지나간다. */
export const nav = (words, backTo, middle, right) => h('header', { class: 'nav' }, glassBack(words, backTo), h('div', { class: 'nav-title' }, middle), h('div', { class: 'nav-right' }, right))

export const title = (text, ...more) => h('header', { class: 'app-head' }, h('h1', null, text), ...more)
/** 아래에 떠 있는 탭. 할 일이 없는 탭은 모양만 있다. @param {[string, string, object?, boolean?][]} tabs */
export const tabBar = (tabs, extra) => tools(h('nav', { class: 'glass tab-bar' }, tabs.map(([name, label, how, on]) => h(how ? 'button' : 'span', { key: name, class: `tab ${on ? 'on' : ''}`, 'aria-current': on ? 'page' : undefined, 'aria-hidden': how ? undefined : 'true', ...how }, icon(name, { class: 'full' }), h('span', null, label)))), h('span', { class: 'grow' }), extra && deco([extra], 'huge'))

const HUES = ['#f2a65a', '#7fb7be', '#d3727a', '#8e9aaf', '#9bc53d', '#b388eb', '#5fa8d3', '#e07a5f']
/** 프로필 사진. 없으면 첫 글자에 이름마다 정해진 색을 칠한다. */
export function avatar(name, picture, props = {}) {
  const hue = HUES[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % HUES.length]
  return h('span', { ...props, class: `avatar ${props.class ?? ''}`, 'aria-hidden': 'true', style: picture ? undefined : `background:${hue}` }, picture ? img(picture, '') : [...name.replace(/^@/, '')][0])
}
