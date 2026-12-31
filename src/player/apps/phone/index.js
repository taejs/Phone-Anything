import { icon } from './icon.js'
import { screen, callScreen } from './screen.js'

export const phone = {
  name: { ko: '전화', en: 'Phone' },
  icon,
  screen,
  dock: 1,
  badge: ({ s }) => s.notices.filter((n) => !n.chat).length,
  inline: true,
  overlay: callScreen,
}
