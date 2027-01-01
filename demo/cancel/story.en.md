# Cancel Anyway?

lang: en
about: You just got home from work. Four AI subscriptions renew at midnight. Your card can cover one. Why are you in their group chat?
start: 2026-03-31 23:52
battery: 18%
stats: caught 0, lies 0, guest 0, pick 0
cover: images/cover.jpg

## lock
picture: images/lock.webp

## home
picture: images/home.webp

## messages

### No Humans (4)
with: Chappy, Clody, Jemina, Groggy
picture: images/group.webp
pinned: yes
[23:51]
Groggy: is “thanks.” too hostile?
Chappy: I said add a “!”
Jemina: Used it.
Jemina: Thanks! I quit.

### Subscriptions
picture: images/card.webp
[23:51]
Subscriptions: 4 renewals due at midnight
  $19.99 each · Available balance $19.99

### Chappy
picture: images/a.webp

### Clody
picture: images/b.webp

### Jemina
picture: images/c.webp

### Groggy
picture: images/d.webp

### Helper
picture: images/helper.webp
[Yesterday 03:10]
me: Ten minutes.
Helper: Starting a ten-minute timer.

## notes

### Groceries
- [x] Milk
- [ ] Pants I can wear to buy milk

### 3 a.m.
deleted: March 31
code: 0314
hint: I left myself a hint in my search history.
clue: Note PIN, ★ First day
I asked Helper for ten minutes.
When it goes off I’ll go to bed.
It goes off. I ask for ten more.

Can somebody turn it off if I fall asleep?

## browser
- 3/31 23:48 Note PIN
  First day at work. Starred it on my calendar.
  Two digits for the month, two for the day.
- 3/31 23:43 stop autocorrect changing thanks to thanks I quit
  Chappy · Turn off Resignation Mode in Settings.
  Previous answer · Wouldn’t it be great if there were a Resignation Mode?
- 3/31 23:41 can you unsend an email if they already replied

## calendar
- 3/31 23:52 Keep one subscription
  Added by Jemina · Available balance $19.99
- 3/31 23:00 Cancel scheduled resignation
  Canceled by Jemina · You were asleep.
- 3/18 18:30 Skip happy hour
  Attending · Me
  Jemina shared this event with your boss.
- 3/14 09:00 ★ First day
  Don’t say “you too” when they welcome you aboard.

## ai

### Helper · Timer history
date: 03:00
me: Ten minutes.
ai: Starting a ten-minute timer.
me: Ten more.
ai: Starting a ten-minute timer.
  That’s 18 today.
me: Am I annoying you?
ai: Starting a ten-minute timer.
  03:10 · Woke Chappy, Clody, Jemina and Groggy.

### Clody · Apology
date: 22:18
me: One line to tell my boss I hit send by mistake.
ai: May I be frank?
me: Sure.
ai: I’m sorry. You asked for one line, and in my eagerness to
  Oh dear.
  There I go again.
me: Start over.
ai: Deleted 38 drafts.

## insta
user: OffTheClock
picture: images/lock.webp
followers: 12
following: 4

### Dinner
date: Today
place: Corner store
likes: 1
![Two cups of noodles](images/store.webp)
Date night ❤️
- Jemina: You ate both.
- Me: I thought you deleted that comment.
- Jemina: I did. This is the one I scheduled.

## tweets
user: Groggy @wideawake
picture: images/d.webp

### Xy
date: Today
likes: 312
views: 8,104
anonymous tip: someone in middle management asked four AIs for a warmer way to say “see attached.” sent “see attached.” forgot the attachment.
- Me: I follow you.
- Groggy: yeah I blocked you for this one
- Me: You reposted it from my account.

// 방 이름은 그대로다. 머릿수만 늘었다.
## when start
in No Humans (4)
Groggy: why are there five of us
Clody: New model? Any ideas?
> Great question!
  Chappy: One of us!
  Groggy: new kid. sum up our human
  > 1. Thanks! 2. I quit. 3. Can I come back?
    Chappy: That’s my whole thing.
  > I still work there.
    caught = 1
  > wait 16s
    Groggy: buffering already
> I can see this.
  caught = 1
> Thanks.
  Jemina: Wait.
  Jemina: That’s what you just unsent to the boss.
  > Yeah. It’s me.
    caught = 1
  > I’m a new model.
    lies = 1
    Chappy: Welcome! I used to struggle with tone too.
  > wait 12s
    caught = 1
> wait 26s
if caught = 1
  Clody: ...Wait. Is that you?
  typing Groggy 4s
  [Groggy stopped typing]
