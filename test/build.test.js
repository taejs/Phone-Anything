import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { dev } from '../src/dev.js'
import { parse } from '../src/parse.js'
import { contrast, parseTheme, variables } from '../src/theme.js'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'phone-anything-'))
after(() => fs.rmSync(temp, { recursive: true }))
const run = (...args) => {
  const { status, stdout, stderr } = spawnSync('node', [path.join(root, 'bin/phone-anything.js'), ...args], { cwd: temp, encoding: 'utf8' })
  return { status, out: stdout + stderr }
}
const file = (...parts) => fs.readFileSync(path.join(temp, ...parts), 'utf8')

test('init, check, build가 이어진다. 있던 글은 덮어쓰지 않는다', () => {
  assert.equal(run('init', 'mine', '--lang', 'ko').status, 0)
  assert.equal(run('init', 'mine', '--lang', 'ko').status, 1)
  const checked = run('check', 'mine', '--routes', '--read')
  assert.equal(checked.status, 0, checked.out)
  assert.match(checked.out, /엔딩 3개 중 3개에 닿았습니다/)
  assert.equal(run('build', 'mine').status, 0)
  assert.ok(fs.existsSync(path.join(temp, 'mine/dist/images/cat.svg')))
})

test('내보낸 것은 file://에서 열리는 스크립트이고 바깥을 부르지 않는다', () => {
  const names = ['index.html', 'player.js', 'player.css', 'story.js']
  for (const name of names) assert.doesNotMatch(file('mine/dist', name).replaceAll('http://www.w3.org/2000/svg', ''), /https?:|@import|\/\/[a-z]+\.[a-z]/i, name)
  new vm.Script(file('mine/dist/player.js'))
  assert.doesNotMatch(file('mine/dist/player.js'), /innerHTML|^\s*(import|export) /m)
  assert.doesNotMatch(file('mine/dist/index.html'), /type="module"|(src|href)="\//)
  const window = {}
  vm.runInNewContext(file('mine/dist/story.js'), { window })
  assert.equal(window.PHONE_ANYTHING.stories[0].title, '두고 간 폰')
  assert.doesNotMatch(file('mine/dist/story.js'), /"clue"|"line"/)
})

test('글에 든 태그는 태그가 되지 않는다', () => {
  fs.cpSync(path.join(temp, 'mine'), path.join(temp, 'tags'), { recursive: true })
  const story = path.join(temp, 'tags/story.md')
  fs.writeFileSync(story, fs.readFileSync(story, 'utf8').replace('# 두고 간 폰', '# </title><script>alert(1)</script>'))
  assert.equal(run('build', 'tags', '--out', 'tags-out').status, 0)
  assert.equal(file('tags-out/index.html').match(/<script/g).length, 2)
  assert.doesNotMatch(file('tags-out/story.js'), /<\/?script/)
})

test('다시 만들면 전에 만든 파일만 바꾸고 남의 파일은 두고 간다', () => {
  fs.writeFileSync(path.join(temp, 'mine/dist/CNAME'), 'example.com')
  const story = path.join(temp, 'mine/story.md')
  const before = fs.readFileSync(story, 'utf8')
  fs.writeFileSync(story, before.replace(/^picture: images\/cat\.svg$/m, ''))
  assert.equal(run('build', 'mine').status, 0)
  assert.equal(file('mine/dist/CNAME'), 'example.com')
  assert.ok(!fs.existsSync(path.join(temp, 'mine/dist/images/cat.svg')))
  fs.writeFileSync(story, before)
})

test('체험판에는 아래쪽 글과 그림이 들어가지 않는다', () => {
  assert.equal(run('build', 'mine', '--trial', '--out', 'cut').status, 1, '## trial이 없으면 만들지 않는다')
  fs.cpSync(path.join(temp, 'mine'), path.join(temp, 'full'), { recursive: true })
  const story = path.join(temp, 'full/story.md')
  fs.writeFileSync(story, fs.readFileSync(story, 'utf8').replace('// ───── 엔딩 ─────', '## trial\n맛보기 끝.\n'))
  assert.equal(run('check', 'full').status, 0)
  assert.equal(run('build', 'full', '--trial', '--out', 'cut').status, 0)
  assert.doesNotMatch(file('cut/story.js'), /저 못 들은 걸로 할게요|보관함 유리 너머로/)
  assert.match(file('cut/story.js'), /맛보기 끝\./)
  assert.ok(!fs.existsSync(path.join(temp, 'cut/images/scarf.svg')) || /scarf/.test(file('cut/story.js')))
})

test('틀린 글은 1로 끝나고 줄 번호를 말한다', () => {
  fs.mkdirSync(path.join(temp, 'bad'))
  fs.writeFileSync(path.join(temp, 'bad/story.md'), '# 틀린 글\nlang: ko\nstart: 2026-04-10 20:05\n## messages\n### 수아\n수아: 안녕\n## when start\n수야: 응\n## ending 끝\nhint: 힌트\n끝.\n')
  const checked = run('check', 'bad')
  assert.equal(checked.status, 1)
  assert.match(checked.out, /story\.md:8 {2}오류/)
  assert.equal(run('build', 'bad').status, 1)
  const json = JSON.parse(run('check', 'bad', '--json').out)
  assert.equal(json.files[0].problems.find((p) => p.level === 'error').line, 8)
  assert.equal(run('check', 'nowhere').status, 1)
  assert.equal(run('nope').status, 1)
  assert.equal(run('--help').status, 0)
})

test('dev는 고칠 줄을 보여 주고, 파일이 바뀌면 알린다', { timeout: 20000 }, async () => {
  const server = await dev(path.join(temp, 'bad'), { port: 4600 })
  try {
    const get = async (name = '') => (await fetch(server.url + name)).text()
    assert.match(await get(), /story\.md:8/)
    assert.equal((await fetch(`${server.url}%2e%2e/mine/story.md`)).status, 404)
    const changes = await fetch(`${server.url}__changes`)
    const reader = changes.body.getReader()
    await reader.read()
    const story = path.join(temp, 'bad/story.md')
    fs.writeFileSync(story, fs.readFileSync(story, 'utf8').replace('수야', '수아'))
    assert.match(new TextDecoder().decode((await reader.read()).value), /change/)
    assert.match(await get(), /player\.js/)
    await reader.cancel()
  } finally {
    server.close()
  }
})

test('테마는 세 색만으로 채워지고, 모든 글자색이 읽힌다', () => {
  const { theme, problems } = parseTheme('{"color":{"background":"#ffffff","text":"#222222","accent":"#ffd400"}}')
  assert.deepEqual(problems, [])
  const css = variables(theme)
  for (const [front, back] of [['--accent-ink', '--background'], ['--accent-ink', '--surface'], ['--muted', '--background'], ['--muted', '--surface'], ['--accent-text', '--accent'], ['--bubble-text', '--bubble'], ['--day', '--night']]) {
    assert.ok(contrast(css[front], css[back]) >= 4.5, `${front} ${back} ${contrast(css[front], css[back])}`)
  }
  assert.equal(parseTheme('{"color":{"background":"#ffffff","text":"#bbbbbb","accent":"#ffd400"}}').problems[0].code, 'contrast')
  assert.equal(parseTheme('{').problems[0].code, 'themeJson')
})

test('앱마다 다른 테마를 입힌다. 없는 파일과 흐린 색은 그 자리를 짚는다', () => {
  fs.cpSync(path.join(root, 'examples/moving'), path.join(temp, 'skins'), { recursive: true })
  const theme = path.join(temp, 'skins/themes/yuja.json')
  const story = path.join(temp, 'skins/story.ko.md')
  const [colors, words] = [fs.readFileSync(theme, 'utf8'), fs.readFileSync(story, 'utf8')]

  fs.writeFileSync(path.join(temp, 'skins/pen.woff2'), 'font')
  fs.writeFileSync(theme, JSON.stringify({ ...JSON.parse(colors), font: { ui: 'Pen', files: { Pen: 'pen.woff2' } } }))
  assert.equal(run('build', 'skins').status, 0)
  const html = file('skins/dist/index.html')
  assert.match(html, /:root,\.skin-0\{--background:#f3f0ea/)
  assert.match(html, /\.skin-1\{--background:#f1eee4[^}]*--font-ui:Pen/)
  assert.match(html, /\.skin-5\{/)
  assert.ok(fs.existsSync(path.join(temp, 'skins/dist/pen.woff2')))
  assert.doesNotMatch(file('mine/dist/index.html'), /skin-/)

  fs.writeFileSync(theme, colors.replace('"text": "#2b2519"', '"text": "#c9c2b0"'))
  const pale = run('check', 'skins', '--json')
  assert.equal(pale.status, 1)
  assert.equal(JSON.parse(pale.out).appThemes.find((one) => one.file === 'themes/yuja.json').problems[0].code, 'contrast')
  assert.match(run('check', 'skins', '--lang', 'ko').out, /themes\/yuja\.json/)
  assert.equal(run('build', 'skins').status, 1)
  fs.writeFileSync(theme, colors)

  const line = words.split('\n').indexOf('theme: themes/yuja.json') + 1
  for (const [wrong, says] of [['themes/none.json', /테마 파일이 없습니다: themes\/none\.json/], ['../yuja.json', /작품 폴더 안에/]]) {
    fs.writeFileSync(story, words.replace('themes/yuja.json', wrong))
    const { status, out } = run('check', 'skins', '--lang', 'ko')
    assert.equal(status, 1)
    assert.match(out, says)
    assert.match(out, new RegExp(`story\\.ko\\.md:${line}\\b`))
  }
})

test('형식 문서는 두 언어이고, 문서의 예제는 오류 없이 읽힌다', () => {
  const [ko, en] = ['ko', 'en'].map((lang) => run('format', '--lang', lang).out)
  assert.match(ko, /^# 글 파일 형식/)
  assert.match(en, /^# The story file format/)
  const settings = (text) => [...text.matchAll(/^\| `([a-z]+)` \|/gm)].map((m) => m[1])
  assert.deepEqual(settings(en), settings(ko))
  for (const text of [ko, en]) {
    const story = [...text.matchAll(/^```\n(#[\s\S]*?)^```$/gm)].map((m) => m[1]).join('\n')
    assert.deepEqual(parse(story).problems, [])
  }
})
