// 이야기 상태를 화면으로 바꾼다. 상태를 바꾸지 않는다.
// 누를 수 있는 것에는 모두 data-do가 있고, main.js가 그것만 듣는다. 자동 플레이도 이 속성을 쓴다.

import { choices, clock, isOpen } from '../engine.js'
import { talkSettings } from './talk.js'
import { h } from './dom.js'
import { icon } from './icons.js'
import { img } from './ui.js'
import { appOf, dots, locked, optionButtons } from './bits.js'
import { dayName, time } from './words.js'
import { skin, over } from './skin.js'
import { editor, lockTime, wallpaper } from './look.js'
import { homeScreen, tile } from './home.js'
import { sceneView } from './stage.js'
import { apps } from './registry.js'

export function view(app) {
  const { ui, s } = app
  const screen = !ui.on ? 'start' : s.ending !== null ? 'ending' : !isOpen(app.game, s, '') ? 'lock' : ui.path ?? 'home'
  return [
    side(app),
    h('div', { class: window.self === window.top ? 'phone' : 'phone embedded', 'data-screen': screen, lang: app.story.lang },
      screen === 'start' ? startScreen(app)
        : screen === 'ending' ? endingScreen(app)
          : phone(app, screen),
      ui.sheet && sheet(app),
      h('div', { class: 'island', 'aria-hidden': 'true' }),
      h('div', { class: 'sr-only', role: 'status', 'aria-live': 'polite' }, app.said)),
  ]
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
      h('button', { class: 'main', 'data-do': 'start' }, saved ? words.resume : (story.stage ? words.begin : words.start)),
      saved && h('button', { 'data-do': 'restart' }, ui.confirm === 'restart' ? words.restartSure : words.restart),
      h('button', { 'data-do': 'sheet', 'data-sheet': 'code' }, words.enterCode),
      found.size > 0 && h('button', { 'data-do': 'sheet', 'data-sheet': 'gallery' }, `${words.gallery} ${words.galleryCount(found.size, story.endings.length)}`)))
}

// ── 폰 틀 ──

function appScreen(app, path) {
  const id = appOf(path)
  return isOpen(app.game, app.s, id) ? apps[id].screen(app, path, app.game.items.get(id)) : locked(app, id, app.words.apps[id])
}

function phone(app, screen) {
  const { s, ui, words, story } = app
  const locked = screen === 'lock'
  const covered = Boolean(s.call || s.stage || s.passage || ui.sheet)
  const picture = locked ? story.lock?.picture : screen === 'home' ? story.home.picture : null
  return [
    h('div', { class: `body ${locked || screen === 'home' ? 'on-picture' : skin(app, screen)}`, key: 'body', inert: covered },
      (locked || screen === 'home') && wallpaper(app, screen, picture),
      statusBar(app),
      h('main', { class: `stage in-${appOf(ui.path) ?? 'home'}`, key: screen, tabindex: '-1', 'data-stage': true },
        locked ? lockScreen(app) : screen === 'home' ? homeScreen(app) : appScreen(app, screen)),
      caption(app),
      locked
        ? h('div', { class: 'foot lock-foot', key: 'foot-lock' },
          h('button', { class: `round ${ui.torch ? 'on' : ''}`, 'data-do': 'torch', 'aria-label': words.torch, 'aria-pressed': String(ui.torch) }, icon('torch')),
          h('button', { class: 'unlock', 'data-do': 'pad', 'data-id': '' }, words.swipeUp, h('i', { class: 'bar' })),
          h('span', { class: 'round', 'aria-hidden': 'true' }, icon('camera')))
        : h('nav', { class: 'foot', key: 'foot' },
          h('button', { class: 'home-bar', 'data-do': 'home', 'aria-label': words.home, disabled: ui.path === null }, h('i', { class: 'bar' }))),
      ui.torch && locked && h('div', { class: 'beam', key: 'beam', 'aria-hidden': 'true' }),
      ui.pad && keypad(app),
      ui.look && editor(app),
      !locked && banner(app)),
    s.call && apps.phone.overlay(app),
    // 무대는 통화처럼 폰 본체 밖에 겹친다.
    s.stage && sceneView(app),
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
    h('p', { class: 'lock-day' }, app.dayText),
    lockTime(app, time(at)),
    h('ul', { class: 'notices', 'data-stick': 'notices', 'aria-live': 'polite' }, rooms.map((room) => {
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
      talkSettings(app),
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
