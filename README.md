# Phone-Anything

English · [한국어](README.ko.md)

**Turn one text file into a fictional phone where players can unlock clues and answer messages.**

<a href="https://taejs.github.io/Phone-Anything/?lang=en"><img src="docs/assets/hook.en.gif" width="330" alt="The phone in Cancel Anyway? Select the image to play."></a>

- **[Cancel Anyway?](https://taejs.github.io/Phone-Anything/?lang=en)** · Your four AI subscriptions are gossiping about you in a group chat. They’ve added you by mistake. Can you pass for an AI? 5 min · 5 endings
- **[Swapped](https://taejs.github.io/Phone-Anything/swapped/?lang=en)** · You have Sol’s phone. Sol has yours. 10 min · 5 endings
- **[Romeo’s Phone](https://taejs.github.io/Phone-Anything/romeo/?lang=en)** · You find Romeo’s phone on the road to Mantua. One message is still unread. 5 min · 3 endings
- **[The Folded Page](https://taejs.github.io/Phone-Anything/stage/?lang=en)** · A bookshop closes in three days. Two regulars keep finding reasons to come back. 5 min · 4 endings

**Paste into your agent**

```text
Read https://github.com/taejs/Phone-Anything/blob/main/AGENTS.md and make an English phone story where a confession lands in the wrong group chat.
```

**Is this an AI that controls my phone?** No. You play a story on a fictional phone in your browser.

We used AI tools to build Phone-Anything. No AI runs during play.

## Make your own

Copy the [starter template](https://github.com/taejs/Phone-Anything-starter) and edit it on GitHub, or start locally with Node.js 20 or later.

```sh
npx --allow-git=root github:taejs/Phone-Anything init my-story --recipe read-receipt --lang en
npx --allow-git=root github:taejs/Phone-Anything dev my-story
```

Save `my-story/story.md` to update the preview. See the [format guide](docs/FORMAT.en.md), [recipes](docs/RECIPES.en.md) and [15 prompts for agents](docs/IDEAS.en.md).

- Use the same `npx --allow-git=root github:taejs/Phone-Anything` prefix for these commands. Run `check my-story --routes` to find errors and see a route to each ending it reaches. The report tells you if exploration stopped early.
- Run `build my-story` to export `my-story/dist`. Open `index.html` without a server. The files include the script, so players can read ahead.

## Styling apps in your own story

Set colors, fonts, corners and spacing in `theme.json`. To style just the chat app, put `theme: themes/chat.json` under `## messages`. [Theme guide](docs/FORMAT.en.md#themejson) · [app-look skill](skills/app-look/SKILL.md)

<a id="rules-for-stories"></a>

Use fictional adults and invented accounts. Leave out real people, brands, logos, login screens and payment screens.

## Made with it

Explore the [gallery](GALLERY.md) or [share your phone](https://github.com/taejs/Phone-Anything/issues/new?template=share.yml).

[MIT license](LICENSE) · [Contributing](CONTRIBUTING.md) · [Architecture](docs/ARCHITECTURE.en.md)
