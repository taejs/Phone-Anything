// 이야기 상태를 화면으로 바꾼다. 상태를 바꾸지 않는다.
// 누를 수 있는 것에는 모두 data-do가 있고, main.js가 그것만 듣는다. 자동 플레이도 이 속성을 쓴다.

import { branchOf, canType, choices, clock, isOpen, isShown } from '../engine.js'
import { ai, browser, insta, tweets } from './apps.js'
import { appOf, deco, img, lines, locked, glassBack, nav, prose, searchBar, tools, visible } from './bits.js'
import { h } from './dom.js'
import { appIcon, icon } from './icons.js'
import { editor, lockTime, wallpaper } from './look.js'
import { dayName, monthName, parts, shortDay, time, weekdays, yearName } from './words.js'

const isNight = (at) => parts(at).hh >= 20 || parts(at).hh < 6

/** 앱에 따로 입힌 테마의 클래스. 없으면 빈 글자라서 폰의 테마가 그대로 이어진다. */
const skin = (app, id) => {
  const n = app.skins.indexOf(app.game.items.get(appOf(id))?.theme)
  return n < 0 ? '' : `skin skin-${n + 1} themed`
}
/** 테마를 입은 앱 위에 겹쳐 뜨는 것. 자기 테마가 없으면 폰의 테마로 되돌린다. */
const over = (app, id) => (id && skin(app, id)) || (app.skins.length ? 'skin skin-0' : '')

export function view(app) {
  const { ui, s } = app
  const screen = !ui.on ? 'start' : s.ending !== null ? 'ending' : !isOpen(app.game, s, '') ? 'lock' : ui.path ?? 'home'
  return [
    side(app),
    h('div', { class: `phone ${screen === 'lock' || screen === 'home' ? 'on-picture' : ''}`, 'data-screen': screen, lang: app.story.lang },
      screen === 'start' ? startScreen(app)
        : screen === 'ending' ? endingScreen(app)
          : phone(app, screen),
      ui.sheet && sheet(app),
      h('div', { class: 'island', 'aria-hidden': 'true' }),
      h('div', { class: 'sr-only', role: 'status', 'aria-live': 'polite' }, app.said)),
  ]
}

/** 색이 있는 앱 아이콘. 테마를 따로 입힌 앱은 그 테마의 강조색으로 칠한다. */
const tile = (app, id) => {
  const at = parts(clock(app.s))
  return h('span', { class: `app-icon icon-${id} ${skin(app, id)}` }, appIcon(id, { day: at.d, week: weekdays(app.story.lang)[at.w] }))
}

// ── 폰 바깥 ──

function side(app) {
  const { story, words, dev, s } = app
  return h('aside', { class: 'side' },
    h('p', { class: 'side-title' }, story.title),
    h('p', null, story.about),
    story.by && h('p', { class: 'dim' }, words.by(story.by)),
    dev && h('dl', { class: 'writer' },
      h('dt', null, words.writer),
      story.stats.map(({ name }) => h('dd', { key: name }, `${name} ${s.stats[name]}`)),
      Object.keys(s.facts).slice(-8).reverse().map((fact) => h('dd', { key: fact, class: 'dim' }, fact))))
}

function startScreen(app) {
  const { story, words, stories, found, ui, saved } = app
  return h('main', { class: 'start', key: 'start', inert: Boolean(ui.sheet) },
    h('div', { class: 'start-top' },
      stories.length > 1 && h('div', { class: 'langs' }, stories.map((one) =>
        h('button', { key: one.lang, 'data-do': 'lang', 'data-lang': one.lang, 'aria-pressed': String(one.lang === story.lang) }, one.lang === 'ko' ? '한국어' : 'English')))),
    h('div', { class: 'start-title' },
      h('h1', null, story.title),
      h('p', null, story.about),
      story.by && h('p', { class: 'dim' }, words.by(story.by))),
    h('div', { class: 'start-buttons' },
      h('button', { class: 'main', 'data-do': 'start' }, saved ? words.resume : words.start),
      saved && h('button', { 'data-do': 'restart' }, ui.confirm === 'restart' ? words.restartSure : words.restart),
      h('button', { 'data-do': 'sheet', 'data-sheet': 'code' }, words.enterCode),
      found.size > 0 && h('button', { 'data-do': 'sheet', 'data-sheet': 'gallery' }, `${words.gallery} ${words.galleryCount(found.size, story.endings.length)}`)))
}

// ── 폰 틀 ──

function phone(app, screen) {
  const { s, ui, words, story, game } = app
  const locked = screen === 'lock'
  const covered = Boolean(s.call || s.passage || ui.sheet)
  const picture = locked ? story.lock?.picture : screen === 'home' ? story.home.picture : null
  return [
    h('div', { class: `body ${!locked && ui.path ? skin(app, ui.path) : ''}`, key: 'body', inert: covered },
      (locked || screen === 'home') && wallpaper(app, screen, picture),
      statusBar(app),
      h('main', { class: `stage in-${appOf(ui.path) ?? 'home'}`, key: screen, tabindex: '-1', 'data-stage': true },
        locked ? lockScreen(app) : screen === 'home' ? homeScreen(app) : APPS_VIEW[appOf(screen)](app, screen)),
      caption(app),
      locked
        ? h('div', { class: 'foot lock-foot', key: 'foot-lock' },
          h('button', { class: `round ${ui.torch ? 'on' : ''}`, 'data-do': 'torch', 'aria-label': words.torch, 'aria-pressed': String(ui.torch) }, icon('torch')),
          h('button', { class: 'unlock', 'data-do': 'pad', 'data-id': '' }, words.unlock, h('i', { class: 'bar' })),
          h('span', { class: 'round', 'aria-hidden': 'true' }, icon('camera')))
        : h('nav', { class: 'foot', key: 'foot' },
          h('button', { class: 'home-bar', 'data-do': 'home', 'aria-label': words.home, disabled: ui.path === null }, h('i', { class: 'bar' }))),
      ui.torch && locked && h('div', { class: 'beam', key: 'beam', 'aria-hidden': 'true' }),
      ui.pad && keypad(app),
      ui.look && editor(app),
      !locked && banner(app)),
    s.call && callScreen(app),
    s.passage && h('div', { class: 'passage', key: 'passage', role: 'status' },
      h('p', { class: 'passage-time' }, time(clock(s))),
      h('p', { class: 'dim' }, dayName(story.lang, clock(s))),
      s.passage.text && h('p', { class: 'letter' }, s.passage.text)),
  ]
}

