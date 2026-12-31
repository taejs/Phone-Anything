// 작은 테마 파일 하나로 폰 전체의 색, 글꼴, 모서리, 간격을 정한다.

/**
 * @typedef {{
 *   name?: string,
 *   color: {background: string, text: string, accent: string, surface?: string, muted?: string, line?: string,
 *     accentText?: string, bubble?: string, bubbleText?: string},
 *   font?: {ui?: string, letter?: string, files?: Record<string, string>},
 *   radius?: {control?: number, bubble?: number, card?: number},
 *   space?: number
 * }} Theme
 */

// 아이폰과 맥에서는 그 기기의 글꼴이, 다른 곳에서는 가장 비슷한 글꼴이 나온다
const UI = "-apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', Pretendard, 'Noto Sans KR', system-ui, sans-serif"
const LETTER = UI

/** @type {Theme} */
export const DEFAULT_THEME = {
  name: 'phone-anything',
  color: {
    background: '#ffffff', surface: '#ffffff', text: '#000000', muted: '#6c6c72', line: '#d1d1d6',
    accent: '#0070eb', accentText: '#ffffff', bubble: '#0070eb', bubbleText: '#ffffff',
  },
  font: { ui: UI, letter: LETTER },
  radius: { control: 12, bubble: 18, card: 12 },
  space: 8,
}

const HEX = /^#[0-9a-f]{6}$/i
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const hex = (parts) => `#${parts.map((n) => Math.round(n).toString(16).padStart(2, '0')).join('')}`
const mix = (a, b, amount) => hex(rgb(a).map((n, i) => n + (rgb(b)[i] - n) * amount))

