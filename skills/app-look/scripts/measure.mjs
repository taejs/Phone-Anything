#!/usr/bin/env node
// 화면 그림 한 장에서 색, 길이, 모서리를 잰다. 눈으로 보지 않고 픽셀로 센다.
// node:zlib 말고는 아무것도 쓰지 않는다. PNG만 읽는다(8비트와 16비트, interlace 없는 것).

import { inflateSync, deflateSync } from 'node:zlib'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

// ── PNG 읽기와 쓰기 ──────────────────────────────────────────────

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (buf) => {
  let c = 0xffffffff
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

const paeth = (a, b, c) => {
  const p = a + b - c
  const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)]
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
}

/** PNG를 RGBA 8비트 한 장으로 편다. @returns {{width: number, height: number, data: Uint8Array, notes: string[]}} */
export function decodePng(buffer) {
  const file = Buffer.from(buffer)
  if (file.readUInt32BE(0) !== 0x89504e47) throw new Error('PNG가 아니다')
  const notes = []
  const idat = []
  let head, palette, alphas
  for (let at = 8; at + 8 <= file.length; ) {
    const length = file.readUInt32BE(at)
    const type = file.toString('ascii', at + 4, at + 8)
    const body = file.subarray(at + 8, at + 8 + length)
    if (type === 'IHDR') head = { width: body.readUInt32BE(0), height: body.readUInt32BE(4), depth: body[8], kind: body[9], interlace: body[12] }
    else if (type === 'PLTE') palette = body
    else if (type === 'tRNS') alphas = body
    else if (type === 'IDAT') idat.push(body)
    else if (type === 'iCCP' || type === 'cHRM') notes.push(`${type} 조각이 있다. sRGB가 아닌 색 공간일 수 있으니 색 값은 기기 화면과 다를 수 있다`)
    else if (type === 'IEND') break
    at += 12 + length
  }
  if (!head) throw new Error('IHDR가 없다')
  if (head.interlace) throw new Error('interlace PNG는 읽지 못한다. 다시 저장해서 쓴다')

  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[head.kind]
  if (!channels) throw new Error(`모르는 색 종류 ${head.kind}`)
  const { width, height, depth } = head
  const bits = channels * depth
  const stride = Math.ceil((bits * width) / 8)
  const step = Math.max(1, Math.ceil(bits / 8))
  const raw = inflateSync(Buffer.concat(idat))
  if (raw.length < (stride + 1) * height) throw new Error('그림 조각이 모자라다')

  const lines = Buffer.alloc(stride * height)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    const from = y * (stride + 1) + 1
    const to = y * stride
    for (let i = 0; i < stride; i++) {
      const x = raw[from + i]
      const a = i >= step ? lines[to + i - step] : 0
      const b = y > 0 ? lines[to - stride + i] : 0
      const c = i >= step && y > 0 ? lines[to - stride + i - step] : 0
      lines[to + i] = (filter === 0 ? x : filter === 1 ? x + a : filter === 2 ? x + b : filter === 3 ? x + ((a + b) >> 1) : x + paeth(a, b, c)) & 0xff
    }
  }

  const data = new Uint8Array(width * height * 4)
  const read = (y, index) => {
    if (depth === 8) return lines[y * stride + index]
    if (depth === 16) return lines[y * stride + index * 2]
    const bit = index * depth
    const byte = lines[y * stride + (bit >> 3)]
    const value = (byte >> (8 - depth - (bit & 7))) & ((1 << depth) - 1)
    return Math.round((value * 255) / ((1 << depth) - 1))
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const s = x * channels
      if (head.kind === 3) {
        const index = depth === 8 ? lines[y * stride + x] : Math.round((read(y, x) * ((1 << depth) - 1)) / 255)
        data.set([palette[index * 3], palette[index * 3 + 1], palette[index * 3 + 2], alphas?.[index] ?? 255], i)
      } else if (head.kind === 0 || head.kind === 4) {
        const g = read(y, s)
        data.set([g, g, g, head.kind === 4 ? read(y, s + 1) : 255], i)
      } else {
        data.set([read(y, s), read(y, s + 1), read(y, s + 2), head.kind === 6 ? read(y, s + 3) : 255], i)
      }
    }
  }
  return { width, height, data, notes }
}

