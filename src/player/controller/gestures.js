import { isOpen } from '../../engine.js'
import { pull } from '../motion.js'
import { dress } from './actions.js'
import { back, go, showPad } from './navigation.js'

export function bindGestures(p, DO) {
  const { root, ui } = p
  // 창을 줄여도 손가락이 폰 안에서 움직인 거리는 같다.
  const amount = (far) => Math.min(1, Math.max(0, far - 6) / 420)
  const distance = (event) => {
    const phone = root.querySelector('.phone')
    return (swipe.y - event.clientY) * phone.offsetHeight / phone.getBoundingClientRect().height
  }
  // 홈 막대는 눌러도 되고 쓸어 올려도 된다. 앱에서는 창이 손가락을 따라 줄어든다.
  /** @type {{y: number, inApp: boolean} | null} */
  let swipe = null
  let hold = 0
  const drop = () => clearTimeout(hold)
  root.addEventListener('pointerdown', (event) => {
    const at = /** @type {Element} */ (event.target)
    swipe = at.closest('.foot') && ui.on && p.s.ending === null && !ui.pad && !ui.look ? { y: event.clientY, inApp: isOpen(p.game, p.s, '') } : null
    if (swipe) at.setPointerCapture?.(event.pointerId)
    if (at.closest('[data-hold]') && !at.closest('button')) hold = window.setTimeout(DO.look, 520)
  })
  root.addEventListener('pointermove', (event) => {
    if (Math.abs(event.movementX) + Math.abs(event.movementY) > 6) drop()
    if (swipe?.inApp && ui.path !== null) pull(root, amount(distance(event)))
  })
  addEventListener('pointercancel', () => {
    drop()
    pull(root, 0)
    swipe = null
  })
  addEventListener('pointerup', (event) => {
    drop()
    if (!swipe) return
    const { inApp } = swipe
    const far = distance(event)
    swipe = null
    if (far < 30) return pull(root, 0)
    if (!inApp) showPad(p, '')
    else if (ui.path !== null) go(p, null, amount(far))
  })
  root.addEventListener('contextmenu', (event) => { if (/** @type {Element} */ (event.target).closest('[data-hold]')) event.preventDefault() })
  root.addEventListener('input', ({ target }) => {
    const el = /** @type {HTMLInputElement} */ (target)
    if (el.dataset.look) dress(p, { [el.dataset.look]: Number(el.value) })
  })
  root.addEventListener('change', async ({ target }) => {
    const el = /** @type {HTMLInputElement} */ (target)
    if (!('photo' in el.dataset) || !el.files?.[0]) return
    // 원본은 저장 공간보다 클 수 있어서 폰 화면만 하게 줄여 둔다. 이 브라우저 밖으로 나가지 않는다.
    const picture = await createImageBitmap(el.files[0]).catch(() => null)
    if (!picture) return
    const scale = Math.min(1, 1300 / picture.height)
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(picture.width * scale), height: Math.round(picture.height * scale) })
    canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height)
    dress(p, { photo: canvas.toDataURL('image/jpeg', 0.8), paper: 'photo' })
  })
  addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (ui.sheet) DO['close-sheet']()
      else if (ui.look) DO['look-close']()
      else if (ui.on && p.s.ending === null) back(p)
    }
    if (!ui.pad || ui.sheet || /** @type {HTMLElement} */ (event.target).tagName === 'INPUT') return
    if (/^\d$/.test(event.key)) DO.key({ key: event.key })
    if (event.key === 'Backspace') DO.key({ key: 'erase' })
  })

  // 폰의 뒤로 가기 단추가 이야기에서 나가 버리지 않고 이야기 속 뒤로 가기가 되게 한다
  try {
    history.pushState('inside', '')
    addEventListener('popstate', () => {
      if (!ui.on || (ui.path === null && !ui.pad && !ui.sheet)) return
      history.pushState('inside', '')
      ui.sheet ? DO['close-sheet']() : back(p)
    })
  } catch {
    // 이 브라우저는 기록을 바꾸지 못하게 한다. 뒤로 가기가 그냥 나갈 뿐이다.
  }
}
