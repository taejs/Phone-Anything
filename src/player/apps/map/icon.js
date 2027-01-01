import { h } from '../../dom.js'
import { appIcon, p, fade, ground } from '../../icons.js'

const draw = () => {
  const [def, blue] = fade('#009dff', '#006cf8', 23, 51)
  return [ground('#fff', '#e7e7e8'), def,
    p('M0 0H13V13L0 5Z M31.5 0H60V45L31.5 27Z', { fill: '#35d454' }),
    p('M60 21A21 21 0 0 1 39 0 M60 14A14 14 0 0 1 46 0', { stroke: '#ffffff66', 'stroke-width': 2 }),
    p('M60 18A18 18 0 0 1 42 0', { stroke: '#fff', 'stroke-width': 3 }),
    p('M16.2 0H28.8V31H16.2Z', { fill: '#0084ff' }),
    p('M0 23L13.5 32V60H0Z', { fill: '#f378be' }),
    p('M31.5 60V46L54 60Z', { fill: '#ffce00' }),
    h('circle', { cx: 22.5, cy: 36.5, r: 17.1, fill: '#ffffff77', stroke: '#ffffffb3', 'stroke-width': 0.8 }),
    h('circle', { cx: 22.5, cy: 37.5, r: 13.6, fill: '#0456ac55' }),
    h('circle', { cx: 22.5, cy: 36.5, r: 13.6, fill: blue, stroke: '#7ad0ff', 'stroke-width': 0.6 }),
    p('M21.3 27.6Q22.5 25 23.7 27.6L29.7 43Q30.1 45.4 28 44L22.5 38.7 17 44Q14.9 45.4 15.3 43Z', { fill: '#fff' })]
}

export const icon = () => appIcon(draw(), 'map')