function light(color) {
  const [r, g, b] = rgb(color).map((n) => (n / 255 <= 0.04045 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
/** 두 색의 대비(1에서 21) */
export const contrast = (a, b) => {
  const [high, low] = [light(a), light(b)].sort((x, y) => y - x)
  return (high + 0.05) / (low + 0.05)
}

/** 색을 글자색 쪽으로 조금씩 옮겨, 바탕들 위에서 읽히는 첫 색을 찾는다. */
function readable(color, text, grounds, from = 0) {
  for (let amount = from; amount < 1; amount += 0.05) {
    const tone = mix(color, text, amount)
    if (grounds.every((ground) => contrast(tone, ground) >= 4.5)) return tone
  }
  return text
}

/** 비어 있는 값을 바탕, 글자, 강조색에서 계산해 채운다. @param {Theme} theme */
export function complete(theme) {
  const { background, text, accent } = theme.color
  const dark = light(background) < light(text)
  const surface = theme.color.surface ?? (dark ? mix(background, text, 0.07) : mix(background, '#ffffff', 0.6))
  const muted = theme.color.muted ?? readable(background, text, [background, surface], 0.6)
  const accentText = theme.color.accentText ?? [background, text, '#ffffff', '#111111'].sort((a, b) => contrast(b, accent) - contrast(a, accent))[0]
  return {
    name: theme.name ?? '',
    color: {
      background, surface, text, muted, accent, accentText,
      line: theme.color.line ?? mix(background, text, 0.18),
      bubble: theme.color.bubble ?? mix(background, text, 0.14),
      bubbleText: theme.color.bubbleText ?? text,
    },
    font: { ui: theme.font?.ui ?? UI, letter: theme.font?.letter ?? LETTER, files: theme.font?.files ?? {} },
    radius: { ...DEFAULT_THEME.radius, ...theme.radius },
    space: theme.space ?? 8,
  }
}

/** 색을 고치지 않은 폰인가. 그러면 앱마다 원래의 강조색(캘린더는 빨강, 메모는 노랑)을 쓴다. @param {Theme} theme */
export const isStock = (theme) => Object.entries(DEFAULT_THEME.color).every(([key, value]) => complete(theme).color[key] === value)

/** 화면이 쓰는 CSS 변수. @param {Theme} theme @returns {Record<string, string>} */
export function variables(theme) {
  const { color, font, radius, space } = complete(theme)
  const [dark, pale] = [color.background, color.text].sort((a, b) => light(a) - light(b))
  return {
    '--background': color.background, '--surface': color.surface, '--text': color.text, '--muted': color.muted, '--line': color.line,
    '--accent': color.accent, '--accent-text': color.accentText, '--bubble': color.bubble, '--bubble-text': color.bubbleText,
    '--accent-ink': readable(color.accent, color.text, [color.background, color.surface]),
    '--sunk': mix(color.background, color.text, 0.052),
    '--other': mix(color.background, color.text, 0.09),
    '--night': mix(dark, '#000000', 0.25), '--day': pale,
    '--scheme': light(color.background) < light(color.text) ? 'dark' : 'light',
    '--font-ui': font.ui, '--font-letter': font.letter,
    '--radius-control': `${radius.control}px`, '--radius-bubble': `${radius.bubble}px`, '--radius-card': `${radius.card}px`,
    '--space': `${space}px`,
  }
}

/** 앱마다 따로 입히는 테마 파일들. 이 순서가 곧 CSS 클래스 번호(skin-1부터)다. @param {import('./parse.js').Story[]} stories */
export const appThemes = (stories) => [...new Set(stories.flatMap((story) => story.apps.flatMap((app) => app.theme ?? [])))]

const KEYS = {
  '': ['name', 'color', 'font', 'radius', 'space'],
  color: ['background', 'surface', 'text', 'muted', 'line', 'accent', 'accentText', 'bubble', 'bubbleText'],
  font: ['ui', 'letter', 'files'],
  radius: ['control', 'bubble', 'card'],
}

/**
 * @param {string} source theme.json의 글
 * @returns {{theme: Theme, problems: import('./parse.js').Problem[]}}
 */
export function parseTheme(source) {
  /** @type {import('./parse.js').Problem[]} */
  const problems = []
  const lineOf = (key) => {
    const at = source.indexOf(`"${key}"`)
    return at < 0 ? 1 : source.slice(0, at).split('\n').length
  }
  const report = (level, key, code, args = {}) => problems.push({ level, line: lineOf(key), code, key, ...args })
  let raw
  try {
    raw = JSON.parse(source)
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('{ } expected')
  } catch (cause) {
    report('error', '', 'themeJson', { word: String(cause.message) })
    return { theme: DEFAULT_THEME, problems }
  }

  for (const [group, keys] of Object.entries(KEYS)) {
    for (const key of Object.keys((group ? raw[group] : raw) ?? {})) if (!keys.includes(key)) report('warn', key, 'themeUnknown', { word: group ? `${group}.${key}` : key })
  }
  const color = {}
  for (const key of KEYS.color) {
    const value = raw.color?.[key]
    if (HEX.test(value)) color[key] = value.toLowerCase()
    else if (value !== undefined) report('error', key, 'themeColor', { word: String(value) })
    else if (['background', 'text', 'accent'].includes(key)) report('error', 'color', 'themeMissing', { word: key })
  }
  const number = (value, key, low, high) => {
    if (value === undefined) return undefined
    if (typeof value === 'number' && value >= low && value <= high) return value
    report('error', key, 'themeRange', { word: String(value), low, high })
  }
  const radius = {}
  for (const key of KEYS.radius) {
    const value = number(raw.radius?.[key], key, 0, 28)
    if (value !== undefined) radius[key] = value
  }
  const font = { files: raw.font?.files }
  for (const key of ['ui', 'letter']) {
    const value = raw.font?.[key]
    if (value === undefined) continue
    if (typeof value === 'string' && !/[(){};:<>\\]/.test(value)) font[key] = value
    else report('error', key, 'themeFont', { word: String(value) })
  }
  const space = number(raw.space, 'space', 6, 12)
  const broken = problems.some((p) => p.level === 'error')
  /** @type {Theme} */
  const theme = { name: raw.name, color: broken ? { ...DEFAULT_THEME.color, ...color } : color, font, radius, space }

  if (!broken) {
    const full = complete(theme).color
    for (const [front, back] of [['text', 'background'], ['text', 'surface'], ['muted', 'background'], ['muted', 'surface'], ['accentText', 'accent'], ['bubbleText', 'bubble']]) {
      const ratio = contrast(full[front], full[back])
      if (ratio < 4.5) report('error', color[front] ? front : back, 'contrast', { front, back, ratio: Math.floor(ratio * 10) / 10 })
    }
  }
  return { theme, problems }
}
