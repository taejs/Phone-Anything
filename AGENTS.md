# Phone-Anything

For a guided start, use [phone-anything-setup](skills/phone-anything-setup/SKILL.md). [Optional AI chat](docs/LLM.en.md) starts off.

Turn a sentence into a playable phone with Node 20+. Use the installed `phone-anything` command. From a checkout, set this once at its root, then change to your workspace.

```sh
pa() { node "$PA_ROOT/bin/phone-anything.js" "$@"; }
export PA_ROOT="$PWD"
```

Use `pa` below (or substitute `phone-anything`). For “a choir director catches me faking sick when I read her message”, pick `read-receipt`. Give the player a reason to open one app, one discovery and a decision with a consequence.

```sh
pa recipes --lang en
pa recipes read-receipt --lang en
pa init rehearsal --recipe read-receipt --lang en
# Edit rehearsal/story.md. Keep the trigger, replace the cast, lines and endings.
pa check rehearsal --routes
pa check rehearsal --read
pa build rehearsal
```

Open `rehearsal/dist/index.html` locally. For live preview use `pa dev rehearsal`. Fix reported lines, then rerun check until every ending is reached. Read the idle script and each route. `check --json` gives `files[].problems`, `complete` and `endings[].{name,reached,ms,route,steps}`. A successful exit alone can include warnings or incomplete exploration. The time is a fast automated run.

Use `--lang ko` for Korean. The full syntax is in [FORMAT.en.md](docs/FORMAT.en.md) and [FORMAT.md](docs/FORMAT.md) or `pa format --lang en`. For two languages use story.ko.md and story.en.md in place of story.md, matching order and counts. [Recipe guide](docs/RECIPES.en.md) · [한국어](docs/RECIPES.md) · `pa recipes --json` returns apps, mechanics, recipes and fields. Each recipe has title and when in both languages, app IDs, mechanics and estimated minutes. Use init to copy art too.

## Pick a starting point

- Find a password in a date (`calendar-code`) or a picture (`photo-code`). Recover a draft (`deleted-note`), follow searches (`search-history`) or read a saved confession (`confession`).
- Give yourself away (`read-receipt`), watch the dots vanish (`typing`), join a secret room (`group-chat`), reply to the wrong person (`wrong-reply`) or read a comment fight (`comment-war`).
- Miss a call (`voicemail`), race a deadline (`battery`), skip to tomorrow (`time-skip`) or remember a lie (`remembered-lie`).
- Accept any answer (`free-text`), branch on hidden points (`affection`), get a private message during a portrait scene (`stage-message`) or collect endings (`gallery`).

## Write the story

```md
# Sick day
lang: en
start: 2026-05-06 19:00
## messages
### Lee
[unread]
Lee: I can see you.
## when read Lee
Lee: You’re sitting in my chair.
> I’m at home
  ending Remote
> (Stand up)
  ending Caught
## ending Remote
hint: Lie
Lee switched on the office lights.
## ending Caught
hint: Get up
My name was on the back.
```

Use one # title, ## app, ### item or a dash row, then ## when and ## ending. Put settings first. Indent children by two spaces. `//` starts a comment. Name the room after its speaker or use `with: Lee, Jo` and `in Room`. Choices send a reply after chat lines. Parentheses make a silent action. A caption `(What now?)` puts the next choices over the phone. Use `> type: soup, stew` with `> type:` for other text, or `> wait 10s` for a timeout. Indent each branch, then return to the original indent for shared actions.

Within one event, `in Lee` keeps routing messages and replies to Lee’s room until you switch again. Put `in Jo` before Jo’s line even inside a branch. Check the room name in brackets in `--read`.

Events fire once. After `## when` write `start`, `open Shift`, `read Lee` (clears unread), `unlock Diary`, `said I’m at home`, `typed soup`, `answer Lee`, `decline Lee` or `trust >= 2`. Use the same conditions with `show:` or `if` and `else`. Combine with not, and, or in that order. Use app/name for ambiguity, always for call records. For a locked note set code, hint and clue naming an accessible item. Use `open` on the photo itself. A button can trigger `## when said Send` for a route the checker can track.

Use `wait 3s`, `typing Lee 4s`, `time 06:00 Next morning`, `time +20m`, `battery 1%`, `trust +1`, `unlock Diary` or `ending Dawn`. A `call Lee` takes `> answer` and `> decline` branches. Hangup skips the rest of the answer branch. `scene Office` and `stand Lee images/lee.svg left` put dialogue onstage. Switch to `in Lee` for a private message, `in stage` for dialogue and `scene off` to return. A stage-only work needs no apps.

