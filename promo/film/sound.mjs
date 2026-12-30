// 영상의 소리를 처음부터 합성한다. 남의 음원은 쓰지 않는다.

import fs from 'node:fs'

const RATE = 44100
const sine = (hz, t) => Math.sin(2 * Math.PI * hz * t)
const soft = (t, attack, decay) => Math.min(1, t / attack) * Math.exp(-t / decay)

/** 소리마다 [길이(초), t초의 값] */
const KINDS = {
  buzz: [.42, (t) => (t < .36 ? .34 * Math.tanh(3 * sine(148, t)) * (.72 + .28 * sine(27, t)) * Math.min(1, t / .015, (.36 - t) / .03) : 0)],
  message: [.3, (t) => .2 * soft(t, .004, .07) * (sine(620, t) + .4 * sine(1240, t))],
  last: [.9, (t) => .26 * soft(t, .004, .26) * (sine(392, t) + .5 * sine(466, t) + .2 * sine(784, t))],
  tap: [.06, (t) => .16 * soft(t, .001, .012) * sine(1500 - 9000 * t, t)],
  key: [.09, (t) => .2 * soft(t, .001, .02) * (sine(880, t) + .5 * sine(1320, t))],
  unlock: [.5, (t) => .16 * (soft(t, .004, .1) * sine(523, t) + (t > .09 ? soft(t - .09, .004, .16) * sine(784, t) : 0))],
}
const NIGHT = [110, 164.8, 220, 261.6]
const WARM = [130.8, 196, 246.9, 329.6]

/** @param {string} file @param {{at: number, kind: string}[]} events @param {number} ms */
export function writeSound(file, events, ms) {
  const count = Math.ceil((ms / 1000) * RATE)
  const out = new Float32Array(count)
  const when = (kind) => (events.find((one) => one.kind === kind)?.at ?? 1e9) / 1000
  const [hush, warm, end] = [when('hush'), when('warm'), ms / 1000]
  let low = 0
  for (let i = 0; i < count; i++) {
    const t = i / RATE
    const chord = t < warm ? NIGHT : WARM
    const pad = chord.reduce((sum, hz, n) => sum + (sine(hz * 1.002, t) + sine(hz * .998, t) + .25 * sine(hz * 2, t)) * (.6 + .4 * sine(.11 + .05 * n, t)), 0)
    low += .08 * (pad - low)
    const beat = t < hush ? .16 * soft((t % 1.05), .01, .09) * sine(58, t % 1.05) : 0
    const level = Math.min(1, t / .6, (end - t) / 1.1) * (t > hush && t < warm ? Math.max(0, 1 - (t - hush) / .35) : t >= warm ? Math.min(1, (t - warm) / .8) : 1)
    out[i] = low * .035 * Math.max(0, level) + beat * Math.max(0, level)
  }
  for (const { at, kind } of events) {
    if (!KINDS[kind]) continue
    const [length, value] = KINDS[kind]
    const from = Math.round((at / 1000) * RATE)
    for (let i = 0; i < length * RATE && from + i < count; i++) out[from + i] += value(i / RATE)
  }
  const data = Buffer.alloc(44 + count * 2)
  data.write('RIFF', 0); data.writeUInt32LE(36 + count * 2, 4); data.write('WAVEfmt ', 8)
  data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22); data.writeUInt32LE(RATE, 24); data.writeUInt32LE(RATE * 2, 28); data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34)
  data.write('data', 36); data.writeUInt32LE(count * 2, 40)
  for (let i = 0; i < count; i++) data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Math.tanh(out[i] * 1.4))) * 32000), 44 + i * 2)
  fs.writeFileSync(file, data)
}
