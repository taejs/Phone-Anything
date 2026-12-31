import { icon } from './icon.js'
import { screen } from './screen.js'

export const notes = {
  name: { ko: '메모', en: 'Notes' },
  icon,
  screen,
  dock: 5,
  parent: (item) => item?.deleted !== undefined ? 'notes/~deleted' : null,
}
