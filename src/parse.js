// 글 파일을 이야기 데이터로 바꾼다. DOM도 파일 시스템도 쓰지 않는다.

import { plain } from './text.js'
import { APPS } from './apps.js'

/**
 * @typedef {{level: 'error'|'warn'|'note', line: number, code: string, [arg: string]: any}} Problem
 *
 * 조건. 'f'는 한번 서면 내려가지 않는 사실, 'n'은 숫자 비교, 't'는 플레이어가 직접 쓴 낱말.
 * @typedef {boolean | ['and'|'or', ...any[]] | ['not', any] | ['f', string] | ['n', string, string, number] | ['t', string[]]} Cond
 *
 * 다음 선택지가 뜰 곳. rooms가 있으면 갈래마다 방이 달라서 분명하지 않다.
 * stage는 무대가 열린 채로 폰의 대화방을 가리키고 있다는 표시다(`in 방 이름`).
 * @typedef {({chat: string} | {place: 'caption'|'stage'}) & {rooms?: string[], stage?: boolean}} Place
 *
 * @typedef {{kind: 'say'|'act'|'type'|'wait', text?: string, words?: string[], ms?: number, cond?: Cond, body: Step[]}} Option
 *
 * 사건 안의 한 줄. k가 종류다.
 * say mid think wait typing call voice stat time battery unlock if ending choice trial scene stand line
 * @typedef {{k: string, line?: number, [field: string]: any}} Step
 *
 * @typedef {{id: string, name: string, show?: Cond, code?: string, hint?: string, clue?: string[], line?: number, [field: string]: any}} Item
 * @typedef {{id: string, items: Item[], show?: Cond, code?: string, hint?: string, clue?: string[], picture?: string, theme?: string}} App theme은 이 앱에만 입히는 테마 파일
 * @typedef {{
 *   title: string, lang: 'ko'|'en', by: string, about: string, cover?: string,
 *   start: number, battery: number, stats: {name: string, value: number}[],
 *   lock?: {code?: string, hint?: string, picture?: string, clue?: string[]}, home: {picture?: string},
 *   apps: App[], events: {id: string, when: Cond, body: Step[], line?: number}[],
 *   endings: {name: string, hint?: string, picture?: string, body: string[], line?: number}[],
 *   llm?: import('./llm.js').Config, trial?: string[], isTrial?: boolean
 * }} Story
 */


const SECTIONS = ['lock', 'home', ...APPS, 'when', 'ending', 'trial']

/** `### 이름`으로 항목을 적는 앱. 나머지는 `- `로 적는다. */
const BY_HEADING = ['messages', 'notes', 'photos', 'insta', 'tweets', 'ai']
/** 앱 제목 아래에 적을 수 있는 설정을 고를 때 쓰는 이름 */
const APP_KIND = { map: 'map', insta: 'feed', tweets: 'feed' }

const COMMON = ['code', 'hint', 'clue', 'show']
const SETTINGS = {
  story: ['lang', 'by', 'about', 'start', 'battery', 'stats', 'cover'],
  lock: ['picture', 'code', 'hint', 'clue'],
  home: ['picture'],
  app: [...COMMON, 'theme'],
  map: [...COMMON, 'theme', 'picture'],
  feed: [...COMMON, 'theme', 'user', 'about', 'picture', 'followers', 'following'],
  messages: [...COMMON, 'pinned', 'with', 'accent', 'input', 'picture', 'persona'],
  photos: [...COMMON, 'date'],
  notes: [...COMMON, 'date', 'pinned', 'deleted'],
  post: [...COMMON, 'by', 'picture', 'date', 'place', 'likes', 'views', 'reposts', 'story'],
  ai: [...COMMON, 'date', 'persona'],
  entry: ['show'],
  ending: ['hint', 'picture'],
}
const ALL_SETTINGS = [...new Set(Object.values(SETTINGS).flat())]

const CONDITIONS = ['start', 'unlock', 'open', 'read', 'said', 'typed', 'answer', 'decline']
const CALL_KINDS = ['in', 'out', 'missed', 'voicemail']
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
/** 무대에서 사람이 설 자리 */
const SPOTS = ['left', 'center', 'right']

const PICTURE = /^!\[([^\]]*)\]\(([^)]+)\)\s*(.*)$/
const IMAGE = /\.(?:svg|png|jpe?g|webp|gif|avif)$/i
/** `scene 장소 그림파일`. 그림은 빼도 된다. */
const SCENE = /^(.*?)(?:\s+(\S+\.(?:svg|png|jpe?g|webp|gif|avif)))?$/i

/** 이야기 시각은 시간대가 없는 '분'이다. */
const minutes = (y, m, d, hh = 0, mm = 0) => Date.UTC(y, m - 1, d, hh, mm) / 60000

/**
 * 사람이 쓴 날짜와 시각을 읽는다. 연도가 없으면 기준 시각에 가장 가까운 해로 본다.
 * @param {string} text
 * @param {number | null} near
 * @returns {{at: number, hasTime: boolean, rest: string} | null}
 */
export function readDate(text, near) {
  let y, m, d
  let hit = /^(\d{4})[-./](\d{1,2})[-./](\d{1,2})(?!\d)/.exec(text)
  if (hit) [y, m, d] = [+hit[1], +hit[2], +hit[3]]
  else if ((hit = /^(?:(\d{4})년\s*)?(\d{1,2})월\s*(\d{1,2})일/.exec(text))) [y, m, d] = [hit[1] && +hit[1], +hit[2], +hit[3]]
  else if ((hit = /^(\d{1,2})\/(\d{1,2})(?!\d)/.exec(text))) [m, d] = [+hit[1], +hit[2]]
  else if ((hit = /^(?:[A-Za-z]+,\s*)?([A-Za-z]{3,9})\.?\s+(\d{1,2})(?!\d)(?:,\s*(\d{4}))?/.exec(text))) {
    m = MONTHS.indexOf(hit[1].slice(0, 3).toLowerCase()) + 1
    ;[d, y] = [+hit[2], hit[3] && +hit[3]]
  }
  if (!hit || m < 1 || m > 12 || d < 1 || d > 31) return null
  if (!y) {
    if (near === null) return null
    const base = new Date(near * 60000).getUTCFullYear()
    const distance = (year) => Math.abs(minutes(year, m, d) - near)
    y = [base - 1, base, base + 1].sort((a, b) => distance(a) - distance(b))[0]
  }
  if (new Date(minutes(y, m, d) * 60000).getUTCDate() !== d) return null
  const rest = text.slice(hit[0].length).trim()
  const time = /^(?:[월화수목금토일]요일\s*)?(\d{1,2}):(\d{2})(?!\d)/.exec(rest)
  if (time && +time[1] < 24 && +time[2] < 60) return { at: minutes(y, m, d, +time[1], +time[2]), hasTime: true, rest: rest.slice(time[0].length).trim() }
  return { at: minutes(y, m, d), hasTime: false, rest }
}

