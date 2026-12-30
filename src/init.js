import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { WorkError } from './work.js'

const example = path.join(path.dirname(fileURLToPath(import.meta.url)), '../examples/hello')

/** 예제 작품을 새 폴더에 복사한다. 이미 있는 글은 덮어쓰지 않는다. @param {string} dir @param {'ko'|'en'} lang */
export function init(dir, lang) {
  if (fs.existsSync(dir) && fs.readdirSync(dir).some((name) => /^story.*\.md$/i.test(name))) {
    throw new WorkError(lang === 'ko' ? `${dir}에 이미 작품이 있습니다.` : `${dir} already has a story.`)
  }
  fs.mkdirSync(dir, { recursive: true })
  fs.copyFileSync(path.join(example, `story.${lang}.md`), path.join(dir, 'story.md'))
  fs.copyFileSync(path.join(example, 'theme.json'), path.join(dir, 'theme.json'))
  fs.cpSync(path.join(example, 'images'), path.join(dir, 'images'), { recursive: true })
}