/** RGBA 8비트 한 장을 PNG 파일로 만든다. */
export function encodePng({ width, height, data }) {
  const raw = Buffer.alloc((width * 4 + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0
    Buffer.from(data.buffer, data.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1)
  }
  const chunk = (type, body) => {
    const head = Buffer.alloc(4)
    head.writeUInt32BE(body.length)
    const rest = Buffer.concat([Buffer.from(type, 'ascii'), body])
    const sum = Buffer.alloc(4)
    sum.writeUInt32BE(crc32(rest))
    return Buffer.concat([head, rest, sum])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr.set([8, 6, 0, 0, 0], 8)
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
}

// ── 픽셀 다루기 ──────────────────────────────────────────────────

const at = (img, x, y) => {
  const i = (Math.min(img.height - 1, Math.max(0, y)) * img.width + Math.min(img.width - 1, Math.max(0, x))) * 4
  return [img.data[i], img.data[i + 1], img.data[i + 2], img.data[i + 3]]
}
const hex = (c) => `#${c.slice(0, 3).map((n) => Math.round(n).toString(16).padStart(2, '0')).join('')}`
const far = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]))
const span = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const round = (n, digits = 2) => (typeof n === 'number' ? Math.round(n * 10 ** digits) / 10 ** digits : n)

/** 네모 하나의 색. 고르지 않으면 flat이 false다. */
export function sample(img, { x, y, w = 1, h = 1 }) {
  const sum = [0, 0, 0, 0]
  const low = [255, 255, 255, 255]
  const high = [0, 0, 0, 0]
  let n = 0
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const c = at(img, x + dx, y + dy)
      for (let k = 0; k < 4; k++) {
        sum[k] += c[k]
        low[k] = Math.min(low[k], c[k])
        high[k] = Math.max(high[k], c[k])
      }
      n++
    }
  }
  const mean = sum.map((v) => v / n)
  const spread = Math.max(high[0] - low[0], high[1] - low[1], high[2] - low[2])
  return { hex: hex(mean), rgb: mean.slice(0, 3).map((v) => round(v, 1)), alpha: round(mean[3], 1), spread, flat: spread <= 2, pixels: n }
}

/** 많이 쓰인 색부터 센다. 바탕, 판, 글자색을 찾을 때 쓴다. */
export function palette(img, { x = 0, y = 0, w = img.width, h = img.height, top = 12 } = {}) {
  const count = new Map()
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const key = hex(at(img, x + dx, y + dy))
      count.set(key, (count.get(key) ?? 0) + 1)
    }
  }
  const total = w * h
  return [...count].sort((a, b) => b[1] - a[1]).slice(0, top).map(([color, n]) => ({ hex: color, share: round((n / total) * 100), pixels: n }))
}

/**
 * 가로줄이나 세로줄 하나를 따라가며 고른 구간, 경계, 가는 선을 찾는다.
 * 경계는 섞인 픽셀의 비율로 픽셀 아래까지 센다. 그래서 0.5pt 선의 굵기도 나온다.
 */
