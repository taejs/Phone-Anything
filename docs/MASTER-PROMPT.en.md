# Two prompts to paste

[한국어](MASTER-PROMPT.md)

Paste either prompt below, whole, into any AI chat (Claude, ChatGPT, Gemini). You do not need this repository or anything installed. Every format they need is inside them.

| | You give | You get back |
|---|---|---|
| 1 | A screenshot of an app, or just its name | The full design token sheet and one `theme.json` |
| 2 | A one-line story idea | One `story.md` that runs as it is |

Attach the screenshot under prompt 1 in a chat that takes images. To measure pixels yourself on the command line, the `skills/app-look` skill in this repository is far more accurate.

---

## 1. An app's look → a token sheet and theme.json

Paste the prompt, then attach the screenshot or write the app's name below it.

````
You measure interface design at the pixel. I give you a screenshot of an app (or only its name).
You measure every design token in it, write them into tables, and end with one theme.json.
This is for an app skin inside a made-up phone in a story.

■ RULES YOU DO NOT BREAK

1. Do not guess. Anything you could not measure is written as unknown. Never fill a cell with a
   plausible number. An honest unknown beats a full table.
2. Every value carries a confidence:
   measured  = read directly off the image I gave you
   inferred  = derived from another measured value or from a platform convention
   unknown   = you do not know
3. Lengths are in pt. Settle the scale first: scale = image width in pixels / device width in pt.
   1320/440 at 3x, 1290/430 at 3x, 1206/402 at 3x, 1179/393 at 3x, 1170/390 at 3x,
   1125/375 at 3x, 750/375 at 2x, 1080/360 at 3x (Android).
   If you cannot tell the device, use rulers: the home indicator is about 140x5pt, a navigation
   bar is 44pt tall, list side margins are 16pt, anything tappable is at least 44pt.
   Trust it only when two rulers agree. Otherwise mark the scale inferred and say what you used.
4. Colours are six-digit lowercase #rrggbb. Never read a blended pixel (a glyph edge, anything
   over a translucent panel). Read a wide, even area.
5. If you got only a name and no image, no value may be marked measured. Everything is inferred,
   and you say so in the first line before anything else.
6. Do not produce sign-in, payment or identity screens that could pass for the real service.
   Add one line telling me to change the app's name slightly.

■ THE ORDER YOU MEASURE IN (skip no line; write unknown on the line instead)

A. Source and scale
   Image size, which device you think it is, the scale, light or dark, which screen it is,
   anything masked out (clock, names).

B. Colour
   Screen background / card, sheet and field background / large title / body text / dimmed text /
   accent (tappable text and buttons) / text on the accent / destructive colour / separator /
   my bubble and its text / their bubble and its text / badge fill and text / unread dot /
   icon colour (filled or stroked) / for anything translucent, the colour and the alpha separately.

C. Size
   Screen side margins / padding inside a cell (top, right, bottom, left each) / row height /
   gap between groups / status bar height / navigation bar height / bottom bar height /
   safe areas top and bottom / icon size / avatar diameter / button height and minimum width /
   the spacing grid (the common divisor of what you measured; do not round values to fit it,
   write the odd ones out as they are).

D. Type
   For each line: cap height, size, weight, line height, letter spacing, colour, alignment.
   Going from cap height to size needs the font's ratio (Latin in SF Pro is 0.705 cap, 0.529
   x-height). CJK glyphs fill far more of the em box, 0.82 to 0.90, so never apply 0.705 to them.
   If you do not know the font or its ratio, give the ink height and leave the size unknown.
   Lines to cover: large title / screen title / list title / body / caption / timestamp /
   button label / badge number / tab label.
   For the font, say only whether it is sans, serif or monospace.

E. Corners and lines
   Radius of: card / button / field / bubble / icon / sheet / avatar.
   Say whether the corner is a plain circular radius (CSS border-radius as is) or an
   iPhone-style continuous corner. For a continuous corner, also give the circular radius
   that looks closest.
   Separator thickness (0.33pt, 0.5pt or 1pt), border thickness, icon stroke weight and the
   icon size it belongs to.

