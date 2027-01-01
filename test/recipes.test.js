import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { APPS } from '../src/apps.js'
import { parse } from '../src/parse.js'
import { catalog } from '../src/recipes.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'phone-anything-recipes-'))
after(() => fs.rmSync(temp, { recursive: true, force: true }))
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8')
const run = (...args) => spawnSync(process.execPath, [path.join(root, 'bin/phone-anything.js'), ...args], { cwd: temp, encoding: 'utf8' })
const output = (...args) => {
  const { stdout, stderr, status } = run(...args)
  assert.equal(status, 0, stderr || stdout)
  return stdout
}

const { apps, mechanics, recipes, fields } = catalog()

test('목록과 안내서에 모든 예제가 있고 배포본에도 들어간다', () => {
  assert.deepEqual(JSON.parse(output('recipes', '--json')), catalog())
  assert.deepEqual(apps, APPS)
  assert.deepEqual([...new Set(recipes.flatMap((r) => r.apps))].sort(), [...apps].sort())
  assert.ok(JSON.parse(read('package.json')).files.includes('recipes'))
  for (const lang of ['ko', 'en']) {
    const list = output('recipes', '--lang', lang)
    const guide = read(lang === 'ko' ? 'docs/RECIPES.md' : 'docs/RECIPES.en.md')
    for (const { id, title, when } of recipes) {
      for (const text of [list, guide]) {
        assert.ok(text.includes(id) && text.includes(title[lang]) && text.includes(when[lang]), id)
      }
    }
  }
  for (const name of ['AGENTS.md', 'llms.txt']) {
    const guide = read(name)
    assert.deepEqual(JSON.parse(guide.split('```json\n')[1].split('```')[0]), fields)
    for (const { id } of recipes) assert.ok(guide.includes(id), id)
  }
})

for (const recipe of recipes) {
  const { id, title, when, minutes } = recipe
  test(`${id} 두 언어로 모든 엔딩에 닿는다`, () => {
    const dir = path.join(root, 'recipes', id)
    assert.match(id, /^[a-z]+(-[a-z]+)*$/)
    assert.ok(minutes > 0 && recipe.mechanics.every((key) => mechanics.includes(key)))
    const { files } = JSON.parse(output('check', dir, '--json'))
    assert.deepEqual(files.map((f) => f.file), ['story.en.md', 'story.ko.md'])
    for (const file of files) {
      const lang = file.file.split('.')[1]
      const source = read(path.join('recipes', id, file.file))
      const { story } = parse(source)
      assert.ok(when[lang].trim())
      assert.equal(story.title, title[lang])
      assert.equal(story.lang, lang)
      assert.deepEqual(story.apps.map((a) => a.id).sort(), [...recipe.apps].sort())
      const lines = source.trim().split('\n').length
      assert.ok(lines >= 15 && lines <= 50)
      assert.deepEqual(file.problems, [])
      assert.ok(file.complete && file.endings.length && file.endings.every((e) => e.reached))
      assert.equal(output('recipes', id, '--lang', lang), source)
    }
  })
}

test('init은 고른 언어와 그림을 복사하고 기존 파일을 지킨다', () => {
  for (const lang of ['en', 'ko']) {
    const args = ['init', lang, '--recipe', 'photo-code', '--lang', lang]
    output(...args)
    assert.equal(fs.readFileSync(path.join(temp, lang, 'story.md'), 'utf8'), output('recipes', 'photo-code', '--lang', lang))
    output('check', lang)
    output('build', lang)
    assert.ok(fs.existsSync(path.join(temp, lang, 'dist/images/ticket.svg')))
    assert.equal(run(...args).status, 1)
  }
  const image = path.join(temp, 'mine/images/ticket.svg')
  fs.mkdirSync(path.dirname(image), { recursive: true })
  fs.writeFileSync(image, 'mine')
  assert.equal(run('init', 'mine', '--recipe', 'photo-code').status, 1)
  assert.equal(fs.readFileSync(image, 'utf8'), 'mine')
  assert.ok(!fs.existsSync(path.join(temp, 'mine/story.md')))
  for (const id of ['../examples/hello', 'unknown']) {
    assert.match(run('recipes', id, '--lang', 'ko').stderr, /예제가 없습니다/)
    assert.match(run('init', 'new', '--recipe', id, '--lang', 'en').stderr, /Unknown recipe/)
    assert.ok(!fs.existsSync(path.join(temp, 'new')))
  }
})

// 설정을 잘못 썼을 때 파서가 알려 주는 목록을 표와 대조한다.
test('표의 설정 이름과 예시가 글을 읽는 쪽과 맞는다', () => {
  const base = '# Test\nstart: 2026-05-06 19:00\n'
  const settings = (scope) => Object.entries({ ...fields[scope].required, ...fields[scope].optional })
    .filter(([name, line]) => line.startsWith(name + ': '))
  for (const [scope, row] of Object.entries(fields)) {
    const [app, item] = scope.split('/')
    const header = app === 'story' ? base : base + '## ' + app + (app === 'ending' ? ' Dawn' : '') + '\n'
    const heading = !item ? '' : (scope === 'photos/photo' ? '### Album\n' + row.example : row.example ?? row.required.name) + '\n'
    const before = header + heading
    const keys = settings(scope).map(([key]) => key)
    const entry = Boolean(row.example)
    const probe = entry ? '  showw: open Shift' : item || app === 'ending' ? 'lang: en' : 'unknown: x'
    const { problems } = parse(before + probe)
    const list = problems.find((p) => ['unknownSetting', 'settingNotHere'].includes(p.code))?.list
    if (list) assert.deepEqual(keys.sort(), [...list].sort(), scope)
    else {
      assert.ok(entry, scope)
      assert.equal(problems.find((p) => p.code === 'settingTypo')?.near, 'show', scope)
      assert.ok(row.optional.show.startsWith('  show: '), scope)
    }
    const lines = settings(scope).filter(([key]) => key !== 'start').map(([, line]) => line)
    if (entry) lines.push(row.optional.show)
    const source = before + lines.join('\n') + '\n## calendar\n- 5/6 First day\n'
    const parsed = parse(source)
    const errors = parsed.problems.filter((p) => p.level === 'error')
    assert.deepEqual(errors, [], scope)
    if (entry) {
      const first = parsed.story.apps.find((a) => a.id === app).items[0]
      assert.ok((first.photos?.[0] ?? first).show, scope)
    }
  }
})
