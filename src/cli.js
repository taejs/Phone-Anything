import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { build } from './build.js'
import { dev } from './dev.js'
import { init } from './init.js'
import { tell } from './messages.js'
import { catalog, recipeText, initRecipe } from './recipes.js'
import { script } from './script.js'
import { format, hasErrors, playthrough, readWork, themeReports, WorkError } from './work.js'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')

const HELP = {
  ko: `phone-anything: 글 파일 하나로 만드는 폰 속 이야기

  phone-anything init <폴더>      새 작품 폴더를 만든다
  phone-anything recipes [id]     예제 목록을 보거나 글 파일을 출력한다
  phone-anything dev [폴더]       브라우저에서 보면서 쓴다. 저장하면 화면이 바뀐다
  phone-anything check [폴더]     틀린 줄, 끊긴 단서, 닿을 수 없는 엔딩을 찾는다
  phone-anything build [폴더]     서버 없이 열리는 정적 폴더(dist)로 내보낸다
  phone-anything format           글 파일 형식 문서를 보여 준다
  phone-anything theme <주소>     사이트의 색과 글꼴로 테마 파일을 만든다

  init   --lang ko|en        어느 언어의 예제로 시작할지
         --recipe id         목록에서 고른 예제로 시작한다
  recipes --json             앱, 이야기 장치, 예제 목록을 JSON으로 준다
  dev    --port 4173
  check  --routes            엔딩마다 가는 길을 보여 준다
         --read              엔딩마다 플레이한 화면을 대본으로 보여 준다
         --json              결과를 JSON으로 준다
  build  --out 폴더          내보낼 곳 (기본값: 작품 폴더 안의 dist)
         --theme 파일        다른 테마 파일로 만든다
         --url 주소          올릴 주소. 공유할 때 cover 그림이 뜬다
         --trial             ## trial 아래를 뺀 체험판을 만든다
  --lang ko|en               안내와 오류의 언어 (기본값: 글 파일의 lang)
`,
  en: `phone-anything: a story inside a phone, from one text file

  phone-anything init <folder>    Make a new story folder
  phone-anything recipes [id]     List recipes or print a story file
  phone-anything dev [folder]     Write with a live preview
  phone-anything check [folder]   Find bad lines, broken clues and unreachable endings
  phone-anything build [folder]   Export a static folder (dist) that opens without a server
  phone-anything format           Print the story file format
  phone-anything theme <url>      Make a theme file from the colors and fonts of a site

  init   --lang ko|en        Language of the starter story
         --recipe id         Start from a recipe
  recipes --json             Print apps, mechanics and recipes as JSON
  dev    --port 4173
  check  --routes            Show one way to each ending
         --read              Show what players see on the way to each ending, as a script
         --json              Print the result as JSON
  build  --out folder        Where to write (default: dist inside the story folder)
         --theme file        Use another theme file
         --url address       Public address, so that shared links show the cover picture
         --trial             Leave out everything below ## trial
  --lang ko|en               Language of messages (default: lang in the story file)
`,
}

