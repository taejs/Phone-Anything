// 재는 도구가 참값을 되찾아 오는지 본다. 답을 아는 그림을 그려 놓고 재 본다.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deflateSync } from 'node:zlib'
import { compare, crossing, decodePng, encodePng, fitCorner, ink, lines, palette, pointed, sample, scan } from '../scripts/measure.mjs'

const image = (width, height, fill = [255, 255, 255]) => {
  const data = new Uint8Array(width * height * 4)
  for (let i = 0; i < width * height; i++) data.set([...fill, 255], i * 4)
  return { width, height, data }
}
const paint = (img, x, y, w, h, color) => {
  for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) img.data.set([...color, 255], ((y + dy) * img.width + x + dx) * 4)
  return img
}
/** 모서리가 (r-dx)^n + (r-dy)^n = r^n 인 네모를 8x8로 덧칠해 그린다 */
const superellipse = (img, { x, y, w, h, r, n }, color) => {
  const inside = (px, py) => {
    if (px < x || px > x + w || py < y || py > y + h) return false
    const dx = Math.min(px - x, x + w - px)
    const dy = Math.min(py - y, y + h - py)
    return dx >= r || dy >= r || (r - dx) ** n + (r - dy) ** n <= r ** n
  }
  for (let py = 0; py < img.height; py++) {
    for (let px = 0; px < img.width; px++) {
      let hit = 0
      for (let sy = 0; sy < 8; sy++) for (let sx = 0; sx < 8; sx++) if (inside(px + (sx + 0.5) / 8, py + (sy + 0.5) / 8)) hit++
      if (!hit) continue
      const f = hit / 64
      const i = (py * img.width + px) * 4
      for (let k = 0; k < 3; k++) img.data[i + k] = Math.round(img.data[i + k] * (1 - f) + color[k] * f)
    }
  }
  return img
}

test('PNG를 쓰고 다시 읽으면 픽셀이 그대로다', () => {
  const made = paint(image(9, 7, [12, 34, 56]), 2, 3, 4, 2, [200, 100, 50])
  const back = decodePng(encodePng(made))
  assert.equal(back.width, 9)
  assert.equal(back.height, 7)
  assert.deepEqual([...back.data], [...made.data])
})

test('색 수가 적은 PNG(팔레트, 8비트)도 읽는다', () => {
  // IHDR, PLTE, IDAT을 손으로 적는다. 아이폰 밖에서 온 그림은 이런 모양일 때가 있다
  const crc = (() => {
    const table = Array.from({ length: 256 }, (_, n) => {
      let c = n
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
      return c >>> 0
    })
    return (buf) => {
      let c = 0xffffffff
      for (const byte of buf) c = table[(c ^ byte) & 0xff] ^ (c >>> 8)
      return (c ^ 0xffffffff) >>> 0
    }
  })()
  const chunk = (type, body) => {
    const head = Buffer.alloc(4)
    head.writeUInt32BE(body.length)
    const rest = Buffer.concat([Buffer.from(type), body])
    const sum = Buffer.alloc(4)
    sum.writeUInt32BE(crc(rest))
    return Buffer.concat([head, rest, sum])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(4, 0)
  ihdr.writeUInt32BE(2, 4)
  ihdr.set([8, 3, 0, 0, 0], 8)
  const rows = Buffer.from([0, 0, 1, 0, 1, 0, 1, 1, 0, 1])
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('PLTE', Buffer.from([0x11, 0x22, 0x33, 0xee, 0xdd, 0xcc])),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ])
  const back = decodePng(png)
  assert.equal(back.width, 4)
  assert.deepEqual([...back.data.slice(0, 8)], [0x11, 0x22, 0x33, 255, 0xee, 0xdd, 0xcc, 255])
  assert.deepEqual([...back.data.slice(16, 20)], [0xee, 0xdd, 0xcc, 255]) // 둘째 줄 첫 칸
})

test('고른 네모는 색이 그대로 나오고, 기울기가 있으면 flat이 false다', () => {
  const img = paint(image(20, 20), 4, 4, 6, 6, [0x0a, 0x70, 0xeb])
  const flat = sample(img, { x: 5, y: 5, w: 4, h: 4 })
  assert.equal(flat.hex, '#0a70eb')
  assert.equal(flat.flat, true)
  assert.equal(sample(img, { x: 2, y: 5, w: 6, h: 4 }).flat, false)
})

test('많이 쓰인 색을 차례로 센다', () => {
  const img = paint(image(10, 10), 0, 0, 10, 5, [0, 0, 0])
  const [first, second] = palette(img, { top: 2 })
  assert.equal(first.share, 50)
  assert.equal(second.share, 50)
  assert.deepEqual([first.hex, second.hex].sort(), ['#000000', '#ffffff'])
})

test('줄을 따라가면 고른 구간의 길이와 경계의 자리가 참값대로 나온다', () => {
  const img = paint(image(60, 10), 20, 0, 15, 10, [0xff, 0x3b, 0x30])
  const { segments } = scan(img, { axis: 'row', at: 5 })
  assert.deepEqual(segments.map((s) => s.kind), ['flat', 'edge', 'flat', 'edge', 'flat'])
  assert.equal(segments[0].px, 20)
  assert.equal(segments[1].at, 20)
  assert.equal(segments[2].hex, '#ff3b30')
  assert.equal(segments[2].px, 15)
  assert.equal(segments[3].at, 35)
})

