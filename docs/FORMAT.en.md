# The story file format

[한국어](FORMAT.md)

One story is one folder. A story file (`story.md`) is enough to run it.

```
my-story/
  story.md          The story file. For two languages: story.ko.md and story.en.md
  llm.json          Optional AI chat settings
  theme.json        Colors, fonts, corners, spacing (optional)
  images/           Pictures (svg, png, jpg, webp)
```

There are four rules.

1. `#` is the title of the story, `##` is an app or an event, and `###` is a chat, a note or an album inside it.
2. Settings go right below a heading as `name: value`. The only setting names are the ones in the tables below.
3. A message is `Name: what they say`. The owner of the phone (the bubbles on the right) is always `me:`.
4. A line indented by two spaces belongs to the line above it.

A line that starts with `//` is a note to yourself and never appears on screen. `phone-anything check` lists the lines that are wrong, with their line numbers.

## About the story

```
# Left Behind

lang: en
by: Your name
about: Someone left a phone at the window seat in the library.
start: 2026-04-10 20:05
battery: 31%
stats: trust 0, nosy 0
cover: images/cover.png
```

| Setting | Meaning |
|---|---|
| `lang` | `ko` or `en`. Buttons and dates on screen follow this language |
| `start` | The date and time the story begins. The clock of the phone runs from here |
| `battery` | The battery at the start. Change it in an event with `battery 11%` |
| `stats` | Numbers the player never sees, with their starting values. Use them for things like trust, or how many lies were told |
| `cover` | The picture shown when someone shares the link (png or jpg). Optional |

## What is on the phone

There are ten apps. An app you leave out does not appear on the home screen.

```
## lock
picture: images/cat.svg
code: 0314
hint: Barley's birthday

## home
picture: images/window.svg

## messages

### Sua
pinned: yes
[Thursday, April 9 21:14]
me: I'm going to the library tomorrow
Sua: again?
  do you live there now
Sua: ![Umbrella](images/umbrella.svg)
[unread]
Sua: where are you

## calendar
- 2026-04-11 14:00 Club @ Yarn shop
  Bring the crochet hook
- 2026-04-18 ★

## photos

### Barley
![Nap](images/nap.svg) Twenty hours a day

### Hidden album
code: 0418
hint: The day
clue: ★
![Red yarn](images/yarn.svg) Started over three times

## notes

### To do
date: April 8
- [x] Buy yarn
- [ ] Don't get caught

### To Sua
deleted: April 9
show: answer Payphone
I'm not avoiding you.

## map
- Yarn shop @ 62, 40
  Closes late on Saturdays.

## phone
- Mom, yesterday 12:30, in, 3 min
- Payphone, today 19:50, missed
- Sua, April 8 23:10, voicemail
  You asleep? Never mind if you are.

## insta
user: Sua
about: Yarn and needles
picture: images/sua.svg
followers: 412
following: 180

### Rainy days
date: April 9
place: Library
likes: 37
![Window](images/window.svg) This seat when it rains
- Nuri: there again?
- Sua: the seat is good
Nobody came in all afternoon.

## tweets
user: Nuri @nuri_k

### The scarf
likes: 58
views: 12k
reposts: 2
![Yarn](images/yarn.svg)
- Sua @sua: nice colour
Undid it one stitch at a time, thinking.

## ai

### What do I write
date: April 9
me: how do I apologise to a friend
ai: Start with what you are sorry for.
  Put the excuses on the line after that.

## browser
- 2026-04-09 22:10 Choosing a crochet hook @ yarn.example
  A 5 mm is a safe choice.
- April 10 Library opening hours
```

- `[text]` appears small in the middle of the chat. A time at the end (`21:14`) becomes the time of the messages below it. Messages below `[unread]` have not been read yet.
- To break a line inside one bubble, indent the next line. `Sua: @ Yarn shop` sends a location that leads to the pin on the map.
- A calendar line is `- date time title @ place`. `2026-04-18`, `4/18` and `April 18` all work as dates. The time and the place are optional. If the place has the same name as a pin on the map, the two are linked.
- A photo is `![name](file) description`.
- A place on the map is `- name @ across, down`. The top left is 0, 0 and the bottom right is 100, 100. Put `picture:` below `## map` to use a map you drew yourself.
- A call is `- name, when, kind`. The kinds are `in` (answered), `out` (made from this phone), `missed` and `voicemail`.
- `## insta` and `## tweets` write a post the same way. `### name` is how you refer to the post; it is never shown. In the body, `![name](file) caption` is a picture, `- name: text` is a comment, and the rest is the post itself.
- A tweet can carry a handle, as in `Sua @sua`. Numbers like `likes: 12k` appear exactly as written.
- `## ai` alternates `me:` and `ai:`. An indented line continues the line above it.
- The browser takes the same `- date time title @ address` as the calendar. Without an address it is a search. Indented lines are the page itself.

