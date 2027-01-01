import { h } from '../../dom.js'
import { appIcon, p, rays, fade, ground } from '../../icons.js'

const draw = () => {
  const [def, sea] = fade('#00ccfa', '#0876f5', 6, 54)
  return [ground('#fff', '#e6e6e7'), def,
    h('circle', { cx: 30, cy: 31, r: 24.3, fill: '#c4c7ce' }),
    h('circle', { cx: 30, cy: 30, r: 24, fill: sea, stroke: '#a4e8ff', 'stroke-width': 0.6 }),
    h('g', { stroke: '#fff', 'stroke-opacity': 0.72, 'stroke-width': 0.7 },
      rays(36, (turn) => p(`M30 8V${turn % 30 ? 10.5 : 12}`, { transform: `rotate(${turn} 30 30)` }))),
    p('M46 14L32.6 32.6 27.4 27.4Z', { fill: '#ff2526' }),
    p('M14 46L27.4 27.4 32.6 32.6Z', { fill: '#fff' }),
    h('circle', { cx: 30, cy: 30, r: 3, fill: '#ff2226' }),
    h('circle', { cx: 30, cy: 30, r: 1.7, fill: '#ffd0cd' })]
}

export const icon = () => appIcon(draw(), 'browser')
