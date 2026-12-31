import { h } from '../../dom.js'
import { appIcon, p } from '../../icons.js'

const draw = () => [
  h('linearGradient', { id: 'ig-a', gradientUnits: 'userSpaceOnUse', x1: 8, y1: 62, x2: 50, y2: 0 }, h('stop', { offset: 0, 'stop-color': '#ffd45a' }), h('stop', { offset: 0.28, 'stop-color': '#ff7a2f' }), h('stop', { offset: 0.55, 'stop-color': '#f0305f' }), h('stop', { offset: 0.8, 'stop-color': '#b92fc4' }), h('stop', { offset: 1, 'stop-color': '#6a45f0' })),
  h('rect', { width: 60, height: 60, fill: 'url(#ig-a)' }),
  h('g', { fill: 'none', stroke: '#fff', 'stroke-width': 3.600 }, h('rect', { x: 13, y: 13, width: 34, height: 34, rx: 10.500 }), h('circle', { cx: 28.500, cy: 31.500, r: 7.800 })), p('M37.500 16.500h6v6', { fill: 'none', stroke: '#fff', 'stroke-width': 3.200, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })]

export const icon = () => appIcon(draw(), 'insta')
