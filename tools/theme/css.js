// 브라우저 없이 읽는다. 화면을 그려 보지는 않는다. 스타일시트를 읽고 var()를 풀고,
// 규칙마다 HTML에서 그 클래스를 단 태그가 몇 개인지로 무게를 단다.
import { over, parseColor } from './color.js'
import { get, parseUrl, ThemeError } from './guard.js'
import { emptySamples } from './theme.js'

const MAX_SHEETS = 24
const MAX_CSS = 6 * 1024 * 1024

export async function readSite(url, options = {}) {
  const page = await get(url, { ...options, accept: 'text/html' })
  if (page.type && !/html/i.test(page.type)) throw new ThemeError('not-html', page.type)
  const base = parseUrl(/<base\b[^>]*\bhref\s*=\s*["']?([^"'\s>]+)/i.exec(page.text)?.[1] ?? page.url, page.url).href
  const sheets = [...page.text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((match) => match[1])
  const queue = []
  const enqueue = (href, from) => {
    try {
      const link = parseUrl(href, from).href
      if (!queue.includes(link) && queue.length < MAX_SHEETS) queue.push(link)
    } catch {
      /* data:나 깨진 주소에는 테마가 없다 */
    }
  }
  for (const [tag] of page.text.matchAll(/<link\b[^>]*>/gi)) {
    const attrs = attributes(tag)
    if (/\bstylesheet\b/i.test(attrs.rel ?? '') && attrs.href && !/print|dark/i.test(attrs.media ?? '')) enqueue(attrs.href, base)
  }
  let total = sheets.reduce((sum, css) => sum + css.length, 0)
  for (let i = 0; i < queue.length && total < MAX_CSS; i++) {
    const sheet = await get(queue[i], { ...options, accept: 'text/css' }).catch(() => null)
    if (!sheet) continue
    total += sheet.text.length
    for (const [, href] of sheet.text.matchAll(/@import\s+(?:url\()?\s*["']?([^"')\s;]+)/gi)) enqueue(href, sheet.url)
    sheets.push(sheet.text)
  }
  return fromCss(page.text, sheets)
}

const entity = (text) =>
  text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
function attributes(tag) {
  const attrs = {}
  for (const [, key, a, b, c] of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g)) attrs[key.toLowerCase()] = entity(a ?? b ?? c ?? '')
  return attrs
}

// 규칙마다 { selector, body }를 낸다. @media, @supports, @layer와 중첩 규칙 안까지 들어간다.
export function* rules(css, parent = '', depth = 0) {
  let at = 0
  let head = 0
  let own = ''
  while (at < css.length) {
    const c = css[at]
    if (c === '/' && css[at + 1] === '*') {
      const end = css.indexOf('*/', at + 2)
      const next = end < 0 ? css.length : end + 2
      css = css.slice(0, at) + ' '.repeat(Math.min(1, next - at)) + css.slice(next)
      continue
    }
    if (c === '"' || c === "'") {
      at = closing(css, at, c)
    } else if (c === '(') {
      at = closing(css, at, ')')
    } else if (c === ';') {
      own += css.slice(head, at + 1)
      head = at + 1
    } else if (c === '{') {
      const selector = css.slice(head, at).trim()
      const end = block(css, at)
      const body = css.slice(at + 1, end)
      if (depth < 12) {
        if (selector.startsWith('@')) {
          const skip = /^@(?:-\w+-)?(?:font-face|keyframes|property|page|counter-style)|prefers-color-scheme:\s*dark|\bprint\b|prefers-contrast|forced-colors/i.test(selector)
          if (!skip) yield* rules(body, parent, depth + 1)
        } else yield* rules(body, parent && selector.includes('&') ? selector.replaceAll('&', parent) : parent ? `${parent} ${selector}` : selector, depth + 1)
      }
      at = end
      head = end + 1
    } else if (c === '}') head = at + 1
    at++
  }
  own += css.slice(head)
  if (parent && own.trim()) yield { selector: parent, body: own }
}

function closing(css, at, mark) {
  for (let i = at + 1; i < css.length; i++) {
    if (css[i] === '\\') i++
    else if (css[i] === mark) return i
  }
  return css.length
}

function block(css, at) {
  let depth = 0
  for (let i = at; i < css.length; i++) {
    const c = css[i]
    if (c === '\\') i++
    else if (c === '"' || c === "'") i = closing(css, i, c)
    else if (c === '{') depth++
    else if (c === '}' && --depth === 0) return i
  }
  return css.length
}

function declarations(body) {
  const found = []
  for (const line of body.split(/;(?![^(]*\))/)) {
    const colon = line.indexOf(':')
    if (colon > 0)
      found.push([
        line
          .slice(0, colon)
          .trim()
          .toLowerCase()
          .replace(/^--.*/, () => line.slice(0, colon).trim()),
        line
          .slice(colon + 1)
          .replace(/!important/i, '')
          .trim(),
      ])
  }
  return found
}

function readTags(html) {
  const tags = new Map()
  const classes = new Map()
  const ids = new Set()
  const roots = []
  const add = (map, key) => map.set(key, (map.get(key) ?? 0) + 1)
  const body = html.replace(/<(script|style|svg|template)\b[\s\S]*?<\/\1>/gi, '')
  for (const [tag, rawName] of body.matchAll(/<([a-z][\w-]*)\b[^>]*>/gi)) {
    const name = rawName.toLowerCase()
    const attrs = attributes(tag)
    const own = (attrs.class ?? '').split(/\s+/).filter(Boolean)
    add(tags, name)
    for (const one of new Set(own)) add(classes, one)
    if (attrs.id) ids.add(attrs.id)
    if (name === 'html' || name === 'body') roots.push({ name, classes: own, attrs })
  }
  if (!roots.some((root) => root.name === 'html')) roots.push({ name: 'html', classes: [], attrs: {} })
  if (!roots.some((root) => root.name === 'body')) roots.push({ name: 'body', classes: [], attrs: {} })
  return { tags, classes, ids, roots }
}

const STATE = /::|:(?:hover|focus|active|visited|disabled|checked|before|after|target|first-letter|selection|placeholder|autofill)|\[disabled|\[aria-disabled/i

// "a.b#c[d=e]"를 조각낸다. ".md\:p-4"처럼 역슬래시가 든 이름은 하나로 둔다.
function compound(text) {
  const bare = text.replace(/:(?:is|where|not|has)\([^)]*\)/g, '').replace(/:[\w-]+(?:\([^)]*\))?/g, '')
  const name = (raw) => raw.slice(1).replace(/\\(.)/g, '$1')
  return {
    tag: /^[a-z][\w-]*/i.exec(bare)?.[0].toLowerCase() ?? null,
    classes: (bare.match(/\.(?:\\.|[\w-]|[^\x00-\x7f])+/g) ?? []).map(name),
    ids: (bare.match(/#(?:\\.|[\w-])+/g) ?? []).map(name),
    attrs: [...text.matchAll(/\[([\w-]+)(?:[~|^$*]?=["']?([^"'\]]*)["']?)?\]/g)].map(([, key, value]) => [key.toLowerCase(), value]),
    root: /^:root|^:host/.test(text),
  }
}

function weigh(selector, html) {
  const last = selector
    .trim()
    .split(/\s*[\s>+~]\s*(?![^([]*[)\]])/)
    .at(-1)
  const parts = compound(last)
  if (last === '*') return { parts, weight: 0 }
  const counts = []
  if (parts.tag) counts.push(html.tags.get(parts.tag) ?? 0)
  for (const one of parts.classes) counts.push(html.classes.get(one) ?? 0)
  for (const id of parts.ids) counts.push(html.ids.has(id) ? 1 : 0)
  // 스크립트로 그리는 페이지에는 태그가 거의 없다. 맞는 태그가 없는 규칙도 조금은 쳐 준다.
  return { parts, weight: counts.length ? Math.max(0.01, Math.min(...counts)) : 0.01 }
}

// 지금 받은 페이지의 <html>이나 <body>에 걸리는 규칙인가
function rootOf(selector, html) {
  const chain = selector.trim().split(/\s*[\s>]\s*(?![^([]*[)\]])/)
  if (chain.length > 2) return null
  const parts = compound(chain.at(-1))
  if (parts.ids.length) return null
  const named = parts.root ? 'html' : parts.tag
  if (named && named !== 'html' && named !== 'body') return null
  const root = html.roots.find(
    (one) =>
      (!named || one.name === named) &&
      parts.classes.every((name) => one.classes.includes(name)) &&
      parts.attrs.every(([key, value]) => key in one.attrs && (value === undefined || one.attrs[key] === value)),
  )
  return root && (named || parts.classes.length || parts.attrs.length) ? root.name : null
}

function resolver(vars) {
  const resolve = (value, depth = 0) => {
    if (depth > 12 || value.length > 2000) return ''
    const at = value.indexOf('var(')
    if (at < 0) return value
    let level = 0
    let end = at + 3
    for (; end < value.length; end++) {
      if (value[end] === '(') level++
      else if (value[end] === ')' && --level === 0) break
    }
    const inside = value.slice(at + 4, end)
    const comma = inside.indexOf(',')
    const name = (comma < 0 ? inside : inside.slice(0, comma)).trim()
    const found = vars.get(name) ?? (comma < 0 ? '' : inside.slice(comma + 1).trim())
    return resolve(value.slice(0, at) + found + value.slice(end + 1), depth + 1)
  }
  return resolve
}

const COLOR = /#[0-9a-f]{3,8}\b|(?:rgba?|hsla?|oklch|oklab)\([^()]*\)|\b(?:white|black|transparent)\b/i
function firstColor(text) {
  const match = COLOR.exec(text)
  return match ? parseColor(match[0]) : parseColor(text)
}

function length(text) {
  const match = /^(-?[\d.]+)(px|rem|em|%)?$/.exec(text)
  if (!match) return null
  const size = parseFloat(match[1])
  if (match[2] === '%') return size >= 50 ? 999 : null
  return match[2] === 'rem' || match[2] === 'em' ? size * 16 : size
}

const CONTROL = /btn|button|cta\b/i

export function fromCss(pageHtml, sheets) {
  const html = readTags(pageHtml)
  const all = []
  const rootVars = new Map()
  const otherVars = new Map()
  for (const css of sheets) {
    for (const { selector, body } of rules(css)) {
      const decls = declarations(body)
      const selectors = selector.split(/,(?![^([]*[)\]])/)
      const isRoot = selectors.some((one) => /^\s*(?::root|:host|html|body|\*)/.test(one) || rootOf(one, html)) && selectors.some((one) => one.trim() === '*' || rootOf(one, html))
      for (const [key, value] of decls) {
        if (!key.startsWith('--')) continue
        if (isRoot) rootVars.set(key, value)
        else if (!otherVars.has(key)) otherVars.set(key, value)
      }
      all.push({ selectors, decls })
    }
  }
  const resolve = resolver({ get: (key) => rootVars.get(key) ?? otherVars.get(key) })

  const samples = emptySamples()
  const root = {}
  for (const { selectors, decls } of all) {
    for (const selector of selectors) {
      if (STATE.test(selector)) continue
      const rootName = rootOf(selector, html)
      const { parts, weight } = weigh(selector, html)
      if (!weight) continue
      const isControl = parts.tag === 'button' || CONTROL.test(parts.classes.join(' '))
      const isLink = parts.tag === 'a'
      const isHeading = /^h[1-3]$/.test(parts.tag ?? '')
      for (const [key, raw] of decls) {
        if (key.startsWith('--')) continue
        const value = resolve(raw)
        if (key === 'background-color' || key === 'background') {
          const read = /url\(|gradient/i.test(value) ? null : firstColor(value)
          if (!read || read.alpha < 0.6) continue
          const rgb = over(read, [255, 255, 255])
          if (rootName) root[rootName === 'body' ? 'bodyPaper' : 'htmlPaper'] = rgb
          else if (isControl) samples.accent.push([rgb, weight * 3])
          else samples.paper.push([rgb, weight])
        } else if (key === 'color') {
          const read = firstColor(value)
          if (!read || read.alpha < 0.6) continue
          if (rootName) root.ink = read.rgb
          else if (isLink && Math.max(...read.rgb) - Math.min(...read.rgb) > 30) samples.accent.push([read.rgb, weight * 0.2])
          else samples.ink.push([read.rgb, weight])
        } else if (/^border(-top|-bottom)?(-color)?$/.test(key)) {
          const read = firstColor(value)
          if (read && read.alpha > 0.05) samples.line.push([over(read, root.bodyPaper ?? [255, 255, 255]), weight])
        } else if (key === 'font-family') {
          if (/inherit|icon|awesome/i.test(value) || !value) continue
          if (isHeading) samples.heading.push([value, weight])
          else samples.font.push([value, rootName ? 1e6 : weight])
        } else if (key === 'border-radius') {
          const size = length(value.split(/\s+/)[0])
          if (size !== null) samples[isControl ? 'controlRadius' : 'cardRadius'].push([Math.min(size, 28), weight])
        } else if (isControl && (key === 'padding' || key === 'padding-top' || key === 'padding-block')) {
          const size = length(value.split(/\s+/)[0])
          if (size !== null && size >= 2 && size <= 32) samples.space.push([size, weight])
        }
      }
    }
  }
  // 이름에는 뜻이 있다. :root의 --color-primary 하나가 규칙 여러 개보다 믿을 만하다.
  for (const [key, raw] of rootVars) {
    if (!/(?:primary|accent|brand|cta)(?:-?(?:color|bg|base|default|500|600))?$/i.test(key)) continue
    const value = resolve(raw)
    const read = firstColor(value) ?? parseColor(`hsl(${value})`)
    if (read && read.alpha > 0.9) samples.accent.push([read.rgb, /primary|brand/i.test(key) ? 40 : 15])
  }
  const paper = root.bodyPaper ?? root.htmlPaper ?? [255, 255, 255]
  samples.paper.push([paper, 1e6])
  if (root.ink) samples.ink.push([root.ink, 1e6])
  return samples
}
