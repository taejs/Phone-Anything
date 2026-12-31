import { encode } from '../save.js'
import { isStock, variables } from '../theme.js'
import { actions, bindActions, resume, startOver, useCode } from './controller/actions.js'
import { draw, trackScroll } from './controller/display.js'
import { flow, startClock } from './controller/flow.js'
import { bindGestures } from './controller/gestures.js'
import { createPlayer, readLink, save, snapshot } from './controller/storage.js'

const root = /** @type {HTMLElement} */ (document.getElementById('app'))
const p = createPlayer(root, window.PHONE_ANYTHING, new URLSearchParams(location.search))
const DO = actions(p)
trackScroll(root)
bindActions(root, p.ui, DO)
bindGestures(p, DO)

const persist = () => save(p)
setInterval(persist, 5000)
addEventListener('pagehide', persist)
document.addEventListener('visibilitychange', persist)

// 글을 쓰면서 보거나, 영상을 찍거나, 자동으로 플레이할 때 쓰는 손잡이
Object.assign(window, {
  phoneAnything: {
    get story() { return p.story },
    get state() { return p.s },
    get now() { return p.now },
    get path() { return p.ui.path },
    get code() { return encode(snapshot(p), p.language) },
    get log() { return p.log },
    get speed() { return p.ui.speed },
    set speed(n) { p.ui.speed = n },
    pause() { p.manual = true },
    resume() { p.manual = false },
    advance(ms) {
      flow(p, ms, true)
      draw(p)
    },
    setTheme(theme) {
      // index.html의 :root 규칙을 고친다. 테마를 입은 앱 안의 자막(.skin-0)도 같은 규칙을 쓴다.
      const rules = /** @type {CSSStyleRule[]} */ ([...document.querySelector('style').sheet.cssRules])
      const phone = rules.find((rule) => rule.selectorText?.startsWith(':root'))
      document.documentElement.classList.toggle('stock', isStock(theme))
      for (const [name, value] of Object.entries(variables(theme))) phone.style.setProperty(name, value)
    },
    load: (text) => useCode(p, text),
    restart: () => startOver(p),
  },
})

readLink(p)
if (p.dev && p.kept) resume(p, p.kept)
else draw(p)
startClock(p)
