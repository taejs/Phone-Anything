import { choices, clock } from '../../../engine.js'
import { h } from '../../dom.js'
import { icon } from '../../icons.js'
import { deco, tabBar, title } from '../../ui.js'
import { optionButtons, prose, visible } from '../../bits.js'
import { shortDay, time } from '../../words.js'
import { skin } from '../../skin.js'

/** 통화 기록. 세로줄 하나에 종류 아이콘이 매달린다. */
export function screen(app, path, { items }) {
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

export function callScreen(app) {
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
