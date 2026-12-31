import { appIcon, p, fade, ground } from '../../icons.js'

const draw = () => {
  const [def, fill] = fade('#ffffff', '#a9e8b0', 12, 48)
  return [ground('#58f46f', '#22bd3b'), def, p('M30 11C42.200 11 52 18.900 52 29.200S42.200 47.300 30 47.300c-4.400 0-8.500-1-12-2.700-1.500 1.500-3.800 2.700-6.700 2.700-.6 0-.8-.6-.4-1 1.700-1.700 2.400-4 1.900-6.300C9.800 37 8 33.300 8 29.200 8 18.900 17.800 11 30 11z', { fill, stroke: '#fff', 'stroke-opacity': 0.75, 'stroke-width': 0.6 })]
}

export const icon = () => appIcon(draw(), 'messages')
