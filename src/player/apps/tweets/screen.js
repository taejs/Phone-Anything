import { isOpen } from '../../../engine.js'
import { h } from '../../dom.js'
import { icon } from '../../icons.js'
import { avatar, bare, img } from '../../ui.js'
import { locked, prose, visible, how } from '../../bits.js'
import { authorOf, faceOf, firstText, ownerOf } from '../../social.js'

const names = (raw) => {
  const [, name, handle] = /^(.*?)\s*(@\S+)?$/.exec(raw) ?? []
  return { name: name || (handle ?? '').slice(1), handle: handle ?? '' }
}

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

export function screen(app, path, own) {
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
      h('ul', null, item.comments.map((one, i) => {
        const who = names(one.from)
        return h('li', { key: String(i), class: 'tw' }, h('div', null, avatar(who.name, faceOf(own, one.from)), h('span', { class: 'tw-main' }, h('span', { class: 'tw-name' }, h('b', null, who.name), h('span', { class: 'soft' }, who.handle)), h('span', { class: 'tw-text' }, one.text))))
      })), tabs)
  }
  return h('div', { class: 'twitter bottomed' },
    h('header', { class: 'tw-top' }, h('button', { 'data-do': 'go', 'data-id': 'tweets/~me', 'aria-label': words.profile }, avatar(names(ownerOf(own)).name, own.picture)), h('h1', { class: 'tw-logo' }, 'Xy'), h('span')),
    h('div', { class: 'tw-tabs', 'aria-hidden': 'true' }, h('b', null, words.forYou), h('span', null, words.following)),
    h('ul', null, all.map((one) => tweet(app, own, one))),
    h('span', { class: 'tw-new', 'aria-hidden': 'true' }, icon('plus')), tabs)
}