/** 가장 비슷한 이름. 한글은 자모로 풀어서 견줘야 '수아'와 '수야'가 가깝다. */
function closest(word, candidates) {
  const a = word.normalize('NFD').toLowerCase()
  let best = null
  let bestScore = Math.max(1, Math.floor(a.length / 3)) + 1
  for (const candidate of candidates) {
    const b = candidate.normalize('NFD').toLowerCase()
    let row = Array.from({ length: b.length + 1 }, (_, i) => i)
    for (let i = 1; i <= a.length; i++) {
      const next = [i]
      for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      row = next
    }
    if (row[b.length] < bestScore) [best, bestScore] = [candidate, row[b.length]]
  }
  return best
}

/** '3s', '2m', '3초', '2분' */
function duration(text) {
  const hit = /^(\d+(?:\.\d+)?)\s*(s|m|초|분)$/i.exec(text.trim())
  return hit ? Math.round(+hit[1] * (/s|초/i.test(hit[2]) ? 1000 : 60000)) : null
}
const isYes = (value) => value !== undefined && value !== 'no'
const splitWords = (text) => text.split(',').map((w) => w.trim()).filter(Boolean)
const unquote = (text) => text.trim().replace(/^["“](.*)["”]$/, '$1')

function trimBlank(lines) {
  const out = [...lines]
  while (out.length && !out[0]) out.shift()
  while (out.length && !out[out.length - 1]) out.pop()
  return out
}

/**
 * @param {string} source
 * @param {{trial?: boolean}} [options] trial이면 `## trial` 아래를 버리고, 거기를 가리키던 것도 지운다.
 * @returns {{story: Story, problems: Problem[], pictures: {file: string, line: number}[], themes: {file: string, line: number}[]}}
 */
