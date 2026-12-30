// 색은 [r, g, b]이고 값은 0에서 255까지다. 비치는 색은 부르는 쪽이 over()로 바탕에 합친다.
const NAMED = {
  white: 'ffffff',
  black: '000000',
  red: 'ff0000',
  green: '008000',
  blue: '0000ff',
  yellow: 'ffff00',
  orange: 'ffa500',
  purple: '800080',
  gray: '808080',
  grey: '808080',
  silver: 'c0c0c0',
  navy: '000080',
  teal: '008080',
  maroon: '800000',
  tomato: 'ff6347',
  crimson: 'dc143c',
  whitesmoke: 'f5f5f5',
  gainsboro: 'dcdcdc',
  lightgray: 'd3d3d3',
  lightgrey: 'd3d3d3',
  darkgray: 'a9a9a9',
  dimgray: '696969',
  ivory: 'fffff0',
  beige: 'f5f5dc',
}

const clamp = (n, low, high) => Math.min(high, Math.max(low, n))
const channel = (n) => clamp(Math.round(n), 0, 255)

// 읽을 수 없는 글이면 null이다.
export function parseColor(text) {
  const value = String(text).trim().toLowerCase()
  if (value === 'transparent') return { rgb: [0, 0, 0], alpha: 0 }
  if (value.startsWith('#') || Object.hasOwn(NAMED, value)) {
    let hex = value.startsWith('#') ? value.slice(1) : NAMED[value]
    if (!/^[0-9a-f]+$/.test(hex)) return null
    if (hex.length === 3 || hex.length === 4) hex = [...hex].map((c) => c + c).join('')
    if (hex.length !== 6 && hex.length !== 8) return null
    const parts = hex.match(/../g).map((pair) => parseInt(pair, 16))
    return { rgb: parts.slice(0, 3), alpha: parts.length === 4 ? parts[3] / 255 : 1 }
  }
  const call = /^(rgba?|hsla?|oklch|oklab)\(([^()]*)\)$/.exec(value)
  if (!call) return null
  const parts = call[2].split(/[\s,/]+/).filter(Boolean)
  if (parts.length < 3) return null
  const number = (part, whole) => (part === 'none' ? 0 : part.endsWith('%') ? (parseFloat(part) / 100) * whole : parseFloat(part))
  const alpha = parts[3] === undefined ? 1 : clamp(number(parts[3], 1), 0, 1)
  const kind = call[1].slice(0, 3)
  let rgb
  if (kind === 'rgb') rgb = parts.slice(0, 3).map((part) => number(part, 255))
  else if (kind === 'hsl') rgb = hslToRgb(parseFloat(parts[0]), number(parts[1], 1), number(parts[2], 1))
  else if (call[1] === 'oklch') {
    const c = number(parts[1], 0.4)
    const h = (parseFloat(parts[2]) || 0) * (Math.PI / 180)
    rgb = oklabToRgb(number(parts[0], 1), c * Math.cos(h), c * Math.sin(h))
  } else rgb = oklabToRgb(number(parts[0], 1), number(parts[1], 0.4), number(parts[2], 0.4))
  if (rgb.some((n) => !Number.isFinite(n)) || Number.isNaN(alpha)) return null
  return { rgb: rgb.map(channel), alpha }
}

function hslToRgb(h, s, l) {
  const f = (n) => {
    const k = (((n + h / 30) % 12) + 12) % 12
    return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))
  }
  return [f(0), f(8), f(4)]
}

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const fromLinear = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)

function oklabToRgb(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((c) => 255 * fromLinear(clamp(c, 0, 1)))
}

function rgbToOklab(rgb) {
  const [r, g, b] = rgb.map((c) => toLinear(c / 255))
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}

export const toHex = (rgb) => `#${rgb.map((c) => channel(c).toString(16).padStart(2, '0')).join('')}`
export const fromHex = (hex) => parseColor(hex).rgb
export const mix = (a, b, share) => a.map((c, i) => channel(c * (1 - share) + b[i] * share))
export const over = ({ rgb, alpha }, under) => mix(under, rgb, alpha)
export const lightness = (rgb) => rgbToOklab(rgb)[0]
export function chroma(rgb) {
  const [, a, b] = rgbToOklab(rgb)
  return Math.hypot(a, b)
}

export function distance(a, b) {
  const [x, y] = [rgbToOklab(a), rgbToOklab(b)]
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2])
}

export function contrast(a, b) {
  const luminance = (rgb) => {
    const [r, g, bl] = rgb.map((c) => toLinear(c / 255))
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [x, y] = [luminance(a), luminance(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

// 글자색의 밝기만 옮긴다. 모든 바탕에서 읽히는 가장 가까운 색을 고른다.
export function readable(ink, papers, ratio = 4.5) {
  const passes = (rgb) => papers.every((paper) => contrast(rgb, paper) >= ratio)
  if (passes(ink)) return ink
  const [L, a, b] = rgbToOklab(ink)
  for (let step = 1; step <= 100; step++) {
    for (const next of [L - step / 100, L + step / 100]) {
      if (next < 0 || next > 1) continue
      // 검정이나 흰색에 가까워지면 채도도 줄여야 화면에 낼 수 있는 색으로 남는다.
      const keep = Math.min(1, next / Math.max(L, 0.01), (1 - next) / Math.max(1 - L, 0.01))
      const rgb = oklabToRgb(next, a * keep, b * keep).map(channel)
      if (passes(rgb)) return rgb
    }
  }
  return (
    [
      [0, 0, 0],
      [255, 255, 255],
    ].find(passes) ?? null
  )
}
