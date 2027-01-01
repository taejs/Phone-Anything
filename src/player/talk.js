import { canTalk } from '../engine.js'
import { MAX_TEXT } from '../llm.js'
import { h } from './dom.js'
import { icon } from './icons.js'

export function talkSettings({ story, ui }) {
  const { talk } = ui
  if (!story.llm || !talk) return
  const ko = story.lang === 'ko'
  const { auth, url } = story.llm
  const host = new URL(url).host
  const label = ko ? 'API 키' : 'API key'
  const clear = talk.remembered && h('button', { type: 'button', 'data-do': 'forget-key' }, ko ? '키 지우기' : 'Clear key')
  return h('section', { class: 'talk-settings' },
    h('h3', null, ko ? 'AI 대화' : 'AI chat'),
    h('p', { class: 'dim' }, ko
      ? `보내기를 누르면 이 방의 대화, 인물 설정, 현재 선택지${auth === 'player' ? '와 키' : ''}가 ${host}로 전송됩니다.`
      : `Sending shares this room’s conversation, persona, current choices${auth === 'player' ? ' and key' : ''} with ${host}.`),
    talk.on ? h('div', { class: 'row' }, h('button', { 'data-do': 'ai-off' }, ko ? '끄기' : 'Turn off'), clear)
      : h('form', { 'data-do': 'ai-on', method: 'post', autocomplete: 'off' },
        auth === 'player' && h('input', { type: 'password', id: 'key', autocomplete: 'off', 'aria-label': label,
          placeholder: talk.remembered ? (ko ? '이 탭에 기억한 키 쓰기' : 'Use key saved in this tab') : label }),
        h('label', null, h('input', { type: 'checkbox', name: 'agree', required: true }), ko ? '전송에 동의합니다' : 'I agree to send this data'),
        h('div', { class: 'row' }, h('button', { class: 'main' }, ko ? '켜기' : 'Turn on'), clear),
        talk.error === 'consent' && h('p', { role: 'alert' }, ko ? '키를 입력하고 전송에 동의해 주세요.' : 'Enter a key and agree to send.')))
}

export const talking = (app, id) => app.ui.talk?.on && canTalk(app.game, app.s, id)

export function turnLimit({ story, s, ui }, item) {
  if (ui.talk?.on && item.persona && s.turns >= story.llm?.maxTurns) {
    return h('span', { class: 'talk-error', role: 'status' }, story.lang === 'ko' ? '이번 판의 AI 대화를 다 썼어요.' : 'You’ve used all AI turns for this playthrough.')
  }
}

export function talkForm(app, id) {
  const { talk } = app.ui
  const ko = app.story.lang === 'ko'
  const error = talk.error === 'text' ? (ko ? '키는 빼고 짧게 써 주세요.' : 'Leave out keys and shorten your message.')
    : (ko ? '답을 받지 못했어요. 다시 보내거나 선택지를 골라 주세요.' : 'No reply. Try again or pick a choice.')
  return [
    talk.error && h('p', { class: 'talk-error', role: 'status' }, error),
    h('form', { class: 'talk-form', key: id, 'data-do': 'dialogue', 'data-id': id },
      h('input', { name: 'text', placeholder: app.words.write, 'aria-label': app.words.write, autocomplete: 'off', enterkeyhint: 'send', maxlength: String(MAX_TEXT), readonly: Boolean(talk.pending) }),
      h('button', { class: 'send', disabled: Boolean(talk.pending), 'aria-label': app.words.send }, icon('send'))),
  ]
}
