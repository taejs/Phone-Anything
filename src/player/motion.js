// 화면이 바뀔 때의 움직임. iOS 26을 녹화해 프레임마다 잰 위치에 스프링을 맞춘 값이다.
// 떠나는 화면은 복제본(유령)을 만들어 움직이고, 진짜 화면은 처음부터 누를 수 있다.

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** 0에서 1로 가는 스프링. response는 한 번 흔들리는 데 걸리는 초, damping이 1이면 넘치지 않는다. */
export function spring(t, response, damping = 1) {
  if (t <= 0) return 0
  const w = (2 * Math.PI) / response
  if (damping >= 1) return 1 - Math.exp(-w * t) * (1 + w * t)
  const d = w * Math.sqrt(1 - damping * damping)
  return 1 - Math.exp(-damping * w * t) * (Math.cos(d * t) + ((damping * w) / d) * Math.sin(d * t))
}
const STEPS = 30
/** 스프링을 잘게 나눈 키프레임으로 옮긴다. draw는 지난 초를 받아 스타일을 돌려준다. */
const play = (el, seconds, draw, more = {}) => el.animate(Array.from({ length: STEPS + 1 }, (_, i) => draw((seconds * i) / STEPS, i === STEPS)), { duration: seconds * 1000, easing: 'linear', ...more })
const mix = (a, b, p) => a + (b - a) * p

function copy(el) {
  const twin = /** @type {HTMLElement} */ (el.cloneNode(true))
  twin.classList.add('ghost')
  twin.setAttribute('aria-hidden', 'true')
  twin.inert = true
  return twin
}
/** 복제본은 처음으로 올라가 있으므로 원래 자리를 적어 두었다가 내려 준다. */
function scrolls(el) {
  const all = (root) => [root, ...root.querySelectorAll('.stage, .log, .strip, .slides')]
  const spots = all(el).map(({ scrollTop, scrollLeft }) => ({ scrollTop, scrollLeft }))
  return (twin) => all(twin).forEach((one, i) => Object.assign(one, spots[i]))
}

const iconOf = (body, app) => body.querySelector(`[data-do="open"][data-id="${app}"] .app-icon`)

/** 폰 안에서의 자리 */
function spot(el, phone) {
  const a = el.getBoundingClientRect(), b = phone.getBoundingClientRect()
  return { x: a.left - b.left - phone.clientLeft, y: a.top - b.top - phone.clientTop, w: a.width, h: a.height }
}
/** 폰만 한 화면을 네모 r에 맞게 줄이고 아래쪽을 잘라 낸 모양 */
const shape = (r, W, H, round) => {
  const scale = r.w / W
  return { transform: `translate(${r.x}px, ${r.y}px) scale(${scale})`, clipPath: `inset(0 0 ${Math.max(0, H - r.h / scale)}px 0 round ${round / scale}px)`, transformOrigin: '0 0' }
}
/** 창 뒤의 홈. 배경은 그대로 화면을 채우고 아이콘만 살짝 물러난다. */
function behind(body, seconds, draw) {
  const blur = (p) => `blur(${mix(0, 18, p)}px) brightness(${mix(1, 0.8, p)})`
  const moves = [['.wallpaper', 1.12], ['.stage', 0.93]].map(([part, scale]) => play(body.querySelector(part), seconds, (t) => ({ filter: blur(draw(t)), transform: `scale(${mix(1, scale, draw(t))})` })))
  return Promise.allSettled(moves.map((one) => one.finished))
}

/**
 * 화면을 바꾸고, 바뀐 만큼 움직인다.
 * @param {HTMLElement} root
 * @param {{from: string | null, to: string | null, still: boolean, pulled?: number, inline?: boolean}} how from과 to는 null이면 홈
 * @param {() => void} change 화면을 실제로 바꾸는 일
 */
