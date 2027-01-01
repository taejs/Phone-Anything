import { h } from '../../dom.js'
import { appIcon, p } from '../../icons.js'

const draw = () => [
  h('linearGradient', { id: 'ig-a', gradientUnits: 'userSpaceOnUse', x1: 8, y1: 62, x2: 50, y2: 0 }, h('stop', { offset: 0, 'stop-color': '#ffcf48' }), h('stop', { offset: 0.28, 'stop-color': '#ff7437' }), h('stop', { offset: 0.55, 'stop-color': '#f61b64' }), h('stop', { offset: 0.8, 'stop-color': '#d127b5' }), h('stop', { offset: 1, 'stop-color': '#6045fa' })),
  h('rect', { width: 60, height: 60, fill: 'url(#ig-a)' }),
  h('g', { fill: 'none', stroke: '#fff', 'stroke-width': 3.9 },
    h('rect', { x: 12, y: 12, width: 36, height: 36, rx: 11 }),
    h('circle', { cx: 29, cy: 31, r: 8.4 })),
  p('M36.5 18H42V23.5', { fill: 'none', stroke: '#fff', 'stroke-width': 3.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })]

export const icon = () => appIcon(draw(), 'insta')
