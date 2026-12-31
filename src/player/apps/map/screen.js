import { h } from '../../dom.js'
import { icon } from '../../icons.js'
import { img } from '../../ui.js'
import { prose, visible } from '../../bits.js'

export function screen(app, path, own) {
  const { words } = app
  const pins = visible(app, own.items)
  const picked = pins.find((p) => p.id === path)
  return h('div', { class: 'map-app' }, h('h1', { class: 'sr-only' }, words.apps.map),
    h('div', { class: 'map' },
      own.picture ? img(own.picture, '') : streets(app.story.title),
      pins.map((p) => h('button', { key: p.id, class: `pin ${p === picked ? 'picked' : ''} ${p.x > 62 ? 'left' : ''}`, style: `left:${p.x}%;top:${p.y}%`, 'data-do': 'open', 'data-id': p.id }, icon('place'), h('span', null, p.name)))),
    h('div', { class: 'place' }, h('i', { class: 'grabber' }),
      !picked && h('div', { class: 'map-search', 'aria-hidden': 'true' }, icon('search'), h('span', { class: 'grow' }, words.apps.map), icon('mic')),
      picked
        ? [h('div', { class: 'place-head' }, h('h2', null, picked.name), h('button', { class: 'round-close', 'data-do': 'back', 'aria-label': words.close }, icon('close'))), prose(app, picked)]
        : [h('h2', null, words.places), h('ul', { class: 'places' }, pins.map((p) => h('li', { key: p.id }, h('button', { 'data-do': 'open', 'data-id': p.id }, h('span', { class: 'place-dot' }, icon('place')), p.name))))]))
}

/** 직접 그린 지도가 없을 때 쓰는 거리. 제목에서 만들어서 작품마다 다르고 늘 같다. */
function streets(seed) {
  let n = [...seed].reduce((sum, c) => (sum * 33 + c.charCodeAt(0)) % 99991, 11)
  const roll = (low, high) => {
    n = (n * 7919 + 104729) % 99991
    return low + (n % 1000) / 1000 * (high - low)
  }
  const across = [48, 120, 188, 262, 330, 402].map((y) => ({ y: y + roll(-14, 14), tilt: roll(-26, 26) }))
  const down = [44, 112, 176, 246, 316].map((x) => ({ x: x + roll(-12, 12), tilt: roll(-22, 22) }))
  const river = `M-10 ${roll(150, 250)}C90 ${roll(120, 280)} 210 ${roll(220, 380)} 370 ${roll(280, 400)}`
  return h('svg', { class: 'streets', viewBox: '0 0 360 440', 'aria-hidden': 'true' },
    h('path', { class: 'park', d: `M${down[2].x + 8} ${across[0].y + 12}l${roll(44, 58)} 4 -2 ${roll(44, 54)} -${roll(44, 56)} -3z` }),
    h('path', { class: 'river', d: river }),
    h('path', { class: 'road', d: [...across.map((r) => `M-5 ${r.y}L365 ${r.y + r.tilt}`), ...down.map((r) => `M${r.x} -5L${r.x + r.tilt} 445`)].join('') }),
    h('path', { class: 'lane', d: Array.from({ length: 16 }, () => {
      const x = roll(10, 340), y = roll(10, 420)
      return n % 2 ? `M${x} ${y}h${roll(18, 52)}` : `M${x} ${y}v${roll(18, 52)}`
    }).join('') }),
    h('path', { class: 'rail', d: `M${roll(-10, 60)} 445C${roll(80, 140)} 300 ${roll(180, 260)} 160 ${roll(300, 360)} -5` }))
}
