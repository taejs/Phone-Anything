// 이름과 로고를 조금씩 바꾼 네 앱: 사진 피드, 짧은 글, 챗봇, 브라우저.

import { clock, isOpen, isShown } from '../engine.js'
import { h } from './dom.js'
import { icon } from './icons.js'
import { bare, glassBack, img, lines, locked, prose, tools, visible } from './bits.js'
import { shortDay, time } from './words.js'

const HUES = ['#f2a65a', '#7fb7be', '#d3727a', '#8e9aaf', '#9bc53d', '#b388eb', '#5fa8d3', '#e07a5f']
/** 프로필 사진. 없으면 첫 글자에 이름마다 정해진 색을 칠한다. */
export function avatar(name, picture, props = {}) {
  const hue = HUES[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % HUES.length]
  return h('span', { ...props, class: `avatar ${props.class ?? ''}`, 'aria-hidden': 'true', style: picture ? undefined : `background:${hue}` }, picture ? img(picture, '') : [...name.replace(/^@/, '')][0])
}
const ownerOf = (own) => own.user ?? 'me'
const authorOf = (own, item) => item.by ?? ownerOf(own)
/** 이 사람이 쓴 다른 글에 적힌 프로필 사진도 빌려 쓴다 */
const faceOf = (own, name) => (name === ownerOf(own) ? own.picture : own.items.find((item) => item.by === name && item.picture)?.picture)
const how = (app, item) => ({ 'data-do': isOpen(app.game, app.s, item.id) ? 'open' : 'pad', 'data-id': item.id })
const firstText = (item) => (item.body ?? []).filter((step) => step.k === 'text' && step.text).map((step) => step.text)

// ── 사진 피드 ──

const instaTabs = (app, own, on) => h('nav', { class: 'flat-tabs', 'aria-label': app.words.apps.insta },
  h('button', { 'data-do': 'open', 'data-id': 'insta', 'aria-label': app.words.home, 'aria-current': on === 'home' ? 'page' : undefined }, icon('house', { class: on === 'home' ? 'full' : '' })),
  ['play', 'plane', 'search'].map((name) => h('span', { 'aria-hidden': 'true' }, icon(name))),
  h('button', { 'data-do': 'go', 'data-id': 'insta/~me', 'aria-label': app.words.profile, 'aria-current': on === 'me' ? 'page' : undefined }, avatar(ownerOf(own), own.picture)))

const pictures = (item) => h('div', { class: 'slides', tabindex: item.pictures.length > 1 ? '0' : undefined }, item.pictures.map((one, i) => h('figure', { key: String(i) }, img(one.file, one.alt), item.pictures.length > 1 && h('i', { class: 'slide-count' }, `${i + 1}/${item.pictures.length}`))))

function instaPost(app, own, item, whole) {
  const { words } = app
  const by = authorOf(own, item)
  if (!isOpen(app.game, app.s, item.id)) {
    return h('article', { key: item.id, class: 'ig-post' }, h('button', { class: 'ig-locked', 'data-do': 'pad', 'data-id': item.id }, icon('lock'), h('b', null, by), words.locked))
  }
  const said = firstText(item)
  const long = !whole && (said.length > 1 || (said[0] ?? '').length > 46 || (item.body ?? []).some((step) => step.k !== 'text'))
  const open = (props, ...kids) => (whole ? h('div', props, kids) : h('button', { ...props, ...how(app, item) }, kids))
  return h('article', { key: item.id, class: 'ig-post' },
    h('header', null, avatar(by, item.picture ?? faceOf(own, by), { class: 'ringed' }), h('span', { class: 'grow' }, h('b', null, by), item.place && h('small', null, item.place)), icon('more')),
    open({ class: 'ig-shot', 'aria-label': whole ? undefined : `${by}. ${item.pictures[0]?.alt ?? item.name}` }, pictures(item)),
    h('div', { class: 'ig-acts', 'aria-hidden': 'true' }, icon('heart'), item.likes && h('b', null, item.likes), icon('reply'), item.comments.length > 0 && h('b', null, item.comments.length), icon('plane'), h('span', { class: 'grow' }), icon('save')),
    h('div', { class: 'ig-words' },
      whole
        ? [h('p', null, h('b', null, by), ' ', said[0] ?? ''), prose(app, { ...item, body: (item.body ?? []).slice((item.body ?? []).findIndex((step) => step.k === 'text' && step.text) + 1) })]
        : said[0] && h('p', { class: 'ig-short' }, h('b', null, by), ' ', long ? [`${said[0].slice(0, 46)}… `, h('button', { class: 'soft', ...how(app, item) }, words.moreText)] : said[0]),
      whole
        ? h('ul', { class: 'ig-comments' }, item.comments.map((one, i) => h('li', { key: String(i) }, avatar(one.from, faceOf(own, one.from)), h('p', null, h('b', null, one.from), h('br'), one.text), icon('heart'))))
        : item.comments.length > 0 && h('button', { class: 'soft', ...how(app, item) }, words.allComments(item.comments.length)),
      item.date && h('p', { class: 'ig-date' }, item.date)))
}

