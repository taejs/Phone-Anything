import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import vm from 'node:vm'
import { bundle, playerCss } from '../src/build.js'
import { begin, load } from '../src/engine.js'
import { APPS } from '../src/apps.js'
import { parse } from '../src/parse.js'
import { apps, appNames } from '../src/player/registry.js'
import { WORDS } from '../src/player/words.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const src = path.join(root, 'src')
const read = (file) => fs.readFileSync(file, 'utf8')

test('등록한 앱마다 폴더, 두 언어의 이름, 아이콘, 화면, 스타일이 있다', () => {
  const dir = path.join(src, 'player/apps')
  const folders = fs.readdirSync(dir, { withFileTypes: true }).filter((file) => file.isDirectory()).map((file) => file.name)
  assert.deepEqual(Object.keys(apps).sort(), folders.sort())
  for (const id of APPS) assert.ok(apps[id], id)
  assert.deepEqual(Object.keys(apps), APPS)
  const css = playerCss()
  for (const [id, app] of Object.entries(apps)) {
    for (const lang of ['ko', 'en']) assert.ok(app.name[lang]?.trim(), id)
    assert.equal(app.icon({ day: 1, week: '월' }).tag, 'svg', id)
    assert.equal(typeof app.screen, 'function', id)
    const style = read(path.join(dir, id, 'style.css'))
    assert.ok(style.trim() && css.includes(style), id)
  }
  assert.doesNotMatch(css, /@import|https?:|url\(/i)
})

test('공개 모듈은 브라우저 없이 불러올 수 있다', async () => {
  const { exports } = JSON.parse(read(path.join(root, 'package.json')))
  for (const key of Object.keys(exports)) {
    const name = 'phone-anything' + key.slice(1)
    if (key.endsWith('.css')) {
      assert.ok(read(fileURLToPath(import.meta.resolve(name))).trim())
    } else {
      assert.ok(Object.keys(await import(name)).length, name)
    }
  }
  const { spring } = await import('phone-anything/motion')
  assert.equal(spring(0, 0.35), 0)
  assert.ok(spring(0.35, 0.35, 0.8) > 1)
})

test('src 안의 모듈은 서로 돌아서 불러오지 않는다', () => {
  const checked = new Set()
  function visit(file, stack) {
    if (checked.has(file)) return
    assert.ok(!stack.includes(file), [...stack, file].map((name) => path.relative(src, name)).join(' → '))
    for (const [, target] of read(file).matchAll(/^(?:import|export) .*? from '([.][^']+)'/gm)) {
      visit(path.resolve(path.dirname(file), target), [...stack, file])
    }
    checked.add(file)
  }
  for (const file of fs.readdirSync(src, { recursive: true })) {
    if (file.endsWith('.js')) visit(path.join(src, file), [])
  }
})

test('같은 이름의 파일을 묶어도 다른 모듈을 가리킨다', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'phone-anything-bundle-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  for (const id of ['a', 'b']) {
    fs.mkdirSync(path.join(dir, id))
    fs.writeFileSync(path.join(dir, id, 'index.js'), `export const value = '${id}'\n`)
  }
  const entry = path.join(dir, 'index.js')
  fs.writeFileSync(entry, `import { value as a } from './a/index.js'
import { value as b } from './b/index.js'
window.result = a + b
`)
  const window = {}
  vm.runInNewContext(bundle(entry), { window })
  assert.equal(window.result, 'ab')
})

function find(node, predicate) {
  if (typeof node === 'string') return
  if (predicate(node)) return node
  for (const kid of node.kids) {
    const result = find(kid, predicate)
    if (result) return result
  }
}

test('추가한 네 앱은 이야기 데이터로 목록과 상세 화면을 그린다', () => {
  const story = parse('# Test\nlang: en\nstart: 2026-04-10 20:05').story
  story.apps = ['insta', 'tweets', 'ai', 'browser'].map((id) => ({
    id, items: [{ id: id + '/one', name: 'One', pictures: [], comments: [], turns: [], at: story.start }],
  }))
  const game = load(story)
  const app = { game, story, s: begin(game), words: { ...WORDS.en, apps: appNames('en') }, skins: [], ui: { on: true } }
  for (const own of story.apps) {
    const item = own.items[0]
    const list = apps[own.id].screen(app, own.id, own)
    assert.ok(find(list, (node) => node.props['data-id'] === item.id), own.id)
    const detail = apps[own.id].screen(app, item.id, own)
    assert.ok(find(detail, (node) => node.props['data-do'] === 'back'), own.id)
  }
})

test('두 안내서의 예제를 그대로 등록하고 묶어서 실행한다', async (t) => {
  const snippets = (suffix) => [...read(path.join(root, 'docs', 'ADD_APP' + suffix + '.md')).matchAll(/^```(?:js|css)\n([\s\S]*?)^```$/gm)].map((m) => m[1])
  const blocks = snippets('')
  assert.deepEqual(blocks, snippets('.en'))
  const [source, css, entry, declaration, data] = blocks
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'phone-anything-guide-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  fs.cpSync(src, path.join(dir, 'src'), { recursive: true })
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}')
  const player = path.join(dir, 'src/player')
  const folder = path.join(player, 'apps/steps')
  fs.mkdirSync(folder)
  fs.writeFileSync(path.join(folder, 'index.js'), source)
  fs.writeFileSync(path.join(folder, 'style.css'), css)
  const registry = path.join(player, 'registry.js')
  fs.writeFileSync(registry, entry + read(registry).replace(/^export const apps = .*$/m, declaration.trim()))
  const build = await import(pathToFileURL(path.join(dir, 'src/build.js')))
  assert.ok(build.playerCss().includes(css))
  new vm.Script(build.bundle())

  const demo = path.join(player, 'example.js')
  fs.writeFileSync(demo, `import { view } from './views.js'
import { appNames } from './registry.js'
import { WORDS } from './words.js'
import { load, begin, act } from '../engine.js'
${data}
const game = load(story)
let s = begin(game)
const draw = (path) => view({
  game, s, story, ui: { on: true, path }, skins: [], look: { paper: '' },
  words: { ...WORDS[story.lang], apps: appNames(story.lang) },
})[1]
window.home = draw(null)
s = act(game, s, { do: 'open', id: 'steps' })
window.list = draw('steps')
s = act(game, s, { do: 'open', id: 'steps/park' })
window.detail = draw('steps/park')
`)
  const script = new vm.Script(bundle(demo))
  for (const [lang, name] of [['ko', '산책'], ['en', 'Walks']]) {
    const story = parse('# Test\nlang: ' + lang + '\nstart: 2026-04-10 20:05').story
    const window = {}
    script.runInNewContext({ window, story })
    const tile = find(window.home, (node) => node.props['data-id'] === 'steps')
    assert.equal(tile.props['data-do'], 'open')
    assert.ok(find(tile, (node) => node.tag === 'svg'))
    assert.ok(find(tile, (node) => node.kids.includes(name)))
    const place = find(window.list, (node) => node.props['data-id'] === 'steps/park')
    assert.equal(place.props['data-do'], 'open')
    assert.ok(find(window.detail, (node) => node.kids.includes('Meet at the gate.')))
    assert.ok(find(window.detail, (node) => node.props['data-do'] === 'back'))
  }
})
