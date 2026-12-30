// 잠금화면 꾸미기: 배경, 시계 서체와 색. 이야기와는 따로 이 브라우저에만 남는다.

import { h } from './dom.js'
import { icon } from './icons.js'
import { img } from './bits.js'

/** @typedef {{paper: string, font: number, color: number, solid: boolean, size: number, photo?: string}} Look paper는 ''(원래 배경), 'photo', '1'부터 '5' */
/** @type {Look} */
export const PLAIN = { paper: '', font: 0, color: 0, solid: false, size: 100 }

const PAPERS = [0, 62, 118, 205, 296]
export const FONTS = 6
export const COLORS = ['#ffffff', '#9be7ff', '#b7cdff', '#dccbff', '#f29bff', '#ffb3c4', '#ffb9a6', '#ffd49b', '#ffeaa3', '#e6f7a1', '#b9f3c0']

/** 직접 그린 배경. 큰 유리판 두 장이 겹친 모양이고, 색만 돌려서 다섯 장을 만든다. */
function drawn(n) {
  const stop = (offset, color) => h('stop', { offset, 'stop-color': color })
  const band = (id, x1, y1, x2, y2, ...stops) => h('linearGradient', { id, x1, y1, x2, y2 }, stops)
  return h('svg', { viewBox: '0 0 402 874', preserveAspectRatio: 'xMidYMid slice', style: `filter:hue-rotate(${PAPERS[n - 1]}deg)`, 'aria-hidden': 'true' },
    band('lp-a', 0, 0, 1, 1, stop(0, '#9cc9cf'), stop(0.42, '#d3dcdc'), stop(0.7, '#cfe3f3'), stop(1, '#49b6f7')),
    band('lp-b', 0.1, 0, 0.75, 1, stop(0, '#0f2f86'), stop(0.4, '#3d68d6'), stop(0.75, '#8fb0f2'), stop(1, '#4a78de')),
    band('lp-c', 0, 0, 1, 1, stop(0, '#63cbb6'), stop(0.45, '#a6e8dc'), stop(0.8, '#6cd2c2'), stop(1, '#2fae9f')),
    band('lp-d', 0, 0, 0, 1, stop(0, '#2ac0cb'), stop(0.5, '#0b7d9d'), stop(1, '#1c2c9a')),
    h('rect', { width: 402, height: 874, fill: 'url(#lp-a)' }),
    h('path', { d: 'M300 0H402V470C400 330 372 120 300 0z', fill: '#0d1f7a' }),
    h('path', { d: 'M178 0C105 130 120 330 358 462 400 300 385 110 322 0z', fill: 'url(#lp-b)', stroke: '#a9c4ff', 'stroke-width': 1.2 }),
    h('path', { d: 'M0 278C180 330 280 440 318 562 345 640 350 760 330 874H0z', fill: 'url(#lp-d)' }),
    h('path', { d: 'M0 278C180 330 280 440 318 562 240 700 130 800 0 835z', fill: 'url(#lp-c)', stroke: '#d4f7f0', 'stroke-width': 1.2 }))
}

/** 폰의 뒤 그림. 잠금화면만 플레이어가 바꾼 것을 쓴다. */
export function wallpaper({ look }, screen, picture) {
  const own = screen === 'lock' ? look.paper : ''
  return h('div', { class: 'wallpaper', key: `wall-${screen}-${own}` }, paperOf(look, own, picture))
}
const paperOf = (look, paper, picture) => (paper === 'photo' && look.photo ? h('img', { src: look.photo, alt: '', draggable: 'false' }) : /^[1-5]$/.test(paper) ? drawn(Number(paper)) : picture ? img(picture, '') : drawn(1))

const timeProps = (look) => ({ class: `lock-time face-${look.font} ${look.solid ? 'solid' : ''}`, style: `--ink:${COLORS[look.color]};--grow:${look.size / 100}` })
export const lockTime = ({ look }, text) => h('h1', timeProps(look), text)



export function editor(app) {
  const { ui, words, look, story, clockText, dayText } = app
  if (ui.look === 'gallery') {
    const papers = ['', '1', '2', '3', '4', '5', ...(look.photo ? ['photo'] : [])]
    return h('section', { class: 'look gallery-look', key: 'look', role: 'dialog', 'aria-label': words.wallpaper },
      h('p', { class: 'look-title' }, words.wallpaper),
      h('ul', { class: 'look-cards', tabindex: '0' }, papers.map((paper) => h('li', { key: `p${paper}` },
        h('button', { class: `look-card ${paper === look.paper ? 'on' : ''}`, 'data-do': 'paper', 'data-paper': paper, 'aria-pressed': String(paper === look.paper), 'aria-label': paper === '' ? words.ownPaper : paper === 'photo' ? words.myPhoto : words.paper(paper) },
          paperOf(look, paper, story.lock?.picture),
          h('span', { class: 'look-card-day' }, dayText), h('span', { ...timeProps(look), 'aria-hidden': 'true' }, clockText))))),
      h('div', { class: 'look-dots', 'aria-hidden': 'true' }, papers.map((paper) => h('i', { key: `d${paper}`, class: paper === look.paper ? 'on' : '' }))),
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
