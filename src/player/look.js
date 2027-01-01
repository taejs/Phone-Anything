// 잠금화면 꾸미기: 배경, 시계 서체와 색. 이야기와는 따로 이 브라우저에만 남는다.

import { h } from './dom.js'
import { icon } from './icons.js'
import { img } from './ui.js'

/** @typedef {{paper: string, font: number, color: number, solid: boolean, size: number, photo?: string}} Look paper는 ''(원래 배경), 'photo', '1'부터 '6' */
/** @type {Look} */
export const PLAIN = { paper: '', font: 0, color: 0, solid: false, size: 100 }

export const PAPERS = ['1', '2', '3', '4', '5', '6']
export const paperFile = (paper) => `papers/${paper}.webp`
export const FONTS = 6
export const COLORS = ['#ffffff', '#9be7ff', '#b7cdff', '#dccbff', '#f29bff', '#ffb3c4', '#ffb9a6', '#ffd49b', '#ffeaa3', '#e6f7a1', '#b9f3c0']

/** 폰의 뒤 그림. 잠금화면만 플레이어가 바꾼 것을 쓴다. */
export function wallpaper({ look }, screen, picture) {
  const own = screen === 'lock' ? look.paper : ''
  return h('div', { class: 'wallpaper', key: `wall-${screen}-${own}` }, paperOf(look, own, picture))
}
function paperOf(look, paper, picture) {
  if (paper === 'photo' && look.photo) return h('img', { src: look.photo, alt: '', draggable: 'false' })
  if (!PAPERS.includes(paper) && picture) return img(picture, '')
  // 사진을 읽는 동안에도 시계 뒤는 어둡게, 아래는 유리 물결 색으로 채운다.
  const style = 'background:linear-gradient(155deg,#081338 30%,#124dcc 48%,#24bfd0 65%,#5e43bd 88%)'
  return img(paperFile(PAPERS.includes(paper) ? paper : '1'), '', { style })
}

const timeProps = (look) => ({ class: `lock-time face-${look.font} ${look.solid ? 'solid' : ''}`, style: `--ink:${COLORS[look.color]};--grow:${look.size / 100}` })
export const lockTime = ({ look }, text) => h('h1', timeProps(look), text)

export function editor(app) {
  const { ui, words, look, story, clockText, dayText } = app
  if (ui.look === 'gallery') {
    const papers = [...(story.lock?.picture ? [''] : []), ...PAPERS, ...(look.photo ? ['photo'] : [])]
    return h('section', { class: 'look gallery-look', key: 'look', role: 'dialog', 'aria-label': words.wallpaper },
      h('p', { class: 'look-title' }, words.wallpaper),
      h('ul', { class: 'look-cards', tabindex: '0' }, papers.map((paper) => h('li', { key: `p${paper}` },
        h('button', { class: `look-card ${paper === (look.paper || papers[0]) ? 'on' : ''}`, 'data-do': 'paper', 'data-paper': paper, 'aria-pressed': String(paper === (look.paper || papers[0])), 'aria-label': paper === '' ? words.ownPaper : paper === 'photo' ? words.myPhoto : words.paper(paper) },
          paperOf(look, paper, story.lock?.picture),
          h('span', { class: 'look-card-day' }, dayText), h('span', { ...timeProps(look), 'aria-hidden': 'true' }, clockText))))),
      h('div', { class: 'look-dots', 'aria-hidden': 'true' }, papers.map((paper) => h('i', { key: `d${paper}`, class: paper === (look.paper || papers[0]) ? 'on' : '' }))),
      h('div', { class: 'look-foot' },
        h('button', { class: 'glass-dark', 'data-do': 'look-close' }, words.doneEdit),
        h('button', { class: 'glass-dark look-wide', 'data-do': 'look-edit' }, words.customize),
        h('label', { class: 'glass-dark look-add' }, icon('plus'), h('span', { class: 'sr-only' }, words.myPhoto), h('input', { type: 'file', accept: 'image/*', class: 'sr-only', 'data-photo': true }))),
      ui.lookError && h('p', { class: 'look-error', role: 'alert' }, words.photoTooBig))
  }
  return h('section', { class: 'look edit-look', key: 'look', role: 'dialog', 'aria-label': words.customize },
    h('div', { class: 'wallpaper' }, paperOf(look, look.paper, story.lock?.picture)),
    h('header', null, h('button', { class: 'glass-dark', 'data-do': 'look-cancel' }, words.cancel), h('button', { class: 'glass-dark', 'data-do': 'look-close' }, words.doneEdit)),
    h('p', { class: 'lock-day framed' }, dayText),
    h('div', { class: 'framed clock-frame' }, lockTime(app, clockText)),
    h('div', { class: 'look-panel' },
      h('h2', null, words.fontColor),
      h('div', { class: 'look-fonts' }, Array.from({ length: FONTS }, (_, n) => h('button', { key: String(n), class: `face-${n}`, 'data-do': 'look-set', 'data-key': 'font', 'data-value': n, 'aria-pressed': String(look.font === n), 'aria-label': words.clockFont(n + 1) }, '12'))),
      h('input', { type: 'range', min: 60, max: 130, value: look.size, 'data-look': 'size', 'aria-label': words.clockSize }),
      h('div', { class: 'look-colors' }, COLORS.map((color, n) => h('button', { key: color, style: `--ink:${color}`, 'data-do': 'look-set', 'data-key': 'color', 'data-value': n, 'aria-pressed': String(look.color === n), 'aria-label': words.clockColor(n + 1) }))),
      h('div', { class: 'look-kinds' }, [[false, words.glass], [true, words.solid]].map(([solid, name]) => h('button', { key: name, 'data-do': 'look-set', 'data-key': 'solid', 'data-value': solid ? 1 : 0, 'aria-pressed': String(look.solid === solid) }, name)))))
}