export function parse(source, { trial = false } = {}) {
  /** @type {Problem[]} */
  const problems = []
  /** @type {{file: string, line: number}[]} */
  const pictures = []
  /** @type {{file: string, line: number}[]} */
  const themes = []
  const report = (level, line, code, args = {}) => {
    // 체험판은 전체 글이 검사를 통과한 뒤에 만든다. 여기서 모르는 이름은 모두 잘려 나간 것이다.
    if (!trial) problems.push({ level, line, code, ...args })
    return null
  }
  const error = (line, code, args) => report('error', line, code, args)
  const warn = (line, code, args) => report('warn', line, code, args)

  const lines = source
    .replace(/^\uFEFF/, '')
    .normalize('NFC')
    .split(/\r\n?|\n/)
    .map((raw, i) => {
      const text = raw.replace(/\t/g, '  ')
      return { n: i + 1, indent: text.length - text.trimStart().length, text: text.trim(), heading: /** @type {string|undefined} */ (undefined) }
    })
    .filter((line) => !line.text.startsWith('//'))

  // ── 1. 제목으로 자른다 ──
  let title = null
  const header = []
  const sections = []
  for (const line of lines) {
    const hit = /^(#{1,3})\s+(.*)$/.exec(line.text)
    if (/^#{1,3}[^#\s]/.test(line.text) && line.indent === 0) warn(line.n, 'headingSpace')
    const section = sections[sections.length - 1]
    if (!hit) (section?.lines ?? header).push(line)
    else if (hit[1] === '#') {
      if (title !== null) error(line.n, 'twoTitles')
      else title = hit[2]
    } else if (hit[1] === '##') {
      const [, word, rest] = /^(\S+)\s*(.*)$/.exec(hit[2]) ?? [, '', '']
      const kind = word.toLowerCase()
      if (!SECTIONS.includes(kind)) error(line.n, 'unknownSection', { word, near: closest(kind, SECTIONS), list: SECTIONS })
      sections.push({ n: line.n, kind, rest: rest.trim(), lines: [] })
    } else if (section) section.lines.push({ ...line, heading: hit[2] })
    else error(line.n, 'strayHeading')
  }
  if (title === null) error(1, 'noTitle')

  const trials = sections.filter((s) => s.kind === 'trial')
  if (trials.length > 1) error(trials[1].n, 'twoTrials')
  const cut = trial && trials.length ? sections.indexOf(trials[0]) : sections.length
  const live = sections.slice(0, cut)

  /** 들여쓰기를 나무로 만든다. 빈 줄은 다음 줄과 같은 깊이에 둔다. */
  function nest(list) {
    const root = { n: 0, text: '', kids: [], indent: -1 }
    const stack = [root]
    let blanks = []
    for (const line of list) {
      if (!line.text) {
        blanks.push({ n: line.n, text: '', kids: [] })
        continue
      }
      let popped = null
      while (line.indent <= stack[stack.length - 1].indent) popped = stack.pop()
      if (popped && popped.indent !== line.indent) error(line.n, 'indent')
      const node = { n: line.n, text: line.text, kids: [], indent: line.indent }
      stack[stack.length - 1].kids.push(...blanks, node)
      blanks = []
      stack.push(node)
    }
    return root.kids
  }
  const hasKids = (node) => node.kids.some((k) => k.text)
  const flat = (nodes) => nodes.flatMap((n) => [n.text, ...flat(n.kids)])

  /**
   * 제목 바로 아래의 `이름: 값` 줄을 걷어 낸다. strict면 다른 줄이 올 수 없다.
   * 앱 제목 아래라면 app을 준다. 그러면 설정이 아닌 줄에는 항목을 어떻게 적는지 알려 준다.
   */
  function settings(list, kind, strict = false, app = '') {
    /** @type {Record<string, {value: string, n: number}>} */
    const found = {}
    const known = SETTINGS[kind]
    let i = 0
    for (; i < list.length; i++) {
      const { text, n, heading } = list[i]
      if (heading !== undefined) {
        if (!strict) break
        error(n, 'strayHeading')
        continue
      }
      if (!text) {
        if (!strict && Object.keys(found).length) break
        continue
      }
      const hit = /^([A-Za-z]+)\s*[:：]\s*(.*)$/.exec(text)
      const key = hit?.[1] ?? ''
      if (hit && known.includes(key)) {
        if (found[key]) error(n, 'twiceSetting', { word: key })
        found[key] = { value: hit[2], n }
      } else if (app && !(hit && /^[a-z]/.test(key))) error(n, BY_HEADING.includes(app) ? 'needHeading' : 'needDash', { app })
      else if (strict) error(n, hit ? 'unknownSetting' : 'strayLine', { word: hit ? key : text, near: hit && closest(key, known), list: known })
      else if (hit && ALL_SETTINGS.includes(key) && kind !== 'entry') error(n, 'settingNotHere', { word: key, list: known })
      else {
        const near = hit && /^[a-z]+$/.test(key) && key !== 'me' && closest(key, known)
        if (near) warn(n, 'settingTypo', { word: key, near })
        break
      }
    }
    return { found, body: list.slice(i) }
  }

  const isOutside = (file) => /^[a-z]+:|^\/|\.\./i.test(file)
  function usePicture(file, line) {
    if (isOutside(file)) error(line, 'outsidePicture', { file })
    else pictures.push({ file, line })
    return file
  }
  const picture = (set) => (set ? usePicture(PICTURE.exec(set.value)?.[2] ?? set.value, set.n) : undefined)

  // ── 2. 작품 정보 ──
  const { found: info } = settings(header, 'story', true)
  if (info.lang && !['ko', 'en'].includes(info.lang.value)) error(info.lang.n, 'badLang', { word: info.lang.value })
  const lang = info.lang?.value === 'en' ? 'en' : 'ko'
  const begin = info.start && readDate(info.start.value, null)
  if (!info.start) error(1, 'noStart')
  else if (!begin?.hasTime) error(info.start.n, 'badStart', { word: info.start.value })
  const start = begin?.at ?? minutes(2026, 1, 1, 21)
  const battery = Number(/^(\d{1,3})\s*%?$/.exec(info.battery?.value ?? '80')?.[1] ?? 101)
  if (battery > 100) error(info.battery.n, 'badBattery', { word: info.battery.value })
  const stats = []
  for (const part of splitWords(info.stats?.value ?? '')) {
    const hit = /^(.+?)\s+(-?\d+)$/.exec(part)
    if (hit) stats.push({ name: hit[1], value: +hit[2] })
    else error(info.stats.n, 'badStat', { word: part })
  }

  /** @type {Story} */
  const story = {
    title: title ?? '', lang, by: info.by?.value ?? '', about: info.about?.value ?? '', cover: picture(info.cover),
    start, battery, stats, stage: false, home: {}, apps: [], events: [], endings: [],
  }

  // ── 3. 항목. 조건은 뒤에 나오는 항목을 가리킬 수 있으므로 이름을 다 모은 뒤(later)에 읽는다 ──
  /** @type {Map<string, any>} */
  const byId = new Map()
  /** @type {Map<string, string[]>} */
  const byName = new Map()
  /** @type {(() => void)[]} */
  const later = []
  /** @type {Set<string>} */
  const people = new Set()
  /** @type {Set<string>} */
  const callers = new Set()
  /** @type {Set<string>} */
  const optionTexts = new Set()
  for (const section of live) {
    for (const { text } of section.lines) {
      const call = /^call\s+([^:：]+)$/i.exec(text)
      if (call) callers.add(call[1])
      const option = /^>\s*(.+)$/.exec(text)
      if (option) optionTexts.add(option[1].replace(/^\((.*)\)$/, '$1'))
    }
  }

  const appOf = (id) => {
    let app = byId.get(id)
    if (!app) {
      app = { id, items: [] }
      story.apps.push(app)
      byId.set(id, app)
    }
    return app
  }

  /** 이름이 겹치면 #2를 붙인다. unique면 겹치는 것 자체가 오류다. */
  function addItem(app, name, n, unique, fields) {
    const base = `${app.id}/${name}`
    if (unique && byId.has(base)) error(n, 'sameName', { word: name })
    let id = base
    for (let i = 2; byId.has(id); i++) id = `${base}#${i}`
    const item = { id, name, line: n, ...fields }
    byId.set(id, item)
    byName.set(name, [...(byName.get(name) ?? []), id])
    return item
  }

  function common(item, found) {
    if (found.code) {
      item.code = found.code.value
      if (!plain(item.code)) error(found.code.n, 'emptyCode')
      if (!found.hint) warn(found.code.n, 'noHint')
      item.codeLine = found.code.n
    }
    if (found.hint) item.hint = found.hint.value
    if (found.clue) later.push(() => (item.clue = splitWords(found.clue.value).map((name) => resolve(name, found.clue.n)).filter(Boolean)))
    if (found.show) later.push(() => (item.show = condition(found.show.value, found.show.n)))
  }

  /** 항목 아래 들여 쓴 줄. 설정이 먼저 오고 글과 버튼이 섞인다. */
  function entry(item, node) {
    const { found, body } = settings(node.kids, 'entry')
    common(item, found)
    later.push(() => (item.body = prose(body)))
    return item
  }

  /** 날짜로 시작하는 줄(일정, 방문 기록). tail은 `@` 뒤에 적는 것을 담을 이름이다. */
  function dated(app, text, node, tail) {
    const date = readDate(text, start)
    if (!date?.rest) return error(node.n, date ? 'dayWithoutName' : 'badDate', { word: text })
    const [, name, mark] = /^(.*?)\s*(?:@\s*(.+))?$/.exec(date.rest) ?? []
    return entry(addItem(app, name || mark, node.n, false, { at: date.at, allDay: !date.hasTime, [tail]: mark }), node)
  }

  const readers = {
    messages(app, { name, n, lines: list }) {
      const { found, body } = settings(list, 'messages')
      const others = splitWords(found.with?.value ?? '')
      const chat = addItem(app, name, n, true, {
        with: others, pinned: isYes(found.pinned?.value), accent: isYes(found.accent?.value), input: isYes(found.input?.value),
        persona: found.persona?.value, picture: picture(found.picture), log: [], unread: 0,
      })
      common(chat, found)
      for (const person of [name, ...others]) people.add(person)
      let at = ''
      let unread = false
      for (const node of nest(body)) {
        if (!node.text) continue
        const mark = /^\[(.*)\]$/.exec(node.text)?.[1].trim()
        if (mark?.toLowerCase() === 'unread') unread = true
        else if (mark !== undefined) {
          const [, text, clock] = /^(.*?)\s*(\d{1,2}:\d{2})?$/.exec(mark) ?? []
          if (clock) at = clock
          if (text) {
            chat.log.push({ mid: text })
            chat.day = readDate(text, start)?.at ?? chat.day
          }
        } else {
          const said = speech(node, [name, ...others])
          if (!said) continue
          const { k, line, ...message } = said
          chat.log.push({ ...message, at })
          if (unread && message.from !== 'me') chat.unread++
        }
      }
      if (unread && !chat.unread) warn(n, 'nothingUnread')
      return chat
    },
    notes(app, { name, n, lines: list }) {
      const { found, body } = settings(list, 'notes')
      const note = addItem(app, name, n, true, { date: found.date?.value, pinned: isYes(found.pinned?.value), deleted: found.deleted?.value })
      common(note, found)
      const tree = nest(body)
      later.push(() => (note.body = prose(tree)))
      return note
    },
    photos(app, { name, n, lines: list }) {
      const { found, body } = settings(list, 'photos')
      const album = addItem(app, name, n, true, { date: found.date?.value, photos: [] })
      common(album, found)
      for (const node of nest(body)) {
        if (!node.text) continue
        const [, alt, file, text] = PICTURE.exec(node.text) ?? []
        if (!file) {
          error(node.n, 'needPicture', { word: node.text })
          continue
        }
        if (!alt) warn(node.n, 'noAlt')
        album.photos.push(entry(addItem(app, alt || file, node.n, false, { file: usePicture(file, node.n), text, album: album.id }), node))
      }
      if (!album.photos.length) warn(n, 'emptyAlbum', { word: name })
      return album
    },
    /** 사진 한 장, 글 한 꼭지, 댓글 몇 줄. 인스타와 트윗이 같이 쓴다. */
    post(app, { name, n, lines: list }) {
      const { found, body } = settings(list, 'post')
      const item = addItem(app, name, n, true, {
        by: found.by?.value ?? app.user ?? '', picture: picture(found.picture), date: found.date?.value, place: found.place?.value,
        likes: found.likes?.value, views: found.views?.value, reposts: found.reposts?.value, story: isYes(found.story?.value),
        pictures: [], comments: [],
      })
      common(item, found)
      const rest = []
      for (const node of nest(body)) {
        const image = PICTURE.exec(node.text)
        // `- [ ]`는 할 일 목록이라서 댓글이 아니다
        const comment = !/^-\s*\[/.test(node.text) && /^-\s+([^:：]{1,40}?)\s*[:：]\s*(.*)$/.exec(node.text)
        if (image) {
          if (!image[1]) warn(node.n, 'noAlt')
          item.pictures.push({ file: usePicture(image[2], node.n), alt: image[1], ...(image[3] ? { text: image[3] } : {}) })
          rest.push(...node.kids)
        } else if (comment) {
          const text = [comment[2], ...flat(node.kids)].join('\n').trim()
          if (!text) warn(node.n, 'emptySpeech')
          item.comments.push({ from: comment[1], text })
        } else rest.push(node)
      }
      later.push(() => (item.body = prose(rest)))
      return item
    },
    /** 챗봇과 주고받은 말. 다른 줄은 올 수 없다. */
    ai(app, { name, n, lines: list }) {
      const { found, body } = settings(list, 'ai')
      const talk = addItem(app, name, n, true, { persona: found.persona?.value, date: found.date?.value, turns: [] })
      common(talk, found)
      for (const node of nest(body)) {
        if (!node.text) continue
        const hit = /^(me|ai)\s*[:：]\s*(.*)$/i.exec(node.text)
        if (!hit) {
          error(node.n, 'needTurn', { word: node.text })
          continue
        }
        const text = [hit[2], ...flat(node.kids)].join('\n').trim()
        if (!text) warn(node.n, 'emptySpeech')
        talk.turns.push({ from: hit[1].toLowerCase(), text })
      }
      return talk
    },
    calendar: (app, text, node) => dated(app, text, node, 'spot'),
    browser: (app, text, node) => dated(app, text, node, 'site'),
    map(app, text, node) {
      const [, name, x, y] = /^(.+?)\s*@\s*(\d{1,3}(?:\.\d+)?)\s*,\s*(\d{1,3}(?:\.\d+)?)$/.exec(text) ?? []
      if (!name || +x > 100 || +y > 100) return error(node.n, 'badPin', { word: text })
      return entry(addItem(app, name, node.n, true, { x: +x, y: +y }), node)
    },
    phone(app, text, node) {
      const [name, ...parts] = splitWords(text)
      const kind = parts.find((p) => CALL_KINDS.includes(p.toLowerCase()))
      if (!kind) return error(node.n, 'badCall', { word: text, list: CALL_KINDS })
      const [when = '', ...more] = parts.filter((p) => p !== kind)
      return entry(addItem(app, name, node.n, false, { kind: kind.toLowerCase(), when, length: more.join(', ') }), node)
    },
  }
  readers.insta = readers.tweets = readers.post

  function readApp(section) {
    const app = appOf(section.kind)
    const first = section.lines.findIndex((l) => l.heading !== undefined || /^(-|!\[)/.test(l.text))
    const split = first < 0 ? section.lines.length : first
    const { found } = settings(section.lines.slice(0, split), APP_KIND[app.id] ?? 'app', true, app.id)
    common(app, found)
    if (found.picture) app.picture = picture(found.picture)
    for (const key of ['user', 'about', 'followers', 'following']) if (found[key]) app[key] = found[key].value
    if (found.theme) {
      const { value: file, n } = found.theme
      if (isOutside(file) || !file) error(n, 'outsideTheme', { file })
      else {
        app.theme = file
        themes.push({ file, line: n })
      }
    }
    const add = (item) => item && app.items.push(item)

    if (BY_HEADING.includes(app.id)) {
      const groups = []
      for (const line of section.lines.slice(split)) {
        if (line.heading !== undefined) groups.push({ n: line.n, name: line.heading, lines: [] })
        else if (groups.length) groups[groups.length - 1].lines.push(line)
        else if (line.text) error(line.n, 'needHeading', { app: app.id })
      }
      for (const group of groups) add(readers[app.id](app, group))
      return
    }
    const rows = section.lines.slice(split).filter((l) => l.heading === undefined || error(l.n, 'needDash', { app: app.id }))
    for (const node of nest(rows)) {
      const hit = /^-\s+(.+)$/.exec(node.text)
      if (hit) add(readers[app.id](app, hit[1], node))
      else if (node.text) error(node.n, 'needDash', { app: app.id })
    }
  }

  for (const section of live) {
    if (section.kind === 'lock') {
      const { found } = settings(section.lines, 'lock', true)
      story.lock = { picture: picture(found.picture) }
      common(story.lock, found)
      if (!found.code) warn(section.n, 'lockWithoutCode')
    } else if (section.kind === 'home') {
      story.home = { picture: picture(settings(section.lines, 'home', true).found.picture) }
    } else if (section.kind === 'ending') {
      const { found, body } = settings(section.lines, 'ending')
      const name = section.rest
      if (!name) error(section.n, 'noName')
      if (story.endings.some((e) => e.name === name)) error(section.n, 'sameEnding', { word: name })
      if (!found.hint) warn(section.n, 'endingWithoutHint', { word: name })
      story.endings.push({ name, hint: found.hint?.value, picture: picture(found.picture), body: trimBlank(body.map((l) => l.text)), line: section.n })
    } else if (APPS.includes(section.kind)) readApp(section)
  }
  story.apps.sort((a, b) => APPS.indexOf(a.id) - APPS.indexOf(b.id))
  if (trial) {
    story.isTrial = true
    story.trial = trimBlank((trials[0]?.lines ?? []).map((l) => l.text))
  }

  // ── 4. 이름 찾기와 조건 ──
  const isChat = (id) => id.startsWith('messages/')
  const hasCode = (id) => byId.get(id).code !== undefined
  const pins = () => (byId.get('map')?.items ?? []).map((i) => i.name)
  const statNames = stats.map((s) => s.name)

  /** @returns {string | null} 항목이나 앱의 id */
  function resolve(raw, line, accept = (/** @type {string} */ _id) => true, wrongKind = 'unknownName') {
    const name = unquote(raw)
    if (byId.has(name) && accept(name)) return name
    const all = byName.get(name) ?? []
    const usable = all.filter(accept)
    const direct = usable.filter((id) => !id.startsWith('phone/'))
    if (direct.length === 1) return direct[0]
    if (usable.length) return error(line, direct.length ? 'ambiguous' : 'needApp', { word: name, list: direct.length ? direct : usable })
    const pool = [...byId.keys()].filter(accept).map((id) => byId.get(id).name ?? id)
    return error(line, all.length ? wrongKind : 'unknownName', { word: name, near: closest(name, pool), list: pool })
  }

  /** 모르는 이름이 든 조건은 거짓이다. 체험판에서는 잘려 나간 것을 가리키는 갈래가 이렇게 사라진다. @returns {Cond} */
  function atom(text, line) {
    const compare = /^(.+?)\s*(>=|<=|==|=|≥|≤|>|<)\s*(-?\d+)$/.exec(text)
    if (compare) {
      const [, name, op, value] = compare
      if (statNames.includes(name)) return ['n', name, { '==': '=', '≥': '>=', '≤': '<=' }[op] ?? op, +value]
      return error(line, 'unknownStat', { word: name, near: closest(name, statNames), list: statNames }) ?? false
    }
    const [, word, rest] = /^(\S+)\s*(.*)$/.exec(text) ?? [, '', '']
    const verb = word.toLowerCase()
    /** @returns {Cond} */
    const fact = (id) => (id === null ? false : ['f', `${verb}:${id}`])
    if (!CONDITIONS.includes(verb)) return error(line, 'badCondition', { word: text, near: closest(verb, CONDITIONS) }) ?? false
    if (verb === 'start') return true
    if (verb === 'unlock' && !rest) return story.lock ? fact('') : (error(line, 'noLock') ?? false)
    if (!rest) return error(line, 'needName', { word: verb }) ?? false
    if (verb === 'unlock') return fact(resolve(rest, line, hasCode, 'notLocked'))
    if (verb === 'open') return fact(resolve(rest, line))
    if (verb === 'read') return fact(resolve(rest, line, isChat, 'notChat'))
    if (verb === 'typed') return ['t', splitWords(rest).map(plain)]
    const name = verb === 'said' ? unquote(rest).replace(/^\((.*)\)$/, '$1') : unquote(rest)
    const [pool, code] = verb === 'said' ? [optionTexts, 'unknownSaid'] : [callers, 'unknownCall']
    return fact(pool.has(name) ? name : error(line, code, { word: name, near: closest(name, pool) }))
  }

  /** @returns {Cond} */
  const negate = (cond) => (typeof cond === 'boolean' ? !cond : ['not', cond])
  /** @returns {Cond} */
  function join(op, parts) {
    const stop = op === 'or'
    if (parts.includes(stop)) return stop
    const rest = parts.filter((p) => p !== !stop)
    return rest.length === 0 ? !stop : rest.length === 1 ? rest[0] : [op, ...rest]
  }

  /** @returns {Cond} */
  function condition(text, line) {
    if (!text) return error(line, 'emptyCondition') ?? false
    const quoted = []
    const safe = text.replace(/["“][^"”]*["”]/g, (q) => `\u0000${quoted.push(q) - 1}\u0000`)
    const piece = (part) => {
      const [, no, body] = /^(not\s+)?(.*)$/.exec(part.trim()) ?? []
      const value = atom(body.replace(/\u0000(\d+)\u0000/g, (_, i) => quoted[+i]), line)
      return no ? negate(value) : value
    }
    return join('or', safe.split(/\s+or\s+/).map((part) => join('and', part.split(/\s+and\s+/).map(piece))))
  }

  // ── 5. 글과 사건의 본문 ──
  const isIf = (node) => /^if\s+/.test(node.text) && hasKids(node)
  const onlyOptions = (node) => node.kids.every((k) => !k.text || /^>/.test(k.text) || (isIf(k) && onlyOptions(k)))

  /**
   * if / else if / else 묶음을 읽는다. 늘 거짓인 갈래는 버리고, 늘 참인 갈래는 else가 된다.
   * @returns {[{k: 'if', line: number, branches: {cond: Cond, body: any[]}[], other: any[]}, number]} 두 번째는 다음에 읽을 자리
   */
  function readIf(nodes, i, readBody) {
    const branches = []
    let other = []
    let next = i
    for (let j = i; j < nodes.length; j++) {
      const { text, n, kids } = nodes[j]
      if (!text) continue
      const hit = (j === i ? /^if\s+(.+)$/ : /^else\s+if\s+(.+)$/).exec(text)
      const last = j > i && text === 'else'
      if (!hit && !last) break
      if (!hasKids(nodes[j])) error(n, 'emptyBranch')
      const body = readBody(kids)
      if (hit) branches.push({ cond: condition(hit[1], n), body })
      else other = body
      next = j + 1
      if (last) break
    }
    const sure = branches.findIndex((b) => b.cond === true)
    if (sure >= 0) {
      other = branches[sure].body
      branches.length = sure
    }
    return [{ k: 'if', line: nodes[i].n, branches: branches.filter((b) => b.cond !== false), other }, next]
  }

  /** 메모, 일정, 장소, 사진, 통화 기록에 적힌 글. @returns {Step[]} */
  function prose(nodes) {
    /** @type {Step[]} */
    const out = []
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i]
      const button = /^>\s*(.*)$/.exec(node.text)
      const check = /^-\s*\[( |x|X)\]\s*(.*)$/.exec(node.text)
      const image = PICTURE.exec(node.text)
      if (isIf(node)) {
        const [step, next] = readIf(nodes, i, prose)
        out.push(step)
        i = next - 1
        continue
      }
      if (button) {
        out.push({ k: 'button', text: button[1], line: node.n, body: block(node.kids, {}) })
        continue
      }
      if (check) out.push({ k: 'check', done: check[1] !== ' ', text: check[2] })
      else if (image) out.push({ k: 'image', img: usePicture(image[2], node.n), alt: image[1], text: image[3] })
      else out.push({ k: 'text', text: node.text })
      out.push(...prose(node.kids))
    }
    const blank = (step) => step?.k === 'text' && !step.text
    while (blank(out[0])) out.shift()
    while (blank(out[out.length - 1])) out.pop()
    return out
  }

  /**
   * 사건의 줄들.
   * @param {any[]} nodes
   * @param {{chat?: string | null, place?: Place, call?: string}} outer
   *   chat은 `in`으로 고른 방(null이면 잘려 나간 방), place는 다음 선택지가 뜰 곳, call은 통화 상대
   * @param {(Place | undefined)[]} [ends] 이 줄들이 끝났을 때의 place를 여기에 넣는다. 엔딩으로 끝나면 넣지 않는다
   * @returns {Step[]}
   */
  function block(nodes, outer, ends = []) {
    const ctx = { ...outer }
    /** @type {Step[]} */
    const out = []
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i]
      const { text, n: line } = node
      if (!text) continue
      if (/^>/.test(text) || (isIf(node) && onlyOptions(node))) {
        const after = []
        const [options, next] = readOptions(nodes, i, ctx, after)
        if (!ctx.call) sure(ctx, line)
        if (options.length) out.push({ k: 'choice', line, ...(ctx.call ? { place: 'call' } : where(ctx.place)), options })
        if (options.every((o) => o.cond !== undefined && o.cond !== true)) after.push(ctx.place)
        meet(ctx, after)
        i = next - 1
      } else if (isIf(node)) {
        const after = []
        const [step, next] = readIf(nodes, i, (kids) => block(kids, ctx, after))
        if (!step.other.length) after.push(ctx.place)
        meet(ctx, after)
        out.push(step)
        i = next - 1
      } else if (/^(if|else)(\s|$)/.test(text) && !/[:：]/.test(text)) error(line, text.startsWith('if') ? 'emptyBranch' : 'strayElse')
      else {
        const open = sceneOn(ctx)
        const step = single(node, ctx)
        if (!step) continue
        out.push(step)
        // 무대가 열린 채로 폰에 말하면, 다음 줄은 그 방으로 가고 무대는 그대로 있다
        if (step.k === 'say' || step.k === 'mid') ctx.place = { chat: step.chat, ...(open ? { stage: true } : {}) }
        if (step.k === 'think') ctx.place = { place: 'caption' }
        if (step.k === 'line') ctx.place = { place: 'stage' }
        if (step.k === 'call') {
          const after = []
          for (let j = i + 1; j < nodes.length; j++) {
            const which = /^>\s*(answer|decline)$/i.exec(nodes[j].text)?.[1].toLowerCase()
            if (which) {
              step[which] = block(nodes[j].kids, which === 'answer' ? { ...ctx, call: step.from } : ctx, after)
              i = j
            } else if (nodes[j].text) break
          }
          meet(ctx, [ctx.place, ...after])
        } else if (hasKids(node) && !['say', 'voice', 'line'].includes(step.k)) error(node.kids.find((k) => k.text).n, 'strayIndent')
      }
    }
    if (!['ending', 'trial'].includes(out[out.length - 1]?.k)) ends.push(ctx.place)
    return out
  }

  const where = (/** @type {Place | undefined} */ place) => (place && 'chat' in place ? { chat: place.chat } : { place: place?.place === 'stage' ? 'stage' : 'caption' })
  /** 지금 줄이 무대의 대사 상자로 가는가. `in 방 이름`으로 폰을 가리키고 있으면 아니다. */
  const onStage = (ctx) => !ctx.call && ctx.place?.place === 'stage'
  /** 무대가 열려 있는가. 폰의 대화방을 가리키고 있어도 무대는 그대로 있다. */
  const sceneOn = (ctx) => ctx.place?.place === 'stage' || ctx.place?.stage === true

  /**
   * 갈래들이 다시 만난 뒤의 자리. 모두 같은 곳에서 끝났으면 그곳을 이어받는다.
   * 다르면 갈래 앞의 자리를 지키고, 서로 다른 방이었으면 다음에 자리를 쓸 때 알린다.
   */
  function meet(ctx, ends) {
    const names = new Set(ends.map((end) => JSON.stringify(where(end))))
    if (names.size === 1) ctx.place = ends[0]
    const rooms = [...new Set([...ends, ctx.place].flatMap((end) => (end && 'chat' in end ? [end.chat] : [])))]
    if (names.size > 1 && rooms.length > 1) ctx.place = { ...where(ctx.place), rooms }
  }
  /** 어느 방인지 갈래마다 다르면 알린다. */
  function sure(ctx, line) {
    if (ctx.place?.rooms) warn(line, 'whichRoom', { word: 'chat' in ctx.place ? byId.get(ctx.place.chat).name : '', list: ctx.place.rooms.map((id) => byId.get(id).name) })
  }

  /** 이어진 `>` 줄과, `>`만 든 if를 한 묶음의 선택지로 읽는다. @returns {[Option[], number]} */
  function readOptions(nodes, i, ctx, ends) {
    /** @type {Option[]} */
    const options = []
    let next = i
    for (let j = i; j < nodes.length; j++) {
      const node = nodes[j]
      if (!node.text) continue
      if (/^>/.test(node.text)) options.push(option(node, ctx, ends))
      else if (isIf(node) && onlyOptions(node)) {
        const [step, after] = readIf(nodes, j, (kids) => readOptions(kids, 0, ctx, ends)[0])
        const failed = []
        for (const { cond, body } of [...step.branches, { cond: true, body: step.other }]) {
          for (const o of body) options.push({ ...o, cond: join('and', [...failed, cond, o.cond ?? true]) })
          failed.push(negate(cond))
        }
        j = after - 1
      } else break
      next = j + 1
    }
    return [options, next]
  }

  /** @returns {Option} */
  function option(node, ctx, ends) {
    const text = node.text.replace(/^>\s*/, '')
    const body = block(node.kids, ctx, ends)
    const typed = /^type\s*[:：]\s*(.*)$/i.exec(text)
    if (typed && (ctx.call || !(ctx.place && 'chat' in ctx.place))) error(node.n, 'typeWithoutChat')
    if (typed) return { kind: 'type', words: splitWords(typed[1]).map(plain), body }
    const timer = /^wait\s+(\S+)$/i.exec(text)
    if (timer && duration(timer[1]) !== null) return { kind: 'wait', ms: duration(timer[1]) ?? 0, body }
    if (/^(answer|decline)$/i.test(text)) error(node.n, 'strayAnswer', { word: text })
    if (!text) error(node.n, 'emptyOption')
    const act = /^\((.*)\)$/.exec(text)
    const silent = act || (!ctx.call && !(ctx.place && 'chat' in ctx.place) && !onStage(ctx))
    return { kind: silent ? 'act' : 'say', text: act ? act[1] : text, body }
  }

  /** `이름: 할 말`. 들여 쓴 다음 줄은 같은 말풍선에서 이어진다. allowed가 null이면 누구나 말할 수 있다(무대). */
  function speech(node, allowed) {
    const hit = /^([^:：]{1,40}?)\s*[:：]\s*(.*)$/.exec(node.text)
    if (!hit) return error(node.n, 'unknownLine', { word: node.text })
    const from = hit[1].toLowerCase() === 'me' ? 'me' : hit[1]
    if (from !== 'me' && allowed && !allowed.includes(from)) return error(node.n, 'unknownPerson', { word: from, near: closest(from, allowed), list: [...new Set(allowed)] })
    /** @type {Step} */
    const step = { k: 'say', from, line: node.n }
    const image = PICTURE.exec(hit[2])
    if (image) return { ...step, img: usePicture(image[2], node.n), alt: image[1], text: image[3] || undefined }
    const spot = /^@\s*(.+)$/.exec(hit[2])?.[1]
    if (spot) {
      later.push(() => pins().includes(spot) || error(node.n, 'unknownPlace', { word: spot, near: closest(spot, pins()), list: pins() }))
      return { ...step, spot }
    }
    const text = [hit[2], ...flat(node.kids)].join('\n').trim()
    if (!text) warn(node.n, 'emptySpeech')
    return { ...step, text }
  }

  /** 한 줄짜리 지시. @returns {Step | null} */
  function single(node, ctx) {
    const { text, n: line } = node
    const bad = (code, args = {}) => error(line, code, { word: text, ...args })
    const here = ctx.chat !== undefined ? ctx.chat : ctx.place?.chat
    const think = /^\((.*)\)$/.exec(text)
    if (think) return onStage(ctx) ? { k: 'line', from: '', text: [think[1], ...flat(node.kids)].join('\n').trim(), line } : { k: 'think', text: think[1], line }
    const mid = /^\[(.*)\]$/.exec(text)
    if ((mid || /^me\s*[:：]/i.test(text)) && ctx.chat === undefined && !ctx.call) sure(ctx, line)
    if (mid) return here ? { k: 'mid', text: mid[1], chat: here, line } : bad('midWithoutChat')

    const [, word, rest] = /^([A-Za-z]+)(?:\s+(.*))?$/.exec(text) ?? []
    const arg = rest ?? ''
    // 콜론이 있으면 대사다. 시각(02:10)이 드는 time과, 이름에 콜론이 있을 수 있는 ending만 예외다.
    switch (/[:：]/.test(text) && !/^(time\s+[+\d]|ending\s)/i.test(text) ? '' : word?.toLowerCase()) {
      case 'wait': return duration(arg) === null ? bad('badWait') : { k: 'wait', ms: duration(arg), line }
      case 'typing': {
        const [, who, long] = /^(.+?)\s+(\S+)$/.exec(arg) ?? []
        if (!who || duration(long) === null) return bad('badTyping')
        const chat = chatOf(who, ctx, line)
        return chat ? { k: 'typing', from: who, chat, ms: duration(long), line } : null
      }
      case 'in':
        // `in stage`는 폰에 말하다가 무대의 대사 상자로 돌아온다
        if (/^stage$/i.test(arg)) {
          if (!sceneOn(ctx)) return bad('needScene')
          ctx.chat = undefined
          ctx.place = { place: 'stage' }
          return null
        }
        ctx.chat = resolve(arg, line, isChat, 'notChat')
        ctx.place = ctx.chat ? { chat: ctx.chat, ...(sceneOn(ctx) ? { stage: true } : {}) } : undefined
        return null
      case 'scene': {
        if (/^off$/i.test(arg)) {
          ctx.place = ctx.chat ? { chat: ctx.chat } : undefined
          return { k: 'scene', off: true, line }
        }
        const [, name = '', file] = SCENE.exec(arg) ?? []
        if (!name && !file) return bad('needName')
        ctx.chat = undefined
        ctx.place = { place: 'stage' }
        story.stage = true
        return { k: 'scene', place: name, img: file ? usePicture(file, line) : undefined, line }
      }
      case 'stand': {
        if (!sceneOn(ctx)) return bad('needScene')
        const gone = /^(.+?)\s+off$/i.exec(arg)
        if (gone) return { k: 'stand', who: gone[1], off: true, line }
        const bits = arg.split(/\s+/).filter(Boolean)
        const at = SPOTS.includes(bits[bits.length - 1]?.toLowerCase()) ? bits.pop().toLowerCase() : undefined
        const file = IMAGE.test(bits[bits.length - 1] ?? '') ? bits.pop() : undefined
        const who = bits.join(' ')
        if (!who) return bad('needName')
        return { k: 'stand', who, img: file ? usePicture(file, line) : undefined, at, line }
      }
      case 'call':
        if (ctx.call) return bad('callInCall')
        return arg ? { k: 'call', from: arg, line, answer: [], decline: [] } : bad('needName')
      case 'battery': {
        const value = Number(/^(\d{1,3})\s*%?$/.exec(arg)?.[1] ?? 101)
        return value > 100 ? bad('badBattery') : { k: 'battery', value, line }
      }
      case 'time': return timeStep(arg, line) ?? bad('badTime')
      case 'unlock': {
        if (!arg) return story.lock ? { k: 'unlock', id: '', line } : bad('noLock')
        const id = resolve(arg, line, hasCode, 'notLocked')
        return id === null ? null : { k: 'unlock', id, line }
      }
      case 'ending': {
        const names = story.endings.map((e) => e.name)
        if (names.includes(arg)) return { k: 'ending', name: arg, line }
        return trial ? { k: 'trial' } : bad('unknownEnding', { word: arg, near: closest(arg, names), list: names })
      }
    }

    const change = /^([^:：]+?)\s*([+\-=−])\s*(\d+)$/.exec(text)
    if (change) {
      const [, name, op, value] = change
      if (!statNames.includes(name)) return bad('unknownStat', { word: name, near: closest(name, statNames), list: statNames })
      return { k: 'stat', name, op: op === '−' ? '-' : op, value: +value, line }
    }

    const stage = onStage(ctx)
    const said = speech(node, ctx.call ? [ctx.call, ...people] : stage ? null : [...people])
    if (!said) return null
    if (ctx.call) return { ...said, k: 'voice' }
    if (stage) return said.img || said.spot ? bad('stagePicture') : { k: 'line', from: said.from, text: said.text, line }
    if (said.from !== 'me') {
      const chat = chatOf(said.from, ctx, line)
      return chat ? { ...said, chat } : null
    }
    return here ? { ...said, chat: here } : ctx.chat === null ? null : bad('meWithoutChat')
  }

  /** 말한 사람으로 방을 찾는다. `in`이 있으면 그 방이다. */
  function chatOf(name, ctx, line) {
    if (ctx.chat !== undefined) return ctx.chat
    const chats = byId.get('messages')?.items ?? []
    const own = chats.find((c) => c.name === name)
    if (own) return own.id
    const rooms = chats.filter((c) => c.with.includes(name))
    const alone = rooms.filter((c) => c.with.length === 1)
    if (rooms.length === 1) return rooms[0].id
    if (alone.length === 1) return alone[0].id
    const list = rooms.length ? rooms.map((c) => c.name) : [...people]
    return error(line, rooms.length ? 'whichChat' : 'unknownPerson', { word: name, near: closest(name, people), list })
  }

  /** @returns {Step | null} */
  function timeStep(text, line) {
    const plus = /^\+\s*(\d+)\s*(m|h|d)$/i.exec(text)
    if (plus) return { k: 'time', add: +plus[1] * { m: 1, h: 60, d: 1440 }[plus[2].toLowerCase()], line }
    const clock = /^(\d{1,2}):(\d{2})(?!\d)\s*(.*)$/.exec(text)
    if (clock && +clock[1] < 24 && +clock[2] < 60) return { k: 'time', clock: +clock[1] * 60 + +clock[2], text: clock[3], line }
    const date = readDate(text, start)
    return date?.hasTime ? { k: 'time', at: date.at, text: date.rest, line } : null
  }

  // later가 later를 부를 수 있으므로(본문 안의 위치 메시지) 길이를 매번 다시 본다
  const count = new Map()
  for (const section of live.filter((s) => s.kind === 'when')) {
    later.push(() => {
      const when = condition(section.rest, section.n)
      const nth = (count.get(section.rest) ?? 0) + 1
      count.set(section.rest, nth)
      const body = block(nest(section.lines.filter((l) => l.heading === undefined || error(l.n, 'strayHeading'))), {})
      if (!section.lines.some((l) => l.text)) warn(section.n, 'emptyEvent')
      if (when !== false) story.events.push({ id: section.rest + (nth > 1 ? `#${nth}` : ''), when, body, line: section.n })
    })
  }
  for (let i = 0; i < later.length; i++) later[i]()

  // 무대만으로 된 이야기에는 앱이 없어도 된다
  if (!story.apps.length && !JSON.stringify(story.events).includes('"k":"scene"') && !problems.some((p) => p.code === 'unknownSection')) error(1, 'noApps')
  if (!story.endings.length) warn(1, 'noEndings')
  if (trial) dropUnusedStats(story)
  problems.sort((a, b) => a.line - b.line)
  return { story, problems, pictures, themes }
}

/** 체험판에서 아무 조건도 보지 않는 숫자는 이름과 바꾸는 줄을 모두 지운다. */
function dropUnusedStats(story) {
  const used = new Set()
  const visit = (node, act) => {
    if (!node || typeof node !== 'object') return
    act(node)
    Object.values(node).forEach((child) => visit(child, act))
  }
  const parts = [story.apps, story.events]
  visit(parts, (node) => Array.isArray(node) && node[0] === 'n' && node.length === 4 && used.add(node[1]))
  visit(parts, (node) => {
    if (!Array.isArray(node)) return
    for (let i = node.length - 1; i >= 0; i--) if (node[i]?.k === 'stat' && !used.has(node[i].name)) node.splice(i, 1)
  })
  story.stats = story.stats.filter((s) => used.has(s.name))
}
