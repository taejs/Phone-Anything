import { isShown } from '../../../engine.js'
import { icon } from './icon.js'
import { screen } from './screen.js'

export const messages = {
  name: { ko: '메시지', en: 'Messages' },
  icon,
  screen,
  dock: 3,
  badge({ game, s }) {
    return Object.entries(s.chats).filter(([id]) => isShown(game, s, id)).reduce((sum, [, chat]) => sum + chat.unread, 0)
  },
  badgeLabel: (words, n) => words.unread(n),
}
