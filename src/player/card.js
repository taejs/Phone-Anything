// 엔딩을 자랑하는 그림. 엔딩의 이름과 내용은 넣지 않는다.

/** @returns {HTMLCanvasElement} */
export function drawCard({ story, found, words, minutes, clock, style }) {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 675
  const c = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'))
  const get = (name) => style.getPropertyValue(name).trim()
  const fill = (color, x, y, w, hh) => {
    c.fillStyle = color
    c.fillRect(x, y, w, hh)
  }
  const write = (text, x, y, size, family, color, weight = 400) => {
    c.font = `${weight} ${size}px ${get(family)}`
    c.fillStyle = color
    c.fillText(text, x, y)
  }
  const [night, day, accent] = ['--night', '--day', '--accent'].map(get)
  fill(night, 0, 0, 1200, 675)

  // 왼쪽에 알림이 온 폰. 누가 무슨 말을 했는지는 지워져 있다.
  const box = (x, y, w, hh, r) => {
    c.beginPath()
    c.roundRect ? c.roundRect(x, y, w, hh, r) : c.rect(x, y, w, hh)
  }
  c.lineWidth = 7
  c.strokeStyle = day
  box(92, 72, 336, 700, 40)
  c.stroke()
  write(clock, 126, 206, 92, '--font-ui', day, 300)
  for (const [i, widths] of [[90, 236], [64, 196, 150]].entries()) {
    const y = 258 + i * 138
    c.fillStyle = day
    box(116, y, 288, i ? 156 : 118, 12)
    c.fill()
    widths.forEach((w, row) => fill(row ? night : accent, 136, y + 24 + row * 40, w, 24))
  }

  // 제목이 길면 줄을 나눈다
  let size = 100
  const wrap = () => {
    c.font = `400 ${size}px ${get('--font-letter')}`
    const rows = ['']
    for (const word of story.title.split(/(\s+)/)) {
      if (c.measureText(rows[rows.length - 1] + word).width > 660 && rows[rows.length - 1]) rows.push('')
      rows[rows.length - 1] += rows[rows.length - 1] || word.trim() ? word : ''
    }
    return rows
  }
  while (size > 44 && (wrap().length > 2 || wrap().some((row) => c.measureText(row).width > 660))) size -= 6
  wrap().forEach((row, i) => write(row, 496, 180 + i * size * 1.2, size, '--font-letter', day))
  const side = Math.min(64, 640 / story.endings.length - 14)
  story.endings.forEach((_, i) => {
    const x = 496 + i * (side + 14)
    if (found.has(i)) fill(accent, x, 404, side, side)
    c.lineWidth = 4
    c.strokeRect(x + 2, 406, side - 4, side - 4)
  })
  write(words.cardLine(found.size, story.endings.length), 496, 540, 44, '--font-ui', day, 600)
  c.globalAlpha = 0.75
  write([words.cardTime(minutes), story.by].filter(Boolean).join(' · '), 496, 592, 28, '--font-ui', day)
  c.globalAlpha = 1
  return canvas
}
