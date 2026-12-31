import { h } from '../../dom.js'
import { appIcon, p } from '../../icons.js'

const draw = () => [h('rect', { width: 60, height: 60, fill: '#000' }), p('M12.500 13.500h9.600L34 30.200V46.500h-8.600V32z M17.600 16.200l10.400 14.900v13h3.500V31L20.900 16.200z', { fill: '#fff', 'fill-rule': 'evenodd' }), p('M42.300 13.500h4.700L35.200 28.800 32.900 25.500z', { fill: '#fff' })]

export const icon = () => appIcon(draw(), 'tweets')
