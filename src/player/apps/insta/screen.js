import { isOpen } from '../../../engine.js'
import { h } from '../../dom.js'
import { icon } from '../../icons.js'
import { avatar, bare, img } from '../../ui.js'
import { locked, prose, visible, how } from '../../bits.js'
import { authorOf, faceOf, firstText, ownerOf } from '../../social.js'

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

export function screen(app, path, own) {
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