| Setting | Where | Meaning |
|---|---|---|
| `code` | `lock`, apps, chats, albums, notes | The passcode. Digits bring up a number pad, letters bring up a text field |
| `hint` | Anything with a `code`, endings | The hint shown at the passcode or in the list of endings |
| `clue` | Anything with a `code` | Where the answer can be found. Never shown on screen. `check` uses it to make sure the chain of clues is not broken. Separate several places with commas |
| `show` | Apps, `###` headings, `-` lines (indented) | Appears once the condition is true. See the table of conditions below |
| `theme` | Apps | A theme file for this app only (`themes/yellow.json`). It colors the app, its icon on the home screen and its notifications. Without it, the app follows the `theme.json` of the phone |
| `picture` | `lock`, `home`, `map`, chats, endings | Wallpaper, map, profile picture or illustration |
| `pinned` | Chats, notes | `yes` keeps it at the top |
| `with` | Chats | The people who talk in this chat. Needed for group chats, or when the chat has a different name from the person |
| `accent` | Chats | `yes` puts the accent color on the other person's bubbles |
| `persona` | A `###` room in Messages or AI | Describe the character’s voice and knowledge on one line. See [optional AI chat](LLM.en.md) |
| `input` | Chats | `yes` lets the player type and send anything at any time |
| `date` | Notes, albums, posts, chats with the AI | The date shown in the list |
| `deleted` | Notes | Moves the note to Recently deleted. The value is the date it was deleted |
| `user` | `insta`, `tweets` | The account that belongs to this phone. A post with no `by` is posted under this name |
| `about` | `insta`, `tweets` | The bio on the profile |
| `followers` | `insta`, `tweets` | How many followers. Shown exactly as written |
| `following` | `insta`, `tweets` | How many accounts are followed |
| `by` | Posts | Who posted it. Without it, the `user` of the app |
| `place` | Posts | The place shown above the post |
| `likes` | Posts | How many likes |
| `views` | Posts | How many views |
| `reposts` | Posts | How many reposts |
| `story` | Posts | `yes` puts it in the stories at the top instead of the list |

## Events

Below `## when condition`, write what happens, in order. It happens once, the first time the condition is true. The typing dots, the notifications and the pauses between messages come from the length of the text.

```
## when unlock Hidden album
nosy +1
wait 2s
call Payphone
> answer
  Payphone: That's my phone you've got. Did you see the photos?
  > I did
    trust +1
  > No
    trust -1
> decline
  (You hung up. The ringing stays in your ears.)
time 21:00 The library is closing
Sua: did you find out what's going on with Nuri?
> Ask Nuri yourself
  ending The window seat
> type: scarf, birthday
  Sua: what? my birthday?
  ending Spoiler
> type:
  Sua: what does that mean?
> (Don't answer)
> wait 40s
  Sua: you must be busy
if nosy >= 2
  Sua: um, hello?
else
  Sua: thank you
```

| Line | What happens |
|---|---|
| `Sua: text` | A message arrives. During a call, it is spoken on the call |
| `me: text` | A message goes out from this phone. It makes no notification and no badge |
| `(text)` | What the player thinks, or a stage direction. Shown as a caption at the bottom of the screen |
| `[text]` | Small text in the middle of the chat |
| `in chat name` | From the next message or choice on, things appear in this chat. Use it when the same person is in several chats, or when the branches above end in different chats |
| `wait 3s` | Waits for 3 seconds |
| `typing Sua 4s` | Shows the typing dots for 4 seconds, then they go away |
| `call name` | The phone rings. Write what follows below `> answer` and `> decline`. After 25 seconds without an answer it counts as `decline`. If the player hangs up during the call, the rest of the lines below `> answer` are skipped |
| `trust +1`, `-1`, `= 0` | Changes a number from `stats` |
| `time 02:10 text` | Moves the story to the next 02:10. The text appears on the screen in between. A date works too (`time 2026-05-01 09:00`). `time +20m` moves the clock without a word. The screen in between also shows the date, but no date line is added to the chats. Write one if you need it, like `[Thursday, March 5]` |
| `battery 11%` | Changes the battery |
| `unlock name` | Opens a lock without the passcode. For the phone itself, write only `unlock` |
| `if condition`, `else if condition`, `else` | Only the matching part happens |
| `ending name` | Goes to that ending |

A choice starts with `>`. When the player picks it, its text is sent as a message and the indented lines below it follow. After that, the story goes on with the next line that is not indented.

- Choices in a chat appear in that chat. While the phone is locked, the player can answer from the notification on the lock screen.
- `> (in parentheses)` is something the player does without sending a message. Choices that come right after a caption `(text)` appear at the bottom of the screen instead of in a chat, and never send a message, even without parentheses.
- `> type: word, word` is for when the player types a message with one of those words in it. `> type:` is for any other message.
- `> wait 40s` is for when the player picks nothing for 40 seconds.
- Other events keep happening while choices are open. If new choices appear in the same chat, the old ones go away and their event ends there.
- Indent a `>` below `if condition` to show that choice only when the condition is true. If that changes while the choices are open, it appears or disappears right away.
- `> Send` inside the text of a note, photo, calendar entry, place or call becomes a button. Pressing it runs the indented lines below it.

## The stage

`scene` raises a scene over the phone. A background goes up, people stand on it, and the lines appear in a box at the bottom of the screen instead of a chat. While a scene is up the phone cannot be touched. A story can stay on the phone, stay on the stage, or move between the two.