/** @param {string[]} argv @returns {Promise<number>} 종료 코드 */
export async function main(argv) {
  const system = /^ko/i.test(process.env.LC_ALL || process.env.LANG || Intl.DateTimeFormat().resolvedOptions().locale) ? 'ko' : 'en'
  const [command, ...rest] = argv
  if (command === 'theme') {
    if (!fs.existsSync(path.join(root, 'tools/theme/cli.js'))) {
      console.error(system === 'ko' ? '테마 도구(tools/theme)가 이 설치에 없습니다.' : 'The theme tool (tools/theme) is not part of this install.')
      return 1
    }
    const { run } = await import('../tools/theme/cli.js')
    return run(rest)
  }

  let values, positionals
  try {
    ;({ values, positionals } = parseArgs({
      args: rest, allowPositionals: true,
      options: {
        lang: { type: 'string' }, recipe: { type: 'string' }, port: { type: 'string' }, routes: { type: 'boolean' }, read: { type: 'boolean' }, json: { type: 'boolean' },
        out: { type: 'string' }, theme: { type: 'string' }, url: { type: 'string' }, trial: { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
      },
    }))
  } catch (cause) {
    console.error(`${cause.message}\n\n${HELP[system]}`)
    return 1
  }
  const asked = values.lang === 'ko' || values.lang === 'en' ? values.lang : null
  const commands = { init: runInit, dev: runDev, check: runCheck, build: runBuild, format: runFormat, recipes: runRecipes }
  if (values.help || !(command in commands)) {
    const known = values.help || !command || ['help', '--help', '-h'].includes(command)
    ;(known ? console.log : console.error)(HELP[asked ?? system])
    return known ? 0 : 1
  }
  try {
    const target = command === 'recipes' ? positionals[0] : path.resolve(positionals[0] ?? '.')
    return await commands[command](target, values, asked, system)
  } catch (cause) {
    if (!(cause instanceof WorkError)) throw cause
    console.error((asked ?? system) === 'ko' ? cause.ko : cause.message)
    return 1
  }
}

function runRecipes(id, values, asked, system) {
  const lang = asked ?? system
  if (id !== undefined) process.stdout.write(recipeText(id, lang))
  else if (values.json) console.log(JSON.stringify(catalog(), null, 2))
  else {
    for (const { id, title, when, minutes } of catalog().recipes) {
      console.log(`${id}  ${title[lang]} (${minutes}${lang === 'ko' ? '분' : ' min'})  ${when[lang]}`)
    }
  }
  return 0
}

function runFormat(dir, values, asked, system) {
  process.stdout.write(fs.readFileSync(path.join(root, (asked ?? system) === 'ko' ? 'docs/FORMAT.md' : 'docs/FORMAT.en.md'), 'utf8'))
  return 0
}

/** 방금 친 사람이 그대로 다시 칠 수 있는 명령. npx로 받아 쓰면 Phone-Anything이라는 명령은 깔려 있지 않다. */
function again() {
  if (process.env.npm_command !== 'exec') return 'phone-anything'
  return root.split(path.sep).includes('_npx') ? 'npx --allow-git=root github:taejs/Phone-Anything' : 'npx phone-anything'
}

function runInit(dir, values, asked, system) {
  const lang = asked ?? system
  const shown = path.relative(process.cwd(), dir) || '.'
  if (values.recipe !== undefined) {
    initRecipe(dir, values.recipe, lang)
    console.log(lang === 'ko' ? `${shown}/story.md를 고친 뒤 ${again()} check ${shown} --routes` : `Edit ${shown}/story.md, then run ${again()} check ${shown} --routes`)
    return 0
  }
  init(dir, lang)
  console.log(lang === 'ko'
    ? `${shown}에 새 작품을 만들었습니다.\n\n  story.md     이 파일을 고치면 이야기가 바뀝니다\n  theme.json   색, 글꼴, 모서리, 간격\n  images/      그림\n\n이어서: ${again()} dev ${shown}`
    : `Made a new story in ${shown}.\n\n  story.md     Edit this file to change the story\n  theme.json   Colors, fonts, corners, spacing\n  images/      Pictures\n\nNext: ${again()} dev ${shown}`)
  return 0
}

async function runDev(dir, values, asked, system) {
  readWork(dir)
  const port = Number(values.port ?? 4173)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new WorkError(`--port에는 1에서 65535 사이의 숫자를 적으세요: ${values.port}`, `--port takes a number from 1 to 65535, not ${values.port}`)
  const { url } = await dev(dir, { port, theme: values.theme && path.resolve(values.theme) })
  console.log((asked ?? system) === 'ko' ? `${url} 에서 보세요. 파일을 저장하면 화면이 바뀝니다. 끝내려면 Ctrl+C.` : `Open ${url}. Saving a file updates the page. Press Ctrl+C to stop.`)
  return new Promise(() => {})
}

/** 글 파일과 테마의 문제를 모두 찍고, 오류 개수를 준다. */
function printProblems(work, extra, asked) {
  let errors = 0
  const print = (file, problems, lang) => {
    for (const problem of [...problems].sort((a, b) => a.line - b.line)) {
      if (problem.level === 'error') errors++
      ;(problem.level === 'error' ? console.error : console.log)(format(file, problem, lang))
    }
  }
  for (const one of work.stories) print(one.name, [...one.problems, ...(extra.get(one) ?? [])], asked ?? one.story.lang)
  for (const [file, problems] of themeReports(work)) print(file, problems, asked ?? work.stories[0].story.lang)
  return errors
}

function runCheck(dir, values, asked) {
  const work = readWork(dir, { theme: values.theme && path.resolve(values.theme) })
  const extra = new Map()
  const plays = new Map()
  for (const one of work.stories) {
    // 틀린 줄이 있으면 플레이 결과도 틀린다. 줄부터 고치게 한다. 그림이 아직 없는 것은 상관없다.
    if (one.problems.some((p) => p.level === 'error' && p.code !== 'missingPicture')) continue
    const { problems, result } = playthrough(one.story)
    extra.set(one, problems)
    plays.set(one, result)
  }
  if (values.json) {
    const files = work.stories.map((one) => ({
      file: one.name,
      problems: [...one.problems, ...(extra.get(one) ?? [])].map((p) => ({ ...p, text: format(one.name, p, asked ?? one.story.lang) })),
      endings: one.story.endings.map((ending, i) => {
        const found = plays.get(one)?.ends.get(i)?.()
        return { name: ending.name, reached: Boolean(found), ms: found?.ms, route: found?.route, steps: found && tell(plays.get(one).game, found.route, asked ?? one.story.lang) }
      }),
      complete: plays.get(one)?.complete ?? false,
    }))
    const appThemes = themeReports(work).slice(1).map(([file, problems]) => ({ file, problems }))
    console.log(JSON.stringify({ files, theme: work.themeProblems, appThemes }, null, 2))
    return hasErrors(work) || files.some((f) => f.problems.some((p) => p.level === 'error')) ? 1 : 0
  }
  const errors = printProblems(work, extra, asked)
  for (const [one, { ends, complete, game, steps }] of plays) {
    const lang = asked ?? one.story.lang
    const total = one.story.endings.length
    const reached = one.story.endings.filter((_, i) => ends.has(i)).length
    console.log(lang === 'ko'
      ? `${one.name}: 엔딩 ${total}개 중 ${reached}개에 닿았습니다. ${complete ? '할 수 있는 일을 다 해 보았습니다' : `이야기가 커서 ${steps}걸음까지만 해 보았습니다`}.`
      : `${one.name}: reached ${reached} of ${total} endings. ${complete ? 'Tried every possible move' : `The story is large, so this stopped after ${steps} moves`}.`)
    if (values.read) {
      console.log(script(game, [], lang, lang === 'ko' ? '아무것도 하지 않으면' : 'If the player does nothing'))
      one.story.endings.forEach((ending, i) => {
        const found = ends.get(i)?.()
        if (found) console.log(script(game, found.route, lang, ending.name))
      })
    }
    if (!values.routes) continue
    one.story.endings.forEach((ending, i) => {
      const found = ends.get(i)?.()
      if (!found) return
      console.log(`\n  ${ending.name} (${Math.ceil(found.ms / 1000)}${lang === 'ko' ? '초' : 's'})`)
      tell(game, found.route, lang).forEach((line, n) => console.log(`    ${n + 1}. ${line}`))
    })
  }
  return errors ? 1 : 0
}

function runBuild(dir, values, asked) {
  const work = readWork(dir, { theme: values.theme && path.resolve(values.theme) })
  const lang = asked ?? work.stories[0].story.lang
  if (hasErrors(work)) {
    printProblems(work, new Map(), asked)
    console.error(lang === 'ko' ? '\n오류를 고친 다음 다시 내보내세요.' : '\nFix the errors, then build again.')
    return 1
  }
  if (values.trial && work.stories.some((one) => !/^##\s+trial\s*$/im.test(one.source))) {
    console.error(lang === 'ko' ? '글 파일에 `## trial`이 없습니다. 체험판이 끝날 자리에 적으세요.' : 'There is no `## trial` in the story file. Write it where the trial should end.')
    return 1
  }
  const out = path.resolve(values.out ?? path.join(dir, 'dist'))
  const { bytes, first } = build(work, out, { trial: values.trial, url: values.url })
  const kb = (n) => `${Math.ceil(n / 1024)}KB`
  console.log(lang === 'ko'
    ? `${out}\n전체 ${kb(bytes)}, 첫 화면까지 ${kb(first)}. index.html을 열면 바로 돕니다.`
    : `${out}\n${kb(bytes)} in total, ${kb(first)} for the first screen. Open index.html to play.`)
  return 0
}
