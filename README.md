# Phone-Anything

**Turn any story into a phone you can snoop through.**

English · [한국어](README.ko.md)

One text file becomes a whole phone: a lock screen, live messages, ten apps full of clues, calls, and endings that depend on what the player says. It runs in any browser, with no server.

<a href="https://taejs.github.io/Phone-Anything/"><img src="docs/assets/hook.en.gif" width="330" alt="A lock screen at 23:40. Sol writes: i think we swapped phones, don't open anything till then. The player types the code, opens the phone and looks through the apps."></a>

### ▶ Play one now

| | The phone | |
|---|---|---|
| **[Swapped](https://taejs.github.io/Phone-Anything/)** | You get home from a date and the phone in your pocket is Sol's. Sol has yours. | 10 min, 5 endings |
| **[Romeo's Phone](https://taejs.github.io/Phone-Anything/romeo/)** | You found it on the road to Mantua. The one message that matters is still unread. | 5 min, 3 endings |
| **[The Folded Page](https://taejs.github.io/Phone-Anything/stage/)** | A visual novel. A used bookshop closes in three days, and two people keep finding reasons to come back. | 5 min, 4 endings |

Whose phone should be next? [Tell us](https://github.com/taejs/Phone-Anything/issues/new?template=phone.yml), or make it.

## Make your own

**With an AI agent.** Paste this into Claude Code, Codex, or any agent that can run commands:

```text
Install the skills from https://github.com/taejs/Phone-Anything, then turn this into a phone: <your story in two sentences>
```

**In your browser.** Copy the [starter template](https://github.com/taejs/Phone-Anything-starter), edit the story file on GitHub, and get your own link. No code, nothing to install.

**On your computer.** You need [Node.js](https://nodejs.org) 20 or later.

```
npx --allow-git=root github:taejs/Phone-Anything init my-story --lang en
npx --allow-git=root github:taejs/Phone-Anything dev my-story
```

Edit `my-story/story.md`, and the phone updates every time you save. `check` plays the story by itself and tells you which endings nobody can reach. `build` writes a folder you can host anywhere.

## For agents

Start with [AGENTS.md](AGENTS.md) or [llms.txt](llms.txt). Pick a [recipe](docs/RECIPES.en.md), then run `phone-anything init my-story --recipe read-receipt --lang en`. Use `phone-anything recipes --json` for the catalog and app fields.

## The file and the screen

<table>
<tr>
<td>

```
typing Sol 5s
Sol: ...hey
if read J ♥
  Sol: you read jay's text
  wait 1s
  Sol: it says read
> yeah. all of it
  trust +1
> read what
```

</td>
<td><img src="docs/assets/chat.en.png" width="330" alt="The same scene on the phone: messages from Sol and two answers to choose from."></td>
</tr>
</table>

Sol says this only to a player who opened J's message. `>` is an answer the player can pick, and `trust` is a number the player never sees. The [format guide](docs/FORMAT.en.md) fits on one page.

## What is inside

![Ten screens of the phone: lock screen, home, messages, a photo feed, short posts, a chatbot, calendar, photos, maps and a browser](docs/assets/apps.en.png)

- **It feels like a phone.** Sizes, colors and spacing were measured on real iOS screens, and apps open and swipe away with spring motion. Every icon is drawn for this project.
- **Ten apps.** Messages, Phone, Calendar, Photos, Notes, Maps, and four you will recognize: Outstagram, Xy, ChatGBT and Savanna.
- **Clues across apps.** The passcode is in the calendar, the date is in a photo, and the reason is in a deleted note.
- **Lock screen editor.** Press and hold to change the wallpaper, clock font and color.
- **Visual novel mode.** Backgrounds, standing characters and a dialogue box, in the same file. [How to write a scene](docs/FORMAT.en.md)
- **A look for every app.** Give one app its own [theme](docs/FORMAT.en.md#themejson), or take colors from a website with `theme`. [See one](https://taejs.github.io/Phone-Anything/moving/)
- **Two languages in one link**, saving, a list of endings, and a trial version.

## Copy the look of any app

Give the [app-look skill](skills/app-look/SKILL.md) a screenshot or an app's name. It counts pixels, writes down every color, size and corner, and turns them into a skin for one app in your phone. Without an agent, paste the [master prompt](docs/MASTER-PROMPT.en.md) into any AI chat.

In Claude Code, both skills come as a plugin:

```
/plugin marketplace add taejs/Phone-Anything
/plugin install phone-anything@phone-anything
```

## Use the pieces

One app is one folder, and nothing depends on a framework. Take only what you need:

```js
import { glassButton, tabBar } from 'phone-anything/ui'
import { spring } from 'phone-anything/motion'
import { appIcon } from 'phone-anything/icons'
```

- [Add an app](docs/ADD_APP.en.md) in one folder and one line
- [Use the pieces in your project](docs/REUSE.en.md)
- [How the code is organized](docs/ARCHITECTURE.en.md)

## Good to know

- Every line is one you wrote. No language model runs while someone plays.
- A finished story makes no outside requests. The script is in the exported files, so a curious player can read ahead.
- There is no sound and no visual editor.
- It is not on npm yet. npm 12 refuses packages from GitHub by default, which is why the commands use `--allow-git=root`.

<a id="rules-for-stories"></a>

**Three rules for stories:** no real people, no real logos or brand names, and no login or payment screens. Someone will believe them.

This project has no connection to Apple or to any service its apps resemble.

## Similar tools

[A Normal Lost Phone](https://store.steampowered.com/app/523210/A_Normal_Lost_Phone/) and [SIMULACRA](https://store.steampowered.com/app/712730/SIMULACRA/) came long before this. If you want 49 ready-made screens, look at [FoundPhone-Studio](https://github.com/keoyyo85/FoundPhone-Studio). [Wimo](https://www.wimouniv.com/pota-revolution/guide) (Korean) makes a phone from a web form, and [Glasstale](https://github.com/Glasstale/docs) is for Godot.

## License

[MIT](LICENSE). The stories you write are yours. To help, see [CONTRIBUTING.md](CONTRIBUTING.md).
