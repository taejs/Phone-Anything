import assert from 'node:assert/strict'
import { test } from 'node:test'
import { act, begin, isOpen, moves } from '../src/engine.js'
import { APPS } from '../src/parse.js'
import { shape } from '../src/save.js'
import { game, read } from './helpers.js'

const END = '\n## ending 끝\nhint: 힌트\n끝.\n'
const appOf = (story, id) => story.apps.find((one) => one.id === id)
const codes = (problems) => problems.filter((p) => p.level === 'error').map((p) => p.code)

test('앱은 열 개이고 홈에 놓이는 차례가 정해져 있다', () => {
  assert.deepEqual(APPS, ['messages', 'phone', 'calendar', 'photos', 'notes', 'map', 'insta', 'tweets', 'ai', 'browser'])
})

test('피드 앱은 주인과 글을 읽는다', () => {
  const { story, problems } = read(`## insta
user: 솔
about: 야간에만 엽니다
picture: images/sol.svg
followers: 1.2만
following: 312

### 새벽 가게
date: 어제
place: 망원동
likes: 1,204
views: 3.8만
![불 켠 간판](images/sign.svg) 네 시까지 합니다
- 하린: 지금 가요
  택시 탔어요
- 솔: 천천히 오세요
오늘은 재료가 조금 남았습니다.

### 지난 비
by: 하린
story: yes
![우산](images/umbrella.svg)
${END}`)
  assert.deepEqual(codes(problems), [])
  const app = appOf(story, 'insta')
  assert.deepEqual([app.user, app.about, app.followers, app.following], ['솔', '야간에만 엽니다', '1.2만', '312'])
  assert.match(app.picture, /sol\.svg$/)
  const [post, story2] = app.items
  assert.deepEqual([post.by, post.date, post.place, post.likes, post.views], ['솔', '어제', '망원동', '1,204', '3.8만'])
  assert.equal(post.story, false)
  assert.equal(post.pictures.length, 1)
  assert.match(post.pictures[0].file, /sign\.svg$/)
  assert.equal(post.pictures[0].alt, '불 켠 간판')
  assert.deepEqual(post.comments, [{ from: '하린', text: '지금 가요\n택시 탔어요' }, { from: '솔', text: '천천히 오세요' }])
  assert.deepEqual(post.body.map((step) => step.text), ['오늘은 재료가 조금 남았습니다.'])
  assert.deepEqual([story2.by, story2.story], ['하린', true])
})

test('트윗은 이름과 아이디를 적은 그대로 들고 있다', () => {
  const { story, problems } = read(`## tweets
user: 솔 @sol_zzz

### 새벽
reposts: 12
likes: 340
- 하린 @harin_b: 저도요
자정 넘어 문 여는 가게만 모읍니다.
${END}`)
  assert.deepEqual(codes(problems), [])
  const app = appOf(story, 'tweets')
  assert.equal(app.user, '솔 @sol_zzz')
  assert.equal(app.items[0].by, '솔 @sol_zzz')
  assert.deepEqual([app.items[0].reposts, app.items[0].likes], ['12', '340'])
  assert.deepEqual(app.items[0].comments, [{ from: '하린 @harin_b', text: '저도요' }])
})

test('AI 앱은 주고받은 말을 차례대로 담고, 다른 줄은 알려 준다', () => {
  const { story, problems } = read(`## ai

### 밤에 쓰는 편지
date: 3월 2일
me: 이런 편지를 써도 될까
ai: 받는 사람이 정해져 있다면요.
  다만 오늘 보내지는 마세요.
${END}`)
  assert.deepEqual(codes(problems), [])
  assert.deepEqual(appOf(story, 'ai').items[0].turns, [
    { from: 'me', text: '이런 편지를 써도 될까' },
    { from: 'ai', text: '받는 사람이 정해져 있다면요.\n다만 오늘 보내지는 마세요.' },
  ])
  assert.equal(appOf(story, 'ai').items[0].date, '3월 2일')
  assert.deepEqual(codes(read(`## ai\n\n### 대화\n그냥 줄\n${END}`).problems), ['needTurn'])
})

test('브라우저는 날짜와 주소를 읽고, 주소가 없으면 검색이다', () => {
  const { story, problems } = read(`## browser
- 2026-03-02 21:40 접힌 페이지 @ foldedpage.example
  오늘로 문을 닫습니다.
- 3월 1일 야간 약국 여는 곳
${END}`)
  assert.deepEqual(codes(problems), [])
  const [page, search] = appOf(story, 'browser').items
  assert.equal(page.site, 'foldedpage.example')
  assert.equal(page.allDay, false)
  assert.deepEqual(page.body.map((step) => step.text), ['오늘로 문을 닫습니다.'])
  assert.equal(search.site, undefined)
  assert.equal(search.allDay, true)
  assert.equal(search.name, '야간 약국 여는 곳')
})

test('새 앱의 항목도 열리고 잠기고 조건을 본다', () => {
  const g = game(`## insta
user: 솔

### 새벽 가게
code: 1004
hint: 간판 번호
clue: 메모

### 숨은 글
show: open 새벽 가게

## notes
### 메모
1004.

## when open 새벽 가게
(봤다.)
${END}`)
  let s = begin(g)
  assert.equal(isOpen(g, s, 'insta/새벽 가게'), false)
  assert.ok(moves(g, s).some((m) => m.do === 'open' && m.id === 'insta'))
  assert.ok(!moves(g, s).some((m) => m.id === 'insta/숨은 글'))
  s = act(g, s, { do: 'unlock', id: 'insta/새벽 가게' })
  assert.equal(isOpen(g, s, 'insta/새벽 가게'), true)
  s = act(g, s, { do: 'open', id: 'insta/새벽 가게' })
  assert.ok('open:insta/새벽 가게' in s.facts)
  assert.ok(moves(g, s).some((m) => m.do === 'open' && m.id === 'insta/숨은 글'))
})

test('언어를 바꿔도 이어지려면 새 앱의 개수도 같아야 한다', () => {
  const body = (n) => `## tweets\nuser: 솔\n\n### 하나\n${'- 하린: 응\n'.repeat(n)}글.\n${END}`
  const a = read(body(1)).story
  const b = read(body(1)).story
  assert.deepEqual(shape(a), shape(b))
  assert.notDeepEqual(shape(a), shape(read(body(2)).story))
})
