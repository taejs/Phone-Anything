import { h } from '../../dom.js'
import { appIcon, p, rays } from '../../icons.js'

const draw = () => [h('rect', { width: 60, height: 60, fill: '#fff' }), h('g', { fill: 'none', stroke: '#0d0d0d', 'stroke-width': 3, 'stroke-linejoin': 'round' }, rays(5, (turn) => p('M30 30c-6.500-3.500-8.500-9-5.500-13.700 2.400-3.800 8.600-3.800 11 0C38.500 21 36.500 26.500 30 30z', { transform: `rotate(${turn} 30 30)` }))), h('circle', { cx: 30, cy: 30, r: 3, fill: '#0d0d0d' })]

export const icon = () => appIcon(draw(), 'ai')
