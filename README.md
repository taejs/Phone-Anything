# lorephone

[한국어](README.ko.md)

Write a story inside a phone, in one text file. Messages arrive while the player looks around, clues are spread across the apps, and what the player says decides the ending.

**[Play "Swapped" in your browser](https://taejs.github.io/lorephone/)**. It takes about 10 minutes and has 5 endings.

<a href="https://taejs.github.io/lorephone/"><img src="docs/assets/hook.en.gif" width="330" alt="A lock screen at 23:40. Sol writes: i think we swapped phones, don't open anything till then. Then J, with a heart, writes: did you tell them yet? A movie ticket on the wallpaper gives away the code, 0921."></a>

You get home from a date and the phone in your pocket is Sol's. Sol has yours.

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
<td><img src="docs/assets/chat.en.png" width="330" alt="The same scene on the phone: three messages from Sol and two answers to choose from."></td>
</tr>
</table>

Sol says this only to a player who opened J's message. `>` is an answer the player can pick, and `trust` is a number the player never sees. The scene comes from [the script of the demo](demo/swapped/story.en.md), without its `else` branch.

The [format guide](docs/FORMAT.en.md) describes everything you can write, on one page.

## Make your own

### Without installing anything

Copy the [starter template](https://github.com/taejs/lorephone-starter), edit the story file on GitHub, and get your own address. You do not need to know how to code. The template explains the four steps.

### On your computer

You need [Node.js](https://nodejs.org) 20 or later.

```
npx --allow-git=root github:taejs/lorephone init my-story --lang en
npx --allow-git=root github:taejs/lorephone dev my-story
```

Open the address that `dev` prints, then edit `my-story/story.md`. The page updates every time you save.

```
npx --allow-git=root github:taejs/lorephone check my-story
npx --allow-git=root github:taejs/lorephone build my-story
```

`check` lists the lines that are wrong. It also plays the story by itself and tells you which endings it could not reach. `build` writes `my-story/dist`, a folder that opens without a server. You can put it on GitHub Pages or any other host.

lorephone is not on npm, and npm 12 refuses packages from GitHub by default. `--allow-git=root` allows this one.

## Give each app its own look

Out of the box, the phone looks like the built-in apps of an iPhone. Add a theme and any app can look different.

![The home screen and five apps of one phone, each with different colors and fonts](docs/assets/themes.en.png)

Write one line under the name of an app:

```
## messages
theme: themes/yuja.json
```

The app, its icon and its notifications use that theme. Every other app keeps the theme of the phone. You can [play this example](https://taejs.github.io/lorephone/moving/).

You can write a theme by hand, or start from a ready-made one or from a website:

```
npx --allow-git=root github:taejs/lorephone theme https://example.com my-story
npx --allow-git=root github:taejs/lorephone theme yuja > my-story/yuja.json
```

The first command changes the whole phone. The second one makes a file for a single app. lorephone takes colors, the kind of font, corners and spacing from a site. It does not copy names, logos, icons, pictures or font files.

## Write with an agent

The repository includes a [skill](skills/lorephone/SKILL.md) that helps Claude Code and other agents write in this format. It covers clue chains, chat dialogue and checking that every ending can be reached. In Claude Code:

```
/plugin marketplace add taejs/lorephone
/plugin install lorephone@lorephone
```

Then describe your story in two sentences. You get a draft that passes `check`. Expect to rewrite the dialogue.

A second [skill](skills/app-look/SKILL.md) takes a screenshot of an app and measures its colors, type, corners and spacing one by one into a skin for a phone in your story. It counts pixels instead of eyeballing them.

Without an agent, there are [two prompts](docs/MASTER-PROMPT.en.md) you can paste into any AI chat. One screenshot gets you a token sheet and a `theme.json`; one line of an idea gets you a `story.md`.

## What it does

- A lock screen and six apps: Messages, Phone, Calendar, Photos, Notes and Map.
- Locks with hints, typing indicators, notifications, calls the player can decline, and answers the player types.
- Hidden numbers, jumps in time, conditions, endings and a list of the endings found.
- Saving in the player's browser, and a code that continues the story on another device.
- Korean and English in one site. Players can switch in the middle of the story.
- A trial version that leaves out everything below `## trial`.

## What it does not do

- It has no server, accounts or analytics. A finished story makes no outside requests.
- It does not run a language model while someone plays. Every line is one you wrote.
- It has no visual editor, sound or video.
- It cannot hide the script. The full text is in the exported files, so a curious player can read ahead. The trial version does not contain the part it leaves out.

## Rules for stories

- **No real people.** That includes celebrities and people you know. A fake chat with a real name on it can be passed around as a real one.
- **No real brands.** Do not add the logos, names or icon files of real services. The built-in apps have plain names like "Messages" for this reason. The default screens follow the layout and colors of an iPhone, but every icon was drawn for this project, which has no connection to Apple.
- **No login, identity or payment screens.** Someone will type real information into them.

## Similar tools

Phone stories existed long before this project. [A Normal Lost Phone](https://store.steampowered.com/app/523210/A_Normal_Lost_Phone/) and [SIMULACRA](https://store.steampowered.com/app/712730/SIMULACRA/) are good places to start.

- [FoundPhone-Studio](https://github.com/keoyyo85/FoundPhone-Studio) (MIT, documentation in Chinese) has 49 app screens and multiple endings. An AI tool turns your story into JSON. Choose it if you want social feeds and many apps.
- [Wimo](https://www.wimouniv.com/pota-revolution/guide) (Korean) lets you make a phone in a web form and hosts it for you. Choose it to put a short phone scene inside a post without touching files.
- [Glasstale](https://github.com/Glasstale/docs) is a Godot framework that also reads plain-text story files. Choose it if you are making a game in Godot.

Choose lorephone if you want to write the script yourself, in a file you can read, and keep the finished site.

## License

The code and the examples are under the [MIT license](LICENSE). A story you write with lorephone is yours, and you do not have to credit it.

Made something with it? Send it in [an issue](https://github.com/taejs/lorephone/issues). To change lorephone itself, see [CONTRIBUTING.md](CONTRIBUTING.md).
