import { h } from '../../dom.js'
import { appIcon, p, fade } from '../../icons.js'

const draw = () => {
  const [def, road] = fade('#ffffff', '#ebebec')
  return [def, h('rect', { width: 60, height: 60, fill: road }),
    p('M0 6.500V0h13.500v11.500c0 1.300-1 1.900-2 1.300z', { fill: '#3fd858' }), p('M31.500 0H60v45.200L31.500 27z', { fill: '#3fd858' }),
    h('g', { fill: 'none', stroke: '#fff' }, p('M60 20.500C49 20.500 39.500 12 39.500 0', { 'stroke-width': 6, 'stroke-opacity': 0.45 }), p('M60 20.500C49 20.500 39.500 12 39.500 0', { 'stroke-width': 2, 'stroke-opacity': 0.5 })),
    p('M16.200 0h12.600v30H16.200z', { fill: '#0f86ff' }), p('M0 23.500L13.500 32v28H0z', { fill: '#ff86cd' }), p('M31.500 60V45l21 15z', { fill: '#ffcd1c' }),
    h('circle', { cx: 22.500, cy: 36.700, r: 17.100, fill: '#fff' }), h('circle', { cx: 22.500, cy: 36.700, r: 13.600, fill: '#1689ff' }),
    p('M21.300 27.400c.4-1.100 2-1.100 2.400 0l6 15.200c.4 1.200-.8 2-1.700 1.300L22.500 39l-5.500 4.900c-.9.700-2.100-.1-1.700-1.300z', { fill: '#eef6ff' })]
}

export const icon = () => appIcon(draw(), 'map')