/** 오른쪽 묶음을 누르면 이야기 메뉴가 열린다. 홈 화면의 설정 아이콘도 같은 곳으로 간다. */
function statusBar({ s, words }) {
  return h('header', { class: 'status', key: 'status' },
    h('span', { class: 'status-time' }, time(clock(s))),
    h('span', { class: 'grow' }),
    h('button', { class: 'status-right', 'data-do': 'sheet', 'data-sheet': 'menu', 'aria-label': `${words.menu}. ${words.battery(s.battery)}` },
      h('svg', { class: 'signal', viewBox: '0 0 19.300 12.300', 'aria-hidden': 'true' }, [[0, 8, 4.300], [5.300, 5.700, 6.600], [10.600, 3, 9.300], [15.900, 0, 12.300]].map(([x, y, height]) => h('rect', { x, y, width: 3.400, height, rx: 1 }))),
      h('svg', { class: 'wifi', viewBox: '0 0 17 12.300', 'aria-hidden': 'true' }, h('path', { d: 'M8.500 2.500c2.400 0 4.600.9 6.300 2.500.1.100.3.100.4 0l1.200-1.200c.1-.1.1-.3 0-.4C12.100-.9 4.900-.9.600 3.400c-.1.100-.1.300 0 .400L1.800 5c.1.100.3.100.4 0C3.900 3.400 6.100 2.500 8.500 2.500z M8.500 6.600c1.300 0 2.600.5 3.600 1.400.1.100.3.100.400 0l1.200-1.200c.1-.1.1-.3 0-.4-2.900-2.700-7.400-2.700-10.300 0-.1.1-.1.3 0 .4l1.200 1.200c.1.100.3.100.4 0 1-.9 2.200-1.400 3.500-1.400z M10.900 9.300c.1-.1.1-.3 0-.4-1.400-1.200-3.400-1.200-4.800 0-.1.100-.1.300 0 .400l2.200 2.200c.1.100.300.100.4 0z' })),
      h('span', { class: `battery ${s.battery <= 20 ? 'low' : ''}`, 'aria-hidden': 'true' },
        h('i', { style: `width:${s.battery}%` }), h('b', null, s.battery))))
}

function caption(app) {
  const { s, game } = app
  const asked = choices(game, s).filter((c) => c.place === 'caption')
  if (!s.caption?.text && !asked.length) return null
  return h('section', { class: `caption ${over(app)}`, key: 'caption', 'aria-live': 'polite' },
    s.caption?.text && h('p', { key: 'now', class: 'letter' }, s.caption.text),
    asked.map((c) => h('div', { key: c.event },
      !s.caption?.text && c.prompt && h('p', { class: 'letter' }, c.prompt),
      optionButtons(c))))
}

const optionButtons = (choice) => h('div', { class: 'options' }, choice.options.map((o) =>
  h('button', { key: `${choice.event}${o.i}`, class: o.kind, 'data-do': 'choose', 'data-event': choice.event, 'data-i': o.i }, o.text)))

function banner(app) {
  const { s, now, ui, words, game } = app
  const note = s.notices[s.notices.length - 1]
  if (!note || now - note.t > 5200 || note.n <= ui.dismissed || appOf(ui.path) === (note.chat ?? 'phone')) return null
  const title = note.chat ? game.items.get(note.chat).name : note.from
  return h('button', { class: `banner ${over(app, note.chat ?? 'phone')}`, key: `banner-${note.n}`, 'data-do': 'open', 'data-id': note.chat ?? 'phone' },
    tile(app, note.chat ? 'messages' : 'phone'),
    h('span', { class: 'banner-text' }, h('b', null, title), h('span', null, noticeText(app, note))),
    h('span', { class: 'dim' }, words.now))
}

const noticeText = ({ words }, note) => (note.chat ? note.text || words.picture : words.calls.missed)

// ── 잠금화면과 홈 ──

function lockScreen(app) {
  const { s, ui, words, story, game } = app
  const at = clock(s)
  const rooms = [...new Set(s.notices.map((n) => n.chat ?? `call ${n.from}`))]
  const asked = choices(game, s).filter((c) => c.chat && c.options.length)
  for (const c of asked) if (!rooms.includes(c.chat)) rooms.push(c.chat)
  return h('div', { class: 'lock', 'data-hold': 'look' },
    h('p', { class: 'lock-day' }, dayName(story.lang, at)),
    lockTime(app, time(at)),
    h('ul', { class: 'notices', 'aria-live': 'polite' }, rooms.map((room) => {
      const notes = s.notices.filter((n) => (n.chat ?? `call ${n.from}`) === room)
      const choice = asked.find((c) => c.chat === room)
      const name = game.items.get(room)?.name ?? notes[0]?.from
      const last = notes[notes.length - 1]
      const mine = s.chats[room]?.log.filter((m) => m.from === 'me').slice(-1)[0]
      return h('li', { key: room, class: `notice ${skin(app, s.chats[room] ? room : 'phone')}`, 'data-id': room },
        h('button', { class: 'notice-body', 'data-do': 'notice', 'data-id': s.chats[room] ? room : 'phone' },
          tile(app, s.chats[room] ? 'messages' : 'phone'),
          h('span', { class: 'notice-head' }, h('b', null, name), last && h('span', { class: 'dim' }, time(last.at))),
          notes.slice(-3).map((n) => h('span', { key: String(n.n) }, noticeText(app, n)))),
        mine && (!last || mine.t >= last.t) && h('p', { key: 'mine', class: 'dim' }, `${words.me}: ${mine.text}`),
        s.chats[room]?.typing && h('p', { key: 'typing', class: 'dim typing-line' }, words.typing, dots()),
        choice && (ui.reply === room
          ? optionButtons(choice)
          : h('button', { class: 'text-button', 'data-do': 'reply', 'data-id': room }, words.reply)))
    })))
}

