import { h } from '../../dom.js'
import { appIcon, p, fade, ground } from '../../icons.js'

const draw = () => {
  const [def, yellow] = fade('#ffdc43', '#ffbb00', 0, 16)
  return [ground('#fff', '#e7e7e9'), def,
    p('M0 0H60V15H0Z', { fill: yellow }),
    p('M0 15H60', { stroke: '#efaa08', 'stroke-width': 0.6 }),
    h('g', { fill: '#aaa8a1' }, Array.from({ length: 15 }, (_, i) => h('circle', { cx: 2 + i * 4, cy: 17, r: 0.8 }))),
    p('M7 29H53 M7 43H53', { stroke: '#b6b6b8', 'stroke-width': 1.3, 'stroke-linecap': 'round' })]
}

export const icon = () => appIcon(draw(), 'notes')
