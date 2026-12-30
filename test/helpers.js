import assert from 'node:assert/strict'
import { load } from '../src/engine.js'
import { parse } from '../src/parse.js'

const HEAD = '# 시험\nlang: ko\nstart: 2026-04-10 20:05\n'

/** 앞에 작품 정보를 붙여 읽는다. 첫 줄은 글 파일의 4번째 줄이다. */
export const read = (body, options) => parse(HEAD + body, options)

/** 오류가 없어야 하는 이야기를 바로 플레이할 수 있게 만든다. */
export function game(body) {
  const { story, problems } = read(body)
  assert.deepEqual(problems.filter((p) => p.level === 'error'), [])
  return load(story)
}
export const texts = (s, chat) => s.chats[`messages/${chat}`].log.map((m) => m.text ?? `[${m.mid}]`)
