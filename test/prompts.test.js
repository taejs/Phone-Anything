// 붙여 쓰는 프롬프트 안의 본보기가 실제로 통과하는지 본다. 그 본보기가 곧 사람들이 받는 결과다.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import { parse } from '../src/parse.js'
import { parseTheme } from '../src/theme.js'
import { playthrough } from '../src/work.js'

const DOCS = ['docs/MASTER-PROMPT.md', 'docs/MASTER-PROMPT.en.md']
const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')

/** 글 안에서 짝이 맞는 첫 { } 덩어리를 찾는다 */
function block(text, holds) {
  for (let i = text.indexOf('{'); i >= 0; i = text.indexOf('{', i + 1)) {
    let depth = 0
    for (let j = i; j < text.length; j++) {
      if (text[j] === '{') depth++
      else if (text[j] === '}' && --depth === 0) {
        const found = text.slice(i, j + 1)
        if (holds.every((word) => found.includes(word))) return found
        i = j
        break
      }
    }
  }
  return null
}

for (const file of DOCS) {
  test(`${file}의 theme.json 본보기에 문제가 없다`, () => {
    const found = block(read(file), ['"color"', '"background"'])
    assert.ok(found, 'theme.json 본보기를 찾지 못했다')
    assert.deepEqual(parseTheme(found).problems, [])
  })
}

for (const [file, head] of [[DOCS[0], '# 두고 간 폰'], [DOCS[1], '# The phone left behind']]) {
  test(`${file}의 story.md 본보기가 그대로 돌아간다`, () => {
    const text = read(file)
    const at = text.indexOf(head)
    assert.ok(at > 0, '글 본보기를 찾지 못했다')
    const source = text.slice(at, text.indexOf('■', at)).trimEnd()
    const images = new Set([...source.matchAll(/images\/[\w.-]+/g)].map((m) => m[0]))
    const { story, problems } = parse(source, { images })
    assert.deepEqual(problems.filter((p) => p.level === 'error'), [])
    const played = playthrough(story)
    assert.deepEqual(played.problems.map((p) => `${p.level} ${p.code}`), [], '플레이하면 걸리는 곳이 있다')
    assert.equal(played.result.complete, true, '다 해 보지 못했다')
    assert.equal(played.result.ends.size, story.endings.length, '닿지 못하는 엔딩이 있다')
  })
}
