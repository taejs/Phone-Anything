# Architecture

[한국어](ARCHITECTURE.md)

## From text to a phone

`bin/phone-anything.js` calls `src/cli.js`. The CLI reads the story folder through `work.js`. The parser in `parse.js` returns a story and a list of problems. `explore.js` uses the engine to look for paths to the endings.

`build.js` writes four main files. `index.html` sets the theme and loads two classic scripts. `story.js` sets `window.PHONE_ANYTHING`. `player.js` runs the player. `player.css` contains the styles. Images and fonts stay local. `dev.js` uses the same functions for preview.

## Code map

An arrow means “imports”. All player paths below are relative to `src/player`.

```
main.js → controller/gestures.js → controller/actions.js
actions.js → navigation.js → flow.js → display.js
display.js → views.js → home.js → registry.js
registry.js → apps/<id>/index.js → screen.js, icon.js
screens → bits.js → ui.js → icons.js → dom.js
bits.js → ../engine.js → ../text.js
```

The controller also uses `storage.js` for saves and `motion.js` for transitions. `look.js` draws the wallpaper, clock and editor. `words.js` holds shared copy and date formatting. `skin.js` selects a theme. `social.js` shares author and profile helpers.

The engine can run in Node. The renderer needs a document only when you call `render`. Screens return trees built with `h`. They never import the controller or registry. `test/modules.test.js` checks for import cycles.

## One tap

1. A note button carries `data-do="open"` and `data-id="notes/…"`. The root listener in `actions.js` finds the nearest action. Forms use the same path on submit.
2. `navigation.js` checks visibility and locks. A locked item opens the keypad. Otherwise it calls `perform`.
3. `flow.js` rounds the time up to a 50 ms tick and advances the engine. `act` returns the next state. A change goes into the log and triggers a save.
4. `go` sets the screen path. `display.js` calls `view` and `render`. The renderer matches siblings by tag and key. It updates text as text nodes. `land` puts focus on the new screen.

The controller shares one object, `p`. `p.game` and `p.story` follow the language. `p.s` holds story state. `p.ui` holds the path, keypad, sheet and other controls. `p.now` can run ahead of `p.s.t` between engine updates. `p.log` records actions. `storage.js` replays the log to restore the game. The lock screen look has its own storage key.

## Apps and layers

`registry.js` links each ID to a screen, icon and two names. Home uses the story order and the registry's dock ranks and badges. `bits.js` provides story helpers such as `visible` and `prose`. See [Add an app](ADD_APP.en.md).

In `views.js`, `phone()` returns the body, call and time passage as siblings. A full-screen stage belongs here. Put its view in `stage.js` beside `views.js` and its styles in `stage.css`. Include the stage in the `covered` check so the body becomes inert. Add its CSS after the app files in `playerCss()`.

The CSS order is tokens, UI, shell, lock screen look, home and app styles in registry order. Keep app selectors local. Check the stock theme and a custom theme when changing a shared rule.

The bundler accepts named imports, including aliases, and named declarations such as `export const` and `export function`. Keep imports on one line with single quotes. Each file has its own scope and a unique module number. The output works from `file://`.
