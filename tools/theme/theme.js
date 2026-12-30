// Samples를 theme.json으로 바꾼다. css.js, page.js, dtcg.js는 모으기만 하고,
// 폰이 어떻게 보일지는 모두 여기서 정한다.
import { chroma, contrast, distance, fromHex, lightness, mix, readable, toHex } from './color.js'
import { ThemeError } from './guard.js'

/**
 * 목록마다 [값, 무게]가 들어 있다. 색은 [r, g, b], 길이는 px, 글꼴은 CSS의 글꼴 목록이다.
 * @typedef {{ paper: any[], ink: any[], accent: any[], line: any[], font: any[], heading: any[],
 *   controlRadius: any[], cardRadius: any[], space: any[] }} Samples
 * @returns {Samples}
 */
export const emptySamples = () => ({ paper: [], ink: [], accent: [], line: [], font: [], heading: [], controlRadius: [], cardRadius: [], space: [] })

const READABLE = 4.5
const clamp = (n, low, high) => Math.min(high, Math.max(low, Math.round(n)))

// 눈으로 구분되지 않는 색을 합치고 무거운 것부터 놓는다.
function rank(samples) {
  const groups = []
  for (const [rgb, weight] of [...samples].sort((a, b) => b[1] - a[1])) {
    const same = groups.find((group) => distance(group.rgb, rgb) < 0.02)
    if (same) same.weight += weight
    else groups.push({ rgb, weight })
  }
  return groups.sort((a, b) => b.weight - a.weight)
}

function median(samples) {
  const sorted = samples.filter(([n, w]) => Number.isFinite(n) && w > 0).sort((a, b) => a[0] - b[0])
  let left = sorted.reduce((sum, [, w]) => sum + w, 0) / 2
  for (const [n, w] of sorted) if ((left -= w) <= 0) return n
  return null
}

// 누구나 쓰는 글꼴만 이름을 남긴다. 사이트 전용 글꼴은 이름에 상표가 들어 있고 폰에서 뜨지도 않으므로
// 고딕, 명조, 고정폭 가운데 어느 쪽인지만 남긴다.
const OPEN_SANS = [
  'Pretendard',
  'Inter',
  'Roboto',
  'Noto Sans',
  'Noto Sans KR',
  'Open Sans',
  'Lato',
  'Montserrat',
  'Poppins',
  'Nunito',
  'Nunito Sans',
  'Work Sans',
  'DM Sans',
  'Manrope',
  'Rubik',
  'Karla',
  'Source Sans 3',
  'Source Sans Pro',
  'Fira Sans',
  'PT Sans',
  'Mulish',
  'Figtree',
  'Outfit',
  'Plus Jakarta Sans',
  'Space Grotesk',
  'Public Sans',
  'Raleway',
  'Archivo',
  'Barlow',
  'Oswald',
  'Quicksand',
  'Spoqa Han Sans Neo',
  'Nanum Gothic',
  'Nanum Square',
  'Gowun Dodum',
  'Helvetica Neue',
  'Helvetica',
  'Arial',
  'Verdana',
  'Tahoma',
  'Trebuchet MS',
  'Apple SD Gothic Neo',
]
const OPEN_SERIF = [
  'Noto Serif',
  'Noto Serif KR',
  'Nanum Myeongjo',
  'Gowun Batang',
  'Source Serif 4',
  'Source Serif Pro',
  'Merriweather',
  'Lora',
  'Playfair Display',
  'Libre Baskerville',
  'EB Garamond',
  'Crimson Text',
  'Crimson Pro',
  'PT Serif',
  'Bitter',
  'Fraunces',
  'Newsreader',
  'Literata',
  'Spectral',
  'Cormorant Garamond',
  'DM Serif Display',
  'IBM Plex Serif',
  'Georgia',
  'Times New Roman',
  'Times',
  'Palatino',
]
const OPEN_MONO = [
  'JetBrains Mono',
  'Fira Code',
  'Fira Mono',
  'IBM Plex Mono',
  'Source Code Pro',
  'Roboto Mono',
  'Space Mono',
  'DM Mono',
  'Inconsolata',
  'Courier New',
  'Courier',
  'Menlo',
  'Monaco',
  'Consolas',
]
const KNOWN = new Map(
  [
    [OPEN_SANS, 'sans'],
    [OPEN_SERIF, 'serif'],
    [OPEN_MONO, 'mono'],
  ].flatMap(([names, kind]) => names.map((name) => [name.toLowerCase(), { name, kind }])),
)
const TAIL = {
  sans: ['Pretendard', 'Apple SD Gothic Neo', 'Noto Sans KR', 'system-ui', 'sans-serif'],
  serif: ['Nanum Myeongjo', 'AppleMyungjo', 'Noto Serif KR', 'Georgia', 'serif'],
  mono: ['Menlo', 'Consolas', 'D2Coding', 'Apple SD Gothic Neo', 'Noto Sans KR', 'monospace'],
}
const GENERIC = {
  serif: 'serif',
  'ui-serif': 'serif',
  monospace: 'mono',
  'ui-monospace': 'mono',
  'sans-serif': 'sans',
  'system-ui': 'sans',
  'ui-sans-serif': 'sans',
  '-apple-system': 'sans',
  blinkmacsystemfont: 'sans',
}

