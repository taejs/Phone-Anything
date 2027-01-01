import { appIcon, p, fade, ground } from '../../icons.js'

const draw = () => {
  const [def, fill] = fade('#ffffff', '#ccf2d4', 12, 48)
  const shape = 'M30 11.2C43 11.2 51.6 19 51.6 29S43 46.6 30 46.6Q23 46.6 18 44Q15.2 46.4 11 46.6Q9.8 46.6 10.8 45.6Q14.4 42.4 11.5 39Q8.4 35 8.4 29C8.4 19 17 11.2 30 11.2Z'
  return [ground('#5cf56d', '#12cd2f'), def,
    p(shape, { fill: '#048e17', opacity: 0.22, transform: 'translate(0 1.2)' }),
    p(shape, { fill, stroke: '#fff', 'stroke-opacity': 0.75, 'stroke-width': 0.6 })]
}

export const icon = () => appIcon(draw(), 'messages')