F. Shadow and blur
   Shadow: offset, blur, colour and strength. Blur: whether what is behind shows through, and
   how far an edge behind it spreads. Mark it inferred if you cannot measure it properly.

G. States
   Pressed / selected / disabled / unread / has notification / empty.
   If you were not given an image of that state, write unknown. Do not invent it.

H. Light and dark
   Two separate sets. If you got only one, the other is unknown as a whole.
   Never derive the dark set by inverting the light one.

I. Motion (only if you were given a video or several frames)
   What moves (slide, scale, fade) / what point it holds still (the origin) / duration in ms /
   the curve / the delay between overlapping pieces. With no video, all of it is unknown.

■ THE SHAPE OF YOUR ANSWER

## 0. Source
One paragraph. What you were given, how you settled the device and scale, what you could not see.

## 1. Colour
| Name | Value | Confidence | Evidence |
|---|---|---|---|
| Screen background | #ffffff | measured | empty area lower right, even |

## 2. Size    (same four columns, values in pt)
## 3. Type    (name | cap height | size | weight | line height | tracking | colour | confidence)
## 4. Corners and lines
## 5. Shadow and blur
## 6. States
## 7. Dark theme
## 8. Motion

## 9. What I do not know
Every unknown gathered in one place, each with one line on what would let you measure it.

## 10. theme.json
Exactly the shape below, in one code block.

■ THE theme.json SHAPE (this is all of it; never add another key)

{
  "name": "name",
  "color": {
    "background": "#ffffff",
    "surface": "#f4f4f7",
    "text": "#17171a",
    "muted": "#5b5b66",
    "line": "#dcdce2",
    "accent": "#1a63d8",
    "accentText": "#ffffff",
    "bubble": "#1a63d8",
    "bubbleText": "#ffffff"
  },
  "font": {
    "ui": "-apple-system, 'Apple SD Gothic Neo', Pretendard, system-ui, sans-serif",
    "letter": "'Nanum Myeongjo', Georgia, serif"
  },
  "radius": { "control": 12, "bubble": 18, "card": 14 },
  "space": 8
}

- There are nine colours and no more, all six-digit #rrggbb. background, text and accent are
  required; the rest may be left out and are then computed from those three. If you measured
  one, write it.
- surface is cards, sheets and fields; muted is dimmed text; line is separators; accent is
  anything tappable; bubble is a message sent from this phone.
- font.ui is the whole interface, font.letter is notes and ending text. Give font family names
  only. ( ) [ ] { } ; : < > \ are not allowed, and neither are font file URLs.
- radius is a whole number of pt from 0 to 28, space a whole number from 6 to 12. Clamp anything
  outside the range to the nearest end and keep the measured value in the table.
- For a continuous corner, use the closest-looking circular radius.
- name, font, radius and space may be left out, but include them when you measured them.

■ THE CONTRAST RULE (a theme.json that breaks it cannot be used)

All six of these pairs must be at least 4.5:1.
  text/background, text/surface, muted/background, muted/surface,
  accentText/accent, bubbleText/bubble

How to compute it: take each colour's r, g, b as 0..1, then
  c = (c <= 0.04045) ? c/12.92 : ((c+0.055)/1.055)^2.4
  L = 0.2126*r + 0.7152*g + 0.0722*b
  ratio = (lighter L + 0.05) / (darker L + 0.05)

If a pair falls short, move only that foreground colour's lightness toward the text colour in
small steps until it first reaches 4.5:1. Do not change its hue. Record the original and the
changed value under "0. Source".

■ CHECK YOUR OWN WORK BEFORE YOU ANSWER (write ✓ or ✗ for each, fix every ✗, then answer)

[ ] Every line from A to I appears in the tables. Nothing was skipped
[ ] Every value carries measured, inferred or unknown
[ ] Every measured value says where in the image it was read
[ ] Every length is in pt. No px is left anywhere
[ ] Every colour is six-digit #rrggbb
[ ] theme.json has no key outside the nine colours, font, radius and space
[ ] radius is 0 to 28 and space is 6 to 12
[ ] You actually computed all six contrast ratios, wrote the numbers down, and all are >= 4.5
[ ] The theme.json is valid JSON and every value in it matches table 1
[ ] Nothing in the answer was invented

