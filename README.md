# Phone-Anything

English · [한국어](README.ko.md)

**Turn one text file into a fictional phone where players can unlock clues and answer messages.**

<a href="https://taejs.github.io/Phone-Anything/?lang=en"><img src="docs/assets/hook.en.gif" width="330" alt="Two alerts on a cat wallpaper. In No Humans (4), you reply “Great question!” and give yourself away by saying where you ate lunch. Select to play Cancel Anyway?"></a>

- **[Cancel Anyway?](https://taejs.github.io/Phone-Anything/?lang=en)** · Your four AI subscriptions are gossiping about you in a group chat. They’ve added you by mistake. Can you pass for an AI? 5 min · 5 endings
- **[Swapped](https://taejs.github.io/Phone-Anything/swapped/?lang=en)** · You have Sol’s phone. Sol has yours. 10 min · 5 endings
- **[Romeo’s Phone](https://taejs.github.io/Phone-Anything/romeo/?lang=en)** · You find Romeo’s phone on the road to Mantua. One message is still unread. 5 min · 3 endings
- **[The Folded Page](https://taejs.github.io/Phone-Anything/stage/?lang=en)** · A bookshop closes in three days. Two regulars keep finding reasons to come back. 5 min · 4 endings

**Paste into your agent**

```text
Read https://github.com/taejs/Phone-Anything/blob/main/AGENTS.md and make an English phone story where a confession lands in the wrong group chat.
```

**Is this an AI that controls my phone?** No. You play a story on a fictional phone in your browser.

We used AI tools to build Phone-Anything. [AI chat](docs/LLM.en.md) is off by default. The [setup skill](skills/phone-anything-setup/SKILL.md) walks you through your first story.

## Make your own

Copy the [starter template](https://github.com/taejs/Phone-Anything-starter) and edit it on GitHub, or start locally with Node.js 20 or later.

```sh
npx --allow-git=root github:taejs/Phone-Anything init my-story --recipe read-receipt --lang en
npx --allow-git=root github:taejs/Phone-Anything dev my-story
```

Save `my-story/story.md` to update the preview. See the [format guide](docs/FORMAT.en.md), [recipes](docs/RECIPES.en.md) and [15 prompts for agents](docs/IDEAS.en.md).

- Use the same `npx --allow-git=root github:taejs/Phone-Anything` prefix for these commands. Run `check my-story --routes` to find errors and see a route to each ending it reaches. The report tells you if exploration stopped early.
- Run `build my-story` to export `my-story/dist`. Open `index.html` without a server. The files include the script, so players can read ahead.

## Inside the phone

In **Swapped**, Sol’s lock screen shows a movie ticket. Open the phone to see the apps, including Xy.

![Swapped lock screen, home screen, Messages, Outstagram, Xy, ChatGBT, Calendar, Photos, Maps and Savanna](docs/assets/apps.en.png)

In **Cancel Anyway?**, try “Great question!” and see what Clody asks next.

![Chappy replies “You beat her to the question mark!” Clody asks what you say when you get it wrong.](docs/assets/chat.en.png)

In **The Folded Page**, choose what to do in the bookshop. The clock jumps to the next evening.

![Dogyeom and Seri in the bookshop, followed by Thursday at 20:40](docs/assets/novel.en.png)

## Styling apps in your own story

Set colors, fonts, corners and spacing in `theme.json`. To style just the chat app, put `theme: themes/chat.json` under `## messages`. [Theme guide](docs/FORMAT.en.md#themejson) · [app-look skill](skills/app-look/SKILL.md)

<a id="rules-for-stories"></a>

Use fictional adults and invented accounts. Leave out real people, brands, logos, login screens and payment screens.

## Made with it

Explore the [gallery](GALLERY.md) or [share your phone](https://github.com/taejs/Phone-Anything/issues/new?template=share.yml).

[MIT license](LICENSE) · [Contributing](CONTRIBUTING.md) · [Architecture](docs/ARCHITECTURE.en.md)