export function scan(img, { axis = 'row', at: line, from = 0, to, tol = 6, minFlat = 2 }) {
  const length = axis === 'row' ? img.width : img.height
  const end = Math.min(to ?? length - 1, length - 1)
  const pick = (i) => (axis === 'row' ? at(img, i, line) : at(img, line, i))
  /** @type {number[][]} */
  const px = []
  for (let i = from; i <= end; i++) px.push(pick(i))
  if (px.length < 2) throw new Error('잴 구간이 너무 짧다')

  // 이웃과 같은 색이 이어지는 곳이 고른 구간이다
  const flats = []
  for (let i = 0; i < px.length; ) {
    let j = i
    while (j + 1 < px.length && far(px[j], px[j + 1]) <= tol && far(px[i], px[j + 1]) <= tol * 1.5) j++
    if (j - i + 1 >= minFlat) flats.push({ i, j })
    i = j + 1
  }
  if (!flats.length) {
    const low = px.reduce((a, c) => (span(c, [0, 0, 0]) < span(a, [0, 0, 0]) ? c : a))
    const high = px.reduce((a, c) => (span(c, [0, 0, 0]) > span(a, [0, 0, 0]) ? c : a))
    return { note: '고른 구간이 없다. 기울기(그라데이션) 위를 지나는 줄이다', darkest: hex(low), lightest: hex(high), segments: [] }
  }

  const mean = ({ i, j }) => {
    const sum = [0, 0, 0, 0]
    for (let k = i; k <= j; k++) for (let c = 0; c < 4; c++) sum[c] += px[k][c]
    return sum.map((v) => v / (j - i + 1))
  }
  const colors = flats.map(mean)
  const out = []
  const borders = new Array(flats.length + 1).fill(null)
  borders[0] = from + flats[0].i
  borders[flats.length] = from + flats[flats.length - 1].j + 1

  // 고른 구간 사이에 낀 픽셀들: 같은 색 사이면 선, 다른 색 사이면 경계
  const between = []
  for (let k = 0; k + 1 < flats.length; k++) {
    const a = colors[k]
    const b = colors[k + 1]
    const s = flats[k].j + 1
    const e = flats[k + 1].i - 1
    if (far(a, b) <= tol * 2 && e >= s) {
      // 선: 바탕에서 가장 멀리 간 픽셀이 선의 색, 섞인 비율의 합이 굵기
      let peak = s
      for (let i = s; i <= e; i++) if (span(px[i], a) > span(px[peak], a)) peak = i
      const height = span(px[peak], a)
      let thick = 0
      for (let i = s; i <= e; i++) thick += Math.min(1, span(px[i], a) / (height || 1))
      let solid = 0
      for (let i = s; i <= e; i++) if (span(px[i], px[peak]) <= tol) solid++
      between.push({ kind: 'line', color: hex(px[peak]), thick, center: from + s + thick / 2 + (e - s + 1 - thick) / 2, pixels: [from + s, from + e], saturated: solid >= 2 })
      borders[k + 1] = from + s + (e - s + 1 - thick) / 2
    } else {
      // 경계: 섞인 픽셀마다 b가 차지한 비율을 재서 경계의 자리를 픽셀 아래까지 구한다
      const d = b.map((v, c) => v - a[c]).slice(0, 3)
      const size = d[0] ** 2 + d[1] ** 2 + d[2] ** 2
      let edge = from + s
      for (let i = s; i <= e; i++) {
        const f = size ? Math.min(1, Math.max(0, ((px[i][0] - a[0]) * d[0] + (px[i][1] - a[1]) * d[1] + (px[i][2] - a[2]) * d[2]) / size)) : 0
        edge += 1 - f
      }
      between.push({ kind: 'edge', at: edge, from: hex(a), to: hex(b), blurred: e - s + 1 })
      borders[k + 1] = edge
    }
  }

  for (let k = 0; k < flats.length; k++) {
    const left = borders[k]
    const right = k + 1 < flats.length ? (between[k].kind === 'line' ? between[k].center - between[k].thick / 2 : between[k].at) : borders[flats.length]
    out.push({ kind: 'flat', hex: hex(colors[k]), from: round(left), to: round(right), px: round(right - left), open: k === 0 || k === flats.length - 1 })
    if (k + 1 < flats.length) {
      const f = between[k]
      if (f.kind === 'line') out.push({ kind: 'line', color: f.color, px: round(f.thick), center: round(f.center), saturated: f.saturated, pixels: f.pixels })
      else out.push({ kind: 'edge', at: round(f.at), from: f.from, to: f.to, blurred: f.blurred })
    }
  }
  return { segments: out }
}

