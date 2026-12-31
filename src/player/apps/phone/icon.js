import { appIcon, p, fade, ground } from '../../icons.js'

const draw = () => {
  const [def, fill] = fade('#ffffff', '#b2ebb9', 11, 49)
  return [ground('#58f46f', '#22bd3b'), def, p('M14.600 11.700c1.700-1 3.400-.8 4.400.8l4.100 6.700c.8 1.300.7 2.500 0 3.900l-1.700 3.200c-.5 1-.4 1.900.2 2.800 2.600 3.800 6 7.200 9.800 9.700 1.100.7 2 .7 3.200.1l3-1.700c1.300-.7 2.500-.7 3.700.1l6.600 4.200c1.500 1 1.900 2.600.9 4.300-1.500 2.400-4 3.600-6.700 3.400C29.300 48.300 12 32 11 17.700c-.200-2.600 1.200-4.700 3.600-6z', { fill, stroke: '#fff', 'stroke-opacity': 0.7, 'stroke-width': 0.6 })]
}

export const icon = () => appIcon(draw(), 'phone')
