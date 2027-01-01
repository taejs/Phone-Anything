# Contributing

한국어로 써도 됩니다.

## Report a problem

Open [an issue](https://github.com/taejs/Phone-Anything/issues). If a story breaks while you play it, include these three things:

- The device, and the browser or the app that opened the link.
- The continue code. Open the story menu at the top right of the phone, then copy the code under **Continue code**.
- What you saw, and what you expected.

If `check` or `build` breaks, include the smallest `story.md` that shows the problem.

## Change the code

You need Node.js 20 or later. Phone-Anything has no dependencies, so there is nothing to install.

```
npm test
npm run dev
```

`npm test` runs every test. `npm run dev` opens the example in `examples/hello`.

With Playwright installed outside the repo, run `PLAYWRIGHT_DIR=/path/to/playwright-project node tools/steady.mjs` to check the demo and a short dialogue story in Chromium. The script builds both in a temporary folder, serves them on loopback, and samples each frame through ten seconds on the lock screen, unlocking, app transitions, chat, and dialogue. It reports movement in CSS pixels and exits with an error for unexpected movement, distorted frames, overflowing layouts, or clipped controls across desktop, mobile, landscape, and iframe sizes.

- If you change the story format, change `docs/FORMAT.md` and `docs/FORMAT.en.md` in the same pull request. A test reads the examples in both files.
- If you change what players see, attach a screenshot at 360 px wide.
- Do not add real brands, real people, or login and payment screens to the examples.

There are ten apps, and [ADD_APP](docs/ADD_APP.en.md) shows how to add one. Open an issue before changing the story format or adding dependencies, a server, or a language model to the player.

## Player guides

- [Architecture](docs/ARCHITECTURE.en.md) · [구조](docs/ARCHITECTURE.md)
- [Add an app](docs/ADD_APP.en.md) · [앱 추가하기](docs/ADD_APP.md)
- [Reuse the pieces](docs/REUSE.en.md) · [다른 프로젝트에서 쓰기](docs/REUSE.md)

The film and the pictures in the README come from scripts. See [promo/README.md](promo/README.md).
