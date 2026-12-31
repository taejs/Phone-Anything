# Reuse the pieces

[한국어](REUSE.md)

Run `npm install /path/to/phone-anything` in your project with Node 20 or later. Import the subpath you need. Node can import the JavaScript modules directly. Load CSS in the browser.

## Engine alone

Save this as `walk.mjs` and run `node walk.mjs`. `load` indexes the story. `begin` creates the first state. `act` and `advance` return the next state. Time is in milliseconds.

```js
import { parse } from 'phone-anything/parse'
import { load, begin, act, advance } from 'phone-anything/engine'

const { story, problems } = parse('# Walk\nlang: en\nstart: 2026-04-10 20:05\n## notes\n### Park\nMeet at the gate.')
if (problems.some((p) => p.level === 'error')) throw Error('Invalid story')
const game = load(story)
const start = begin(game)
const opened = act(game, start, { do: 'open', id: 'notes/Park' })
const later = advance(game, opened, 1000)
console.log(later.facts['open:notes/Park'])
```

The open event appears in `facts`. Read the available choices with `choices(game, later)`. To replay saved actions, call `replay(game, log, time)`.

## Combine pieces in a browser

Save both files in the Phone-Anything repository root. Serve that directory over HTTP and open `demo.html`. In another project, replace `./src/` with the URL of the installed package's `src/` directory. The import map connects package names to files in the browser.

`demo.html`

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<link rel="stylesheet" href="./src/player/tokens.css">
<link rel="stylesheet" href="./src/player/ui.css">
<link rel="stylesheet" href="./src/player/look.css">
<style>
  #demo { position: relative; container-type: size; width: 320px; height: 540px;
    --page: var(--background); --tint: var(--accent-ink) }
  .preview { position: relative; padding-top: 80px }
</style>
<script type="importmap">
{
  "imports": {
    "phone-anything/dom": "./src/player/dom.js",
    "phone-anything/icons": "./src/player/icons.js",
    "phone-anything/ui": "./src/player/ui.js",
    "phone-anything/look": "./src/player/look.js",
    "phone-anything/motion": "./src/player/motion.js",
    "phone-anything/theme": "./src/theme.js"
  }
}
</script>
<div id="demo"></div>
<script type="module" src="./demo.js"></script>
</html>
```

`demo.js`

```js
import { h, render } from 'phone-anything/dom'
import { icon } from 'phone-anything/icons'
import { avatar, glassButton, nav, searchBar, tools } from 'phone-anything/ui'
import { PLAIN, wallpaper, lockTime } from 'phone-anything/look'
import { spring } from 'phone-anything/motion'
import { DEFAULT_THEME, variables } from 'phone-anything/theme'

const root = document.querySelector('#demo')
for (const [name, value] of Object.entries(variables(DEFAULT_THEME))) {
  document.documentElement.style.setProperty(name, value)
}

const clock = { look: { ...PLAIN, paper: '2' } }
render(root, [
  wallpaper(clock, 'lock'),
  h('div', { class: 'preview' },
    nav({ back: 'Back' }, 'Home', avatar('Lee'), glassButton('plus', 'Add')),
    lockTime(clock, '09:41'),
    tools(searchBar('Search'), icon('heart'))),
])

root.querySelector('.round-button').onclick = () => {
  const frames = Array.from({ length: 31 }, (_, i) => ({
    transform: `scale(${1 + 0.25 * spring(i / 60, 0.35, 0.8)})`,
  }))
  root.querySelector('.avatar').animate(frames, { duration: 500 })
}
```

Press the plus button to grow the avatar and let it settle. The arguments to `spring` are elapsed seconds, response time in seconds and damping. At damping 1 the spring does not overshoot. `move`, `lift` and `pull` use the phone's DOM structure. For an independent animation, use `spring`.

## Pick the pieces

- `h` in `phone-anything/dom` creates a node. Start with an empty root. Call `render(root, [node])` again to update it. Give siblings unique keys if they move. Text stays text.
- `icon('heart')` in `phone-anything/icons` returns a 24-unit SVG. It is decorative. Label its button. `appIcon` takes a 60-unit drawing and a line icon for custom themes.
- `phone-anything/ui` provides `glassButton`, `nav`, `tabBar`, `tools`, `searchBar` and `avatar`. The search bar is decorative. Back uses `data-do="back"`. Attach your own click handlers.
- `wallpaper` and `lockTime` in `phone-anything/look` take `{ look }`. Copy `PLAIN` and set `paper`, `font`, `color`, `solid` or `size`. The clock uses the container width.
- Load `phone-anything/tokens.css`, then `phone-anything/ui.css`, then `phone-anything/look.css` if needed. UI styles reset margins and buttons across the document. Set colors and fonts with `variables` from `phone-anything/theme`. Add `stock` to `html` for the default phone colors.