```
## when open Yarn shop
scene Yarn shop images/shop.svg
stand Sua images/sua-smile.svg left
(The bell over the door went off.)
Sua: you came.
me: Sorry I'm late.
stand Nuri images/nuri.svg right
Nuri: you two know each other?
> Act like a stranger
  Sua: Never met him.
> Say hello
  Nuri: Nice to meet you.
in Sua
Sua: we'll talk later
in stage
Sua: let's go.
stand Nuri off
scene off
```

| Line | What happens |
|---|---|
| `scene place picture` | Raises the stage at that place. The picture is optional. Writing it again crossfades the background and clears the people |
| `scene off` | Takes the stage down and goes back to the phone |
| `stand name picture spot` | Stands someone up. The spot is `left`, `center` or `right`, and without one they stand in the middle. Standing the same name again keeps the spot and only changes the picture |
| `stand name off` | Takes that person away |
| `Sua: text` | Goes in the box. Someone who speaks on the stage does not need a chat |
| `me: text` | What the player says |
| `(text)` | A line with no name on it |
| `> choice` | The choices appear over the stage. What you pick is spoken as a line too |
| `in Sua` | From the next message on, things go to that chat on the phone. Over a scene only a banner shows. `in stage` goes back to the box |

A line stays as long as it takes to read, then the next one comes. The player can tap anywhere to go on sooner, and `Auto` and `Skip` change the pace. `time 09:00 text` still turns into a passage over the stage.

## Conditions

`when`, `if` and `show` all use the same conditions. Join them with `and`, `or` and `not`. `not` binds first, then `and`, then `or`. There are no parentheses. Once a condition has been true it stays true, except for numbers.

| Condition | True when |
|---|---|
| `start` | The story begins |
| `unlock` / `unlock Hidden album` | The phone was unlocked / that lock was opened |
| `open To do` | That chat, note, photo, calendar entry, place or call was opened. Apps work too, as in `open map`. A photo counts only when the photo itself is opened, not just its album |
| `read Sua` | The unread messages in that chat were read. This includes messages that arrive during the story |
| `said I did` | That choice or button was picked. For `> (in parentheses)`, leave the parentheses out |
| `typed scarf, birthday` | The player typed a message with one of those words in it |
| `answer Payphone` / `decline Payphone` | That call was answered / not answered. If the player answers and then hangs up, it is still `answer` |
| `trust >= 2` | Compares a number: `>=` `<=` `>` `<` `=` |

If two apps have something with the same name, put the app in front, as in `open notes/Sua`. A call is always `phone/name`. Put a name in quotes if it has `and` or `or` in it.

## Endings and the trial

```
## ending The window seat
hint: Some secrets should come from their owner.
picture: images/window.svg
The next day there was a note on the window seat.

## ending Spoiler
hint: What if you tell everything you found?
Sua didn't write back for a long time.

## trial
That is the end of the trial. You can find the rest of the story at ○○.
```

Endings are numbered in the order you write them. Until the player reaches an ending, the list shows only its `hint`.
Everything below `## trial` is left out of the trial made with `build --trial`. The same app heading can appear twice, once above `## trial` and once below it.

## Two languages

Put `story.ko.md` and `story.en.md` side by side and one site offers both languages. If the chats, notes, events and choices come in the same order and number, players can switch in the middle of the story and keep their place. If they differ, `check` tells you where.

## theme.json

```json
{
  "color": {
    "background": "#ffffff",
    "surface": "#ffffff",
    "text": "#000000",
    "muted": "#6c6c72",
    "line": "#d1d1d6",
    "accent": "#0070eb",
    "accentText": "#ffffff",
    "bubble": "#0070eb",
    "bubbleText": "#ffffff"
  },
  "font": {
    "ui": "-apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', Pretendard, 'Noto Sans KR', system-ui, sans-serif"
  },
  "radius": { "control": 12, "bubble": 18, "card": 12 },
  "space": 8
}
```

- Only `background`, `text` and `accent` are required. Colors you leave out are worked out from these three. Write colors as `#rrggbb`.
- The values above are the default theme. It looks like the built-in apps of an iPhone, and each app keeps its own color: red for Calendar, yellow for Notes. Change any color and the whole phone follows your `accent`, app icons included.
- `surface` is for cards and sheets, `muted` for less important text, `line` for dividers. `accent` is for text you can press, buttons and unread dots. `bubble` is the messages sent from this phone.
- `font.ui` is for the whole screen. `font.letter` is for notes, captions and endings. To include a font file, add `"files": { "Font name": "fonts/file.woff2" }` inside `font`. Web addresses are not allowed.
- `radius` goes from 0 to 28 and `space` from 6 to 12, in px. A larger `space` widens the spacing of the whole phone.
- `check` tells you when the contrast between text and its background is below 4.5:1.
- To give one app its own look, write `theme: themes/yellow.json` below the heading of the app. The file has the same format as `theme.json`, and its font files are also looked up from the story folder. `phone-anything theme <source> > themes/yellow.json` saves a theme straight into such a file. `examples/moving` is an example.
