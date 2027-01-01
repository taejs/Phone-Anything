import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { APPS } from './apps.js'
import { explain } from './messages.js'
import { WorkError } from './work.js'

const root = fileURLToPath(new URL('../recipes/', import.meta.url))

// 설정과 본문을 나눠 적는다. 같은 줄을 쓰는 앱은 예시도 공유한다.
const locks = { code: 'code: 0506', hint: 'hint: First day, MMDD', clue: 'clue: calendar/First day' }
const common = { ...locks, show: 'show: open calendar/First day' }
const app = { ...common, theme: 'theme: themes/blue.json' }
const picture = { picture: 'picture: images/lee.svg' }
const date = { date: 'date: 5/6' }
const feed = { ...app, ...picture, user: 'user: Lee', about: 'about: Night shift', followers: 'followers: 12', following: 'following: 3' }
const heading = { name: '### Shift' }
const photo = { image: '![Badge](images/badge.svg) First day' }
const prose = {
  text: 'Keep the receipt.', check: '- [x] Call Lee', bodyImage: photo.image, button: '> Send', condition: 'if open calendar/First day',
}
const entry = { show: '  show: open calendar/First day' }
const post = {
  ...common, ...picture, ...date, by: 'by: Lee', place: 'place: Studio', likes: 'likes: 7', views: 'views: 90',
  reposts: 'reposts: 2', story: 'story: yes', ...prose, comment: '- Lee: Again?',
}
const dated = { date: '5/6', time: '19:00', title: 'Shift' }

// required와 optional의 값은 그 자리에 붙여 쓸 수 있는 줄 또는 한 줄 안의 값이다.
export const fields = {
  story: {
    required: { title: '# Night shift', start: 'start: 2026-05-06 19:00' },
    optional: { lang: 'lang: en', by: 'by: Jo', about: 'about: One last shift', battery: 'battery: 8%', stats: 'stats: trust 0', cover: 'cover: images/cover.png' },
  },
  lock: { required: { code: locks.code }, optional: { hint: locks.hint, clue: locks.clue, ...picture } },
  home: { optional: picture },
  ending: { required: { name: '## ending Dawn' }, optional: { hint: 'hint: Stay late', ...picture, text: 'The sun came up.' } },
  messages: { optional: app },
  'messages/chat': {
    required: heading,
    optional: {
      ...common, ...picture, persona: 'persona: Lee speaks softly.', pinned: 'pinned: yes', with: 'with: Lee, Jo', accent: 'accent: yes', input: 'input: yes',
      marker: '[5/6 19:00]', unread: '[unread]', message: 'Lee: Still here?', reply: 'me: Yes', continuation: '  At the door.',
      image: 'Lee: ![Badge](images/badge.svg)', location: 'Lee: @ Studio',
    },
  },
  notes: { optional: app },
  'notes/note': { required: heading, optional: { ...common, ...date, pinned: 'pinned: yes', deleted: 'deleted: 5/6', ...prose } },
  photos: { optional: app },
  'photos/album': { required: heading, optional: { ...common, ...date } },
  'photos/photo': { required: { file: 'images/badge.svg' }, optional: { alt: 'Badge', caption: 'First day', ...entry, ...prose }, example: photo.image },
  calendar: { optional: app },
  'calendar/event': { required: { date: dated.date }, optional: { time: dated.time, title: dated.title, place: '@ Studio', ...entry, ...prose }, example: '- 5/6 19:00 Shift @ Studio' },
  browser: { optional: app },
  'browser/visit': { required: { date: dated.date }, optional: { time: dated.time, title: dated.title, site: '@ studio.example', ...entry, ...prose }, example: '- 5/6 19:00 Shift @ studio.example' },
  map: { optional: { ...app, ...picture } },
  'map/pin': { required: { name: 'Studio', x: '62', y: '40' }, optional: { ...entry, ...prose }, example: '- Studio @ 62, 40' },
  phone: { optional: app },
  'phone/call': { required: { name: 'Lee', kind: 'in' }, optional: { time: '19:00', length: '2 min', ...entry, ...prose }, example: '- Lee, 19:00, in, 2 min' },
  insta: { optional: feed },
  'insta/post': { required: heading, optional: post },
  tweets: { optional: feed },
  'tweets/post': { required: heading, optional: post },
  ai: { optional: app },
  'ai/chat': { required: heading, optional: { ...common, ...date, persona: 'persona: Give short answers.', question: 'me: What now?', answer: 'ai: Go home.', continuation: '  It’s late.' } },
}

// 예제에 쓰인 장치 외에 글에서 쓸 수 있는 조건과 사건도 함께 보인다.
const mechanics = [
  'start', 'open', 'read', 'unlock', 'said', 'typed', 'answer', 'decline', 'and', 'or', 'not',
  'code', 'hint', 'clue', 'show', 'deleted', 'with', 'input', 'comments', 'history', 'voicemail',
  'choice', 'button', 'type', 'fallback', 'timeout', 'wait', 'typing', 'call', 'battery', 'time',
  'stats', 'if', 'else', 'in', 'caption', 'scene', 'stand', 'ending', 'trial',
]

export function catalog() {
  const recipes = fs.readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => JSON.parse(fs.readFileSync(path.join(root, name, 'recipe.json'), 'utf8')))
    .sort((a, b) => a.id.localeCompare(b.id))
  return { apps: APPS, mechanics, recipes, fields }
}

function folder(id) {
  const recipe = catalog().recipes.find((one) => one.id === id)
  if (!recipe) {
    const problem = { code: 'unknownRecipe', word: id }
    throw new WorkError(explain(problem, 'ko'), explain(problem, 'en'))
  }
  return path.join(root, recipe.id)
}

export function recipeText(id, lang) {
  return fs.readFileSync(path.join(folder(id), `story.${lang}.md`), 'utf8')
}

export function initRecipe(dir, id, lang) {
  const source = folder(id)
  const images = path.join(source, 'images')
  const files = [['story.md', `story.${lang}.md`]]
  if (fs.existsSync(images)) {
    for (const name of fs.readdirSync(images)) files.push([path.join('images', name), path.join('images', name)])
  }
  // 그림까지 모두 확인한 뒤에 복사를 시작한다.
  const existing = fs.existsSync(dir) && fs.readdirSync(dir).find((name) => /^story.*\.md$/i.test(name))
  const conflict = existing || files.find(([name]) => fs.existsSync(path.join(dir, name)))?.[0]
  if (conflict) {
    const problem = { code: 'recipeConflict', file: path.join(dir, conflict) }
    throw new WorkError(explain(problem, 'ko'), explain(problem, 'en'))
  }
  for (const [name, file] of files) {
    const target = path.join(dir, name)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.copyFileSync(path.join(source, file), target, fs.constants.COPYFILE_EXCL)
  }
}
