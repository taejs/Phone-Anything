import { APPS } from '../apps.js'
import { messages } from './apps/messages/index.js'
import { phone } from './apps/phone/index.js'
import { calendar } from './apps/calendar/index.js'
import { photos } from './apps/photos/index.js'
import { notes } from './apps/notes/index.js'
import { map } from './apps/map/index.js'
import { insta } from './apps/insta/index.js'
import { tweets } from './apps/tweets/index.js'
import { ai } from './apps/ai/index.js'
import { browser } from './apps/browser/index.js'

/**
 * @typedef {{
 *   name: {ko: string, en: string},
 *   icon: (today: {day: number, week: string}) => import('./dom.js').Node_,
 *   screen: (app: any, path: string, own: import('../parse.js').App) => import('./dom.js').Node_,
 *   dock?: number,
 *   badge?: (app: any) => number,
 *   badgeLabel?: (words: any, count: number) => string,
 *   inline?: boolean,
 *   parent?: (item: any) => string | null,
 *   month?: (player: any, data: DOMStringMap) => void,
 *   overlay?: (app: any) => import('./dom.js').Node_
 * }} AppView
 */

/** 홈에 놓이는 차례는 apps.js의 차례다. 그 목록에 없는 앱은 뒤에 붙는다. */
const ordered = (all) => Object.fromEntries(Object.entries(all).sort((a, b) => (APPS.indexOf(a[0]) + 1 || 99) - (APPS.indexOf(b[0]) + 1 || 99)))

/** @type {Record<string, AppView>} */
export const apps = ordered({ messages, phone, calendar, photos, notes, map, insta, tweets, ai, browser })

export function appNames(lang) {
  return Object.fromEntries(Object.entries(apps).map(([id, app]) => [id, app.name[lang]]))
}
