// 24칸 격자에 한 굵기로 그린 선 아이콘.

import { h } from './dom.js'

const PATHS = {
  messages: 'M4 5h16v11h-9l-4 4v-4H4z M8 9h8 M8 12.5h5',
  phone: 'M6 3h4l1.5 5-2.5 2a12 12 0 0 0 5 5l2-2.5 5 1.5v4c0 1.5-1 2.5-2.5 2.5C10 20.500 3.500 14 3.500 5.500 3.500 4 4.500 3 6 3z',
  calendar: 'M4 6h16v14H4z M4 10.500h16 M8.500 3.500v4 M15.500 3.500v4 M8 14h3v3H8z',
  photos: 'M3.500 7.500h13v13h-13z M7.500 7.500v-4h13v13h-4 M3.500 17l4-4 3 3 2-2 4 4',
  notes: 'M5 3.500h9l5 5v12H5z M14 3.500v5h5 M8.500 13h7 M8.500 16.500h4.500',
  map: 'M3.500 6l5.500-2 6 2 5.500-2v14L15 20l-6-2-5.500 2z M9 4v14 M15 6v14',
  back: 'M14.500 5l-7 7 7 7',
  next: 'M9.500 5l7 7-7 7',
  lock: 'M5.500 10.500h13v10h-13z M8.500 10.500v-3a3.500 3.500 0 0 1 7 0v3 M12 14.500v2.500',
  place: 'M12 21c-4-5-6-8-6-11a6 6 0 0 1 12 0c0 3-2 6-6 11z M12 12.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400z',
  trash: 'M5 7h14 M9.500 7V4h5v3 M6.500 7l1 13.500h9L17.500 7 M10.500 11v5.500 M13.500 11v5.500',
  send: 'M12 19V5 M6 11l6-6 6 6',
  close: 'M6 6l12 12 M18 6L6 18',
  in: 'M18 6L7 17 M7 9v8h8',
  out: 'M6 18L17 7 M17 15V7H9',
  missed: 'M4 7l7 7 8-8 M13.500 6H19v5.500 M5 19h14',
  voicemail: 'M7 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z M17 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z M7 15.500h10',
  torch: 'M8 3h8v4l-2 3.500V21h-4V10.500L8 7z M8 6h8 M12 13v2',
  camera: 'M3.500 7.500h4L9 5h6l1.500 2.500h4v11.500h-17z M12 16.500a3.700 3.700 0 1 0 0-7.400 3.700 3.700 0 0 0 0 7.400z',
  check: 'M5 12.500l4.500 4.500L19 7.500',
}

/** @param {keyof typeof PATHS | 'hangup'} name */
export const icon = (name) => h('svg', { viewBox: '0 0 24 24', class: 'icon', 'aria-hidden': 'true', focusable: 'false' },
  name === 'hangup' ? h('path', { d: PATHS.phone, transform: 'rotate(135 12 12)' }) : h('path', { d: PATHS[name] }))

// ── 홈 화면의 앱 아이콘. 60칸 격자에 직접 그렸다. 바탕색은 player.css에 있다. ──

const p = (d, props = {}) => h('path', { d, ...props })
const rays = (n, draw) => Array.from({ length: n }, (_, i) => draw((360 / n) * i))
const ART = {
  messages: () => p('M30 13c11.600 0 20 7.100 20 16.300S41.600 45.600 30 45.600c-2.200 0-4.300-.3-6.200-.8-2.500 2.200-6 3.400-9.300 3.300 1.900-1.700 3-3.700 3.200-6C13 39.200 10 34.600 10 29.300 10 20.100 18.400 13 30 13z', { fill: 'currentColor' }),
  phone: () => p('M20.500 12.500c1.500-1 3.400-.6 4.400.9l3.400 5.300c.9 1.400.6 3.100-.6 4.200l-2.600 2.300c1.500 3.900 5.300 7.800 9.400 9.600l2.300-2.700c1.100-1.200 2.800-1.500 4.200-.6l5.300 3.400c1.500 1 1.900 2.900.9 4.400-2.200 3.500-5.300 6.400-9.200 5.700C25.500 43 15.500 32.600 14 21.700c-.5-3.900 3-7 6.500-9.200z', { fill: 'currentColor' }),
  calendar: ({ day = 1, week = '' }) => [h('text', { class: 'icon-week', x: 30, y: 18 }, week), h('text', { class: 'icon-day', x: 30, y: 47.5 }, day)],
  photos: () => [
    h('circle', { cx: 41, cy: 19, r: 6.500, fill: '#ffc533' }),
    p('M6 47l14.500-19c1-1.300 2.900-1.300 3.900 0L39 47z', { fill: '#34b3f1' }),
    p('M24 47l11.500-13.500c1-1.200 2.700-1.200 3.700 0L54 47z', { fill: '#ff5e8a' }),
    p('M6 45h48v3a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z', { fill: '#4cc96b' }),
  ],
  notes: () => [p('M0 0h60v17H0z', { fill: '#fdca2e' }), p('M0 17.500h60', { stroke: '#d8a512', 'stroke-width': 1 }), p('M9 29h42 M9 38h42 M9 47h27', { stroke: '#c3c3c8', 'stroke-width': 2 }), p('M4 21.500h52', { stroke: '#d9d9de', 'stroke-width': 1.6, 'stroke-dasharray': '1.600 3' })],
  map: () => [
    p('M0 0h60v60H0z', { fill: '#eee9dc' }), p('M0 0h27L15 26 0 32z', { fill: '#7ed28a' }), p('M60 34v26H31z', { fill: '#7cc4f7' }),
    p('M-3 45L63 13', { stroke: '#fff', 'stroke-width': 9 }), p('M-3 45L63 13', { stroke: '#ffcf43', 'stroke-width': 6 }), p('M22-3l15 66', { stroke: '#fff', 'stroke-width': 6 }),
    p('M41 38c-5.500-7-8-11-8-15a8 8 0 0 1 16 0c0 4-2.500 8-8 15z', { fill: '#ff4539' }), h('circle', { cx: 41, cy: 22.500, r: 3, fill: '#fff' }),
  ],
  settings: () => [
    h('g', { fill: 'currentColor' }, rays(12, (turn) => h('rect', { x: 27.500, y: 8.500, width: 5, height: 8, rx: 1.500, transform: `rotate(${turn} 30 30)` }))),
    h('circle', { cx: 30, cy: 30, r: 15, fill: 'none', stroke: 'currentColor', 'stroke-width': 4 }),
    h('g', { stroke: 'currentColor', 'stroke-width': 3 }, rays(3, (turn) => p('M30 30V16', { transform: `rotate(${turn} 30 30)` }))),
    h('circle', { cx: 30, cy: 30, r: 4, fill: 'currentColor' }),
  ],
}
/** @param {string} id @param {{day?: number, week?: string}} [today] */
export const appIcon = (id, today = {}) => h('svg', { viewBox: '0 0 60 60', class: 'art', 'aria-hidden': 'true', focusable: 'false' }, h('g', { class: 'drawn', fill: 'none' }, ART[id](today)), PATHS[id] && h('path', { class: 'plain', d: PATHS[id], transform: 'translate(13.200 13.200) scale(1.400)' }))