export function insta(app, path, own) {
  const { words } = app
  const all = visible(app, own.items)
  const item = app.game.items.get(path)
  const posts = all.filter((one) => !one.story)
  if (path === 'insta/~me') {
    const mine = posts.filter((one) => authorOf(own, one) === ownerOf(own))
    return h('div', { class: 'ig bottomed' },
      h('header', { class: 'ig-top' }, icon('plus'), h('h1', null, ownerOf(own)), icon('menu')),
      h('div', { class: 'ig-me' }, avatar(ownerOf(own), own.picture),
        h('dl', null, [[mine.length, words.posts], [own.followers ?? '0', words.followers], [own.following ?? '0', words.followingN]].map(([n, name]) => h('div', { key: name }, h('dd', null, String(n)), h('dt', null, name))))),
      own.about && h('p', { class: 'ig-about' }, own.about),
      h('div', { class: 'ig-tab', 'aria-hidden': 'true' }, icon('keypad'), icon('play'), icon('person')),
      h('ul', { class: 'tiles tall' }, mine.map((one) => h('li', { key: one.id }, h('button', how(app, one), isOpen(app.game, app.s, one.id) && one.pictures[0] ? img(one.pictures[0].file, one.pictures[0].alt) : h('span', { class: 'tile-lock' }, icon('lock')))))),
      instaTabs(app, own, 'me'))
  }
  if (path !== 'insta' && item) {
    if (!isOpen(app.game, app.s, item.id)) return locked(app, item.id, item.name)
    const by = authorOf(own, item)
    if (item.story) {
      return h('div', { class: 'ig-story', key: item.id },
        item.pictures[0] && img(item.pictures[0].file, item.pictures[0].alt),
        h('i', { class: 'story-bar' }),
        h('header', null, avatar(by, item.picture ?? faceOf(own, by)), h('b', null, by), item.date && h('span', null, item.date), h('span', { class: 'grow' }), bare('close', words.close, { 'data-do': 'back' })),
        h('div', { class: 'story-words' }, prose(app, item)))
    }
    return h('div', { class: 'ig bottomed' }, h('header', { class: 'ig-top' }, bare('back', words.back, { 'data-do': 'back' }), h('h1', null, words.postTitle), h('span')), instaPost(app, own, item, true), instaTabs(app, own, ''))
  }
  const stories = all.filter((one) => one.story)
  return h('div', { class: 'ig bottomed' },
    h('header', { class: 'ig-top' }, icon('plus'), h('h1', { class: 'script' }, words.apps.insta), icon('heart')),
    h('ul', { class: 'ig-stories' },
      h('li', { key: 'me' }, avatar(ownerOf(own), own.picture), h('span', null, words.myStory)),
      stories.map((one) => h('li', { key: one.id }, h('button', how(app, one), avatar(authorOf(own, one), one.picture ?? faceOf(own, authorOf(own, one)), { class: `ringed ${`open:${one.id}` in app.s.facts ? 'seen' : ''}` }), h('span', null, authorOf(own, one)))))),
    posts.map((one) => instaPost(app, own, one, false)),
    instaTabs(app, own, 'home'))
}

// ── 짧은 글 ──

const names = (raw) => { const [, name, handle] = /^(.*?)\s*(@\S+)?$/.exec(raw) ?? []; return { name: name || (handle ?? '').slice(1), handle: handle ?? '' } }

