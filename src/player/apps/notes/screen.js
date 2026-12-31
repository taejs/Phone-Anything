import { branchOf, isOpen } from '../../../engine.js'
import { h } from '../../dom.js'
import { icon } from '../../icons.js'
import { deco, nav, searchBar, title, tools } from '../../ui.js'
import { locked, prose, visible } from '../../bits.js'

export function screen(app, path, { items }) {
  return path === 'notes' ? noteList(app, items) : path === 'notes/~deleted' ? deletedNotes(app, items) : note(app, app.game.items.get(path))
}

/** 목록에 보일 첫 줄 */
const opening = (app, item) => {
  const flat = (body) => body.flatMap((step) => (step.k === 'if' ? flat(branchOf(app.s, step)) : step.k === 'button' || step.k === 'image' || !step.text ? [] : [step.text]))
  return flat(item.body ?? [])[0] ?? ''
}

function noteList(app, items) {
  const { words } = app
  const notes = visible(app, items)
  const kept = notes.filter((n) => n.deleted === undefined)
  const deleted = notes.length - kept.length
  const pinned = kept.filter((n) => n.pinned), rest = kept.filter((n) => !n.pinned)
  return h('div', { class: 'note-list' }, h('div', { class: 'top-tools' }, h('span', { class: 'grow' }), deco(['more'])), title(words.apps.notes), h('p', { class: 'under' }, words.notesTotal(kept.length)),
    pinned.length > 0 && [h('h2', { class: 'group-name' }, words.pinned), h('ul', { class: 'papers' }, pinned.map((one) => paper(app, one)))],
    rest.length > 0 && [pinned.length > 0 && h('h2', { class: 'group-name' }, words.apps.notes), h('ul', { class: 'papers' }, rest.map((one) => paper(app, one)))],
    deleted > 0 && h('div', { class: 'papers' }, h('button', { class: 'trash-row', 'data-do': 'go', 'data-id': 'notes/~deleted' }, icon('trash'), words.deleted, h('span', { class: 'dim' }, deleted), icon('next'))),
    tools(searchBar(app.words.search), deco(['compose'], 'big')))
}

function paper(app, one) {
  const open = isOpen(app.game, app.s, one.id)
  const day = one.deleted !== undefined ? app.words.deletedOn(one.deleted) : one.date
  return h('li', { key: one.id }, h('button', { class: 'paper', 'data-do': open ? 'open' : 'pad', 'data-id': one.id },
    h('b', null, one.name),
    h('span', { class: 'paper-line' }, !open && icon('lock'), day && h('span', { class: 'paper-date' }, day), h('span', { class: 'dim' }, open ? opening(app, one) : app.words.locked))))
}

function deletedNotes(app, items) {
  return h('div', { class: 'note-list deleted' }, nav(app.words, app.words.apps.notes), title(app.words.deleted),
    h('ul', { class: 'papers' }, visible(app, items).filter((n) => n.deleted !== undefined).map((one) => paper(app, one))))
}

function note(app, one) {
  if (!isOpen(app.game, app.s, one.id)) return locked(app, one.id, one.name)
  return h('article', { class: `note ${one.deleted !== undefined ? 'torn' : ''}` },
    nav(app.words, one.deleted !== undefined ? app.words.deleted : app.words.apps.notes, null, deco(['share', 'more'])),
    h('p', { class: 'note-date' }, one.deleted !== undefined ? app.words.deletedOn(one.deleted) : one.date),
    h('h1', null, one.name),
    prose(app, one),
    tools(deco(['list', 'clip', 'pen'], 'big'), h('span', { class: 'grow' }), deco(['compose'], 'big')))
}
