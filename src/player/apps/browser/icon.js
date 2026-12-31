import { h } from '../../dom.js'
import { appIcon, p, rays, fade, ground } from '../../icons.js'

const draw = () => {
  const [def, sea] = fade('#1fb6ff', '#1467ee', 6, 54)
  return [ground('#ffffff', '#ececed'), def, h('circle', { cx: 30, cy: 30, r: 24, fill: sea }),
    h('g', { stroke: '#fff', 'stroke-opacity': 0.85, 'stroke-width': 0.8 }, rays(36, (turn) => p(`M30 8V${turn % 30 ? 10.500 : 12.500}`, { transform: `rotate(${turn} 30 30)` }))),
    p('M46.500 13.500L33 33 27 27z', { fill: '#ff4038' }), p('M13.500 46.500L27 27l6 6z', { fill: '#f6f8fb' })]
}

export const icon = () => appIcon(draw(), 'browser')
