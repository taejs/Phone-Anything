import { canType, choices, clock, isOpen } from '../../../engine.js'
import { talking, talkForm, turnLimit } from '../../talk.js'
import { h } from '../../dom.js'
import { icon } from '../../icons.js'
import { deco, img, lines, nav, searchBar, title, tools } from '../../ui.js'
import { dots, locked, optionButtons, visible, how } from '../../bits.js'
import { shortDay, time } from '../../words.js'

export function screen(app, path, { items }) {
  return path === 'messages' ? chatList(app, items) : chatRoom(app, app.game.items.get(path))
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
  const pins = rows.filter(({ chat }) => chat.pinned)
  return h('div', { class: 'chat-list' }, h('div', { class: 'top-tools' }, deco(['filter'])), title(words.apps.messages),
    pins.length > 0 && h('ul', { class: 'pins', 'aria-label': words.pinned }, pins.map(({ chat }) => {
      const { unread } = s.chats[chat.id]
      return h('li', { key: chat.id }, h('button', how(app, chat), face(chat),
        h('span', { class: 'pin-name' }, unread > 0 && h('i', { class: 'unread', role: 'img', 'aria-label': words.unread(unread) }), !isOpen(game, s, chat.id) && icon('lock'), h('b', null, chat.name))))
    })),
    h('ul', { class: 'rows' }, rows.filter(({ chat }) => !chat.pinned).map(({ chat, last, when }) => {
      const { unread } = s.chats[chat.id]
      const open = isOpen(game, s, chat.id)
      return h('li', { key: chat.id }, h('button', how(app, chat),
        h('span', { class: 'chat-dot' }, unread > 0 && h('i', { class: 'unread', role: 'img', 'aria-label': words.unread(unread) })),
        face(chat),
        h('span', { class: 'chat-main' },
          h('span', { class: 'chat-name' }, h('b', null, chat.name), isGroup(chat) && h('span', { class: 'dim' }, chat.with.length + 1), h('span', { class: 'chat-when' }, when, icon(open ? 'next' : 'lock'))),
          h('span', { class: 'preview' }, !open ? words.locked : s.chats[chat.id].typing ? words.typing : last?.text ?? last?.spot ?? (last?.img ? words.picture : words.newChat)))))
    })),
    tools(searchBar(app.words.search), deco(['compose'], 'big')))
}

/** 방 이름이 with 안에 있으면 둘이서 쓰는 방이다. 폰을 바꿔 쥐어서 왼쪽에 두 사람이 나오는 경우다. */
const isGroup = (chat) => chat.with.length > 1 && !chat.with.includes(chat.name)

const face = (chat) => h('span', { class: `face ${isGroup(chat) ? 'group' : ''}`, 'aria-hidden': 'true' }, chat.picture ? img(chat.picture, '') : [...chat.name][0])

function chatRoom(app, chat) {
  const { s, words, game, now } = app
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
  const typing = room.typing ?? (app.ui.talk?.pending?.chat === chat.id ? chat.with[0] ?? chat.name : null)
  return h('div', { class: `room ${chat.accent ? 'accented' : ''}` },
    nav(app.words, words.apps.messages, h('div', { class: 'nav-face' }, face(chat), h('h1', { class: 'glass' }, chat.name, isGroup(chat) && h('small', null, chat.with.length + 1), icon('next')))),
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
      typing && h('div', { class: 'message first last', key: 'typing' },
        chat.with.length > 1 && h('span', { class: 'speaker' }, typing),
        h('p', { class: 'bubble typing', 'aria-label': words.typingBy(typing) }, dots()))),
    h('div', { class: 'reply' },
      asked.map(optionButtons),
      turnLimit(app, chat),
      talking(app, chat.id) ? talkForm(app, chat.id) : free
        ? h('form', { 'data-do': 'type', 'data-id': chat.id }, h('span', { class: 'glass round-button', 'aria-hidden': 'true' }, icon('plus')), h('input', { name: 'text', placeholder: words.write, 'aria-label': words.write, autocomplete: 'off', enterkeyhint: 'send', maxlength: '200' }), h('button', { class: 'send', 'aria-label': words.send }, icon('send')))
        : h('div', { class: 'no-type' }, h('span', { class: 'glass round-button', 'aria-hidden': 'true' }, icon('plus')), h('p', { class: 'glass nothing' }, asked.length ? words.pickOne : words.nothingToSay))))
}
