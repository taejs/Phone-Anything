// phone-anything theme: URL, 디자인 토큰 파일, 미리 만든 테마 이름 가운데 하나를 theme.json으로 바꾼다.

import { readdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { findChrome, readWithChrome } from './chrome.js'
import { readSite } from './css.js'
import { fromDtcg } from './dtcg.js'
import { ThemeError } from './guard.js'
import { contrasts, toTheme } from './theme.js'

const PRESETS = fileURLToPath(new URL('./presets/', import.meta.url))

const HELP = [
  (names) => `쓰는 법: phone-anything theme <출처> [작품 폴더] [--name 이름] [--no-browser]

출처는 셋 가운데 하나입니다.
  https://...      사이트의 색, 글꼴 계열, 모서리, 간격을 읽습니다
  tokens.json      디자인 토큰 파일 (DTCG. dembrandt --dtcg의 결과도 됩니다)
  이름             미리 만든 테마: ${names}

작품 폴더를 적으면 그 안의 theme.json에 씁니다. 있던 파일은 theme.prev.json으로 남깁니다.
폴더를 적지 않으면 화면에 내보냅니다.
--no-browser는 Chrome을 띄우지 않고 CSS 파일만 읽습니다. 빠르지만 덜 정확합니다.`,
  (names) => `Usage: phone-anything theme <source> [story folder] [--name name] [--no-browser]

The source is one of these.
  https://...      reads the colors, font family, corners and spacing of a site
  tokens.json      a design token file (DTCG, including the output of dembrandt --dtcg)
  name             a ready-made theme: ${names}

With a story folder, the theme goes to theme.json in it. The old file is kept as theme.prev.json.
Without a folder, the theme is printed.
--no-browser reads the CSS files without starting Chrome. It is faster and less accurate.`,
]

/** @type {Record<string, [(d: string) => string, (d: string) => string]>} */
const ERRORS = {
  'bad-url': [(d) => `주소를 읽지 못했습니다: ${d}`, (d) => `Could not read this address: ${d}`],
  'bad-scheme': [(d) => `http와 https 주소만 됩니다: ${d}`, (d) => `Only http and https addresses work: ${d}`],
  'private-address': [(d) => `사설망이나 이 컴퓨터의 주소는 읽지 않습니다: ${d}`, (d) => `Private and local network addresses are not read: ${d}`],
  'no-host': [(d) => `이런 주소가 없습니다: ${d}`, (d) => `No such host: ${d}`],
  'no-answer': [(d) => `사이트가 답하지 않습니다: ${d}`, (d) => `The site did not answer: ${d}`],
  'bad-status': [(d) => `사이트가 페이지를 주지 않았습니다: ${d}`, (d) => `The site did not serve the page: ${d}`],
  'too-many-redirects': [(d) => `다른 주소로 넘기는 일이 너무 많습니다: ${d}`, (d) => `Too many redirects: ${d}`],
  downgrade: [(d) => `https에서 http로 넘기는 주소는 따라가지 않습니다: ${d}`, (d) => `A redirect from https to http is not followed: ${d}`],
  'too-big': [(d) => `페이지가 너무 큽니다. ${d}`, (d) => `The page is too large. ${d}`],
  timeout: [(d) => `너무 오래 걸려서 멈췄습니다: ${d}`, (d) => `Stopped after waiting too long: ${d}`],
  'not-html': [(d) => `웹 페이지가 아닙니다: ${d}`, (d) => `This is not a web page: ${d}`],
  'not-tokens': [() => '디자인 토큰($value)이 없는 파일입니다.', () => 'This file has no design tokens ($value).'],
  'nothing-found': [() => '색을 하나도 찾지 못했습니다.', () => 'No colors were found.'],
  'no-source': [(d) => `주소도, 파일도, 테마 이름도 아닙니다: ${d}`, (d) => `This is not an address, a file, or a theme name: ${d}`],
  'no-folder': [(d) => `작품 폴더가 없습니다: ${d}`, (d) => `There is no such story folder: ${d}`],
  chrome: [(d) => `Chrome이 페이지를 읽지 못했습니다: ${d}`, (d) => `Chrome could not read the page: ${d}`],
}

const NOTES = {
  chrome: ['Chrome으로 화면에 칠해진 값을 읽었습니다.', 'Read the painted values with Chrome.'],
  css: ['CSS 파일만 읽었습니다. 스크립트로 그리는 사이트는 바탕색이 틀릴 수 있습니다.', 'Read the CSS files only. The background can be wrong on sites drawn by script.'],
  tokens: ['디자인 토큰 파일을 읽었습니다.', 'Read the design token file.'],
  preset: ['미리 만든 테마입니다.', 'This is a ready-made theme.'],
}

export async function listPresets() {
  return (await readdir(PRESETS))
    .filter((file) => file.endsWith('.json'))
    .map((file) => file.slice(0, -5))
    .sort()
}

const isFile = (file) =>
  stat(file).then(
    (found) => found.isFile(),
    () => false,
  )
const isFolder = (file) =>
  stat(file).then(
    (found) => found.isDirectory(),
    () => false,
  )

async function readTokens(file) {
  const text = await readFile(file, 'utf8')
  try {
    return fromDtcg(JSON.parse(text))
  } catch (error) {
    throw error instanceof ThemeError ? error : new ThemeError('not-tokens')
  }
}

// Chrome이 없거나 뜨지 못한 때만 CSS로 넘어간다. 사이트가 거절했거나 주소가 막힌 것이면 그대로 알린다.
async function readUrl(url, noBrowser) {
  if (!noBrowser && findChrome()) {
    try {
      return { how: 'chrome', samples: await readWithChrome(url) }
    } catch (error) {
      if (!['chrome', 'timeout', 'no-answer'].includes(error.code)) throw error
    }
  }
  return { how: 'css', samples: await readSite(url) }
}

/** @returns {Promise<{ how: keyof typeof NOTES, theme: any }>} */
async function read(source, { name, noBrowser, presets }) {
  if (presets.includes(source)) {
    const theme = JSON.parse(await readFile(path.join(PRESETS, `${source}.json`), 'utf8'))
    return { how: 'preset', theme: name ? { ...theme, name } : theme }
  }
  if (/^[a-z][a-z\d+.-]*:/i.test(source)) {
    const { how, samples } = await readUrl(source, noBrowser)
    return { how, theme: toTheme(samples, { name }) }
  }
  if (await isFile(source)) return { how: 'tokens', theme: toTheme(await readTokens(source), { name }) }
  throw new ThemeError('no-source', source)
}

export async function run(argv, { env = process.env, out = process.stdout, err = process.stderr } = {}) {
  const say = (text) => err.write(`${text}\n`)
  let lang = /^ko/i.test(env.LC_ALL || env.LC_MESSAGES || env.LANG || '') ? 0 : 1
  try {
    const presets = await listPresets()
    let args
    try {
      args = parseArgs({
        args: argv,
        allowPositionals: true,
        options: { name: { type: 'string' }, lang: { type: 'string' }, 'no-browser': { type: 'boolean' }, help: { type: 'boolean', short: 'h' } },
      })
    } catch (error) {
      say(error.message)
      return 1
    }
    const {
      values,
      positionals: [source, folder],
    } = args
    if (values.lang) lang = values.lang === 'ko' ? 0 : 1
    if (values.help || !source) {
      out.write(`${HELP[lang](presets.join(', '))}\n`)
      return values.help ? 0 : 1
    }
    if (folder && !(await isFolder(folder))) throw new ThemeError('no-folder', folder)

    const { how, theme } = await read(source, { name: values.name, noBrowser: values['no-browser'], presets })
    const text = `${JSON.stringify(theme, null, 2)}\n`
    say(NOTES[how][lang])
    if (!folder) out.write(text)
    else {
      const file = path.join(folder, 'theme.json')
      if ((await isFile(file)) && (await readFile(file, 'utf8')) !== text) await rename(file, path.join(folder, 'theme.prev.json'))
      await writeFile(file, text)
      say(file)
    }
    const low = contrasts(theme).sort((a, b) => a.ratio - b.ratio)[0]
    const ratio = (Math.floor(low.ratio * 10) / 10).toFixed(1)
    say(lang ? `Lowest text contrast: ${low.ink} on ${low.paper}, ${ratio}:1` : `가장 낮은 글자 대비: ${low.paper} 위의 ${low.ink}, ${ratio}:1`)
    if (how !== 'preset')
      say(
        lang
          ? 'Only colors, font kind, corners and spacing were taken. Do not add the name or logo of a real service.'
          : '색, 글꼴 계열, 모서리, 간격만 가져왔습니다. 실제 서비스의 이름이나 로고를 붙이지 마세요.',
      )
    return 0
  } catch (error) {
    if (!(error instanceof ThemeError)) throw error
    say(ERRORS[error.code][lang](error.detail))
    return 1
  }
}
