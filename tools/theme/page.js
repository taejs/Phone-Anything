// 페이지 안에서 도는 함수라서 바깥의 것을 쓸 수 없다. 클래스 이름을 믿지 않고
// 격자 위의 점마다 실제로 칠해진 색을 본다. 돌려주는 것은 Samples다.
export function samplePage() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const pen = canvas.getContext('2d', { willReadFrequently: true })
  const cache = new Map()
  const read = (css) => {
    if (!cache.has(css)) {
      pen.clearRect(0, 0, 1, 1)
      pen.fillStyle = 'rgba(0,0,0,0)'
      pen.fillStyle = css
      pen.fillRect(0, 0, 1, 1)
      const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data
      cache.set(css, { rgb: [r, g, b], alpha: a / 255 })
    }
    return cache.get(css)
  }
  const mix = (under, { rgb, alpha }) => under.map((c, i) => Math.round(c * (1 - alpha) + rgb[i] * alpha))
  const picture = (style) => /url\(|gradient/.test(style.backgroundImage)
  // html이 비치면 브라우저는 body의 바탕색을 화면 전체에 칠한다.
  const base = [document.documentElement, document.body].map((el) => read(getComputedStyle(el).backgroundColor)).find((color) => color.alpha > 0.98)?.rgb ?? [255, 255, 255]
  // 요소 뒤에 칠해진 색. 그림이 깔려 있으면 null
  const paperOf = (element) => {
    const layers = []
    for (let el = element; el; el = el.parentElement) {
      const style = getComputedStyle(el)
      if (picture(style) || /^(IMG|VIDEO|CANVAS|IFRAME|PICTURE)$/.test(el.tagName)) return null
      const color = read(style.backgroundColor)
      if (color.alpha > 0) layers.push(color)
      if (color.alpha > 0.98) break
    }
    return layers.reverse().reduce(mix, base)
  }
  const tally = () => {
    const map = new Map()
    return {
      add: (value, weight) => {
        const key = JSON.stringify(value)
        map.set(key, (map.get(key) ?? 0) + weight)
      },
      list: () =>
        [...map]
          .map(([key, weight]) => [JSON.parse(key), weight])
          .sort((a, b) => b[1] - a[1])
          .slice(0, 40),
    }
  }
  const out = Object.fromEntries(['paper', 'ink', 'accent', 'line', 'font', 'heading', 'controlRadius', 'cardRadius', 'space'].map((key) => [key, tally()]))
  const [width, height] = [innerWidth, innerHeight]
  const px = (text) => parseFloat(text) || 0

  // 쿠키 동의 창이 화면을 다 덮을 때가 있어서 body의 색은 늘 넣어 둔다.
  out.paper.add(paperOf(document.body) ?? [255, 255, 255], 1)
  const screens = Math.min(3, Math.ceil(document.documentElement.scrollHeight / height))
  for (let screen = 0; screen < screens; screen++) {
    scrollTo({ top: screen * height, behavior: 'instant' })
    for (let y = 10; y < height; y += 20) {
      for (let x = 10; x < width; x += 20) {
        const el = document.elementFromPoint(x, y)
        const paper = el && paperOf(el)
        if (paper) out.paper.add(paper, 1)
      }
    }
  }
  scrollTo({ top: 0, behavior: 'instant' })

  const limit = height * 4
  let seen = 0
  for (const el of document.body.querySelectorAll('*')) {
    if (++seen > 8000) break
    const box = el.getBoundingClientRect()
    if (box.width < 2 || box.height < 2 || box.top > limit || box.bottom < 0 || box.left > width || box.right < 0) continue
    const style = getComputedStyle(el)
    if (style.visibility !== 'visible' || style.opacity === '0') continue

    let letters = 0
    for (const node of el.childNodes) if (node.nodeType === 3) letters += node.data.trim().length
    const isControl =
      el.matches('button, [role=button], input[type=submit], input[type=button], a[class*=btn i], a[class*=button i]') ||
      (el.tagName === 'A' && read(style.backgroundColor).alpha > 0.5 && box.height < 72 && box.width < 420)
    const fill = read(style.backgroundColor)

    if (letters) {
      const ink = read(style.color)
      const paper = paperOf(el)
      if (ink.alpha > 0.3 && !isControl) out.ink.add(paper ? mix(paper, ink) : ink.rgb, Math.min(letters, 400))
      if (/^H[1-3]$/.test(el.tagName)) out.heading.add(style.fontFamily, letters)
      else out.font.add(style.fontFamily, Math.min(letters, 400))
      if (el.tagName === 'A' && !isControl && Math.max(...ink.rgb) - Math.min(...ink.rgb) > 30) out.accent.add(ink.rgb, 0.3)
    }
    if (isControl && box.height >= 20 && box.height < 90 && box.width >= 32) {
      if (fill.alpha > 0.9 && !picture(style)) out.accent.add(fill.rgb, Math.sqrt(box.width * box.height) / 20)
      if (fill.alpha > 0.1 || px(style.borderTopWidth)) {
        out.controlRadius.add(Math.min(28, px(style.borderTopLeftRadius)), 1)
        const pad = px(style.paddingTop)
        out.space.add(pad >= 2 ? pad : (box.height - px(style.lineHeight || '20')) / 2, 1)
      }
    } else if (box.width > 140 && box.width < width * 0.8 && box.height > 90 && (fill.alpha > 0.5 || px(style.borderTopWidth) || style.boxShadow !== 'none')) {
      out.cardRadius.add(Math.min(28, px(style.borderTopLeftRadius)), 1)
    }
    if (px(style.borderTopWidth) && style.borderTopStyle !== 'none') {
      const line = read(style.borderTopColor)
      const paper = line.alpha > 0.03 && paperOf(el)
      if (paper) out.line.add(mix(paper, line), 1)
    }
  }
  return JSON.stringify(Object.fromEntries(Object.entries(out).map(([key, value]) => [key, value.list()])))
}
