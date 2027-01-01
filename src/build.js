// 작품 폴더를 정적 사이트로 만든다. file://에서도 열려야 하므로 모듈 대신 스크립트 하나로 묶는다.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from './parse.js'
import { PAPERS, paperFile } from './player/look.js'
import { apps } from './player/registry.js'
import { appThemes, isStock, variables } from './theme.js'

const here = path.dirname(fileURLToPath(import.meta.url))

// 미리보기와 내보내기가 같은 배경 파일을 쓴다.
export const paperFiles = new Map(PAPERS.map(paperFile).map((file) => [file, path.join(here, 'player', file)]))

/**
 * import로 이어진 우리 파일들을 스크립트 하나로 묶는다. 파일마다 함수로 감싸서 이름이 섞이지 않는다.
 * 우리가 쓰는 두 모양만 안다: `import { a, b as c } from './x.js'`와 `export const|function|class 이름`.
 */
export function bundle(entry = path.join(here, 'player/main.js')) {
  /** @type {Map<string, string>} */
  const names = new Map()
  const parts = []
  const add = (file) => {
    const known = names.get(file)
    if (known) return known
    const name = `$module${names.size}`
    names.set(file, name)
    const source = fs.readFileSync(file, 'utf8')
    const exported = [...source.matchAll(/^export (?:async )?(?:const|let|function|class) (\w+)/gm)].map((m) => m[1])
    const body = source
      .replace(/^import \{([^}]*)\} from '([^']+)'$/gm, (_, list, target) => `const {${list.replace(/ as /g, ': ')}} = ${add(path.resolve(path.dirname(file), target))}`)
      .replace(/^export /gm, '')
      .replace(/^\s*\/\*\*[\s\S]*?\*\/[ \t]*$/gm, '')
      .replace(/^\s*\/\/.*$/gm, '')
      .replace(/\n\s*\n/g, '\n')
    parts.push(`const ${name} = (() => {${body.trimEnd()}\nreturn { ${exported.join(', ')} }\n})()`)
    return name
  }
  add(entry)
  return `(() => {\n'use strict'\n${parts.join('\n')}\n})()\n`
}

const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

/** 플레이어에게 필요 없는 것(줄 번호, 단서가 있는 곳)을 뺀 데이터. */
export function storyScript(stories, extra = {}) {
  const json = JSON.stringify({ stories, ...extra }, (key, value) => (['line', 'clue', 'codeLine'].includes(key) ? undefined : value))
  return `window.PHONE_ANYTHING = ${json.replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')}\n`
}

const url = (file) => file.split('/').map(encodeURIComponent).join('/')

