// 작품 폴더를 읽고 검사한다. 파일 시스템은 여기와 build, dev, init만 만진다.

import fs from 'node:fs'
import path from 'node:path'
import { explore } from './explore.js'
import { explain, tell } from './messages.js'
import { MAX_TURNS, looksSecret } from './llm.js'
import { parse } from './parse.js'
import { mismatch } from './save.js'
import { DEFAULT_THEME, parseTheme } from './theme.js'

/**
 * @typedef {import('./parse.js').Problem} Problem
 * @typedef {import('./parse.js').Story} Story
 * @typedef {{name: string, source: string, story: Story, problems: Problem[]}} StoryFile
 * @typedef {{dir: string, stories: StoryFile[], theme: import('./theme.js').Theme, themeProblems: Problem[],
 *   appThemes: Map<string, ReturnType<typeof parseTheme>>, files: string[]}} Work
 *   appThemes는 앱에 따로 입히는 테마(파일 이름으로 찾는다), files는 결과물에 복사할 그림과 글꼴
 */

/** 명령을 계속할 수 없는 까닭. 화면에는 고른 언어의 문장만 보인다. */
export class WorkError extends Error {
  constructor(ko, en) {
    super(en)
    this.ko = ko
  }
}

/** @returns {import('./llm.js').Config | undefined} */
function publicConfig(value) {
  const { provider, model, auth, maxTurns = 8, url } = value
  if (Object.keys(value).some((key) => !['provider', 'model', 'auth', 'maxTurns', 'url'].includes(key))) return
  if (!['openai-compatible', 'anthropic'].includes(provider) || !['player', 'proxy', 'none'].includes(auth)) return
  if (typeof model !== 'string' || !/^[\w][\w./:-]{0,99}$/.test(model) || looksSecret(model)) return
  if (!Number.isInteger(maxTurns) || maxTurns < 1 || maxTurns > MAX_TURNS) return
  if (typeof url !== 'string' && url !== undefined) return
  if (auth === 'proxy' && !url) return
  if (auth === 'none' && provider !== 'openai-compatible') return
  const endpoint = url ?? (auth === 'none' ? 'http://localhost:11434/v1/chat/completions'
    : provider === 'anthropic' ? 'https://api.anthropic.com/v1/messages' : 'https://api.openai.com/v1/chat/completions')
  if (!/^https?:\/\/[\w.:-]+(?:\/[\w./-]*)?$/.test(endpoint) || looksSecret(endpoint)) return
  const target = new URL(endpoint)
  const local = ['localhost', '127.0.0.1'].includes(target.hostname)
  if (target.protocol !== 'https:' && !local) return
  if (auth === 'none' && !local) return
  if (auth === 'player' && local) return
  return { provider, model, auth, maxTurns, url: target.href }
}

/** @param {string} dir @param {{theme?: string}} [options] @returns {Work} */
export function readWork(dir, { theme: themePath } = {}) {
  if (!fs.existsSync(dir)) throw new WorkError(`폴더가 없습니다: ${dir}`, `There is no folder ${dir}`)
  const names = fs.readdirSync(dir).filter((name) => /^story(\.[a-z-]+)?\.md$/i.test(name)).sort()
  if (!names.length) throw new WorkError(`${dir}에 story.md가 없습니다. 새로 만들려면: phone-anything init <폴더>`, `There is no story.md in ${dir}. To make one: phone-anything init <folder>`)
  const config = path.join(dir, 'llm.json')
  let llm
  if (fs.existsSync(config)) {
    try {
      llm = publicConfig(JSON.parse(fs.readFileSync(config, 'utf8')))
    } catch {
      // 설정에 적힌 값은 오류에도 내보내지 않는다.
    }
    if (!llm) throw new WorkError('llm.json의 설정을 확인하세요. 키는 넣지 마세요.', 'Check llm.json. Keep keys out of this file.')
  }
  const files = new Set()
  const inFolder = (file) => fs.existsSync(path.join(dir, file)) && fs.statSync(path.join(dir, file)).isFile()

  /** 글꼴 파일은 어느 테마에 적든 작품 폴더에서 찾는다. */
  const readTheme = (file) => {
    const { theme, problems } = parseTheme(fs.readFileSync(file, 'utf8'))
    for (const font of Object.values(theme.font?.files ?? {})) {
      if (/^[a-z]+:|^\/|\.\./i.test(font)) problems.push({ level: 'error', line: 1, code: 'outsidePicture', file: font })
      else if (!inFolder(font)) problems.push({ level: 'error', line: 1, code: 'missingFont', file: font })
      else files.add(font)
    }
    return { theme, problems }
  }

  /** @type {Work['appThemes']} */
  const appThemes = new Map()
  const stories = names.map((name) => {
    const source = fs.readFileSync(path.join(dir, name), 'utf8')
    const { story, problems, pictures, themes } = parse(source)
    if (llm) story.llm = llm
    for (const { file, line } of themes) {
      if (!inFolder(file)) problems.push({ level: 'error', line, code: 'missingTheme', file })
      else if (!appThemes.has(file)) appThemes.set(file, readTheme(path.join(dir, file)))
    }
    for (const { file, line } of pictures) {
      if (!inFolder(file)) problems.push({ level: 'error', line, code: 'missingPicture', file })
      else {
        const kb = Math.round(fs.statSync(path.join(dir, file)).size / 1024)
        if (kb > 300 && !files.has(file)) problems.push({ level: 'warn', line, code: 'heavyPicture', file, kb })
        files.add(file)
      }
    }
    return { name, source, story, problems }
  })
  stories.forEach((one, i) => {
    const twin = stories.slice(0, i).find((other) => other.story.lang === one.story.lang)
    if (twin) one.problems.push({ level: 'error', line: 1, code: 'sameLang', other: twin.name })
    const where = i > 0 ? mismatch(stories[0].story, one.story) : null
    if (where) one.problems.push({ level: 'warn', line: 1, code: 'shapeDiffers', other: stories[0].name, word: where })
  })

  const themeFile = themePath ?? path.join(dir, 'theme.json')
  if (themePath && !fs.existsSync(themePath)) throw new WorkError(`테마 파일이 없습니다: ${themePath}`, `There is no theme file ${themePath}`)
  const { theme, problems: themeProblems } = fs.existsSync(themeFile) ? readTheme(themeFile) : { theme: DEFAULT_THEME, problems: [] }
  return { dir, stories, theme, themeProblems, appThemes, files: [...files] }
}

