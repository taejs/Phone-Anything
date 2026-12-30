# Contributing

한국어로 써도 됩니다.

## Report a problem

Open [an issue](https://github.com/taejs/lorephone/issues). If a story breaks while you play it, include these three things:

- The device, and the browser or the app that opened the link.
- The continue code. Open the story menu at the top right of the phone, then copy the code under **Continue code**.
- What you saw, and what you expected.

If `check` or `build` breaks, include the smallest `story.md` that shows the problem.

## Change the code

You need Node.js 20 or later. lorephone has no dependencies, so there is nothing to install.

```
npm test
npm run dev
```

`npm test` runs every test. `npm run dev` opens the example in `examples/hello`.

- If you change the story format, change `docs/FORMAT.md` and `docs/FORMAT.en.md` in the same pull request. A test reads the examples in both files.
- If you change what players see, attach a screenshot at 360 px wide.
- Do not add real brands, real people, or login and payment screens to the examples.

These parts are fixed for version 1: six apps, no dependencies, no server, and no language model running in the player. Open an issue before you write a pull request that changes one of them.

The film and the pictures in the README come from scripts. See [promo/README.md](promo/README.md).
