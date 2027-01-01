import { h } from '../../dom.js'
import { appIcon, ground, p, rays } from '../../icons.js'

// 다섯 가닥이 돌아가며 옆 가닥을 덮는다.
const draw = () => [ground('#fff', '#f7f7f7'),
  h('g', { fill: 'none', stroke: '#101010', 'stroke-width': 3.35, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
    rays(5, (turn) => p('M21.5 36V17C21.5 5.5 39.5 5.5 39.5 17L23.8 26.5', { transform: `rotate(${turn} 30 30)` })))]

export const icon = () => appIcon(draw(), 'ai')