/** 네모 안의 글자나 그림이 차지한 자리. 글자 크기는 대문자 높이에서 거꾸로 센다. */
export function ink(img, { x, y, w, h, bg, tol = 8 }) {
  const ground = bg ? [parseInt(bg.slice(1, 3), 16), parseInt(bg.slice(3, 5), 16), parseInt(bg.slice(5, 7), 16)] : at(img, x, y)
  const rows = []
  const cols = new Array(w).fill(0)
  for (let dy = 0; dy < h; dy++) {
    let cover = 0
    for (let dx = 0; dx < w; dx++) {
      const d = span(at(img, x + dx, y + dy), ground)
      const v = d > tol ? d : 0
      cover += v
      cols[dx] += v
    }
    rows.push(cover)
  }
  const edge = (list) => {
    const peak = Math.max(...list)
    const live = list.map((v) => v > peak * 0.06)
    const first = live.indexOf(true)
    const last = live.lastIndexOf(true)
    return first < 0 ? null : { first, last, size: last - first + 1 }
  }
  const down = edge(rows)
  const across = edge(cols)
  const gaps = []
  if (across) {
    for (let i = across.first; i <= across.last; ) {
      if (cols[i] <= Math.max(...cols) * 0.06) {
        let j = i
        while (j + 1 <= across.last && cols[j + 1] <= Math.max(...cols) * 0.06) j++
        gaps.push({ from: x + i, px: j - i + 1 })
        i = j + 1
      } else i++
    }
  }
  return {
    ground: hex(ground),
    top: down && y + down.first,
    bottom: down && y + down.last,
    inkHeight: down?.size ?? 0,
    left: across && x + across.first,
    right: across && x + across.last,
    inkWidth: across?.size ?? 0,
    gaps,
    rows: rows.map((v) => round(v / (Math.max(...rows) || 1), 3)),
  }
}

/**
 * 한 줄을 따라가며 색이 a에서 b로 넘어가는 자리를 픽셀 아래까지 구한다.
 * 섞인 픽셀마다 b가 차지한 비율을 더한다. 바탕이 조금씩 변해도 된다.
 * @returns {{at: number, outside: string, inside: string}|null} 그 자리와 양쪽 색. 색이 안 바뀌면 null
 */
export function crossing(img, { axis = 'row', line, from, to, tol = 10 }) {
  const pick = (i) => (axis === 'row' ? at(img, i, line) : at(img, line, i))
  const step = from <= to ? 1 : -1
  const count = Math.abs(to - from) + 1
  if (count < 6) return null
  const mean = (start) => {
    const sum = [0, 0, 0]
    for (let k = 0; k < 3; k++) {
      const c = pick(start + step * k)
      for (let j = 0; j < 3; j++) sum[j] += c[j] / 3
    }
    return sum
  }
  const a = mean(from)
  // 바깥에서 안으로 걸어가며 색이 바뀐 뒤 처음으로 가라앉는 자리를 찾는다. 그 색이 경계 너머의 색이다
  let stop = -1
  for (let k = 3; k + 2 < count; k++) {
    const c = pick(from + step * k)
    if (span(c, a) > tol && far(c, pick(from + step * (k + 1))) <= tol) {
      stop = k
      break
    }
  }
  if (stop < 0) return null
  const reach = span(a, mean(from + step * stop))
  const dead = tol / 2
  if (reach <= dead * 2) return null
  // 바탕에서 얼마나 멀어졌는지로 센다. 테두리처럼 둘 다보다 진한 색이 끼어 있어도 경계는 그 바깥이다
  let walked = 0
  for (let k = 0; k <= stop; k++) walked += 1 - Math.min(1, Math.max(0, (span(pick(from + step * k), a) - dead) / (reach - dead)))
  return { at: from + step * walked + (step > 0 ? 0 : 1), outside: hex(a), inside: hex(mean(from + step * stop)) }
}

