import { h } from '../../dom.js'
import { appIcon, fade, ground, p } from '../../icons.js'

const draw = ({ day = 1, week = '' }) => {
  const [def, red] = fade('#ff5a51', '#ff302f', 0, 15)
  return [ground('#fff', '#e8e8e9'), def, p('M0 0H60V15H0Z', { fill: red }),
    h('text', { class: 'icon-week', x: 30, y: 11.6, style: 'fill:white;font-size:10px;font-weight:600' }, week),
    h('text', { class: 'icon-day', x: 30, y: 49.5, style: 'font-size:34px' }, day)]
}

export const icon = (today = {}) => appIcon(draw(today), 'calendar')
