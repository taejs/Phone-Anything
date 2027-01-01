import { appIcon, p, fade, ground } from '../../icons.js'

const draw = () => {
  const [def, fill] = fade('#ffffff', '#d5f6db', 11, 49)
  const shape = 'M14 11Q17 9 19 12L24 20Q25 22 23.5 24L21 27Q25 34 33 39L36 36.5Q38 35 40 36L48 41Q51 43 49 46Q46 51 40 49.5C27 46 13 32 10.5 20Q9 14 14 11Z'
  return [ground('#5cf56d', '#12cd2f'), def,
    p(shape, { fill: '#048e17', opacity: 0.22, transform: 'translate(0 1.2)' }),
    p(shape, { fill, stroke: '#fff', 'stroke-opacity': 0.7, 'stroke-width': 0.6 })]
}

export const icon = () => appIcon(draw(), 'phone')
