# Left Behind

lang: en
by: Phone-Anything
about: Someone left a phone at the window seat in the library. To give it back, you will have to look inside. A little.
start: 2026-04-10 20:05
battery: 31%
stats: trust 0, nosy 0

## lock
picture: images/cat.svg
code: 0314
hint: Barley's birthday

## home
picture: images/window.svg

// ----- What was already on the phone -----

## messages

### Sua
pinned: yes
[Wednesday, April 8 23:02]
Sua: why are you so busy lately
me: just stuff
Sua: ![Umbrella](images/umbrella.svg)
Sua: this is yours right? you left it at my place
[Thursday, April 9 21:14]
Sua: movie on saturday?
me: saturday's kind of...
Sua: again?
  you said that last week
[unread]
[Friday, April 10 18:40]
Sua: are you avoiding me

### Knit club
with: Owner, Eunjae
[Tuesday, April 7 19:20]
Owner: Doors open at 2 on Saturday
Eunjae: I'm doing gloves this time
me: I'm coming to finish the scarf
Eunjae: the red one? finally?
me: haha yes. one week left

### Mom
[Thursday, April 9 12:31]
Mom: Did you eat
me: yes
Mom: Send a picture
me: I really did

## calendar
- 2026-03-14 Barley's birthday
  Tuna cake. I blew out the candle for her.
- 2026-04-04 14:00 Club @ Yarn shop
- 2026-04-11 14:00 Club @ Yarn shop
  Last chance. Has to be done today.
- 2026-04-18 ★
- 2026-04-21 Library books due

## photos

### Barley
![Nap](images/nap.svg) Twenty hours a day
![Window seat](images/window.svg) My usual spot

### Hidden album
code: 0418
hint: The day
clue: ★
![Red yarn](images/yarn.svg) Started over three times
![Scarf](images/scarf.svg) Will it fit Sua? Should have measured with the umbrella strap.

## notes

### To do
date: April 8
- [x] Buy yarn (red)
- [x] Practice the knit stitch
- [ ] Finish the edge
- [ ] Don't get caught

### Lies so far
date: April 9
Said I was busy. Twice.
Said I had plans on Saturday. Half true.

Ten more days and I can stop.

### To Sua
deleted: April 9
show: answer Payphone
I'm not avoiding you.
I just know I'd smile and give it away.

## map
- Yarn shop @ 66, 30
  Opens at two on Saturdays.
- Library @ 34, 58
  Second floor, by the window. Closes at 21:00.

## phone
- Mom, April 9 12:35, in, 3 min
- Sua, April 9 23:10, voicemail
  You asleep? Never mind if you are. It's just been a while since I heard your voice.
- Yarn shop, April 4 13:52, out, 1 min

// ----- What happens -----

## when start
wait 2s
Sua: nuri where did you leave your phone
Sua: if you found this phone, please write back
> It was at the window seat in the library
  trust +1
  Sua: oh thank god. thank you
> Who is this?
  Sua: a friend of the owner. they don't have a phone right now, so, me
> (Drop it in the lost and found)
  (The screen lit up once more, then went dark.)
  ending Lost and found
Sua: I don't know the code either. they only told me it's the cat's birthday

## when unlock
wait 5s
Sua: did it open?
Sua: then can I ask you one thing
typing Sua 3s
Sua: I think Nuri's been avoiding me. if you see why, tell me
> It's not my phone. I'd rather not
  trust +1
  Sua: right. sorry
> I'll take a look
  nosy +1
  Sua: thank you, really

## when read Sua
(Are you avoiding me. It had been sitting there unread.)

## when unlock Hidden album
nosy +1
wait 2s
call Payphone
> answer
  Payphone: Hello? That's my phone you've got!
  Payphone: Did you, um. Did you see the photos?
  > I did. It's good knitting
    trust +1
    Payphone: Oh no. Please don't tell Sua. I mean it
  > No
    Payphone: Good. I mean, never mind
  Payphone: I'll be there before they close. The window seat, right?
> decline
  (You hung up. The ringing stays in your ears.)
battery 12%
time 20:50 The library is about to close
Sua: hey, did you find out what's going on with Nuri?
if nosy >= 2
  Sua: you're slow to answer. you saw something
> Ask Nuri yourself
  Sua: ...okay. I will
  ending The window seat
if trust >= 2
  > Nuri isn't avoiding you. Give it a few days
    Sua: okay. I'll trust you on that
    ending The window seat
if open Scarf
  > Nuri is knitting a scarf
    ending Spoiler
> type: scarf, birthday, knit
  Sua: what? wait
  ending Spoiler
> type:
  Sua: what does that mean?
  ending The window seat

## when unlock
wait 150s
if not unlock Hidden album
  Sua: where should I come to pick it up?
  > I'll hand it over in front of the library
    ending The window seat
  > (Hold on to it a little longer)
    nosy +1

// ----- Endings -----

## ending The window seat
hint: Some secrets should come from their owner.
picture: images/window.svg
The person who took the phone back bowed three times.

On April 18 there was a note on the window seat.
"If you see someone in a red scarf, that's us."

## ending Spoiler
hint: What if you tell everything you found?
picture: images/scarf.svg
Sua didn't write back for a long time.

"I'll pretend I didn't hear that. I need to go practice my surprised face."

## ending Lost and found
hint: You could also not turn it on.
Behind the glass of the lost and found, the screen lit up a few more times.
You never learned whose it was.
