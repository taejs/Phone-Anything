// 한 판을 대본으로 적는다. 브라우저 없이도 누가 어느 방에서 언제 무슨 말을 하는지 읽을 수 있다.

import { act, advance, begin, choices, nextWake } from './engine.js'
import { tell } from './messages.js'

const LIMIT = 30 * 60000

/**
 * @param {import('./engine.js').Game} game
 * @param {[number, import('./engine.js').Action][]} route
 * @param {'ko'|'en'} lang
 * @param {string} title
 */
export function script(game, route, lang, title) {
  const ko = lang !== 'en'
  const out = [`\n── ${title} ──`]
  let s = begin(game)
  const write = (text, mark = ' ') => {
    const seconds = Math.floor(s.t / 1000)
    out.push(`${String(Math.floor(seconds / 60)).padStart(3)}:${String(seconds % 60).padStart(2, '0')} ${mark} ${text.replace(/\n/g, '\n         ')}`)
  }
  const room = (id) => id.replace(/^messages\//, '')
  const shown = new Set()

  /** 두 상태 사이에 화면에 새로 나온 것 */
  function news(before) {
    for (const [id, chat] of Object.entries(s.chats)) {
      for (const m of chat.log.slice(before?.chats[id].log.length ?? 0)) {
        write('mid' in m ? `[${room(id)}] [${m.mid}]` : `[${room(id)}] ${m.from}: ${m.text ?? (m.spot ? `@ ${m.spot}` : `![${m.alt}]`)}`)
      }
    }
    if (s.ending === null && (s.stage?.place ?? '') !== (before?.stage?.place ?? '')) write(s.stage ? `== ${s.stage.place || (ko ? '무대' : 'the stage')} ==` : ko ? '== 무대에서 폰으로 ==' : '== from the stage to the phone ==')
    for (const line of s.lines.slice(before?.lines.length ?? 0)) write(line.from ? `${line.from === 'me' ? (ko ? '나' : 'me') : line.from}: ${line.text}` : `(${line.text})`)
    if (s.call && s.call.run !== before?.call?.run) write(ko ? `${s.call.from}에게서 전화가 온다` : `${s.call.from} is calling`)
    for (const line of s.call?.lines.slice(before?.call?.run === s.call.run ? before.call.lines.length : 0) ?? []) write(`${ko ? '통화' : 'call'} ${line.from}: ${line.text}`)
    if (before?.call && !s.call) write(ko ? '전화가 끊긴다' : 'The call ends')
    if (s.caption && s.caption.text !== before?.caption?.text) write(`(${s.caption.text})`)
    if (s.passage && !before?.passage) write(`=== ${s.passage.text || (ko ? '시간이 지난다' : 'Time passes')} ===`)
    for (const c of choices(game, s)) {
      const options = [...c.options.map((o) => (o.kind === 'act' ? `(${o.text})` : o.text)), ...c.typed.map((o) => `type: ${o.words.join(', ')}`.trim())]
      const key = `${c.event}/${options}`
      if (shown.has(key) || !options.length) continue
      shown.add(key)
      const place = c.place === 'call' ? (ko ? '통화' : 'call') : c.place === 'stage' ? (ko ? '무대' : 'stage') : ko ? '화면 아래' : 'caption'
      write(`${c.chat ? `[${room(c.chat)}]` : place} ${options.join(' / ')}`, '?')
    }
    const changed = Object.entries(s.stats).filter(([name, value]) => before && before.stats[name] !== value)
    if (changed.length) write(changed.map(([name, value]) => `${name} ${value}`).join(', '), '#')
  }
  function flow(to) {
    for (let next = nextWake(s); s.ending === null && next !== null && next <= to; next = nextWake(s)) {
      const before = s
      s = advance(game, s, next - s.t)
      news(before)
    }
    if (s.ending === null && to < Infinity) s = advance(game, s, to - s.t)
  }

  news(null)
  for (const [t, action] of route) {
    flow(t)
    // 기다린 시간은 왼쪽 시각에 이미 보인다
    write(tell(game, [[0, action]], lang)[0], '>')
    const before = s
    s = act(game, s, action)
    news(before)
  }
  const last = s.t + LIMIT
  while (s.ending === null && nextWake(s) !== null && nextWake(s) <= last) flow(nextWake(s))
  write(s.ending === null ? (ko ? '여기서 멈춘다. 플레이어가 무언가 해야 이어진다.' : 'It stops here until the player does something.')
    : s.ending === 'trial' ? (ko ? '체험판 끝' : 'End of the trial')
      : `${ko ? '엔딩' : 'Ending'}: ${game.story.endings[s.ending].name}`, '*')
  return out.join('\n')
}
