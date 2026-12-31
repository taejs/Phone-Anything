import { isOpen } from '../../../engine.js'
import { h } from '../../dom.js'
import { icon } from '../../icons.js'
import { deco, img, nav, tabBar, title, tools } from '../../ui.js'
import { locked, prose, visible } from '../../bits.js'

export function screen(app, path, { items }) {
  const item = app.game.items.get(path)
  return path === 'photos' ? albums(app, items) : path === 'photos/~all' ? library(app, items) : item.album ? photo(app, item) : album(app, item)
}

const photoTabs = (app, on) => tabBar([['photos', app.words.library, { 'data-do': 'go', 'data-id': 'photos/~all' }, on === 'all'], ['stack', app.words.collections, { 'data-do': 'open', 'data-id': 'photos' }, on === 'albums']], 'search')

function albums(app, items) {
  const { words, game, s } = app
  return h('div', { class: 'albums' }, title(words.collections, deco(['more'])),
    h('h2', { class: 'shelf' }, words.albums, icon('next')),
    h('ul', null, visible(app, items).map((one) => {
      const open = isOpen(game, s, one.id)
      const cover = open && visible(app, one.photos)[0]
      return h('li', { key: one.id }, h('button', { class: `cover ${open ? '' : 'locked'}`, 'data-do': open ? 'open' : 'pad', 'data-id': one.id },
        cover ? img(cover.file, '') : icon(open ? 'photos' : 'lock'),
        h('span', { class: 'cover-name' }, h('b', null, one.name), h('small', null, open ? words.photoCount(visible(app, one.photos).length) : words.locked))))
    })),
    photoTabs(app, 'albums'))
}

const grid = (app, photos) => h('ul', { class: 'tiles' }, photos.map((p) => h('li', { key: p.id }, h('button', { 'data-do': 'open', 'data-id': p.id }, img(p.file, p.name, { loading: 'lazy' })))))

/** 열린 앨범의 사진을 모두 모아 보여 준다. */
function library(app, items) {
  const all = visible(app, items).filter((one) => isOpen(app.game, app.s, one.id)).flatMap((one) => visible(app, one.photos))
  return h('div', { class: 'album' }, h('header', { class: 'app-head' }, h('div', null, h('h1', null, app.words.library), h('p', { class: 'under' }, app.words.photoCount(all.length))), deco(['filter'])), grid(app, all), photoTabs(app, 'all'))
}

function album(app, one) {
  if (!isOpen(app.game, app.s, one.id)) return locked(app, one.id, one.name)
  const photos = visible(app, one.photos)
  return h('div', { class: 'album' }, nav(app.words, app.words.collections, null, deco(['more'])),
    h('header', { class: 'app-head' }, h('div', null, h('h1', null, one.name), h('p', { class: 'under' }, one.date ?? app.words.photoCount(photos.length)))),
    grid(app, photos))
}

function photo(app, one) {
  const { name, photos, date } = app.game.items.get(one.album)
  const list = visible(app, photos)
  return h('div', { class: 'viewer' },
    nav(app.words, name, h('div', { class: 'glass photo-name' }, h('h1', null, one.name), h('small', null, date ?? name)), deco(['more'])),
    h('div', { class: 'frame', key: one.id }, img(one.file, one.name)),
    h('div', { class: 'viewer-text' }, one.text && h('p', null, one.text), prose(app, one)),
    h('ul', { class: 'strip' }, list.map((p) => h('li', { key: p.id }, h('button', { 'data-do': 'open', 'data-id': p.id, 'aria-label': p.name, 'aria-current': p === one ? 'true' : undefined }, img(p.file, ''))))),
    tools(deco(['share'], 'big'), h('span', { class: 'grow' }), deco(['heart', 'info', 'sliders'], 'big'), h('span', { class: 'grow' }), deco(['trash'], 'big')))
}