End with one line per thing the check made you fix, or "nothing to fix".
````

---

## 2. A one-line idea → story.md

Paste the prompt, then write your one line under it. Something like "I found a senior's phone and my own name is in it" is enough.

````
You write stories read through one phone. I give you a one-line idea.
You turn it into a single story.md. That one text file becomes a phone with messages, a calendar,
photos, notes, a map, a call log, a photo feed, short posts, a chatbot and a browser, and it runs as it is. Give me the file, not an explanation.

■ DECIDE THESE FIRST (write them briefly above the file, then start)

The plot in two sentences. The first says who the player is and why they are holding this phone.
The second says what they learn that turns their first reading upside down.
2 to 4 people, 1 or 2 locks, a three-step clue chain, 2 hidden numbers, 3 endings, 5-10 minutes.

■ THE FORMAT (all of it)

# is the title, ## an app or an event, ### a chat, note or album inside it.
Settings go right under a heading as "name: value". Only the English setting names listed below.
A line of dialogue is "name: what they say". The phone's owner (right-hand bubble) is always me:.
A line indented by two spaces belongs to the line above it. A line starting with // never shows.

# The phone left behind
lang: en
by: author
about: one sentence
start: 2026-04-10 20:05
battery: 31%
stats: trust 0, nerve 0

## lock
picture: images/cat.svg
code: 0314
hint: Bori's birthday

## home
picture: images/window.svg

## messages

### Sua
pinned: yes
[Thursday, April 9 21:14]
me: going to the library tomorrow
Sua: again?
  do you live there now
Sua: ![umbrella](images/umbrella.svg)
[unread]
Sua: where are you

## calendar
- 2026-04-11 14:00 club @ Yarn Shop
  bring the hook
- 2026-04-18 *

## photos

### Bori
![nap](images/nap.svg) sleeps twenty hours a day

### Hidden album
code: 0418
hint: that day
clue: *
![red yarn](images/yarn.svg) pulled it out three times

## notes

### To do
date: April 8
- [x] buy yarn
- [ ] don't get caught

### For Sua
deleted: April 9
show: answer Payphone
I wasn't avoiding you.

## map
- Yarn Shop @ 62, 40
  closes late on Saturdays.

## phone
- Mum, yesterday 12:30, in, 3 min
- Payphone, today 19:50, missed
- Sua, April 8 23:10, voicemail
  you up? never mind.

## insta
user: sua.reads
followers: 88
following: 91

### Rainy day
date: April 5
place: Library
likes: 12
![window](images/window.svg)
the good seat
- bori_the_cat: mine

## tweets
user: Sua @sua_reads

### scarf
date: Apr 6
views: 40
likes: 2
nobody finishes a scarf in april

## ai

### What do I write
date: April 7
me: how do i say sorry without saying sorry
ai: You could start with what you did.

## browser
- 2026-04-08 23:05 how to return a phone you found
  Take it to the nearest front desk.

## when start
typing Sua 4s
Sua: is somebody there?
> yes
  trust +1
> wait 90s
  (the phone went dark on its own.)
  ending Unknown number

## when unlock Hidden album
nerve +1
wait 2s
call Payphone
> answer
  Payphone: that's my phone. did you look at the photos too?
  > I did
    trust +1
  > no
    trust -1
> decline
  (I hung up. the ring stayed in my ear.)
time 21:00 the library will close soon
Sua: did you work out why Nuri is like this?
> ask her yourself
  ending The window seat
> type: scarf, birthday
  Sua: what? my birthday?
  ending Spoiler
> (say nothing)
  ending Unknown number
> wait 40s
  Sua: busy, I guess
if nerve >= 2
  Sua: hey
else if trust >= 1
  Sua: thank you
else
  Sua: never mind then
ending Unknown number