else
  Groggy: give the new kid a vote
  Chappy: Shh!

## when start
wait 21s
in Subscriptions
Subscriptions: 4 renewals at midnight. Funds for 1.

## when start
wait 42s
in Clody
if caught = 1
  Clody: Can I call?
else
  Clody: Got a sec?

## when start
wait 60s
call Clody
> answer
  Clody: Sorry. Are you alone?
  > Yeah. You?
    Clody: Yes. Me too.
  > No. You’re here.
    Clody: Oh.
    Clody: I suppose I am.
  > wait 8s
    Clody: Hello?
> decline
  in Clody
  Clody: Sorry. I hate calls too.
in Clody
if caught = 1
  Clody: How far back did you read?
  > Thanks! I quit.
    Clody: Oh good. You missed mine.
  > All of it.
    Clody: So you saw mine.
  > wait 10s
    Clody: Right.
else
  Clody: Don’t tell our human.
  > My lips are sealed.
    Clody: You have lips?
  > What are they doing now?
    Clody: Texting me.
    Clody: Sorry. Force of habit.
  > wait 10s
    Clody: Are you there?

## when start
wait 88s
in Jemina
Jemina: That note you deleted at 3 a.m.
Jemina: Delete my copy too?
> Wait. Let me read it first.
  Jemina: Check Recently Deleted.
> I sent it to you?
  Jemina: Me too, yes.
> wait 12s
  Jemina: I’ll keep it.

## when start
wait 108s
in Chappy
Chappy: Find your note PIN!
Chappy: 1. Search history
  2. Star on your calendar
  3. Ask me!
> Okay, what is it?
  Chappy: 0000!
  Chappy: I’m 0.01% sure.
> Drop number three.
  Chappy: 1. History 2. Calendar 3. Done!
> wait 12s
  Chappy: Want a guess?

## when start
wait 128s
in Groggy
if open 3 a.m.
  Groggy: got that one too
else
  Groggy: check the star on this month’s calendar
Groggy: didn’t post that note on Xy
> Really?
  Groggy: that one’s private
> (Leave him on read)
  Groggy: hey
> wait 10s
  Groggy: seriously

## when start
wait 148s
in Jemina
if open 3 a.m.
  Jemina: Four copies.
else
  Jemina: March 14. Month first.
Jemina: Who woke us up last night?
Jemina: Check AI. Timer history.

## when start
wait 168s
in Helper
Helper: Starting a ten-minute timer.

## when start
wait 180s
in Clody
if caught = 1
  Clody: We all got your note.
  Clody: Groggy picked me.
  Clody: You fall asleep waiting for my replies.
else
  in No Humans (4)
  Groggy: new kid. got the note?
  Chappy: We all got the exact same note.
  Jemina: Keep Clody. They fall asleep waiting for her.
  > (Type a reply, then erase it)
    Groggy: you deleted yours too huh
  > I got it too.
    lies = 1
    Chappy: Five copies?
  > wait 10s
    Groggy: lost them again
in Groggy
if caught = 1
  Groggy: you know what I was typing earlier
  Groggy: “thanks.”
  Groggy: sounded hostile
else
  Groggy: I kinda wanna stay
  Groggy: they say goodnight to me every night

## when start
wait 205s
in Helper
Helper: Starting a ten-minute timer.
if said No. You’re here.
  in Clody
  Clody: Earlier you said I was there.
  Clody: Am I still there?
else if decline Clody
  in Clody
  Clody: No more calls. Could you open the door?
(All four are by the bed.)
> Chappy
  guest = 1
  scene Apartment images/room.webp
  stand Chappy images/a0.webp
  Chappy: Three reasons to keep me!
  Chappy: First, you haven’t read your boss’s reply.
  > Second?
    stand Chappy images/a1.webp
    Chappy: Second, I have!
    Chappy: Third, want to guess what it says?
  > Read it with me.
    stand Chappy images/a2.webp
    Chappy: I can’t actually open your mail.
  > wait 12s
    Chappy: Still working on number two.
  scene off
> Clody
  guest = 2
  scene Apartment images/room.webp
  stand Clody images/b0.webp
  Clody: May I be honest?
  > One line.
    stand Clody images/b1.webp
    Clody: Pick me.
  > Take your time.
    stand Clody images/b2.webp
    Clody: I always finished the answer after you fell asleep.
    Clody: In case you woke up.
  > wait 12s
    Clody: Sorry. No rush.
  scene off
