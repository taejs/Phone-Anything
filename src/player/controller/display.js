import { clock } from '../../engine.js'
import { encode } from '../../save.js'
import { render } from '../dom.js'
import { cancelTalk, current } from '../dialogue.js'
import { view } from '../views.js'
import { lockDay, time, WORDS } from '../words.js'
import { appNames } from '../registry.js'
import { snapshot } from './storage.js'

export function draw(p) {
  const { root, game, story, s, ui, look, now, stories, skins, found, dev, said, kept, store } = p
  if (ui.talk?.pending && !current(p)) cancelTalk(p)
  const words = { ...WORDS[story.lang], apps: appNames(story.lang) }
  const notices = root.querySelector('.notices')
  const oldTop = notices?.offsetTop
  render(root, view({
    game, story, s, ui, look, clockText: time(clock(s)), dayText: lockDay(story.lang, clock(s)), now, stories, skins, found, dev, said, words,
    saved: Boolean(kept?.log?.length || kept?.t > 3000), storage: store.works, code: () => encode(snapshot(p), p.language),
  }))
  follow(root)
  // 같은 알림에 한 줄이 더 붙을 때도 위로 부드럽게 밀어 올린다.
  if (notices?.isConnected && oldTop !== notices.offsetTop && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const shift = oldTop - notices.offsetTop
    notices.animate([{ translate: `0 ${shift}px` }, { translate: 'none' }], { duration: 260, easing: 'ease-out', composite: 'add' })
  }
  document.documentElement.lang = story.lang
  document.title = story.title
}

// 대화는 맨 아래를 따라간다. 플레이어가 위로 올려 읽는 동안에만 멈추고, 다시 내려오면 이어서 따라간다.
/** @type {WeakMap<Element, {top: number, away: boolean}>} */
const reading = new WeakMap()
function follow(root) {
  for (const el of root.querySelectorAll('[data-stick]')) {
    if (reading.get(el)?.away) continue
    el.scrollTop = el.scrollHeight
    reading.set(el, { top: el.scrollTop, away: false })
  }
}

export function trackScroll(root) {
  root.addEventListener('scroll', ({ target }) => {
    const el = /** @type {HTMLElement} */ (target)
    if (!el.dataset?.stick) return
    const { top = 0, away = false } = reading.get(el) ?? {}
    const atEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 40
    reading.set(el, { top: el.scrollTop, away: !atEnd && (away || el.scrollTop < top - 4) })
  }, true)
  // 그림이 늦게 와서 길이가 늘거나 자판이 올라와 창이 줄어도 마지막 말이 보여야 한다
  root.addEventListener('load', () => follow(root), true)
  addEventListener('resize', () => follow(root))
}

/** 화면이 바뀌면 낭독기와 키보드가 새 화면의 처음에서 시작하게 한다. */
export function land(p) {
  draw(p)
  const target = p.root.querySelector('[autofocus]') ?? p.root.querySelector('.sheet, .pad') ?? p.root.querySelector('[data-stage]')
  if (target && !target.hasAttribute('tabindex') && !/^(INPUT|TEXTAREA|BUTTON)$/.test(target.tagName)) target.setAttribute('tabindex', '-1')
  if (target instanceof HTMLElement) target.focus({ preventScroll: true })
}
