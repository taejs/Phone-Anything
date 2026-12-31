import { h } from '../../dom.js'
import { appIcon, ground } from '../../icons.js'

const draw = ({ day = 1, week = '' }) => [ground('#ffffff', '#ececed'), h('text', { class: 'icon-week', x: 30, y: 17.500 }, week), h('text', { class: 'icon-day', x: 30, y: 49.500 }, day)]

export const icon = (today = {}) => appIcon(draw(today), 'calendar')