/**
 * 모서리 하나를 재서 반지름과 모양을 구한다.
 * (r-dx)^n + (r-dy)^n = r^n 에 맞춘다. n이 2면 보통의 둥근 모서리(CSS border-radius),
 * 3.5에서 5면 아이폰의 이어진 모서리(continuous corner)다.
 */
export function fitCorner(img, { x, y, w, h, corner = 'tl', max = 0, tol = 10 }) {
  const reach = Math.max(6, Math.round(Math.min(w, h) * 0.06))
  const edge = (axis, line, out, inward) => {
    const found = crossing(img, { axis, line, from: out, to: inward, tol })
    if (!found) throw new Error('모양의 가장자리를 찾지 못했다. --box를 모양에 맞게 조금 넓게 주거나 --tol을 낮춘다')
    return found
  }
  const midY = Math.round(y + h / 2)
  const midX = Math.round(x + w / 2)
  const sides = {
    left: edge('row', midY, x - reach, x + reach),
    right: edge('row', midY, x + w + reach, x + w - reach),
    top: edge('col', midX, y - reach, y + reach),
    bottom: edge('col', midX, y + h + reach, y + h - reach),
  }
  const edges = Object.fromEntries(Object.entries(sides).map(([k, v]) => [k, v.at]))
  const limit = max || Math.min(edges.right - edges.left, edges.bottom - edges.top) / 2
  const base = corner.startsWith('t') ? edges.top : edges.bottom
  const side = corner.includes('l') ? edges.left : edges.right
  const way = corner.includes('l') ? 1 : -1

  // 모서리에서 안쪽으로 한 줄씩 가며 모양이 시작되는 자리를 잰다. 바탕은 그 줄의 바깥에서 다시 잡는다.
  // 가로줄과 세로줄 양쪽으로 재고, 각자 완만한 쪽 절반만 쓴다. 가파른 쪽은 픽셀 하나에 뭉개져 크게 나온다.
  const down = corner.startsWith('t') ? 1 : -1
  const curve = []
  for (const axis of ['row', 'col']) {
    for (let k = 0; k < limit; k++) {
      const along = axis === 'row' ? base + down * k + (down > 0 ? 0 : -1) : side + way * k + (way > 0 ? 0 : -1)
      const start = axis === 'row' ? side - way * reach : base - down * reach
      const step = axis === 'row' ? way : down
      const found = crossing(img, { axis, line: Math.round(along), from: Math.round(start), to: Math.round(start + step * (limit * 1.7 + reach * 2)), tol })
      if (!found) continue
      curve.push({ dy: round(k + 0.5, 2), dx: round(Math.abs(found.at - (axis === 'row' ? side : base)), 2), axis })
    }
  }
  // 가파른 쪽은 픽셀 하나에 뭉개져 크게 나온다. 각 줄 방향마다 완만한 절반만 맞춤에 쓴다
  const points = curve.filter((p) => p.dx <= p.dy + 0.5)
  if (points.length < 4) throw new Error('모서리에서 잰 점이 모자라다')

  // 모양을 가정하지 않고 잰 두 값. 45도 자리의 파임과, 굽이가 끝나는 자리
  const rows = curve.filter((p) => p.axis === 'row')
  const meet = rows.findIndex((p) => p.dx <= p.dy)
  const before = rows[meet - 1]
  const after = rows[meet]
  const diagonal = meet <= 0 ? after?.dx ?? 0 : before.dx + ((before.dx - before.dy) / (before.dx - before.dy - (after.dx - after.dy))) * (after.dx - before.dx)
  const tangent = rows.find((p) => p.dx < 0.25)?.dy ?? null

  const guess = (r, n) => (d) => (d >= r ? 0 : r - (r ** n - (r - d) ** n) ** (1 / n))
  let best = { radius: 0, exponent: 2, rms: Infinity }
  for (let r = 1; r <= limit; r += 0.25) {
    for (let n = 1.6; n <= 6.4; n += 0.05) {
      const f = guess(r, n)
      let sum = 0
      for (const p of points) sum += (p.dx - f(p.dy)) ** 2
      const rms = Math.sqrt(sum / points.length)
      if (rms < best.rms) best = { radius: r, exponent: round(n), rms }
    }
  }
  return {
    edges: Object.fromEntries(Object.entries(edges).map(([k, v]) => [k, round(v)])),
    width: round(edges.right - edges.left),
    height: round(edges.bottom - edges.top),
    fill: sides[corner.includes('l') ? 'left' : 'right'].inside,
    ground: sides[corner.includes('l') ? 'left' : 'right'].outside,
    radius: best.radius,
    exponent: best.exponent,
    rms: round(best.rms, 3),
    shape: best.exponent < 2.4 ? 'circular' : best.exponent < 3.2 ? 'between' : 'continuous',
    diagonal: round(diagonal),
    tangent,
    cssRadius: round(diagonal / 0.2929),
    points: curve,
  }
}