test('--scale을 주면 길이마다 pt가 함께 붙는다', () => {
  const img = paint(image(60, 10), 18, 0, 15, 10, [0, 0, 0])
  const { segments } = scan(img, { axis: 'row', at: 5 })
  const bar = pointed(segments, 3).find((s) => s.hex === '#000000')
  assert.equal(bar.px, 15)
  assert.equal(bar.pt, 5)
  assert.equal(pointed({ radius: 54, hex: '#fff' }, 3).radiusPt, 18)
  assert.match(lines([{ a: 1, b: 2 }]), /\{ "a": 1, "b": 2 \}/)
})

test('바탕과 같은 색 사이에 낀 가는 선은 굵기로 잰다', () => {
  const img = image(40, 10)
  // 1px 선 하나와, 반만 덮인 2px 선 하나
  paint(img, 10, 0, 1, 10, [0x3c, 0x3c, 0x43])
  for (let y = 0; y < 10; y++) {
    img.data.set([0x9e, 0x9e, 0xa1, 255], (y * 40 + 25) * 4)
    img.data.set([0x3c, 0x3c, 0x43, 255], (y * 40 + 26) * 4)
  }
  const { segments } = scan(img, { axis: 'row', at: 5 })
  const [thin, thick] = segments.filter((s) => s.kind === 'line')
  assert.equal(thin.px, 1)
  assert.equal(thin.color, '#3c3c43')
  assert.ok(Math.abs(thick.px - 1.5) < 0.1, `굵기 ${thick.px}`)
})

test('경계는 픽셀 아래까지 잰다', () => {
  const img = image(20, 5)
  paint(img, 10, 0, 10, 5, [0, 0, 0])
  for (let y = 0; y < 5; y++) img.data.set([128, 128, 128, 255], (y * 20 + 9) * 4) // 반만 덮인 픽셀
  const found = crossing(img, { axis: 'row', line: 2, from: 0, to: 19 })
  assert.ok(Math.abs(found.at - 9.5) < 0.1, `경계 ${found.at}`)
  assert.equal(found.outside, '#ffffff')
  assert.equal(found.inside, '#000000')
})

test('글자가 차지한 높이와 글자 사이의 틈을 잰다', () => {
  const img = image(60, 40)
  paint(img, 5, 10, 8, 14, [0, 0, 0])
  paint(img, 18, 10, 8, 14, [0, 0, 0])
  const found = ink(img, { x: 0, y: 0, w: 60, h: 40 })
  assert.equal(found.top, 10)
  assert.equal(found.bottom, 23)
  assert.equal(found.inkHeight, 14)
  assert.equal(found.left, 5)
  assert.equal(found.right, 25)
  assert.deepEqual(found.gaps, [{ from: 13, px: 5 }])
})

test('둥근 모서리의 반지름을 되찾는다', () => {
  const img = superellipse(image(200, 160), { x: 30, y: 25, w: 140, h: 110, r: 40, n: 2 }, [0, 0, 0])
  const found = fitCorner(img, { x: 30, y: 25, w: 140, h: 110, corner: 'tl' })
  assert.ok(Math.abs(found.radius - 40) <= 1, `반지름 ${found.radius}`)
  assert.ok(Math.abs(found.exponent - 2) <= 0.2, `지수 ${found.exponent}`)
  assert.equal(found.shape, 'circular')
  assert.ok(Math.abs(found.cssRadius - 40) <= 2, `css 반지름 ${found.cssRadius}`)
  assert.ok(found.rms < 0.3, `어긋남 ${found.rms}`)
  assert.equal(found.width, 140)
})

test('아이폰처럼 이어진 모서리는 지수가 높게 나온다', () => {
  const img = superellipse(image(200, 160), { x: 30, y: 25, w: 140, h: 110, r: 40, n: 4.5 }, [0, 0, 0])
  const found = fitCorner(img, { x: 30, y: 25, w: 140, h: 110, corner: 'br' })
  assert.ok(Math.abs(found.radius - 40) <= 2, `반지름 ${found.radius}`)
  assert.ok(found.exponent >= 3.2, `지수 ${found.exponent}`)
  assert.equal(found.shape, 'continuous')
  assert.ok(found.cssRadius < found.radius, '45도 자리로 잰 반지름이 더 작다')
})

test('두 그림의 차이를 세고, 가린 곳은 빼고 센다', () => {
  const one = paint(image(40, 40), 10, 10, 10, 10, [0, 0, 0])
  const two = paint(image(40, 40), 10, 10, 10, 10, [0, 0, 0])
  assert.equal(compare(one, two).overTol, 0)
  paint(two, 12, 12, 2, 2, [255, 0, 0])
  const off = compare(one, two)
  assert.equal(off.maxDelta, 255)
  assert.ok(off.overTol > 0)
  assert.equal(compare(one, two, { masks: [[12, 12, 2, 2]] }).overTol, 0)
})

test('나란히 놓은 그림은 세 장 너비의 PNG다', () => {
  const one = image(30, 20)
  const two = paint(image(30, 20), 0, 0, 5, 5, [0, 0, 0])
  const { images } = compare(one, two)
  const back = decodePng(encodePng(images.sideBySide))
  assert.equal(back.width, 90)
  assert.equal(back.height, 20)
})