function tweet(app, own, item) {
  const by = authorOf(own, item)
  const { name, handle } = names(by)
  const open = isOpen(app.game, app.s, item.id)
  const [first, ...more] = firstText(item)
  return h('li', { key: item.id, class: 'tw' }, h('button', how(app, item),
    avatar(name, item.picture ?? faceOf(own, by)),
    h('span', { class: 'tw-main' },
      h('span', { class: 'tw-name' }, h('b', null, name), h('span', { class: 'soft' }, [handle, item.date].filter(Boolean).join(' · ')), icon('more')),
      open ? [first && h('span', { class: 'tw-text' }, first, more.map((line) => [h('br'), line])), item.pictures[0] && h('span', { class: 'tw-shot' }, img(item.pictures[0].file, item.pictures[0].alt))] : h('span', { class: 'tw-text soft' }, icon('lock'), app.words.locked),
      h('span', { class: 'tw-acts', 'aria-hidden': 'true' }, [['reply', item.comments.length || ''], ['repost', item.reposts], ['heart', item.likes], ['bars', item.views]].map(([what, n]) => h('span', { key: what }, icon(what), n)), icon('share')))))
}

export function tweets(app, path, own) {
  const { words } = app
  const item = app.game.items.get(path)
  const all = visible(app, own.items)
  const tabs = h('nav', { class: 'flat-tabs', 'aria-hidden': 'true' }, ['house', 'search', 'ai', 'bell', 'plane'].map((name) => h('span', { key: name }, icon(name, { class: name === 'house' ? 'full' : '' }))))
  if (path === 'tweets/~me') {
    const { name, handle } = names(ownerOf(own))
    return h('div', { class: 'twitter bottomed' }, h('div', { class: 'tw-cover' }, bare('back', words.back, { 'data-do': 'back' })),
      h('div', { class: 'tw-me' }, avatar(name, own.picture), h('h1', null, name), h('p', { class: 'soft' }, handle), own.about && h('p', null, own.about),
        h('p', { class: 'soft' }, h('b', null, own.following ?? '0'), ` ${words.following}  `, h('b', null, own.followers ?? '0'), ` ${words.followers}`)),
      h('div', { class: 'tw-tabs' }, h('b', null, words.posts)),
      h('ul', null, all.filter((one) => authorOf(own, one) === ownerOf(own)).map((one) => tweet(app, own, one))), tabs)
  }
  if (path !== 'tweets' && item) {
    if (!isOpen(app.game, app.s, item.id)) return locked(app, item.id, item.name)
    const by = authorOf(own, item)
    const { name, handle } = names(by)
    return h('div', { class: 'twitter bottomed' },
      h('header', { class: 'tw-top' }, bare('back', words.back, { 'data-do': 'back' }), h('h1', null, words.postTitle), h('span')),
      h('article', { class: 'tw-whole' },
        h('header', null, avatar(name, item.picture ?? faceOf(own, by)), h('span', { class: 'grow' }, h('b', null, name), h('span', { class: 'soft' }, handle)), icon('more')),
        h('div', { class: 'tw-body' }, prose(app, item)),
        item.pictures.map((one, i) => h('span', { key: String(i), class: 'tw-shot' }, img(one.file, one.alt))),
        h('p', { class: 'soft tw-when' }, item.date, item.views && [item.date ? ' · ' : '', words.views, ' ', h('b', null, item.views)]),
        (item.reposts || item.likes) && h('p', { class: 'soft tw-count' }, item.reposts && [h('b', null, item.reposts), ` ${words.reposts}  `], item.likes && [h('b', null, item.likes), ` ${words.likesWord}`]),
        h('div', { class: 'tw-acts wide', 'aria-hidden': 'true' }, ['reply', 'repost', 'heart', 'save', 'share'].map((one) => icon(one)))),
      h('ul', null, item.comments.map((one, i) => { const who = names(one.from); return h('li', { key: String(i), class: 'tw' }, h('div', null, avatar(who.name, faceOf(own, one.from)), h('span', { class: 'tw-main' }, h('span', { class: 'tw-name' }, h('b', null, who.name), h('span', { class: 'soft' }, who.handle)), h('span', { class: 'tw-text' }, one.text)))) })), tabs)
  }
  return h('div', { class: 'twitter bottomed' },
    h('header', { class: 'tw-top' }, h('button', { 'data-do': 'go', 'data-id': 'tweets/~me', 'aria-label': words.profile }, avatar(names(ownerOf(own)).name, own.picture)), h('h1', { class: 'tw-logo' }, 'Y'), h('span')),
    h('div', { class: 'tw-tabs', 'aria-hidden': 'true' }, h('b', null, words.forYou), h('span', null, words.following)),
    h('ul', null, all.map((one) => tweet(app, own, one))),
    h('span', { class: 'tw-new', 'aria-hidden': 'true' }, icon('plus')), tabs)
}

