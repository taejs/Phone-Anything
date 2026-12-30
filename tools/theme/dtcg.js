// W3C 디자인 토큰(DTCG)을 Samples로 바꾼다. `dembrandt --dtcg`의 출력에 맞췄고 다른 도구의 것도 읽는다.
// $extensions와 $description에는 사이트 주소가 들어 있을 수 있어서 결과에 옮기지 않는다.
import { chroma, distance, lightness, parseColor } from './color.js'
import { ThemeError } from './guard.js'
import { emptySamples } from './theme.js'

function flatten(node, path = [], type, found = new Map()) {
  if (!node || typeof node !== 'object' || path.length > 12) return found
  const kind = node.$type ?? type
  if ('$value' in node) found.set(path.join('.'), { kind, value: node.$value, note: String(node.$description ?? '') })
  for (const [key, child] of Object.entries(node)) if (!key.startsWith('$')) flatten(child, [...path, key], kind, found)
  return found
}

function follow(tokens, value, depth = 0) {
  const link = typeof value === 'string' && /^\{([^{}]+)\}$/.exec(value)
  if (!link) return value
  if (depth > 8 || !tokens.has(link[1])) return null
  return follow(tokens, tokens.get(link[1]).value, depth + 1)
}

function color(value) {
  if (typeof value === 'string') return parseColor(value)
  if (!value || typeof value !== 'object') return null
  if (value.hex) return parseColor(value.hex)
  if (value.colorSpace === 'srgb' && Array.isArray(value.components)) return parseColor(`rgb(${value.components.map((c) => (Number(c) || 0) * 255).join(' ')})`)
  if (value.colorSpace === 'oklch' && Array.isArray(value.components)) return parseColor(`oklch(${value.components.join(' ')})`)
  return null
}

function px(value) {
  const size = typeof value === 'string' ? { value: parseFloat(value), unit: value.replace(/[\d.\s-]/g, '') } : value
  if (!size || !Number.isFinite(size.value)) return null
  return size.unit === 'rem' ? size.value * 16 : size.value
}

const ROLES = [
  ['line', /border|line|divider|outline|stroke/],
  ['ink', /text|foreground|^fg|[.-]fg|ink|on-/],
  ['paper', /background|surface|canvas|^bg|[.-]bg|paper|base$/],
  ['accent', /accent|primary|brand|action|link|button|cta/],
]

export function fromDtcg(json) {
  const tokens = flatten(json)
  if (!tokens.size) throw new ThemeError('not-tokens')
  const samples = emptySamples()
  const loose = []
  for (const [path, token] of tokens) {
    const name = path.toLowerCase()
    const value = follow(tokens, token.value)
    if (token.kind === 'color') {
      const read = color(value)
      if (!read || read.alpha < 0.95 || /shadow|chart|dark\b/.test(name)) continue
      const weight = Number(/count:\s*(\d+)/i.exec(token.note)?.[1]) || 1
      const role = ROLES.find(([, pattern]) => pattern.test(name))?.[0]
      // 도구들은 대표색을 primary라고 부른다. 옆에 있는 accent는 두 번째 색이다.
      if (role) samples[role].push([read.rgb, (/primary|brand/.test(name) ? 2000 : 1000) + weight])
      else loose.push([read.rgb, weight])
    } else if (token.kind === 'fontFamily') {
      const list = Array.isArray(value) ? value.join(', ') : value
      if (typeof list === 'string') samples[/head|display|title|serif/.test(name) && !/sans/.test(name) ? 'heading' : 'font'].push([list, 1])
    } else if (token.kind === 'typography' && value) {
      const family = follow(tokens, value.fontFamily)
      const size = px(follow(tokens, value.fontSize)) ?? 16
      const list = Array.isArray(family) ? family.join(', ') : family
      if (typeof list === 'string') samples[size >= 24 ? 'heading' : 'font'].push([list, /body|text$/.test(name) ? 4 : 2])
    } else if (token.kind === 'dimension') {
      const size = px(value)
      if (size === null || size < 0) continue
      if (/radius|corner|round/.test(name)) samples[/card|panel|lg|xl|large/.test(name) ? 'cardRadius' : 'controlRadius'].push([size, 1])
      else if (/spac|gap|padding|inset/.test(name) && size >= 4 && size <= 16) samples.space.push([size, 1])
    }
  }
  sortLoose(samples, loose)
  return samples
}

// 팔레트의 색에는 쓰임이 적혀 있지 않다. 무채색 가운데 글자색의 반대쪽 끝을 바탕으로 보고,
// 채도가 있는 색은 강조색 후보로 둔다.
function sortLoose(samples, loose) {
  const neutral = loose.filter(([rgb]) => chroma(rgb) < 0.04)
  const vivid = loose.filter(([rgb]) => chroma(rgb) >= 0.06)
  samples.accent.push(...vivid)
  if (!samples.paper.length && neutral.length) {
    const byLight = [...neutral].sort((a, b) => lightness(b[0]) - lightness(a[0]))
    const ink = samples.ink[0]?.[0]
    const paper = ink && lightness(ink) > 0.6 ? byLight.at(-1) : byLight[0]
    samples.paper.push([paper[0], 1000])
  }
  const paper = samples.paper[0]?.[0]
  for (const [rgb, weight] of neutral) if (paper && distance(rgb, paper) > 0.3) samples.ink.push([rgb, weight])
}
