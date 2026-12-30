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
  home: 'M4 11.500L12 4.500l8 7 M6.500 9.500v10h11v-10',
  lock: 'M5.500 10.500h13v10h-13z M8.500 10.500v-3a3.500 3.500 0 0 1 7 0v3 M12 14.500v2.500',
  pin: 'M12 21v-6 M7.500 15h9l-1.500-3.500V5h1V3.500H8V5h1v6.500z',
  place: 'M12 21c-4-5-6-8-6-11a6 6 0 0 1 12 0c0 3-2 6-6 11z M12 12.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400z',
  trash: 'M5 7h14 M9.500 7V4h5v3 M6.500 7l1 13.500h9L17.500 7 M10.500 11v5.500 M13.500 11v5.500',
  send: 'M4 12h15 M13 6l6 6-6 6',
  menu: 'M4 7h16 M4 12h16 M4 17h10',
  close: 'M6 6l12 12 M18 6L6 18',
  erase: 'M9 6h11v12H9l-5.500-6z M12 10l4 4 M16 10l-4 4',
  in: 'M18 6L7 17 M7 9v8h8',
  out: 'M6 18L17 7 M17 15V7H9',
  missed: 'M4 7l7 7 8-8 M13.500 6H19v5.500 M5 19h14',
  voicemail: 'M7 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z M17 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z M7 15.500h10',
  check: 'M5 12.500l4.500 4.500L19 7.500',
}

/** @param {keyof typeof PATHS | 'hangup'} name */
export const icon = (name) => h('svg', { viewBox: '0 0 24 24', class: 'icon', 'aria-hidden': 'true', focusable: 'false' },
  name === 'hangup' ? h('path', { d: PATHS.phone, transform: 'rotate(135 12 12)' }) : h('path', { d: PATHS[name] }))
