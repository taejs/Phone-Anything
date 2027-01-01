import { h } from '../../dom.js'
import { appIcon, fade, ground } from '../../icons.js'

const PETALS = [
  ['#ffaf00', '#ff7900'], ['#ffda00', '#ffaf00'], ['#a3df00', '#66c900'], ['#00db93', '#00bc73'],
  ['#00bcee', '#008eef'], ['#bb96f4', '#8263d4'], ['#ff77b6', '#ff479a'], ['#ff7777', '#ff3e54'],
]

const draw = () => [ground('#fff', '#e8e8e9'),
  h('g', { style: 'isolation:isolate' }, PETALS.map(([top, bottom], i) => {
    const [def, fill] = fade(top, bottom, 6, 26)
    return [def, h('rect', { x: 23.3, y: 6, width: 13.4, height: 20.6, rx: 6.7, fill,
      'fill-opacity': 0.94, style: 'mix-blend-mode:multiply', transform: `rotate(${i * 45} 30 30)` })]
  }))]

export const icon = () => appIcon(draw(), 'photos')