/** @param {import('./parse.js').Story[]} stories @param {import('./theme.js').Theme} theme @param {{url?: string, appThemes?: import('./work.js').Work['appThemes']}} [options] */
export function page(stories, theme, options = {}) {
  const [story] = stories
  const css = variables(theme)
  const skins = appThemes(stories).flatMap((file) => options.appThemes?.get(file)?.theme ?? [])
  const block = (selector, values) => `${selector}{${Object.entries(values).map(([k, v]) => `${k}:${v}`).join(';')}}`
  // 테마를 입은 앱 안에서도 자막처럼 폰의 것인 자리는 skin-0으로 되돌린다
  const blocks = [block(skins.length ? ':root,.skin-0' : ':root', css), ...skins.map((skin, i) => block(`.skin-${i + 1}`, variables(skin)))]
  const fonts = Object.entries(Object.assign({}, ...skins.map((skin) => skin.font?.files), theme.font?.files)).map(([name, file]) => `@font-face{font-family:"${name.replace(/["\\<]/g, '')}";src:url("${url(file)}");font-display:swap}`)
  const absolute = (file) => new URL(url(file), options.url?.endsWith('/') ? options.url : `${options.url}/`).href
  const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="8" y="3" width="16" height="26" rx="3" fill="${css['--accent']}"/><path d="M12 22h8" stroke="${css['--accent-text']}" stroke-width="2"/></svg>`
  const meta = [
    ['name', 'description', story.about], ['name', 'theme-color', css['--text']],
    ['property', 'og:title', story.title], ['property', 'og:description', story.about], ['property', 'og:type', 'website'],
    ['name', 'twitter:card', story.cover && options.url ? 'summary_large_image' : 'summary'],
    ...(options.url ? [['property', 'og:url', options.url], ...(story.cover ? [['property', 'og:image', absolute(story.cover)]] : [])] : []),
  ]
  return `<!doctype html>
<html lang="${story.lang}"${isStock(theme) ? ' class="stock"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escape(story.title)}</title>
${meta.filter(([, , value]) => value).map(([kind, name, value]) => `<meta ${kind}="${name}" content="${escape(value)}">`).join('\n')}
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(icon)}">
<link rel="stylesheet" href="player.css">
<style>${fonts.join('')}${blocks.join('')}</style>
<script src="story.js" defer></script>
<script src="player.js" defer></script>
</head>
<body>
<div id="app"></div>
<noscript>${story.lang === 'ko' ? '이 이야기는 자바스크립트를 켜야 볼 수 있습니다.' : 'Turn on JavaScript to play this story.'}</noscript>
</body>
</html>
`
}

export function playerCss() {
  const files = [
    'tokens.css', 'ui.css', 'player.css', 'look.css', 'home.css',
    ...Object.keys(apps).map((id) => `apps/${id}/style.css`),
    'stage.css',
  ]
  return files.map((file) => fs.readFileSync(path.join(here, 'player', file), 'utf8')).join('\n')
}

/** 전에 만든 파일만 지운다. 같은 폴더에 있는 다른 파일(.git, CNAME)은 그대로 둔다. */
function clean(out) {
  const list = path.join(out, '.nojekyll')
  if (!fs.existsSync(list)) return
  for (const name of fs.readFileSync(list, 'utf8').split('\n').filter(Boolean)) {
    const file = path.resolve(out, name)
    if (file.startsWith(path.resolve(out) + path.sep)) fs.rmSync(file, { force: true })
  }
}

/**
 * @param {import('./work.js').Work} work @param {string} out
 * @param {{trial?: boolean, url?: string}} [options]
 * @returns {{bytes: number, first: number}} 전체 크기와 첫 화면까지 받는 크기
 */
export function build(work, out, { trial = false, url: address } = {}) {
  let stories = work.stories.map((one) => one.story)
  let { files } = work
  if (trial) {
    const cut = work.stories.map((one) => parse(one.source, { trial: true }))
    stories = cut.map((c, i) => ({ ...c.story, llm: work.stories[i].story.llm }))
    const themes = [work.theme, ...appThemes(stories).flatMap((file) => work.appThemes.get(file)?.theme ?? [])]
    const kept = new Set([...cut.flatMap((c) => c.pictures.map((p) => p.file)), ...themes.flatMap((theme) => Object.values(theme.font?.files ?? {}))])
    files = files.filter((file) => kept.has(file))
  }
  const assets = new Map(paperFiles)
  for (const file of files) {
    if (assets.has(file)) throw new Error(`Reserved wallpaper path: ${file}`)
    assets.set(file, path.join(work.dir, file))
  }
  const written = {
    'index.html': page(stories, work.theme, { url: address, appThemes: work.appThemes }),
    'story.js': storyScript(stories),
    'player.js': bundle(),
    'player.css': playerCss(),
  }
  // GitHub Pages가 파일을 그대로 내보내게 하는 표시. 다음에 만들 때 지울 우리 파일의 목록도 겸한다.
  written['.nojekyll'] = `${[...Object.keys(written), ...assets.keys()].join('\n')}\n`
  clean(out)
  fs.mkdirSync(out, { recursive: true })
  let bytes = 0
  let first = 0
  for (const [name, content] of Object.entries(written)) {
    fs.writeFileSync(path.join(out, name), content)
    bytes += Buffer.byteLength(content)
    first += Buffer.byteLength(content)
  }
  const firstPaper = stories[0].lock?.picture ?? paperFile('1')
  for (const [file, source] of assets) {
    const target = path.join(out, file)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.copyFileSync(source, target)
    const { size } = fs.statSync(target)
    bytes += size
    if (file === firstPaper || Object.values(work.theme.font?.files ?? {}).includes(file)) first += size
  }
  return { bytes, first }
}