/** 두 그림을 견준다. 나란히 놓은 그림과 다른 곳만 붉게 칠한 그림을 쓴다. */
export function compare(a, b, { tol = 4, masks = [], shrink = 1 } = {}) {
  const width = Math.min(a.width, b.width)
  const height = Math.min(a.height, b.height)
  const hidden = (x, y) => masks.some((m) => x >= m[0] && x < m[0] + m[2] && y >= m[1] && y < m[1] + m[3])
  let sum = 0
  let peak = 0
  let over = 0
  let counted = 0
  const bands = []
  const diff = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++) {
    let band = 0
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const pa = at(a, x, y)
      const pb = at(b, x, y)
      const d = hidden(x, y) ? 0 : far(pa, pb)
      if (!hidden(x, y)) {
        sum += d
        counted++
        peak = Math.max(peak, d)
        if (d > tol) {
          over++
          band++
        }
      }
      const pale = Math.round(255 - (255 - (pa[0] * 0.3 + pa[1] * 0.6 + pa[2] * 0.1)) * 0.25)
      if (d > tol) diff.set([255, Math.max(0, 200 - d * 2), Math.max(0, 200 - d * 2), 255], i)
      else diff.set([pale, pale, pale, 255], i)
    }
    bands.push(band)
  }
  const slice = Math.max(1, Math.ceil(height / 20))
  const worst = []
  for (let y = 0; y < height; y += slice) {
    const rows = bands.slice(y, y + slice)
    const over = rows.reduce((sum, n) => sum + n, 0)
    if (over) worst.push({ from: y, to: Math.min(height, y + slice), over: round((over / (rows.length * width)) * 100) })
  }
  worst.sort((p, q) => q.over - p.over)
  const side = new Uint8Array(width * 3 * height * 4)
  for (let y = 0; y < height; y++) {
    for (const [k, img] of [a, b].entries()) {
      for (let x = 0; x < width; x++) side.set(at(img, x, y), ((y * width * 3) + k * width + x) * 4)
    }
    for (let x = 0; x < width; x++) side.set(diff.subarray((y * width + x) * 4, (y * width + x) * 4 + 4), ((y * width * 3) + 2 * width + x) * 4)
  }
  const small = (img, by) => {
    if (by <= 1) return img
    const w = Math.floor(img.width / by)
    const h = Math.floor(img.height / by)
    const data = new Uint8Array(w * h * 4)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const sums = [0, 0, 0, 0]
      for (let dy = 0; dy < by; dy++) for (let dx = 0; dx < by; dx++) {
        const c = at(img, x * by + dx, y * by + dy)
        for (let k = 0; k < 4; k++) sums[k] += c[k]
      }
      data.set(sums.map((v) => Math.round(v / (by * by))), (y * w + x) * 4)
    }
    return { width: w, height: h, data }
  }
  return {
    size: { width, height, sameSize: a.width === b.width && a.height === b.height },
    meanDelta: round(sum / counted, 3),
    maxDelta: peak,
    overTol: round((over / counted) * 100, 3),
    worstBands: worst.slice(0, 5),
    images: {
      sideBySide: small({ width: width * 3, height, data: side }, Number(shrink)),
      diff: small({ width, height, data: diff }, Number(shrink)),
    },
  }
}

