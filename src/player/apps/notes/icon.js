import { h } from '../../dom.js'
import { appIcon, p, ground } from '../../icons.js'

const draw = () => [ground('#ffffff', '#e9e9ea'), p('M0 0h60v15H0z', { fill: '#ffd532' }), h('g', { fill: '#b6ae98' }, Array.from({ length: 15 }, (_, i) => h('circle', { cx: 3.700 + i * 3.757, cy: 17, r: 0.75 }))), p('M8 30h44 M8 45h44', { stroke: '#bdbdbf', 'stroke-width': 1.200, 'stroke-linecap': 'round' })]

export const icon = () => appIcon(draw(), 'notes')