/** 테마 파일마다 [이름, 문제들] @param {Work} work @returns {[string, Problem[]][]} */
export const themeReports = (work) => [['theme.json', work.themeProblems], ...[...work.appThemes].map(([file, { problems }]) => /** @type {[string, Problem[]]} */ ([file, problems]))]

export const hasErrors = (/** @type {Work} */ work) => [...work.stories.flatMap((s) => s.problems), ...themeReports(work).flatMap(([, problems]) => problems)].some((p) => p.level === 'error')

/**
 * 이야기를 직접 플레이해서 알 수 있는 문제들.
 * @param {Story} story @param {{budget?: number}} [options]
 * @returns {{problems: Problem[], result: ReturnType<typeof explore>}}
 */
export function playthrough(story, options) {
  /** @type {Problem[]} */
  const problems = []
  const result = explore(story, options)
  const { game, ends, complete, steps, fired, shown, opened, chosen } = result
  const text = JSON.stringify(story.events) + JSON.stringify(story.apps)

  story.endings.forEach((ending, i) => {
    if (ends.has(i)) return
    const line = ending.line ?? 1
    if (!text.includes(`"k":"ending","name":${JSON.stringify(ending.name)}`)) problems.push({ level: 'error', line, code: 'endingUnused', word: ending.name })
    else problems.push(complete ? { level: 'error', line, code: 'endingUnreachable', word: ending.name } : { level: 'warn', line, code: 'endingNotFound', word: ending.name, steps })
  })

  const locks = [{ ...story.lock, id: '', name: story.lang === 'en' ? 'the phone' : '폰 잠금' }, ...game.items.values()].filter((item) => item.code)
  for (const lock of locks) {
    const line = lock.codeLine ?? 1
    if (!lock.clue?.length) {
      if (!(lock.id === '' && lock.picture)) problems.push({ level: 'note', line, code: 'noClue' })
    } else if (!opened.has(lock.id) && (lock.id === '' || shown.has(lock.id))) {
      problems.push({ level: complete ? 'error' : 'warn', line, code: 'clueBroken', word: lock.name ?? lock.id, list: lock.clue })
    }
  }
  const level = complete ? 'warn' : 'note'
  for (const item of game.items.values()) if (item.line && !shown.has(item.id)) problems.push({ level, line: item.line, code: complete ? 'itemNever' : 'itemNotFound', word: item.name })
  for (const event of story.events) if (!fired.has(event.id)) problems.push({ level, line: event.line ?? 1, code: complete ? 'eventNever' : 'eventNotFound', word: event.id })
  const visit = (steps) => {
    for (const step of steps ?? []) {
      if (step.k === 'choice') {
        for (const option of step.options) {
          if (complete && option.text && !chosen.has(option.text)) problems.push({ level, line: step.line, code: 'choiceNever', word: option.text })
          visit(option.body)
        }
      } else if (step.k === 'if') [...step.branches.map((b) => b.body), step.other].forEach(visit)
      else if (step.k === 'call') [step.answer, step.decline].forEach(visit)
    }
  }
  story.events.forEach((event) => fired.has(event.id) && visit(event.body))
  for (const { name } of story.stats) if (!text.includes(`["n",${JSON.stringify(name)}`)) problems.push({ level: 'note', line: 1, code: 'statUnused', word: name })
  if (result.stuck) problems.push({ level: 'warn', line: 1, code: 'stuck', route: tell(game, result.stuck, story.lang).join(' → ') || '…' })
  return { problems: problems.sort((a, b) => a.line - b.line), result }
}

/** @param {string} file @param {Problem} problem @param {'ko'|'en'} lang */
export function format(file, problem, lang) {
  const word = { error: ['오류', 'error'], warn: ['주의', 'warning'], note: ['참고', 'note'] }[problem.level][lang === 'en' ? 1 : 0]
  return `${file}:${problem.line}  ${word}  ${explain(problem, lang)}`
}