// ── 명령줄 ──────────────────────────────────────────────────────

const HELP = `화면 그림을 재는 도구. 길이는 px로 나온다. --scale을 주면 pt가 함께 나온다.

  info    <png>                              크기와 pt 환산, 색 공간 경고
  palette <png> [--box x,y,w,h] [--top 12]   많이 쓰인 색 차례로
  color   <png> --box x,y,w,h                그 네모의 색. flat이 false면 고르지 않으니 쓰지 않는다
  scan    <png> --row y | --col x            그 줄의 고른 구간, 경계, 가는 선
          [--from 0] [--to 끝]
  ink     <png> --box x,y,w,h [--bg #fff]    글자가 차지한 높이와 글자 사이 틈. --rows로 줄별 양까지
  corner  <png> --box x,y,w,h [--at tl]      반지름과 모서리 모양. --points로 잰 점까지
          [--max 0]                          at은 tl, tr, bl, br
  compare <a> <b> [--out 폴더] [--shrink 1]  차이와 나란히 놓은 그림. --mask x,y,w,h로 가린다

  --scale 3   그림이 몇 배로 찍혔나 (아이폰 캡처는 3)
  --tol 6     같은 색으로 볼 차이 (0에서 255). 벽지처럼 고르지 않은 바탕 위에서는 20에서 25
`

// 길이에는 pt를 나란히 적는다. 자리(at, from, to)는 px 그대로다. pt = px / scale.
const SIZES = { px: 'pt', radius: 'radiusPt', cssRadius: 'cssRadiusPt', diagonal: 'diagonalPt', tangent: 'tangentPt', width: 'widthPt', height: 'heightPt', inkHeight: 'inkHeightPt', inkWidth: 'inkWidthPt' }
export function pointed(value, scale) {
  if (Array.isArray(value)) return value.map((v) => pointed(v, scale))
  if (!value || typeof value !== 'object') return value
  const out = {}
  for (const [key, v] of Object.entries(value)) {
    out[key] = pointed(v, scale)
    if (SIZES[key] && typeof v === 'number') out[SIZES[key]] = round(v / scale)
  }
  return out
}

/** 줄 하나에 알맹이 하나씩 적는다. 긴 목록을 사람도 기계도 읽을 수 있게. */
export function lines(value, pad = '') {
  if (Array.isArray(value)) {
    if (!value.length) return '[]'
    if (value.every((v) => v === null || typeof v !== 'object')) return `[${value.map((v) => JSON.stringify(v)).join(', ')}]`
    return `[\n${value.map((v) => `${pad}  ${lines(v, `${pad}  `)}`).join(',\n')}\n${pad}]`
  }
  if (!value || typeof value !== 'object') return JSON.stringify(value)
  const entries = Object.entries(value).filter(([, v]) => v !== undefined)
  const simple = entries.every(([, v]) => v === null || typeof v !== 'object')
  if (simple) return `{ ${entries.map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(', ')} }`
  return `{\n${entries.map(([k, v]) => `${pad}  "${k}": ${lines(v, `${pad}  `)}`).join(',\n')}\n${pad}}`
}

