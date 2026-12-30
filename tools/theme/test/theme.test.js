import assert from 'node:assert/strict'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { listPresets, run } from '../cli.js'
import { contrast, fromHex, parseColor, toHex } from '../color.js'
import { fromCss, rules } from '../css.js'
import { fromDtcg } from '../dtcg.js'
import { contrasts, emptySamples, readFont, toTheme } from '../theme.js'

const file = (name) => fileURLToPath(new URL(name, import.meta.url))
const text = (name) => readFile(file(name), 'utf8')

function assertTheme(theme) {
  assert.deepEqual(Object.keys(theme).sort(), ['color', 'font', 'name', 'radius', 'space'])
  assert.deepEqual(Object.keys(theme.color).sort(), ['accent', 'accentText', 'background', 'bubble', 'bubbleText', 'line', 'muted', 'surface', 'text'])
  for (const hex of Object.values(theme.color)) assert.match(hex, /^#[0-9a-f]{6}$/)
  for (const { ink, paper, ratio } of contrasts(theme)) assert.ok(ratio >= 4.5, `${theme.name}: ${ink} on ${paper} is ${ratio}`)
  assert.deepEqual(Object.keys(theme.font).sort(), ['letter', 'ui'])
  assert.deepEqual(Object.keys(theme.radius).sort(), ['bubble', 'card', 'control'])
  for (const n of Object.values(theme.radius)) assert.ok(Number.isInteger(n) && n >= 0 && n <= 28)
  assert.ok(Number.isInteger(theme.space) && theme.space >= 6 && theme.space <= 12)
}

test('색 표기를 읽는다', () => {
  const same = (css, hex) => assert.equal(toHex(parseColor(css).rgb), hex)
  same('#abc', '#aabbcc')
  same('rgb(10, 20, 30)', '#0a141e')
  same('rgb(10 20 30 / 50%)', '#0a141e')
  same('hsl(0 100% 50%)', '#ff0000')
  same('hsl(120deg, 100%, 25%)', '#008000')
  same('oklch(0.627955 0.257683 29.2339)', '#ff0000')
  assert.equal(parseColor('rgb(10 20 30 / 50%)').alpha, 0.5)
  for (const bad of ['', 'inherit', '#12', 'url(x)', 'rgb(1 2)', 'constructor']) assert.equal(parseColor(bad), null)
  assert.equal(Math.round(contrast([0, 0, 0], [255, 255, 255])), 21)
})

test('CSS만으로 가게 페이지의 색, 모서리, 간격을 읽는다', async () => {
  const theme = toTheme(fromCss(await text('fixtures/shop.html'), [await text('fixtures/shop.css')]))
  assertTheme(theme)
  assert.equal(theme.color.background, '#fdf8f0')
  assert.equal(theme.color.text, '#18201c')
  assert.equal(theme.color.accent, '#1d7c50')
  assert.equal(theme.color.line, '#e4dccd')
  assert.deepEqual(theme.radius, { control: 10, bubble: 12, card: 4 })
  assert.equal(theme.space, 9)
})

test('어두운 모드 클래스가 붙은 페이지는 어두운 값을 쓴다', async () => {
  const html = (await text('fixtures/shop.html')).replace('class="light"', 'class="dark"')
  const theme = toTheme(fromCss(html, [await text('fixtures/shop.css')]))
  assertTheme(theme)
  assert.equal(theme.color.background, '#101010')
})

test('이름, 로고, 그림, 글꼴 파일, 주소는 결과에 남지 않는다', async () => {
  const themes = [toTheme(fromCss(await text('fixtures/shop.html'), [await text('fixtures/shop.css')])), toTheme(fromDtcg(JSON.parse(await text('fixtures/tokens.json'))))]
  for (const theme of themes) {
    assert.doesNotMatch(JSON.stringify(theme), /shopname|brandname|logo|url\(|https?:|woff|가게/i)
    assert.match(theme.font.letter, /serif$/)
  }
})

test('클래스 이름에 >가 있어도 태그를 끝까지 읽는다', () => {
  const html = '<body><div class="[&>svg]:size-4 panel">a</div><div class="panel">b</div><button class="[&>i]:mr-1 go-btn">c</button>'
  const theme = toTheme(fromCss(html, ['.go-btn{background:#0a6b52}.gone-btn{background:#ff0000}']))
  assert.equal(theme.color.accent, '#0a6b52')
})

test('전용 글꼴은 종류만 남긴다', () => {
  assert.deepEqual(readFont('"Shopname Text", Georgia, serif'), { kind: 'serif', family: null })
  assert.deepEqual(readFont('Inter, "Shopname Text", sans-serif'), { kind: 'sans', family: 'Inter' })
  assert.deepEqual(readFont('var(--x)'), { kind: 'sans', family: null })
})

test('dembrandt의 DTCG 파일을 읽는다', async () => {
  const theme = toTheme(fromDtcg(JSON.parse(await text('fixtures/tokens.json'))))
  assertTheme(theme)
  assert.equal(theme.color.background, '#faf8f4')
  assert.equal(theme.color.text, '#1a2220')
  assert.equal(theme.color.accent, '#126a5d')
  assert.equal(theme.radius.control, 6)
  assert.equal(theme.space, 8)
})

test('서로 가리키는 토큰에서 멈추지 않는다', () => {
  const loop = { color: { $type: 'color', a: { $value: '{color.b}' }, b: { $value: '{color.a}' }, background: { $value: '#ffffff' } } }
  assertTheme(toTheme(fromDtcg(loop)))
  assert.throws(() => fromDtcg({ hello: 'world' }), { code: 'not-tokens' })
})

test('어떤 색이 들어와도 대비 4.5:1을 지킨다', () => {
  let seed = 7
  const next = (n) => (seed = (seed * 48271) % 2147483647) % n
  const color = () => [next(256), next(256), next(256)]
  for (let i = 0; i < 400; i++) {
    const samples = emptySamples()
    for (const key of ['paper', 'ink', 'accent', 'line']) samples[key] = Array.from({ length: next(5) }, () => [color(), 1 + next(100)])
    samples.controlRadius = [[next(2000), 1]]
    samples.space = [[next(80), 1]]
    if (samples.paper.length || samples.ink.length) assertTheme(toTheme(samples))
  }
})

test('망가진 CSS와 아주 깊은 중첩에서도 끝난다', () => {
  for (const css of ['a{', '}}}', '"', "a{b:url('", '/*', '@media{'.repeat(5000), 'a{'.repeat(20000), ':root{--a:var(--b);--b:var(--a) var(--a)} body{color:var(--a)}']) {
    const start = performance.now()
    toTheme(fromCss('<body>', [css]))
    assert.ok(performance.now() - start < 2000, css.slice(0, 20))
  }
  const long = 1_000_000
  for (const [html, css] of [
    ['<a'.repeat(long), ''],
    ['<svg>'.repeat(long), ''],
    [`<a ${'b'.repeat(long)}`, ''],
    [`<a "`.repeat(long), ''],
    ['<style>'.repeat(long), ''],
    ['', '/**/'.repeat(long)],
    ['', '"'.repeat(long)],
    ['', 'a{b:var('.repeat(long / 4)],
  ]) {
    const start = performance.now()
    toTheme(fromCss(html, [css]))
    assert.ok(performance.now() - start < 4000, `${html.slice(0, 8)}${css.slice(0, 8)}`)
  }
  assert.deepEqual(
    [...rules('a{color:red;b &{color:blue}}')].map((rule) => rule.selector),
    ['b a', 'a'],
  )
})

test('미리 만든 테마도 같은 규칙을 지킨다', async () => {
  const names = await listPresets()
  assert.ok(names.length >= 3 && names.length <= 5)
  for (const name of names) assertTheme(JSON.parse(await text(`../presets/${name}.json`)))
})

test('명령: 폴더에 쓰고 앞의 파일을 남긴다', async () => {
  const folder = await mkdtemp(path.join(tmpdir(), 'theme-test-'))
  const said = []
  const io = { env: { LANG: 'ko_KR.UTF-8' }, out: { write: (s) => said.push(s) }, err: { write: (s) => said.push(s) } }
  try {
    assert.equal(await run(['yuja', folder], io), 0)
    assert.equal(await run(['yuja', folder], io), 0)
    assert.deepEqual(await readdir(folder), ['theme.json'])
    assert.equal(await run([file('fixtures/tokens.json'), folder, '--name', '새 이름'], io), 0)
    assert.equal(JSON.parse(await readFile(path.join(folder, 'theme.json'), 'utf8')).name, '새 이름')
    assert.equal(JSON.parse(await readFile(path.join(folder, 'theme.prev.json'), 'utf8')).name, '유자')

    said.length = 0
    assert.equal(await run(['http://127.0.0.1:3000/'], io), 1)
    assert.match(said.join(''), /사설망/)
    for (const bad of [[], ['없는것'], ['ftp://example.com'], ['yuja', path.join(folder, 'nope')], ['--what'], [file('fixtures/shop.css')]]) assert.equal(await run(bad, io), 1)
  } finally {
    await rm(folder, { recursive: true })
  }
})

test('바탕과 글자가 뒤바뀌지 않는다', () => {
  const theme = toTheme({
    ...emptySamples(),
    paper: [
      [[18, 18, 18], 900],
      [[255, 255, 255], 20],
    ],
    ink: [
      [[179, 179, 179], 700],
      [[255, 255, 255], 500],
    ],
  })
  assert.equal(theme.color.background, '#121212')
  assert.equal(theme.color.text, '#ffffff')
  assert.ok(contrast(fromHex(theme.color.accentText), fromHex(theme.color.accent)) >= 4.5)
})