export function move(root, { from, to, still, inline, pulled = 0 }, change) {
  const phone = /** @type {HTMLElement} */ (root.querySelector('.phone'))
  const body = /** @type {HTMLElement} */ (phone?.querySelector('.body'))
  if (!body || still || calm() || from === to || !body.animate) return change()
  phone.querySelectorAll('.ghost').forEach((el) => el.remove())
  const W = phone.clientWidth, H = phone.clientHeight
  const app = (path) => path?.split('/')[0]

  if (from === null || to === null) {
    const opening = from === null
    const icon = opening ? iconOf(body, app(to)) : null
    const rect = icon && spot(icon, phone)
    const ghost = copy(body)
    const tiles = icon && copy(icon)
    const settle = scrolls(body)
    change()
    phone.append(ghost)
    settle(ghost)
    if (opening) {
      ghost.style.zIndex = '-1'
      behind(ghost, 0.5, (t) => spring(t, 0.34)).then(() => ghost.remove())
      if (!rect || !tiles) return void body.animate([{ opacity: 0, transform: 'scale(.92)' }, {}], { duration: 260, easing: 'ease-out' })
      const hidden = iconOf(ghost, app(to))
      if (hidden) hidden.style.visibility = 'hidden'
      tiles.classList.add('window-icon')
      body.append(tiles)
      play(tiles, 0.5, (t) => ({ opacity: 1 - Math.min(1, t / 0.13) })).finished.then(() => tiles.remove(), () => tiles.remove())
      play(body, 0.5, (t, end) => {
        if (end) return { transform: 'none', clipPath: 'inset(0 0 0 0 round 0px)', transformOrigin: '0 0' }
        const wide = spring(t, 0.28), tall = spring(t, 0.36, 0.95)
        const w = mix(rect.w, W, wide), h = mix(rect.h, H, tall)
        return shape({ x: mix(rect.x + rect.w / 2, W / 2, tall) - w / 2, y: mix(rect.y, 0, tall), w, h }, W, H, mix(rect.w * 0.27, 52, wide))
      })
      return
    }
    ghost.style.transform = ''
    body.style.transform = body.style.clipPath = ''
    const target = iconOf(body, app(from))
    behind(body, 0.55, (t) => 1 - spring(Math.max(0, t - 0.06), 0.42))
    if (!target) return void ghost.animate([{}, { opacity: 0, transform: 'scale(.8)' }], { duration: 240, easing: 'ease-in' }).finished.then(() => ghost.remove(), () => ghost.remove())
    const home = spot(target, phone)
    const tile = copy(target)
    tile.classList.add('window-icon')
    ghost.append(tile)
    target.style.visibility = 'hidden'
    play(tile, 0.46, (t) => ({ opacity: Math.min(1, Math.max(0, (t - 0.12) / 0.11)) }))
    const s0 = 1 - pulled * 0.45
    const start = { w: W * s0, h: H * s0, x: (W * (1 - s0)) / 2, y: H * (1 - s0) * 0.35 }
    const done = () => {
      ghost.remove()
      target.style.visibility = ''
    }
    play(ghost, 0.46, (t) => {
      const wide = spring(t, 0.4), tall = spring(t, 0.34, 0.92)
      const w = mix(start.w, home.w, wide), h = Math.max(mix(start.h, home.h, tall), home.h * 0.98)
      return shape({ x: mix(start.x + start.w / 2, home.x + home.w / 2, wide) - w / 2, y: mix(start.y, home.y, tall), w, h }, W, H, mix(52, home.w * 0.27, wide))
    }).finished.then(done, done)
    return
  }

  // 같은 자리에서 내용만 바뀌는 앱과, 나란한 것끼리의 이동(옆 사진)은 밀지 않는다
  const level = (path) => path.split('/').length
  if (app(from) === app(to) && (inline || (level(from) === level(to) && !/\/~/.test(from + to)))) return change()

  // 앱 안에서는 새 화면이 오른쪽에서 밀고 들어오고, 뒤로 가면 반대로 나간다
  const deeper = to.split('/').length > from.split('/').length || (/\/~/.test(from) && !/\/~/.test(to) && to.includes('/'))
  const sideways = app(from) !== app(to) || /\/~(me|all)$/.test(to) || /\/~(me|all)$/.test(from)
  const old = /** @type {HTMLElement} */ (body.querySelector('.stage'))
  const top = old.offsetTop, tall = old.offsetHeight
  const settle = scrolls(old)
  const ghost = copy(old)
  change()
  const fresh = /** @type {HTMLElement} */ (body.querySelector('.stage'))
  if (fresh === old) return
  Object.assign(ghost.style, { position: 'absolute', top: `${top}px`, left: '0', right: '0', height: `${tall}px`, margin: '0', zIndex: deeper || sideways ? '-1' : '1' })
  body.append(ghost)
  settle(ghost)
  const gone = () => ghost.remove()
  if (sideways) {
    ghost.style.zIndex = '1'
    return void ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-out' }).finished.then(gone, gone)
  }
  const near = (p) => ({ transform: `translateX(${mix(100, 0, p)}%)`, boxShadow: '0 0 34px rgb(0 0 0 / .12)' })
  const far = (p) => ({ transform: `translateX(${mix(0, -30, p)}%)`, filter: `brightness(${mix(1, 0.9, p)})` })
  const [front, back, way] = deeper ? [fresh, ghost, (t) => spring(t, 0.3)] : [ghost, fresh, (t) => 1 - spring(t, 0.3)]
  play(back, 0.45, (t, end) => (end && !deeper ? { transform: 'none', filter: 'none' } : far(way(t))))
  play(front, 0.45, (t, end) => (end && deeper ? { transform: 'none' } : near(way(t)))).finished.then(gone, gone)
}

/** 잠금이 풀리면 잠금화면이 위로 밀려 올라가고, 홈의 아이콘이 가운데에서 흩어져 자리로 돌아간다. */
export function lift(root, still, change) {
  const phone = root.querySelector('.phone')
  const body = phone.querySelector('.body')
  if (still || calm() || !body.animate) return change()
  const ghost = copy(body)
  change()
  phone.append(ghost)
  const gone = () => ghost.remove()
  play(ghost, 0.5, (t) => ({ transform: `translateY(${-101 * spring(t, 0.42)}%)`, borderRadius: '0 0 52px 52px', overflow: 'hidden' })).finished.then(gone, gone)
  const middle = phone.clientWidth / 2
  body.querySelectorAll('.home .app-tile, .home .widget').forEach((el) => {
    const { x, y, w, h } = spot(el, phone)
    const dx = (x + w / 2 - middle) * 0.35, dy = (y + h / 2 - phone.clientHeight / 2) * 0.22
    play(el, 0.7, (t) => {
      const p = spring(t - 0.04, 0.46, 0.86)
      return { transform: `translate(${mix(dx, 0, p)}px, ${mix(dy, 0, p)}px) scale(${mix(1.35, 1, p)})`, opacity: Math.min(1, t / 0.18) }
    })
  })
}

/** 손가락을 따라 줄어드는 창. 0에서 1 */
export function pull(root, amount) {
  const body = /** @type {HTMLElement | null} */ (root.querySelector('.body'))
  if (!body || calm()) return
  const s = 1 - amount * 0.45
  body.style.transformOrigin = '50% 35%'
  body.style.transform = amount ? `scale(${s})` : ''
  body.style.clipPath = amount ? `inset(0 round ${Math.min(52, amount * 260)}px)` : ''
}