function main(argv) {
  const [command, ...rest] = argv
  const files = []
  const flags = {}
  for (let i = 0; i < rest.length; i++) {
    if (rest[i].startsWith('--')) {
      const key = rest[i].slice(2)
      flags[key] = rest[i + 1]?.startsWith('--') || rest[i + 1] === undefined ? true : rest[++i]
    } else files.push(rest[i])
  }
  if (!command || flags.help || command === 'help') return console.log(HELP)
  const numbers = (text, n) => {
    const list = String(text).split(',').map(Number)
    if (list.length !== n || list.some((v) => !Number.isFinite(v))) throw new Error(`숫자 ${n}개를 쉼표로 적는다`)
    return list
  }
  const scale = Number(flags.scale ?? 1)
  const tol = Number(flags.tol ?? 6)
  const read = (path) => {
    const img = decodePng(readFileSync(path))
    if (img.notes.length) process.stderr.write(`${path}: ${img.notes.join('; ')}\n`)
    return img
  }
  const show = (data) => console.log(lines(scale === 1 ? data : pointed(data, scale)))

  if (command === 'compare') {
    const [one, two] = files.map(read)
    const masks = [].concat(flags.mask ?? []).filter((m) => m !== true).map((m) => numbers(m, 4))
    const result = compare(one, two, { tol, masks, shrink: flags.shrink ?? 1 })
    const { images, ...report } = result
    if (flags.out) {
      writeFileSync(`${flags.out}/side-by-side.png`, encodePng(images.sideBySide))
      writeFileSync(`${flags.out}/diff.png`, encodePng(images.diff))
      report.wrote = [`${flags.out}/side-by-side.png`, `${flags.out}/diff.png`]
    }
    return show(report)
  }

  const img = read(files[0])
  const box = flags.box ? numbers(flags.box, 4) : null
  if (command === 'info') return show({ width: img.width, height: img.height, notes: img.notes, scale, pointWidth: round(img.width / scale) })
  if (command === 'color') {
    if (!box) throw new Error('--box x,y,w,h 가 있어야 한다')
    return show(sample(img, { x: box[0], y: box[1], w: box[2], h: box[3] }))
  }
  if (command === 'palette') return show(palette(img, { ...(box ? { x: box[0], y: box[1], w: box[2], h: box[3] } : {}), top: Number(flags.top ?? 12) }))
  if (command === 'scan') {
    const axis = flags.row !== undefined ? 'row' : 'col'
    const line = Number(flags.row ?? flags.col)
    if (typeof (flags.row ?? flags.col) !== 'string' || !Number.isFinite(line)) throw new Error('--row y 나 --col x 가 있어야 한다')
    const result = scan(img, { axis, at: line, from: Number(flags.from ?? 0), to: flags.to === undefined ? undefined : Number(flags.to), tol })
    return show({ axis, at: line, ...result })
  }
  if (command === 'ink') {
    if (!box) throw new Error('--box x,y,w,h 가 있어야 한다')
    const result = ink(img, { x: box[0], y: box[1], w: box[2], h: box[3], bg: typeof flags.bg === 'string' ? flags.bg : undefined, tol: Number(flags.tol ?? 8) })
    if (!flags.rows) delete result.rows
    // 라틴 글자일 때의 비율이다. 한글·한자·가나는 네모 칸을 거의 채우니 이 값을 쓰면 안 된다
    const cap = result.inkHeight / scale
    return show({ ...result, fontSizeIf: { latinCapHeight: round(cap / 0.705), latinXHeight: round(cap / 0.529) } })
  }
  if (command === 'corner') {
    if (!box) throw new Error('--box x,y,w,h 가 있어야 한다')
    const result = fitCorner(img, { x: box[0], y: box[1], w: box[2], h: box[3], corner: typeof flags.at === 'string' ? flags.at : 'tl', max: Number(flags.max ?? 0), tol })
    return show({ ...result, points: flags.points ? result.points : undefined })
  }
  throw new Error(`모르는 명령 ${command}\n\n${HELP}`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main(process.argv.slice(2))
  } catch (error) {
    process.stderr.write(`${error.message}\n`)
    process.exit(1)
  }
}