const dots = () => h('span', { class: 'dots', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'))

function homeScreen(app) {
  const { s, story, words, game } = app
  const at = clock(s)
  const badges = {
    messages: Object.entries(s.chats).filter(([id]) => isShown(game, s, id)).reduce((sum, [, chat]) => sum + chat.unread, 0),
    phone: s.notices.filter((n) => !n.chat).length,
  }
  const shown = visible(app, story.apps).map(({ id }) => id)
  const dock = ['phone', 'browser', 'messages', 'photos', 'notes'].filter((id) => shown.includes(id)).slice(0, 4)
  const one = (id) => h('li', { key: id }, h('button', { 'data-do': 'open', 'data-id': id },
    h('span', { class: 'app-tile' }, tile(app, id), badges[id] > 0 && h('span', { class: 'badge', 'aria-hidden': 'true' }, badges[id])),
    h('span', { class: 'app-name' }, words.apps[id]),
    badges[id] > 0 && id === 'messages' && h('span', { class: 'sr-only' }, words.unread(badges[id]))))
  const { y, m, d, hh, mm } = parts(at)
  const hand = (turn, to) => h('path', { d: `M50 50V${to}`, transform: `rotate(${turn} 50 50)` })
  return h('div', { class: 'home' }, h('h1', { class: 'sr-only' }, dayName(story.lang, at)),
    h('div', { class: 'widgets', 'aria-hidden': 'true' },
      h('figure', null, h('div', { class: 'widget day-widget' }, h('b', null, monthName(story.lang, m)),
        h('div', null, weekdays(story.lang).map((name, i) => h('i', { key: `w${i}` }, story.lang === 'ko' ? name : name[0])),
          Array.from({ length: parts(Date.UTC(y, m, 1) / 60000).w }, (_, i) => h('i', { key: `b${i}` })),
          Array.from({ length: parts(Date.UTC(y, m + 1, 0) / 60000).d }, (_, i) => h('i', { key: `d${i}`, class: i + 1 === d ? 'now' : '' }, i + 1)))), h('figcaption', { class: 'app-name' }, words.apps.calendar)),
      h('figure', null, h('div', { class: `widget clock-widget ${isNight(at) ? 'night' : ''}` }, h('svg', { viewBox: '0 0 100 100' },
        h('circle', { cx: 50, cy: 50, r: 47 }),
        Array.from({ length: 12 }, (_, i) => h('text', { x: 50 + 37 * Math.sin((i + 1) * Math.PI / 6), y: 50 - 37 * Math.cos((i + 1) * Math.PI / 6) }, i + 1)),
        h('g', { class: 'hands' }, hand(hh * 30 + mm / 2, 28), hand(mm * 6, 14)), h('circle', { class: 'hub', cx: 50, cy: 50, r: 2.4 }))), h('figcaption', { class: 'app-name' }, words.clockApp))),
    h('ul', { class: 'apps' }, shown.filter((id) => !dock.includes(id)).map(one),
      h('li', { key: 'settings' }, h('button', { 'data-do': 'sheet', 'data-sheet': 'menu' }, h('span', { class: 'app-tile' }, h('span', { class: 'app-icon icon-settings' }, appIcon('settings'))), h('span', { class: 'app-name' }, words.settings)))),
    h('span', { class: 'spotlight glass-dark', 'aria-hidden': 'true' }, icon('search'), words.search),
    h('ul', { class: 'dock' }, dock.map(one)))
}

function keypad(app) {
  const { ui, words, game, story } = app
  const { id, input, wrong } = ui.pad
  const item = id === '' ? story.lock : game.items.get(id)
  const digits = /^\d+$/.test(item.code)
  const title = id === '' ? words.code : item.name ?? words.apps[id]
  const letters = ['', '', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ']
  return h('section', { class: `pad ${over(app)}`, key: 'pad', role: 'dialog', 'aria-label': `${title} ${words.code}` },
    h('div', { class: 'pad-head' }, icon('lock'),
      h('h2', null, id === '' ? words.enterPasscode : title),
      item.hint && h('p', { class: 'hint' }, words.hint(item.hint))),
    digits
      ? [
        h('div', { class: `slots ${wrong && !input ? 'wrong' : ''}`, key: `slots-${wrong}`, 'aria-label': `${input.length} / ${item.code.length}`, role: 'img' },
          [...item.code].map((_, i) => h('span', { class: i < input.length ? 'on' : '' }))),
        h('p', { class: 'pad-note', role: 'alert' }, wrong && !input ? words.wrong : ''),
        h('div', { class: 'keys' }, [...'123456789'].map((n) => h('button', { key: n, 'data-do': 'key', 'data-key': n, 'aria-label': n }, n, h('small', null, letters[n] || '\u00a0'))),
          h('span'), h('button', { key: '0', 'data-do': 'key', 'data-key': '0' }, '0')),
        h('div', { class: 'pad-foot' }, h('span', { 'aria-hidden': 'true' }, id === '' && words.emergency), input
          ? h('button', { key: 'erase', 'data-do': 'key', 'data-key': 'erase' }, words.erase)
          : h('button', { key: 'cancel', 'data-do': 'close-pad' }, words.cancel)),
      ]
      : [h('form', { class: 'pad-form', 'data-do': 'code' },
        h('input', { name: 'code', 'aria-label': words.code, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', autofocus: true }),
        h('button', { class: 'main' }, words.ok),
        h('p', { class: 'pad-note', role: 'alert' }, wrong ? words.wrong : '')),
      h('div', { class: 'pad-foot' }, h('button', { 'data-do': 'close-pad' }, words.cancel))])
}

// ── 앱마다 다른 화면 ──

const title = (text, ...more) => h('header', { class: 'app-head' }, h('h1', null, text), ...more)

const guarded = (draw) => (app, path) => {
  const id = appOf(path)
  return isOpen(app.game, app.s, id) ? draw(app, path, app.game.items.get(id)) : locked(app, id, app.words.apps[id])
}

const APPS_VIEW = {
  messages: guarded((app, path, { items }) => (path === 'messages' ? chatList(app, items) : chatRoom(app, app.game.items.get(path)))),
  phone: guarded(callLog),
  calendar: guarded(calendar),
  photos: guarded((app, path, { items }) => {
    const item = app.game.items.get(path)
    return path === 'photos' ? albums(app, items) : path === 'photos/~all' ? library(app, items) : item.album ? photo(app, item) : album(app, item)
  }),
  notes: guarded((app, path, { items }) => (path === 'notes' ? noteList(app, items) : path === 'notes/~deleted' ? deletedNotes(app, items) : note(app, app.game.items.get(path)))),
  map: guarded(map),
  insta: guarded(insta),
  tweets: guarded(tweets),
  ai: guarded(ai),
  browser: guarded(browser),
}

function chatList(app, items) {
  const { s, words, game, story } = app
  const today = shortDay(story.lang, clock(s))
  const rows = visible(app, items).map((chat, i) => {
    const live = s.chats[chat.id].log.filter((m) => m.at !== undefined).slice(-1)[0]
    const past = chat.log.filter((m) => m.from).slice(-1)[0]
    const last = live ?? past
    const day = live ? shortDay(story.lang, live.at) : chat.day !== undefined ? shortDay(story.lang, chat.day) : ''
    return { chat, last, when: day && day !== today ? day : live ? time(live.at) : past?.at ?? '', order: (chat.pinned ? 1e12 : 0) + (live?.t ?? -1 - i) }
  })
  rows.sort((a, b) => b.order - a.order)
  const how = (chat) => ({ 'data-do': isOpen(game, s, chat.id) ? 'open' : 'pad', 'data-id': chat.id })
  const pins = rows.filter(({ chat }) => chat.pinned)
  return h('div', { class: 'chat-list' }, h('div', { class: 'top-tools' }, deco(['filter'])), title(words.apps.messages),
    pins.length > 0 && h('ul', { class: 'pins', 'aria-label': words.pinned }, pins.map(({ chat }) => {
      const { unread } = s.chats[chat.id]
      return h('li', { key: chat.id }, h('button', how(chat), face(chat),
        h('span', { class: 'pin-name' }, unread > 0 && h('i', { class: 'unread', role: 'img', 'aria-label': words.unread(unread) }), !isOpen(game, s, chat.id) && icon('lock'), h('b', null, chat.name))))
    })),
    h('ul', { class: 'rows' }, rows.filter(({ chat }) => !chat.pinned).map(({ chat, last, when }) => {
      const { unread } = s.chats[chat.id]
      const open = isOpen(game, s, chat.id)
      return h('li', { key: chat.id }, h('button', how(chat),
        h('span', { class: 'chat-dot' }, unread > 0 && h('i', { class: 'unread', role: 'img', 'aria-label': words.unread(unread) })),
        face(chat),
        h('span', { class: 'chat-main' },
          h('span', { class: 'chat-name' }, h('b', null, chat.name), isGroup(chat) && h('span', { class: 'dim' }, chat.with.length + 1), h('span', { class: 'chat-when' }, when, icon(open ? 'next' : 'lock'))),
          h('span', { class: 'preview' }, !open ? words.locked : s.chats[chat.id].typing ? words.typing : last?.text ?? last?.spot ?? (last?.img ? words.picture : words.newChat)))))
    })),
    tools(searchBar(app), deco(['compose'], 'big')))
}

/** 방 이름이 with 안에 있으면 둘이서 쓰는 방이다. 폰을 바꿔 쥐어서 왼쪽에 두 사람이 나오는 경우다. */
const isGroup = (chat) => chat.with.length > 1 && !chat.with.includes(chat.name)

const face = (chat) => h('span', { class: `face ${isGroup(chat) ? 'group' : ''}`, 'aria-hidden': 'true' }, chat.picture ? img(chat.picture, '') : [...chat.name][0])

function chatRoom(app, chat) {
  const { s, words, game, now, ui } = app
  if (!isOpen(game, s, chat.id)) return locked(app, chat.id, chat.name)
  const room = s.chats[chat.id]
  const live = room.log.map((m, i) => ({ ...m, unseen: m.from === 'me' && i >= room.seen }))
  const all = [...chat.log.map((m) => ({ ...m, clock: m.at })), ...live.map((m) => ({ ...m, clock: m.at === undefined ? '' : time(m.at) }))]
  // 방금 읽은 메시지 옆에서 "1"이 사라진다
  let fresh = now - room.readAt < 2600 && room.readAt >= 0 ? room.readCount : 0
  const fading = new Set()
  for (let i = all.length - 1; i >= 0 && fresh > 0; i--) {
    if (!all[i].from || all[i].from === 'me' || all[i].t > room.readAt) continue
    fading.add(i)
    fresh--
  }
  const asked = choices(game, s).filter((c) => c.chat === chat.id && c.options.length)
  const free = canType(game, s, chat.id)
  return h('div', { class: `room ${chat.accent ? 'accented' : ''}` },
    nav(app, words.apps.messages, h('div', { class: 'nav-face' }, face(chat), h('h1', { class: 'glass' }, chat.name, isGroup(chat) && h('small', null, chat.with.length + 1), icon('next')))),
    h('div', { class: 'log', role: 'log', 'aria-live': 'polite', 'data-stick': chat.id, tabindex: '0' },
      all.map((m, i) => {
        // 날짜 줄 바로 뒤의 말이면 그 말의 시각을 날짜 옆에 붙인다
        const after = all[i + 1]?.clock
        if (m.mid !== undefined) return h('p', { class: 'mid', key: `m${i}` }, m.mid, after && after !== all[i - 1]?.clock && !m.mid.includes(after) && ` ${after}`)
        const joined = (other) => other && other.from === m.from && other.clock === m.clock && other.mid === undefined
        const last = !joined(all[i + 1])
        // 시각은 말풍선마다 적지 않고, 바뀔 때 가운데에 한 번 적는다
        const before = all[i - 1]
        const stamp = m.clock && before?.mid === undefined && before?.clock !== m.clock
        const mine = m.from === 'me'
        return [stamp && h('p', { class: 'mid', key: `at${i}` }, m.clock), h('div', { class: `message ${last ? 'last' : ''} ${mine ? 'mine' : ''} ${joined(all[i - 1]) ? '' : 'first'} ${m.t !== undefined && now - m.t < 400 ? 'new' : ''}`, key: `m${i}` },
          !mine && chat.with.length > 1 && !joined(all[i - 1]) && h('span', { class: 'speaker' }, m.from),
          h('div', { class: `line ${words.sentMark === '1' ? '' : 'under'}` },
            m.img ? h('figure', { class: 'bubble picture' }, img(m.img, m.alt), m.text && h('figcaption', null, m.text))
              : m.spot ? h('button', { class: 'bubble spot', 'data-do': 'open', 'data-id': `map/${m.spot}` }, icon('place'), m.spot)
                : h('p', { class: 'bubble' }, lines(m.text)),
            h('span', { class: 'meta' },
              m.unseen && (words.sentMark === '1' || !all[i + 1]?.unseen) && h('span', { class: 'one', 'aria-label': words.notReadYet }, words.sentMark),
              fading.has(i) && h('span', { class: 'one fading', 'aria-hidden': 'true' }, words.newMark))))]
      }),
      room.typing && h('div', { class: 'message first last', key: 'typing' },
        chat.with.length > 1 && h('span', { class: 'speaker' }, room.typing),
        h('p', { class: 'bubble typing', 'aria-label': words.typingBy(room.typing) }, dots()))),
    h('div', { class: 'reply' },
      asked.map(optionButtons),
      free
        ? h('form', { 'data-do': 'type', 'data-id': chat.id }, h('span', { class: 'glass round-button', 'aria-hidden': 'true' }, icon('plus')), h('input', { name: 'text', placeholder: words.write, 'aria-label': words.write, autocomplete: 'off', enterkeyhint: 'send', maxlength: '200' }), h('button', { class: 'send', 'aria-label': words.send }, icon('send')))
        : h('div', { class: 'no-type' }, h('span', { class: 'glass round-button', 'aria-hidden': 'true' }, icon('plus')), h('p', { class: 'glass nothing' }, asked.length ? words.pickOne : words.nothingToSay))))
}

/** 아래에 떠 있는 탭. 할 일이 없는 탭은 모양만 있다. @param {[string, string, object?, boolean?][]} tabs */
const tabBar = (tabs, extra) => tools(h('nav', { class: 'glass tab-bar' }, tabs.map(([name, label, how, on]) => h(how ? 'button' : 'span', { key: name, class: `tab ${on ? 'on' : ''}`, 'aria-current': on ? 'page' : undefined, 'aria-hidden': how ? undefined : 'true', ...how }, icon(name, { class: 'full' }), h('span', null, label)))), h('span', { class: 'grow' }), extra && deco([extra], 'huge'))

/** 통화 기록. 세로줄 하나에 종류 아이콘이 매달린다. */
function callLog(app, path, { items }) {
  const { s, words, story } = app
  const today = shortDay(story.lang, clock(s))
  const live = s.calls.map((call, i) => ({ id: `live${i}`, name: call.from, kind: call.kind, when: shortDay(story.lang, call.at) === today ? time(call.at) : `${shortDay(story.lang, call.at)} ${time(call.at)}`, length: call.ms ? `${Math.floor(call.ms / 60000)}:${String(Math.floor(call.ms / 1000) % 60).padStart(2, '0')}` : '' })).reverse()
  const row = (call) => [
    h('span', { class: 'face', 'aria-hidden': 'true' }, [...call.name][0]),
    h('span', { class: 'call-main' },
      h('span', { class: 'call-name' }, call.name),
      h('span', { class: 'dim call-kind' }, icon(call.kind === 'voicemail' ? 'voicemail' : 'phone'), [words.calls[call.kind], call.length].filter(Boolean).join(' · '))),
    h('span', { class: 'dim call-when' }, call.when, icon('info')),
  ]
  return h('div', { class: 'calls' }, h('div', { class: 'top-tools' }, h('span', { class: 'grow' }), deco(['filter'])), title(words.recents),
    h('ol', null,
      live.map((call) => h('li', { key: call.id, class: call.kind }, h('div', { class: 'call-row' }, row(call)))),
      visible(app, items).map((call) => {
        const open = path === call.id
        return h('li', { key: call.id, class: `${call.kind} ${open ? 'open' : ''}` },
          call.body?.length ? h('button', { class: 'call-row', 'data-do': 'open', 'data-id': call.id, 'aria-expanded': String(open) }, row(call)) : h('div', { class: 'call-row' }, row(call)),
          open && h('div', { class: 'call-body letter' }, call.kind === 'voicemail' && wave(call.name + call.when), prose(app, call)))
      })),
    tabBar([['clock', words.recents, { 'data-do': 'open', 'data-id': 'phone' }, true], ['person', words.contacts], ['keypad', words.keypad]], 'search'))
}

/** 음성 메시지의 소리 모양. 이름에서 만들어서 늘 같다. */
function wave(seed) {
  let n = [...seed].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7)
  const bars = Array.from({ length: 44 }, (_, i) => {
    n = (n * 137 + 41) % 9973
    const tall = 3 + (n % 15) * (0.35 + 0.65 * Math.abs(Math.sin(i / 5)))
    return `M${i * 5 + 2} ${(16 - tall / 2).toFixed(1)}v${tall.toFixed(1)}`
  })
  return h('svg', { class: 'wave', viewBox: '0 0 222 32', 'aria-hidden': 'true' }, h('path', { d: bars.join('') }))
}

function calendar(app, path, { items }) {
  const { s, ui, words, story } = app
  const now = clock(s)
  const today = parts(now)
  const picked = path === 'calendar' ? null : app.game.items.get(path)
  const { y, m } = ui.month ?? (picked?.at !== undefined ? parts(picked.at) : today)
  const events = visible(app, items).filter((e) => parts(e.at).y === y && parts(e.at).m === m).sort((a, b) => a.at - b.at)
  const first = parts(Date.UTC(y, m, 1) / 60000).w
  const days = parts(Date.UTC(y, m + 1, 0) / 60000).d
  const cells = Array.from({ length: Math.ceil((first + days) / 7) * 7 }, (_, i) => i - first + 1)
  return h('div', { class: 'calendar-app' },
    h('header', { class: 'nav' }, glassBack(app, words.home, yearName(story.lang, y)),
      h('span', { class: 'nav-title' }),
      h('div', { class: 'glass deco', role: 'group' }, h('button', { 'data-do': 'month', 'data-by': '-1', 'aria-label': words.prevMonth }, icon('back')), h('button', { 'data-do': 'month', 'data-by': '1', 'aria-label': words.nextMonth }, icon('next')), h('span', { 'aria-hidden': 'true' }, icon('plus')))),
    title(monthName(story.lang, m)),
    h('div', { class: 'grid', 'data-month': `${y}-${m + 1}` },
      weekdays(story.lang).map((name) => h('span', { class: 'weekday' }, name)),
      cells.map((d) => {
        if (d < 1 || d > days) return h('span', { class: 'cell' })
        const here = events.filter((e) => parts(e.at).d === d)
        const isToday = today.y === y && today.m === m && today.d === d
        const kids = [h('span', { class: `date ${isToday ? 'today' : ''}`, 'aria-label': isToday ? `${words.today} ${d}` : undefined }, d), here.length > 0 && h('span', { class: 'chips', 'aria-hidden': 'true' }, here.slice(0, 2).map((e) => h('i', null, e.name)))]
        return here.length
          ? h('button', { class: `cell has ${here.some((e) => e.id === path) ? 'picked' : ''}`, 'data-do': 'open', 'data-id': here[0].id }, kids)
          : h('span', { class: 'cell' }, kids)
      })),
    h('ul', { class: 'agenda' },
      !events.length && h('li', { class: 'dim' }, words.noEvents),
      events.map((e) => {
        const open = e.id === path
        const hasPin = e.spot && app.game.items.has(`map/${e.spot}`) && isShown(app.game, s, `map/${e.spot}`)
        return h('li', { key: e.id, class: open ? 'open' : '' },
          h('button', { 'data-do': 'open', 'data-id': e.id, 'aria-expanded': String(open) },
            h('span', { class: 'agenda-day' }, shortDay(story.lang, e.at)),
            h('span', { class: 'agenda-main' }, h('b', null, e.name), e.spot && e.spot !== e.name && h('span', { class: 'dim' }, e.spot)),
            h('span', { class: 'dim' }, e.allDay ? words.allDay : time(e.at))),
          open && h('div', { class: 'agenda-body' }, prose(app, e), hasPin && h('button', { class: 'text-button', 'data-do': 'open', 'data-id': `map/${e.spot}` }, icon('place'), words.seeOnMap)))
      })),
    tools(h('button', { class: 'glass worded today-button', 'data-do': 'open', 'data-id': 'calendar' }, words.today), h('span', { class: 'grow' }), deco(['calendar', 'tray'], 'big')))
}

const photoTabs = (app, on) => tabBar([['photos', app.words.library, { 'data-do': 'go', 'data-id': 'photos/~all' }, on === 'all'], ['stack', app.words.collections, { 'data-do': 'open', 'data-id': 'photos' }, on === 'albums']], 'search')

function albums(app, items) {
  const { words, game, s } = app
  return h('div', { class: 'albums' }, title(words.collections, deco(['more'])),
    h('h2', { class: 'shelf' }, words.albums, icon('next')),
    h('ul', null, visible(app, items).map((one) => {
      const open = isOpen(game, s, one.id)
      const cover = open && visible(app, one.photos)[0]
      return h('li', { key: one.id }, h('button', { class: `cover ${open ? '' : 'locked'}`, 'data-do': open ? 'open' : 'pad', 'data-id': one.id },
        cover ? img(cover.file, '') : icon(open ? 'photos' : 'lock'),
        h('span', { class: 'cover-name' }, h('b', null, one.name), h('small', null, open ? words.photoCount(visible(app, one.photos).length) : words.locked))))
    })),
    photoTabs(app, 'albums'))
}

const grid = (app, photos) => h('ul', { class: 'tiles' }, photos.map((p) => h('li', { key: p.id }, h('button', { 'data-do': 'open', 'data-id': p.id }, img(p.file, p.name, { loading: 'lazy' })))))

/** 열린 앨범의 사진을 모두 모아 보여 준다. */
function library(app, items) {
  const all = visible(app, items).filter((one) => isOpen(app.game, app.s, one.id)).flatMap((one) => visible(app, one.photos))
  return h('div', { class: 'album' }, h('header', { class: 'app-head' }, h('div', null, h('h1', null, app.words.library), h('p', { class: 'under' }, app.words.photoCount(all.length))), deco(['filter'])), grid(app, all), photoTabs(app, 'all'))
}

function album(app, one) {
  if (!isOpen(app.game, app.s, one.id)) return locked(app, one.id, one.name)
  const photos = visible(app, one.photos)
  return h('div', { class: 'album' }, nav(app, app.words.collections, null, deco(['more'])),
    h('header', { class: 'app-head' }, h('div', null, h('h1', null, one.name), h('p', { class: 'under' }, one.date ?? app.words.photoCount(photos.length)))),
    grid(app, photos))
}

function photo(app, one) {
  const { name, photos, date } = app.game.items.get(one.album)
  const list = visible(app, photos)
  return h('div', { class: 'viewer' },
    nav(app, name, h('div', { class: 'glass photo-name' }, h('h1', null, one.name), h('small', null, date ?? name)), deco(['more'])),
    h('div', { class: 'frame', key: one.id }, img(one.file, one.name)),
    h('div', { class: 'viewer-text' }, one.text && h('p', null, one.text), prose(app, one)),
    h('ul', { class: 'strip' }, list.map((p) => h('li', { key: p.id }, h('button', { 'data-do': 'open', 'data-id': p.id, 'aria-label': p.name, 'aria-current': p === one ? 'true' : undefined }, img(p.file, ''))))),
    tools(deco(['share'], 'big'), h('span', { class: 'grow' }), deco(['heart', 'info', 'sliders'], 'big'), h('span', { class: 'grow' }), deco(['trash'], 'big')))
}

/** 목록에 보일 첫 줄 */
const opening = (app, item) => {
  const flat = (body) => body.flatMap((step) => (step.k === 'if' ? flat(branchOf(app.s, step)) : step.k === 'button' || step.k === 'image' || !step.text ? [] : [step.text]))
  return flat(item.body ?? [])[0] ?? ''
}

function noteList(app, items) {
  const { words } = app
  const notes = visible(app, items)
  const kept = notes.filter((n) => n.deleted === undefined)
  const deleted = notes.length - kept.length
  const pinned = kept.filter((n) => n.pinned), rest = kept.filter((n) => !n.pinned)
  return h('div', { class: 'note-list' }, h('div', { class: 'top-tools' }, h('span', { class: 'grow' }), deco(['more'])), title(words.apps.notes), h('p', { class: 'under' }, words.notesTotal(kept.length)),
    pinned.length > 0 && [h('h2', { class: 'group-name' }, words.pinned), h('ul', { class: 'papers' }, pinned.map((one) => paper(app, one)))],
    rest.length > 0 && [pinned.length > 0 && h('h2', { class: 'group-name' }, words.apps.notes), h('ul', { class: 'papers' }, rest.map((one) => paper(app, one)))],
    deleted > 0 && h('div', { class: 'papers' }, h('button', { class: 'trash-row', 'data-do': 'go', 'data-id': 'notes/~deleted' }, icon('trash'), words.deleted, h('span', { class: 'dim' }, deleted), icon('next'))),
    tools(searchBar(app), deco(['compose'], 'big')))
}

function paper(app, one) {
  const open = isOpen(app.game, app.s, one.id)
  const day = one.deleted !== undefined ? app.words.deletedOn(one.deleted) : one.date
  return h('li', { key: one.id }, h('button', { class: 'paper', 'data-do': open ? 'open' : 'pad', 'data-id': one.id },
    h('b', null, one.name),
    h('span', { class: 'paper-line' }, !open && icon('lock'), day && h('span', { class: 'paper-date' }, day), h('span', { class: 'dim' }, open ? opening(app, one) : app.words.locked))))
}

function deletedNotes(app, items) {
  return h('div', { class: 'note-list deleted' }, nav(app, app.words.apps.notes), title(app.words.deleted),
    h('ul', { class: 'papers' }, visible(app, items).filter((n) => n.deleted !== undefined).map((one) => paper(app, one))))
}

function note(app, one) {
  if (!isOpen(app.game, app.s, one.id)) return locked(app, one.id, one.name)
  return h('article', { class: `note ${one.deleted !== undefined ? 'torn' : ''}` },
    nav(app, one.deleted !== undefined ? app.words.deleted : app.words.apps.notes, null, deco(['share', 'more'])),
    h('p', { class: 'note-date' }, one.deleted !== undefined ? app.words.deletedOn(one.deleted) : one.date),
    h('h1', null, one.name),
    prose(app, one),
    tools(deco(['list', 'clip', 'pen'], 'big'), h('span', { class: 'grow' }), deco(['compose'], 'big')))
}

function map(app, path, own) {
  const { words, game, s } = app
  const pins = visible(app, own.items)
  const picked = pins.find((p) => p.id === path)
  return h('div', { class: 'map-app' }, h('h1', { class: 'sr-only' }, words.apps.map),
    h('div', { class: 'map' },
      own.picture ? img(own.picture, '') : streets(app.story.title),
      pins.map((p) => h('button', { key: p.id, class: `pin ${p === picked ? 'picked' : ''} ${p.x > 62 ? 'left' : ''}`, style: `left:${p.x}%;top:${p.y}%`, 'data-do': 'open', 'data-id': p.id }, icon('place'), h('span', null, p.name)))),
    h('div', { class: 'place' }, h('i', { class: 'grabber' }),
      !picked && h('div', { class: 'map-search', 'aria-hidden': 'true' }, icon('search'), h('span', { class: 'grow' }, words.apps.map), icon('mic')),
      picked
        ? [h('div', { class: 'place-head' }, h('h2', null, picked.name), h('button', { class: 'round-close', 'data-do': 'back', 'aria-label': words.close }, icon('close'))), prose(app, picked)]
        : [h('h2', null, words.places), h('ul', { class: 'places' }, pins.map((p) => h('li', { key: p.id }, h('button', { 'data-do': 'open', 'data-id': p.id }, h('span', { class: 'place-dot' }, icon('place')), p.name))))]))
}

/** 직접 그린 지도가 없을 때 쓰는 거리. 제목에서 만들어서 작품마다 다르고 늘 같다. */
function streets(seed) {
  let n = [...seed].reduce((sum, c) => (sum * 33 + c.charCodeAt(0)) % 99991, 11)
  const roll = (low, high) => {
    n = (n * 7919 + 104729) % 99991
    return low + (n % 1000) / 1000 * (high - low)
  }
  const across = [48, 120, 188, 262, 330, 402].map((y) => ({ y: y + roll(-14, 14), tilt: roll(-26, 26) }))
  const down = [44, 112, 176, 246, 316].map((x) => ({ x: x + roll(-12, 12), tilt: roll(-22, 22) }))
  const river = `M-10 ${roll(150, 250)}C90 ${roll(120, 280)} 210 ${roll(220, 380)} 370 ${roll(280, 400)}`
  return h('svg', { class: 'streets', viewBox: '0 0 360 440', 'aria-hidden': 'true' },
    h('path', { class: 'park', d: `M${down[2].x + 8} ${across[0].y + 12}l${roll(44, 58)} 4 -2 ${roll(44, 54)} -${roll(44, 56)} -3z` }),
    h('path', { class: 'river', d: river }),
    h('path', { class: 'road', d: [...across.map((r) => `M-5 ${r.y}L365 ${r.y + r.tilt}`), ...down.map((r) => `M${r.x} -5L${r.x + r.tilt} 445`)].join('') }),
    h('path', { class: 'lane', d: Array.from({ length: 16 }, () => { const x = roll(10, 340), y = roll(10, 420); return n % 2 ? `M${x} ${y}h${roll(18, 52)}` : `M${x} ${y}v${roll(18, 52)}` }).join('') }),
    h('path', { class: 'rail', d: `M${roll(-10, 60)} 445C${roll(80, 140)} 300 ${roll(180, 260)} 160 ${roll(300, 360)} -5` }))
}

// ── 통화 ──

function callScreen(app) {
  const { s, words, game, now } = app
  const { from, active, lines: said, since } = s.call
  const seconds = Math.max(0, Math.floor((now - since) / 1000))
  const asked = choices(game, s).filter((c) => c.place === 'call')
  return h('section', { class: `call ${active ? 'active' : 'ringing'} ${skin(app, 'phone')}`, key: 'call', role: 'dialog', 'aria-label': from },
    h('p', { class: 'call-state', role: 'status' }, active ? `${words.onCall} ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : words.ringing),
    h('h1', null, from),
    h('div', { class: 'voices', 'aria-live': 'polite', 'data-stick': 'call' }, said.map((line, i) => h('p', { key: `v${i}`, class: `letter ${line.from === 'me' ? 'mine' : ''} ${i === said.length - 1 ? 'latest' : ''}` }, line.text))),
    asked.map(optionButtons),
    h('div', { class: 'call-buttons' }, active
      ? h('button', { class: 'red', 'data-do': 'hangup' }, h('i', null, icon('hangup')), words.hangup)
      : [h('button', { class: 'red', 'data-do': 'decline' }, h('i', null, icon('hangup')), words.decline), h('button', { class: 'green', 'data-do': 'answer' }, h('i', null, icon('phone')), words.answer)]))
}

// ── 엔딩, 도감, 메뉴 ──

function endingScreen(app) {
  const { s, story, words, ui } = app
  if (s.ending === 'trial') {
    return h('main', { class: 'ending', key: 'ending', tabindex: '-1', 'data-stage': true },
      h('div', { class: 'ending-text' }, h('p', { class: 'dim' }, words.trialEnd), (story.trial ?? []).map((line) => h('p', { class: `letter ${line ? '' : 'gap'}` }, line))),
      h('div', { class: 'ending-buttons' }, h('button', { 'data-do': 'restart' }, ui.confirm === 'restart' ? words.restartSure : words.restart)))
  }
  const ending = story.endings[s.ending]
  return h('main', { class: 'ending', key: 'ending', tabindex: '-1', inert: Boolean(ui.sheet), 'data-stage': true, 'data-ending': s.ending },
    ending.picture && h('div', { class: 'ending-picture' }, img(ending.picture, '')),
    h('div', { class: 'ending-text' },
      h('p', { class: 'dim' }, words.ending(s.ending + 1)),
      h('h1', { class: 'letter' }, ending.name),
      ending.body.map((line) => h('p', { class: `letter ${line ? '' : 'gap'}` }, line))),
    h('div', { class: 'ending-buttons' },
      h('button', { class: 'main', 'data-do': 'card' }, words.card),
      h('button', { 'data-do': 'rewind' }, words.rewind),
      h('button', { 'data-do': 'sheet', 'data-sheet': 'gallery' }, `${words.gallery} ${words.galleryCount(app.found.size, story.endings.length)}`),
      h('button', { 'data-do': 'restart' }, ui.confirm === 'restart' ? words.restartSure : words.restart)))
}

const SHEETS = {
  menu(app) {
    const { words, stories, story, ui, code, storage } = app
    return [
      stories.length > 1 && h('section', null, h('h3', null, words.language),
        h('div', { class: 'segments' }, stories.map((one) => h('button', { key: one.lang, 'data-do': 'lang', 'data-lang': one.lang, 'aria-pressed': String(one.lang === story.lang) }, one.lang === 'ko' ? '한국어' : 'English'))),
        ui.confirm?.startsWith('lang') && h('p', { role: 'alert' }, words.languageWarn)),
      h('section', null, h('h3', null, words.speed),
        h('div', { class: 'segments' }, Object.entries(words.speeds).map(([n, name]) => h('button', { key: n, 'data-do': 'speed', 'data-speed': n, 'aria-pressed': String(ui.speed === Number(n)) }, name)))),
      h('section', null, h('h3', null, words.keep),
        h('p', { class: storage ? 'dim' : '' }, storage ? words.keepHelp : words.noStorage),
        h('p', { class: 'code-text', tabindex: '0', 'data-code': true }, code()),
        h('div', { class: 'row' },
          h('button', { 'data-do': 'copy', 'data-what': 'code' }, ui.copied === 'code' ? words.copied : words.copyCode),
          h('button', { 'data-do': 'copy', 'data-what': 'link' }, ui.copied === 'link' ? words.copied : words.copyLink)),
        ui.copied === 'failed' && h('p', { role: 'alert' }, words.copyFailed)),
      h('section', { class: 'menu-links' },
        h('button', { 'data-do': 'look' }, words.wallpaper, icon('next')),
        h('button', { 'data-do': 'sheet', 'data-sheet': 'code' }, words.enterCode, icon('next')),
        story.endings.length > 0 && h('button', { 'data-do': 'sheet', 'data-sheet': 'gallery' }, `${words.gallery} ${words.galleryCount(app.found.size, story.endings.length)}`, icon('next')),
        h('button', { 'data-do': 'restart' }, ui.confirm === 'restart' ? words.restartSure : words.restart)),
    ]
  },
  code({ words, ui }) {
    return h('form', { 'data-do': 'load', class: 'load' },
      h('textarea', { name: 'code', rows: '5', 'aria-label': words.codeBox, placeholder: words.codeBox, autocapitalize: 'off', spellcheck: 'false', autofocus: true }),
      ui.badCode && h('p', { role: 'alert' }, words.badCode),
      h('button', { class: 'main' }, words.load))
  },
  gallery({ words, story, found }) {
    return h('ol', { class: 'gallery' }, story.endings.map((ending, i) => h('li', { key: String(i), class: found.has(i) ? 'found' : '' },
      h('span', { class: 'gallery-number' }, i + 1),
      h('span', null, h('b', null, found.has(i) ? ending.name : words.notFound), ending.hint && h('span', { class: 'dim' }, ending.hint)))))
  },
  card({ words, ui, story, found }) {
    return [
      ui.card && h('img', { class: 'card', src: ui.card, alt: `${story.title}. ${words.cardLine(found.size, story.endings.length)}` }),
      h('p', { class: 'dim' }, words.cardHelp),
      h('div', { class: 'row' }, h('button', { class: 'main', 'data-do': 'save-card' }, words.saveCard), ui.canShare && h('button', { 'data-do': 'share-card' }, words.shareCard)),
    ]
  },
}

function sheet(app) {
  const { ui, words } = app
  const names = { menu: words.menu, code: words.enterCode, gallery: words.gallery, card: words.card }
  return h('section', { class: 'sheet', key: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': names[ui.sheet] },
    h('header', { class: 'sheet-head' }, h('h2', null, names[ui.sheet]), h('button', { class: 'round-close', 'data-do': 'close-sheet', 'aria-label': words.close }, icon('close'))),
    h('div', { class: 'sheet-body', key: ui.sheet }, SHEETS[ui.sheet](app)))
}
