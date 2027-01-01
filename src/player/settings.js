import { h } from './dom.js'
import { appIcon, p, rays, fade, ground } from './icons.js'

const draw = () => {
  const [def, metal] = fade('#fff', '#e5e5e7', 6, 54)
  const [def2, inner] = fade('#ececef', '#c8c8cd', 14, 46)
  const teeth = (n, y, width, height) => rays(n, (turn) => h('rect', {
    x: 30 - width / 2, y, width, height, rx: width / 2, transform: `rotate(${turn} 30 30)`,
  }))
  return [ground('#a5a5aa', '#7c7c81'), def, def2,
    h('g', { fill: inner }, teeth(24, 14.5, 1.4, 4.5)),
    h('circle', { cx: 30, cy: 30, r: 11.7, stroke: inner, 'stroke-width': 2 }),
    h('g', { fill: metal }, teeth(36, 6.1, 1.8, 5.2)),
    h('circle', { cx: 30, cy: 30, r: 19.2, stroke: metal, 'stroke-width': 3.3 }),
    h('g', { stroke: metal, 'stroke-width': 3.6 }, rays(3, (turn) => p('M31.5 30H48.5', { transform: `rotate(${turn + 7} 30 30)` }))),
    h('circle', { cx: 30, cy: 30, r: 3.1, fill: '#88888e', stroke: metal, 'stroke-width': 2.2 })]
}

export const icon = () => appIcon(draw(), 'settings')