The player runs offline by default. Calls, voicemail, browser history and chatbot replies are scripted text. Only a player who opts in to AI chat can send messages to a configured service. Battery changes only when scripted. Use local pictures and fonts inside the work. Codes are puzzles visible in the exported data. Use fictional adults and invented accounts.

## App fields

JSON keys name ## sections or app/item scopes. Required and optional map fields to sample lines or parts of the row in example. Use a title or @ destination after the date. Indent row details two spaces. A lock needs code to lock. For usable photos supply an album image with alt text. Add an incoming message after [unread]. For a location use a matching map pin. Call kinds are in, out, missed, voicemail. Story posts appear above the photo feed. Prose supports text, checklists, pictures, buttons with indented actions and conditional blocks.

```json
{
  "story": {"required":{"title":"# Night shift","start":"start: 2026-05-06 19:00"},"optional":{"lang":"lang: en","by":"by: Jo","about":"about: One last shift","battery":"battery: 8%","stats":"stats: trust 0","cover":"cover: images/cover.png"}},
  "lock": {"required":{"code":"code: 0506"},"optional":{"hint":"hint: First day, MMDD","clue":"clue: calendar/First day","picture":"picture: images/lee.svg"}},
  "home": {"optional":{"picture":"picture: images/lee.svg"}},
  "ending": {"required":{"name":"## ending Dawn"},"optional":{"hint":"hint: Stay late","picture":"picture: images/lee.svg","text":"The sun came up."}},
  "messages": {"optional":{"code":"code: 0506","hint":"hint: First day, MMDD","clue":"clue: calendar/First day","show":"show: open calendar/First day","theme":"theme: themes/blue.json"}},
  "messages/chat": {"required":{"name":"### Shift"},"optional":{"code":"code: 0506","hint":"hint: First day, MMDD","clue":"clue: calendar/First day","show":"show: open calendar/First day","picture":"picture: images/lee.svg","persona":"persona: Lee speaks softly.","pinned":"pinned: yes","with":"with: Lee, Jo","accent":"accent: yes","input":"input: yes","marker":"[5/6 19:00]","unread":"[unread]","message":"Lee: Still here?","reply":"me: Yes","continuation":"  At the door.","image":"Lee: ![Badge](images/badge.svg)","location":"Lee: @ Studio"}},
  "notes": {"optional":{"code":"code: 0506","hint":"hint: First day, MMDD","clue":"clue: calendar/First day","show":"show: open calendar/First day","theme":"theme: themes/blue.json"}},
  "notes/note": {"required":{"name":"### Shift"},"optional":{"code":"code: 0506","hint":"hint: First day, MMDD","clue":"clue: calendar/First day","show":"show: open calendar/First day","date":"date: 5/6","pinned":"pinned: yes","deleted":"deleted: 5/6","text":"Keep the receipt.","check":"- [x] Call Lee","bodyImage":"![Badge](images/badge.svg) First day","button":"> Send","condition":"if open calendar/First day"}},
  "photos": {"optional":{"code":"code: 0506","hint":"hint: First day, MMDD","clue":"clue: calendar/First day","show":"show: open calendar/First day","theme":"theme: themes/blue.json"}},
  "photos/album": {"required":{"name":"### Shift"},"optional":{"code":"code: 0506","hint":"hint: First day, MMDD","clue":"clue: calendar/First day","show":"show: open calendar/First day","date":"date: 5/6"}},
  "photos/photo": {"required":{"file":"images/badge.svg"},"optional":{"alt":"Badge","caption":"First day","show":"  show: open calendar/First day","text":"Keep the receipt.","check":"- [x] Call Lee","bodyImage":"![Badge](images/badge.svg) First day","button":"> Send","condition":"if open calendar/First day"},"example":"![Badge](images/badge.svg) First day"},
  "calendar": {"optional":{"code":"code: 0506","hint":"hint: First day, MMDD","clue":"clue: calendar/First day","show":"show: open calendar/First day","theme":"theme: themes/blue.json"}},
  "calendar/event": {"required":{"date":"5/6"},"optional":{"time":"19:00","title":"Shift","place":"@ Studio","show":"  show: open calendar/First day","text":"Keep the receipt.","check":"- [x] Call Lee","bodyImage":"![Badge](images/badge.svg) First day","button":"> Send","condition":"if open calendar/First day"},"example":"- 5/6 19:00 Shift @ Studio"},
  "browser": {"optional":{"code":"code: 0506","hint":"hint: First day, MMDD","clue":"clue: calendar/First day","show":"show: open calendar/First day","theme":"theme: themes/blue.json"}},
  "browser/visit": {"required":{"date":"5/6"},"optional":{"time":"19:00","title":"Shift","site":"@ studio.example","show":"  show: open calendar/First day","text":"Keep the receipt.","check":"- [x] Call Lee","bodyImage":"![Badge](images/badge.svg) First day","button":"> Send","condition":"if open calendar/First day"},"example":"- 5/6 19:00 Shift @ studio.example"},
  "map": {"optional":{"code":"code: 0506","hint":"hint: First day, MMDD","clue":"clue: calendar/First day","show":"show: open calendar/First day","theme":"theme: themes/blue.json","picture":"picture: images/lee.svg"}},
  "map/pin": {"required":{"name":"Studio","x":"62","y":"40"},"optional":{"show":"  show: open calendar/First day","text":"Keep the receipt.","check":"- [x] Call Lee","bodyImage":"![Badge](images/badge.svg) First day","button":"> Send","condition":"if open calendar/First day"},"example":"- Studio @ 62, 40"},
  "phone": {"optional":{"code":"code: 0506","hint":"hint: First day, MMDD","clue":"clue: calendar/First day","show":"show: open calendar/First day","theme":"theme: themes/blue.json"}},
  "phone/call": {"required":{"name":"Lee","kind":"in"},"optional":{"time":"19:00","length":"2 min","show":"  show: open calendar/First day","text":"Keep the receipt.","check":"- [x] Call Lee","bodyImage":"![Badge](images/badge.svg) First day","button":"> Send","condition":"if open calendar/First day"},"example":"- Lee, 19:00, in, 2 min"},
  "insta": {"optional":{"code":"code: 0506","hint":"hint: First day, MMDD","clue":"clue: calendar/First day","show":"show: open calendar/First day","theme":"theme: themes/blue.json","picture":"picture: images/lee.svg","user":"user: Lee","about":"about: Night shift","followers":"followers: 12","following":"following: 3"}},
  "insta/post": {"required":{"name":"### Shift"},"optional":{"code":"code: 0506","hint":"hint: First day, MMDD","clue":"clue: calendar/First day","show":"show: open calendar/First day","picture":"picture: images/lee.svg","date":"date: 5/6","by":"by: Lee","place":"place: Studio","likes":"likes: 7","views":"views: 90","reposts":"reposts: 2","story":"story: yes","text":"Keep the receipt.","check":"- [x] Call Lee","bodyImage":"![Badge](images/badge.svg) First day","button":"> Send","condition":"if open calendar/First day","comment":"- Lee: Again?"}},
  "tweets": {"optional":{"code":"code: 0506","hint":"hint: First day, MMDD","clue":"clue: calendar/First day","show":"show: open calendar/First day","theme":"theme: themes/blue.json","picture":"picture: images/lee.svg","user":"user: Lee","about":"about: Night shift","followers":"followers: 12","following":"following: 3"}},
  "tweets/post": {"required":{"name":"### Shift"},"optional":{"code":"code: 0506","hint":"hint: First day, MMDD","clue":"clue: calendar/First day","show":"show: open calendar/First day","picture":"picture: images/lee.svg","date":"date: 5/6","by":"by: Lee","place":"place: Studio","likes":"likes: 7","views":"views: 90","reposts":"reposts: 2","story":"story: yes","text":"Keep the receipt.","check":"- [x] Call Lee","bodyImage":"![Badge](images/badge.svg) First day","button":"> Send","condition":"if open calendar/First day","comment":"- Lee: Again?"}},
  "ai": {"optional":{"code":"code: 0506","hint":"hint: First day, MMDD","clue":"clue: calendar/First day","show":"show: open calendar/First day","theme":"theme: themes/blue.json"}},
  "ai/chat": {"required":{"name":"### Shift"},"optional":{"code":"code: 0506","hint":"hint: First day, MMDD","clue":"clue: calendar/First day","show":"show: open calendar/First day","date":"date: 5/6","persona":"persona: Give short answers.","question":"me: What now?","answer":"ai: Go home.","continuation":"  It’s late."}}
}
```