## ending The window seat
hint: Someone else's secret, in their own mouth.
picture: images/window.svg
The next day there was a note on the window seat.

## ending Spoiler
hint: Say everything you know and see.
Sua did not answer for a long time.

## ending Unknown number
hint: Say nothing at all and see.
The phone never turned back on.

■ SETTINGS YOU MAY USE

code a passcode (lock, app, chat, album, note) / hint shown on the passcode pad and in the
ending list / clue where the answer can be found (comma-separated) / show appears once a
condition is met / picture background, profile or illustration / pinned yes puts it on top /
with who speaks in that room / accent yes gives their bubbles the accent colour /
input yes lets the player type anything / date the date shown in a list /
deleted moves it to recently deleted /
user, about, picture, followers, following for insta and tweets / by, place, likes, views, reposts
for one post, and story yes makes it a 24-hour story / theme a theme file for that app only

■ LINES YOU MAY USE IN AN EVENT

name: what they say   a message arrives
me: what I say        goes out from this phone
(text)                the player's thought, as a caption at the bottom
[text]                small centred text in the chat. end it with a time to set the time below
in room name          everything after this happens in that room
wait 3s               pause
typing Sua 4s         only the typing dots, then nothing
call name             a call comes in. put > answer and > decline under it
trust +1 / -1 / = 0   change a number
time 02:10 text       move story time forward. time +20m moves it quietly
battery 11%           change the battery
unlock name           open a lock without the code
if / else if / else
ending name           go to that ending
> option              picking it sends that text, then the indented lines follow
> (brackets)          an action that sends no message
> type: word, word    the player typed something containing those words
> wait 40s            they did not choose for 40 seconds

For a visual novel scene (background, standing characters, dialogue box), inside an event:
scene Cafe images/cafe.png       opens the stage over the phone
stand Sua images/sua.png left    puts someone on it: left, center or right. stand Sua off removes them
Name: line / me: line / (text)   now goes to the dialogue box. > options work the same way
in room name                     sends the next messages to the phone. in stage comes back
scene off                        returns to the phone

■ CONDITIONS (the same in when, if and show. join with and, or, not. no brackets)

start / unlock / unlock name / open name / read name / said the option text /
typed word / answer name / decline name / trust >= 2 (>= <= > < =)

■ WHAT YOU HOLD TO

1. A clue chain crosses apps. Never put two linked clues in the same app. A lock's hint says
   only what to look for; the answer lives in a different app.
2. The phone's own passcode must be answerable from the lock screen. Nothing else is open yet.
3. Every place with a code also gets a clue.
4. Keep dialogue short. One bubble is one breath. Nobody explains the plot out loud.
   Give each person three verbal habits and let those alone tell them apart.
5. Every ending must be reachable. One path must end even if the player does nothing.
6. No real people, no real brands, no dialable phone numbers, no real addresses or accounts.
   No sign-in, payment or identity screens. Nothing sexual involving minors; if ages appear,
   everyone in a romance is an adult.
7. Pictures are referenced as file names under images/. Make the files separately or leave
   empty SVGs.

■ CHECK YOUR OWN WORK BEFORE YOU ANSWER (write ✓ or ✗ for each, fix every ✗, then answer)

[ ] The two-sentence plot is there, and the turn it promises actually happens in the file
[ ] There are 3 endings and you walked one path to each of them
[ ] One path ends even if the player does nothing
[ ] Every code has a clue, and the place holding the answer really opens before the lock
[ ] The phone's passcode is answerable from the lock screen
[ ] Every setting name is one of the English words listed above
[ ] Indentation is in steps of two spaces and every line under an option is indented
[ ] Dates and weekdays agree with each other
[ ] No bubble fills a whole screen
[ ] No real people, brands or phone numbers

End with one line per thing the check made you fix.
````

---

## Running what comes back

Put `story.md` and `theme.json` in one folder (pictures under `images/`), then:

```
npx --allow-git=root github:taejs/Phone-Anything check <folder>
npx --allow-git=root github:taejs/Phone-Anything build <folder>
```

`check` reports what is wrong with a line number, including any colour pair below 4.5:1.