// ── 챗봇 ──

const askBar = (app) => h('div', { class: 'ask', 'aria-hidden': 'true' }, icon('plus'), h('span', { class: 'grow' }, app.words.askAi), icon('mic'), h('i', null, icon('wave')))

export function ai(app, path, own) {
  const { words } = app
  const item = app.game.items.get(path)
  if (path !== 'ai' && item) {
    if (!isOpen(app.game, app.s, item.id)) return locked(app, item.id, item.name)
    return h('div', { class: 'gpt', key: item.id },
      h('header', { class: 'nav' }, glassBack(app, words.apps.ai), h('h1', { class: 'glass gpt-name' }, item.name), h('span', { class: 'glass round-button', 'aria-hidden': 'true' }, icon('compose'))),
      h('div', { class: 'turns' }, item.turns.map((turn, i) => h('div', { key: String(i), class: `turn ${turn.from}` }, h('p', null, lines(turn.text)), turn.from === 'ai' && h('span', { class: 'turn-acts', 'aria-hidden': 'true' }, ['copy', 'heart', 'wave', 'share'].map((name) => icon(name)))))),
      askBar(app), h('p', { class: 'gpt-note' }, words.aiNote))
  }
  return h('div', { class: 'gpt' },
    h('header', { class: 'app-head' }, h('h1', null, words.apps.ai), h('span', { class: 'glass round-button', 'aria-hidden': 'true' }, icon('compose'))),
    h('ul', { class: 'gpt-list' }, visible(app, own.items).map((one) => h('li', { key: one.id }, h('button', how(app, one), !isOpen(app.game, app.s, one.id) && icon('lock'), h('span', { class: 'grow' }, one.name), one.date && h('small', null, one.date))))),
    askBar(app), h('p', { class: 'gpt-note' }, words.aiNote))
}

// ── 브라우저 ──

const siteBar = (app, text, back) => tools(h('button', { class: 'glass round-button big', 'data-do': 'back', 'aria-label': app.words.back, disabled: !back }, icon('back')), h('span', { class: 'glass site' }, icon(text ? 'lock' : 'search'), h('span', { class: 'grow' }, text ?? app.words.searchOrType), icon(text ? 'repost' : 'mic')), h('span', { class: 'glass round-button big', 'aria-hidden': 'true' }, icon('more')))

export function browser(app, path, own) {
  const { words, story, s } = app
  const item = app.game.items.get(path)
  if (path !== 'browser' && item && isShown(app.game, s, item.id)) {
    if (!isOpen(app.game, s, item.id)) return locked(app, item.id, item.name)
    return h('div', { class: 'web page', key: item.id },
      !item.site && h('div', { class: 'query' }, icon('search'), h('span', { class: 'grow' }, item.name), icon('close')),
      h('article', { class: item.site ? '' : 'results' }, item.site && h('h1', null, item.name), item.body?.length ? prose(app, item) : h('p', { class: 'soft' }, words.noPage)),
      siteBar(app, item.site ?? item.name, true))
  }
  const rows = visible(app, own.items).sort((a, b) => b.at - a.at)
  const days = [...new Set(rows.map((one) => shortDay(story.lang, one.at)))]
  const today = shortDay(story.lang, clock(s))
  const sites = [...new Map(rows.filter((one) => one.site).map((one) => [one.site, one])).values()].slice(0, 4)
  return h('div', { class: 'web' },
    sites.length > 0 && [h('h1', { class: 'web-title' }, words.favorites), h('ul', { class: 'favs' }, sites.map((one) => h('li', { key: one.id }, h('button', how(app, one), avatar(one.site.replace(/^www\./, '')), h('span', null, one.site.replace(/^www\.|\.[a-z.]+(\/.*)?$/g, ''))))))],
    h('h2', { class: 'web-title' }, words.history),
    days.map((day) => h('section', { key: day }, h('h3', null, day === today ? words.today : day), h('ul', { class: 'papers' }, rows.filter((one) => shortDay(story.lang, one.at) === day).map((one) => h('li', { key: one.id }, h('button', { class: 'visit', ...how(app, one) }, icon(isOpen(app.game, s, one.id) ? (one.site ? 'browser' : 'search') : 'lock'), h('span', { class: 'grow' }, h('b', null, one.name), h('small', null, one.site ?? words.searched)), !one.allDay && h('small', null, time(one.at)))))))),
    siteBar(app, null, false))
}
