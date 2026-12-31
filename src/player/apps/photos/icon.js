import { h } from '../../dom.js'
import { appIcon, ground } from '../../icons.js'

const PETALS = ['#ff8a00', '#ffc700', '#7ac40a', '#1fa866', '#3f8df0', '#a077dd', '#f45ac0', '#ff5c62']

const draw = () => [ground('#ffffff', '#ececed'), h('g', { style: 'isolation:isolate' }, PETALS.map((fill, i) => h('rect', { x: 23.200, y: 6, width: 13.600, height: 20.800, rx: 6.800, fill, 'fill-opacity': 0.9, style: 'mix-blend-mode:multiply', transform: `rotate(${i * 45} 30 30)` })))]

export const icon = () => appIcon(draw(), 'photos')
