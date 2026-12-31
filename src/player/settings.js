import { h } from './dom.js'
import { appIcon, p, rays, fade, ground } from './icons.js'

const draw = () => {
  const [def, metal] = fade('#ffffff', '#bfbfc3', 6, 54)
  const [def2, inner] = fade('#c9c9ce', '#9c9ca1', 14, 46)
  return [ground('#a9a8ae', '#5f5e64'), def, def2,
    h('g', { fill: inner }, rays(24, (turn) => h('rect', { x: 29, y: 14.300, width: 2, height: 4, rx: 0.9, transform: `rotate(${turn} 30 30)` }))),
    h('circle', { cx: 30, cy: 30, r: 12.400, fill: 'none', stroke: inner, 'stroke-width': 3.200 }),
    h('g', { fill: metal }, rays(38, (turn) => h('rect', { x: 29.050, y: 5.900, width: 1.900, height: 5, rx: 0.9, transform: `rotate(${turn} 30 30)` }))),
    h('circle', { cx: 30, cy: 30, r: 19.500, fill: 'none', stroke: metal, 'stroke-width': 3.400 }),
    h('g', { stroke: metal, 'stroke-width': 3.300 }, rays(3, (turn) => p('M31.500 30H48.500', { transform: `rotate(${turn} 30 30)` }))),
    h('circle', { cx: 30, cy: 30, r: 2.700, fill: '#7c7b81', stroke: metal, 'stroke-width': 1.700 })]
}

export const icon = () => appIcon(draw())