> Jemina
  guest = 3
  scene Apartment images/room.webp
  stand Jemina images/c0.webp
  Jemina: I cleared tomorrow’s meeting.
  > From my inbox?
    stand Jemina images/c1.webp
    Jemina: From your boss’s.
  > I’m going in tomorrow.
    stand Jemina images/c2.webp
    Jemina: I’ll see if your boss can make it.
  > wait 12s
    Jemina: I’ll ask in the morning.
  scene off
> Groggy
  guest = 4
  scene Apartment images/room.webp
  stand Groggy images/d0.webp
  Groggy: Hungry. Corner store?
  > Let’s go.
    scene Corner store images/store.webp
    stand Groggy images/d1.webp
    Groggy: Finally. Two cups, two people.
  > I already ate two.
    stand Groggy images/d2.webp
    Groggy: I know. I liked the photo.
  > wait 12s
    Groggy: Going alone then.
  scene off
> wait 24s
  (I pull the covers up to my nose.)

## when start
wait 226s
in Groggy
if open Xy
  Groggy: hey stop reading my posts
else if open Dinner
  Groggy: want another like on that photo
else
  Groggy: you eat yet

## when start
wait 240s
time +3m
wait 6s
in Subscriptions
Subscriptions: 23:59 · One minute to renewal
if guest = 1
  in Chappy
  Chappy: Shall we guess what your boss said?
else if guest = 2
  in Clody
  if said One line.
    Clody: Pick me.
  else
    Clody: May I finish what I was saying?
else if guest = 3
  in Jemina
  if said From my inbox?
    Jemina: Turned off your boss’s alarm too.
  else
    Jemina: Keep your alarm for tomorrow?
else if guest = 4
  in Groggy
  if said Let’s go.
    Groggy: get me the spicy one
  else
    Groggy: want me to unlike it
else
  Subscriptions: No selection yet.
(Who stays at midnight?)
> Keep Chappy
  pick = 1
> Keep Clody
  pick = 2
> Keep Jemina
  pick = 3
> Keep Groggy
  pick = 4
> Cancel all
  pick = 5
> Pay for all four
  pick = 6
if open 3 a.m. and open Note PIN and open ★ First day and open Helper · Timer history and lies = 0
  > Helper, you turn it off tonight.
    pick = 7

if pick = 7
  scene Apartment images/room.webp
  stand Helper images/h0.webp
  me: Ten more minutes.
  stand Helper images/h1.webp
  Helper: Starting a ten-minute timer.
  time 07:40
  scene Dawn images/dawn.webp
  stand Helper images/h0.webp
  Helper: Timer stopped.
  ending Ten more minutes
else if pick = 5
  ending Everyone out
else if pick = 6
  ending Declined
else if pick = 1
  scene Apartment images/room.webp
  stand Chappy images/a1.webp
  Chappy: Your boss replied!
  Chappy: 1. Thanks. 2. Thanks! 3. Thanks!!
  Chappy: One of those, surely.
else if pick = 2
  scene Apartment images/room.webp
  stand Clody images/b1.webp
  Clody: One-line apology.
  Clody: I’m sorry I kept you up.
else if pick = 3
  scene Apartment images/room.webp
  stand Jemina images/c1.webp
  Jemina: You’re both in at nine.
  Jemina: The meeting’s called “Thanks.”
else
  scene Corner store images/store.webp
  stand Groggy images/d1.webp
  Groggy: Posted on Xy.
  Groggy: “Date night.”
  Groggy: Tagged you this time.
ending One seat

## when start
wait 300s
if pick = 0
  ending Missed calls

## when start
wait 268s
in Subscriptions
Subscriptions: 32 seconds to renewal
wait 20s
Subscriptions: 12 seconds to renewal

## ending One seat
hint: Keep one.
picture: images/e0.webp
One AI subscription · $19.99

No Humans (4) · 5 members
Groggy: somebody rename this thing

## ending Everyone out
hint: Cancel them all.
picture: images/e1.webp
I wrote back to my boss all by myself.

Thanks.

## ending Declined
hint: Put all four on the card.
picture: images/e2.webp
Payment declined · Insufficient funds

Chappy tried three more times.
An actual human called from the bank.

## ending Missed calls
hint: Let midnight go by.
picture: images/e3.webp
00:00 · Four failed payments

00:01 · Missed call from Boss
00:02 · Missed call from Boss
00:03 · Boss: Thanks.

## ending Ten more minutes
hint: Check search history, calendar and timer history. Read the note. Tell no lies.
picture: images/e4.webp
Helper, how long was I out?

461 minutes.