export function readFont(list) {
  const names = String(list)
    .split(',')
    .map((name) =>
      name
        .trim()
        .replace(/^['"]|['"]$/g, '')
        .replace(/ Variable$| VF$/i, '')
        .trim(),
    )
    .filter(Boolean)
  // 눈에 보이는 것은 첫 글꼴이다. 뒤의 것은 대신 쓰는 글꼴이라 종류를 알 때만 본다.
  const first = KNOWN.get(names[0]?.toLowerCase())
  const kinds = names.map((name) => KNOWN.get(name.toLowerCase())?.kind ?? GENERIC[name.toLowerCase()]).filter(Boolean)
  return { kind: first?.kind ?? kinds.at(-1) ?? 'sans', family: first?.name ?? null }
}

const fontList = ({ kind, family }) => [...new Set([family, ...TAIL[kind]].filter(Boolean))].map((name) => (/^[\w-]+$/.test(name) ? name : `'${name}'`)).join(', ')

const HUES = [
  [15, '빨강'],
  [42, '주황'],
  [68, '노랑'],
  [165, '초록'],
  [195, '청록'],
  [255, '파랑'],
  [290, '보라'],
  [345, '분홍'],
  [361, '빨강'],
]
function describe(background, accent) {
  const light = lightness(background) > 0.6 ? '밝은' : '어두운'
  if (chroma(accent) < 0.04) return `${light} 무채색`
  const [r, g, b] = accent.map((c) => c / 255)
  const max = Math.max(r, g, b)
  const span = max - Math.min(r, g, b)
  const hue = 60 * (max === r ? ((g - b) / span + 6) % 6 : max === g ? (b - r) / span + 2 : (r - g) / span + 4)
  return `${light} ${HUES.find(([end]) => hue < end)[1]}`
}

/** @param {Samples} samples */
export function toTheme(samples, { name } = {}) {
  const papers = rank(samples.paper)
  const inks = rank(samples.ink)
  if (!papers.length && !inks.length) throw new ThemeError('nothing-found')

  const background = papers[0]?.rgb ?? (lightness(inks[0].rgb) < 0.6 ? [255, 255, 255] : [17, 17, 17])
  const plain = lightness(background) > 0.6 ? [17, 17, 17] : [245, 245, 245]
  const sampledSurface = papers.slice(1).find(({ rgb }) => distance(rgb, background) < 0.1 && chroma(rgb) < chroma(background) + 0.015)
  // 바탕이 중간 밝기면 두 바탕에서 함께 읽히는 글자색이 없을 수 있다. 그때는 판을 글자색에서 먼 쪽으로 옮긴다.
  const far = plain[0] > 128 ? [0, 0, 0] : [255, 255, 255]
  const surface = [sampledSurface?.rgb, mix(background, plain, 0.05), mix(background, far, 0.05), background].find((rgb) => rgb && readable(plain, [background, rgb]))
  const readsOn = (rgb) => [background, surface].every((paper) => contrast(rgb, paper) >= READABLE)

  // 작은 글이 본문보다 많을 때가 있다. 흔한 글자색 가운데 가장 또렷한 것을 본문색으로 본다.
  const common = inks.filter(({ rgb, weight }) => weight >= inks[0].weight / 4 && chroma(rgb) < 0.1 && readsOn(rgb))
  const text = common.sort((a, b) => contrast(b.rgb, background) - contrast(a.rgb, background))[0]?.rgb ?? readable(inks[0]?.rgb ?? plain, [background, surface]) ?? plain
  const between = inks.find(({ rgb }) => chroma(rgb) < 0.06 && contrast(rgb, background) < contrast(text, background) * 0.6 && contrast(rgb, background) >= 3)
  const muted = readable(between?.rgb ?? mix(text, background, 0.35), [background, surface]) ?? text

  // 무채색 버튼은 다른 색보다 확실히 많을 때만 강조색이 된다.
  const fills = rank(samples.accent).filter(({ rgb }) => distance(rgb, background) > 0.12)
  const vivid = fills.find(({ rgb }) => chroma(rgb) >= 0.06)
  const neutral = fills.find(({ rgb }) => chroma(rgb) < 0.06)
  const painted = papers.slice(1).find(({ rgb }) => chroma(rgb) >= 0.1)
  const accent = (vivid && !(neutral && neutral.weight > vivid.weight * 4) ? vivid : (painted ?? neutral))?.rgb ?? text
  const accentText = [[255, 255, 255], text, background, [17, 17, 17]].find((rgb) => contrast(rgb, accent) >= READABLE) ?? readable([255, 255, 255], [accent])

  // 어두운 바탕에서는 같은 비율로 섞어도 차이가 덜 보인다.
  const bubble = mix(background, accent, (chroma(accent) < 0.06 ? 0.12 : 0.2) * (lightness(background) < 0.6 ? 1.6 : 1))
  const line = rank(samples.line).find(({ rgb }) => contrast(rgb, background) > 1.1 && contrast(rgb, background) < 2.2)?.rgb ?? mix(background, text, 0.16)

  const ui = readFont(samples.font.sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'sans-serif')
  const headings = samples.heading.sort((a, b) => b[1] - a[1]).map(([list]) => readFont(list))
  const letter = ui.kind === 'serif' ? ui : (headings.find((font) => font.kind === 'serif') ?? { kind: ui.kind === 'mono' ? 'mono' : 'serif', family: null })

  const control = clamp(median(samples.controlRadius) ?? 8, 0, 28)
  const card = clamp(median(samples.cardRadius) ?? control * 0.6, 0, 28)

  return {
    name: name ?? describe(background, accent),
    color: Object.fromEntries(
      Object.entries({
        background,
        surface,
        text,
        muted,
        line,
        accent,
        accentText,
        bubble,
        bubbleText: readable(text, [bubble]),
      }).map(([key, rgb]) => [key, toHex(rgb)]),
    ),
    font: { ui: fontList(ui), letter: fontList(letter) },
    radius: { control, bubble: clamp(Math.max(control, card) * 1.2, 2, 20), card },
    space: clamp(median(samples.space) ?? 8, 6, 12),
  }
}

// 폰에서 글자와 바탕으로 겹치는 짝
export const PAIRS = [
  ['text', 'background'],
  ['text', 'surface'],
  ['muted', 'background'],
  ['muted', 'surface'],
  ['accentText', 'accent'],
  ['bubbleText', 'bubble'],
]
export const contrasts = (theme) => PAIRS.map(([ink, paper]) => ({ ink, paper, ratio: contrast(fromHex(theme.color[ink]), fromHex(theme.color[paper])) }))
