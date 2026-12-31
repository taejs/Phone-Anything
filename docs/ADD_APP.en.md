# Add an app

[한국어](ADD_APP.md)

Build a list of walks. Tap a place to see where to meet. The tests run the code in both versions of this guide.

## 1. Screen and icon

Create `src/player/apps/steps/index.js`. Use the same ID for the folder, the registry key and the story app. For a larger app, split the screen and icon into `screen.js` and `icon.js` in this folder.

```js
import { h } from '../../dom.js'
import { appIcon, ground } from '../../icons.js'
import { nav, title } from '../../ui.js'
import { how, locked, prose, visible } from '../../bits.js'
import { isOpen } from '../../../engine.js'

export const steps = {
  name: { ko: '산책', en: 'Walks' },
  icon: () => appIcon(ground('#a2e6c2', '#318d65'), 'place'),
  screen(app, path, own) {
    const name = app.words.apps.steps
    if (path === own.id) {
      return h('div', { class: 'walks' }, title(name),
        visible(app, own.items).map((item) =>
          h('button', { key: item.id, ...how(app, item) }, item.name)))
    }
    const item = app.game.items.get(path)
    if (!isOpen(app.game, app.s, path)) return locked(app, path, item.name)
    return h('article', { class: 'walks' },
      nav(app.words, name), title(item.name), prose(app, item))
  },
}
```

On the first tap, `path` is `steps`. The argument `own` holds this app's story data. `visible` checks the reveal conditions. `how` sets `data-do` to `open` or `pad` for a locked item. On the detail screen, `prose` draws text, images, conditions and buttons. Leave state changes to the controller.

The icon has a 60-unit drawing and a 24-unit line icon. The stock theme shows the drawing. A custom color theme shows `place`.

## 2. Style

Create `style.css` in the same folder. Scope each rule to `.walks` so it stays inside this app.

```css
.walks > button, .walks > p { padding: 16px }
.walks > button { border-bottom: 1px solid var(--line) }
```

## 3. Register

Add this import to `src/player/registry.js`.

```js
import { steps } from './apps/steps/index.js'
```

Replace the existing `apps` declaration with this line.

```js
export const apps = ordered({ messages, phone, calendar, photos, notes, map, insta, tweets, ai, browser, steps })
```

The order on the home screen follows the list in `src/apps.js`, and an app that is not on it goes last. The build now reads `apps/steps/style.css` automatically. Within a story, home follows the order of `story.apps`. To use the dock, give the app a numeric `dock` rank. The lowest four ranks win.

## 4. Run with story data

The parser reads the ten apps listed in `src/apps.js`. A new `## steps` section needs a change to that list and to the story format. For this example, add the data to the `story` returned by `parse`. Run this before calling `load(story)` or `storyScript`.

```js
story.apps.push({
  id: 'steps',
  items: [{ id: 'steps/park', name: 'Park', body: [{ k: 'text', text: 'Meet at the gate.' }] }],
})
```

For saves and continue codes, keep the same item order in each language. Run `npm test` to try the example. `test/modules.test.js` registers it in a temporary copy and checks the home screen, list, detail and build in both languages.

## Restyle an existing app

For the note font, find `.note` in `apps/notes/style.css`. Several apps share `prose` in `bits.js`. For a color change in one story, use the per-app theme in the [format guide](FORMAT.en.md).
