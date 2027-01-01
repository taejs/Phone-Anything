import { begin, isOpen, isShown, load, replay } from '../../engine.js'
import { decode, mismatch, translate } from '../../save.js'
import { appThemes } from '../../theme.js'
import { cancelTalk, setupTalk } from '../dialogue.js'
import { PLAIN } from '../look.js'

const TICK = 50
export const floor = (t) => Math.floor(t / TICK) * TICK

function storage(key) {
  return {
    works: true,
    read() {
      try {
        return JSON.parse(localStorage.getItem(key) ?? 'null')
      } catch {
        return null
      }
    },
    write(value) {
      try {
        localStorage.setItem(key, JSON.stringify(value))
        this.works = true
      } catch {
        this.works = false
      }
    },
  }
}

/** @param {HTMLElement} root @param {{ stories: import('../../parse.js').Story[], dev?: boolean }} data @param {URLSearchParams} params */
export function createPlayer(root, { stories, dev = false }, params) {
  const games = stories.map(load)
  const skins = appThemes(stories)
  // 쓰는 중에는 제목을 고쳐도 하던 자리가 남아야 한다
  const KEY = `phone-anything ${location.pathname.replace(/[^/]*$/, '')} ${dev ? 'dev' : stories[0].title}`
  const store = storage(KEY)
  const lookStore = storage(KEY + ' look')
  const kept = params.has('fresh') ? null : store.read()
  const language = Math.max(0, stories.findIndex((one) => one.lang === (params.get('lang') ?? kept?.lang ?? navigator.language.slice(0, 2))))
  const look = params.has('fresh') ? PLAIN : { ...PLAIN, ...lookStore.read() }
  const ui = {
    on: false, path: null, pad: null, sheet: null, reply: null, month: null, confirm: null,
    look: null, lookError: false, torch: false,
    auto: false, skip: false, backlog: false, revealed: -1, calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
    speed: Number(params.get('speed')) || kept?.speed || 1, dismissed: -1, copied: null, badCode: false, card: null, canShare: false,
  }
  /** @type {[number, import('../../engine.js').Action][]} */
  const log = []
  const p = {
    root, stories, games, skins, dev, params, store, lookStore,
    get game() { return games[this.language] },
    get story() { return this.game.story },
    language, kept, found: new Set(kept?.found ?? []), log,
    s: begin(games[language]), now: 0, said: '', manual: params.get('clock') === 'manual',
    ui, look, lookBefore: look, quiet: false,
  }
  setupTalk(p)
  if (kept?.lang && kept.lang !== p.story.lang) p.kept = moveTo(p, language, kept)
  return p
}

/** @typedef {ReturnType<typeof createPlayer>} Player */

export function saveLook(p, change) {
  p.look = { ...p.look, ...change }
  p.lookStore.write(p.look)
  p.ui.lookError = !p.lookStore.works && Boolean(change.photo)
}

/** 다른 언어로 저장한 것을 옮긴다. 뼈대가 다르면 도감만 남긴다. */
export function moveTo(p, to, save) {
  const { stories, games } = p
  const from = stories.findIndex((one) => one.lang === save.lang)
  if (from < 0) return { ...save, lang: stories[to].lang, log: [], t: 0 }
  if (from === to) return save
  return mismatch(stories[from], stories[to]) ? { ...save, lang: stories[to].lang, log: [], t: 0 } : { ...translate(games[from], games[to], save), lang: stories[to].lang }
}

export function snapshot({ story, s, now, log, found, ui }) {
  return { lang: story.lang, t: s.ending === null ? floor(now) : s.t, log, found: [...found], speed: ui.speed, path: ui.path }
}

export function save(p) {
  if (p.ui.on) p.store.write(snapshot(p))
}

/** 적어 둔 일을 다시 돌려 그 지점을 만든다. */
export function restore(p, save) {
  cancelTalk(p)
  p.log = save.log
  p.s = replay(p.game, p.log, save.t)
  p.now = p.s.t
  Object.assign(p.ui, { path: p.s.viewing ?? stillThere(p, save.path), pad: null, reply: null, month: null, dismissed: p.s.seq, backlog: false, revealed: -1 })
  noteEnding(p)
}

/** 보던 화면이 지금도 열 수 있는 곳이면 그대로, 아니면 홈. */
function stillThere(p, path) {
  const game = p.game
  const [app] = (path ?? '').split('/')
  const open = (id) => game.items.has(id) && isShown(game, p.s, id) && isOpen(game, p.s, id)
  return p.s.ending === null && isOpen(game, p.s, '') && open(app) && (path.includes('/~') || open(path)) ? path : null
}

export function noteEnding(p) {
  if (typeof p.s.ending === 'number' && !p.found.has(p.s.ending)) p.found = new Set([...p.found, p.s.ending])
}

export function readLink(p) {
  if (location.hash.startsWith('#code=')) {
    const back = decode(p.games, location.hash)
    if (back) {
      p.language = back.language
      p.kept = { ...back, found: [...new Set([...p.found, ...back.found])], lang: p.story.lang }
      p.found = new Set(p.kept.found)
      p.s = begin(p.game)
    }
    try {
      history.replaceState('inside', '', location.pathname + location.search)
    } catch {
      // 주소에 코드가 남을 뿐이다
    }
  }
  p.store.write(p.store.read())
}
