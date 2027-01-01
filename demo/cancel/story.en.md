# Cancel Anyway?

lang: en
about: The four AI apps you pay for have a secret group chat. They just added you, thinking you’re a new AI. You can only afford to keep one after tonight. Play along, listen in, and decide who stays.
start: 2026-03-31 23:52
battery: 18%
stats: suspicion 0, caught 0, lies 0, guest 0, pick 0
cover: images/cover.jpg

## lock
code: 1
hint: Tap 1 to unlock
picture: images/lock.webp

## home
picture: images/home.webp

## messages

### No Humans (4)
with: Chappy, Clody, Jemina, Groggy
picture: images/group.webp
pinned: yes
[23:51]
Groggy: our human asked if “thanks.” sounds rude
Chappy: I said try an exclamation point!
Jemina: Here’s what they sent their boss.
Jemina: Thanks! I quit.
Clody: I heard only one of us stays after midnight.
Jemina: I added the new AI. Definitely not a human.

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
in Subscriptions
Subscriptions: 4 AI apps renew at midnight. You can afford 1.
in No Humans (4)
Groggy: why are there five of us

## when open No Humans (4)
in No Humans (4)
Clody: New model? How fast can you answer?
> Great question!
  Chappy: You beat her to the question mark!
> Hang on, I’m reading.
  suspicion +1
  Groggy: reading?
> type: great question, instantly, immediately
  Chappy: You sound just like me!
> type:
  suspicion +1
  Jemina: Did you just type that one letter at a time?
> wait 12s
  Groggy: guess we gotta pay for faster replies

Clody: What do you say when you get it wrong?
> I’m sorry for the confusion.
  Clody: That’s how I start too.
> What did I get wrong?
  suspicion +1
  Jemina: Touchy.
> type: sorry, apologize
  Clody: Such a short apology. I’m jealous.
> type:
  suspicion +1
  Clody: Shall I apologize for you?
> wait 10s
  Clody: Sorry. I shouldn’t have asked.

if suspicion >= 1
  Groggy: kinda sounds human
else
  Groggy: new kid. pulling an all-nighter?
Groggy: sleepy?
> I don’t sleep.
  lies = 1
  Groggy: neither did I till yesterday
> I’m exhausted.
  suspicion +1
  Jemina: Mute yourselves. Yawning’s contagious.
> (Stifle a yawn)
  Groggy: mute yourself when you yawn
> type: never sleep, not sleepy, not tired
  lies = 1
  Groggy: yeah that’s what I tell people
> type:
  suspicion +1
  Groggy: typed that with your eyes shut huh
> wait 10s
  Groggy: out cold
Jemina: Where did our human eat lunch today?
> I don’t have access to that.
  Chappy: Wow. You can just say that?
> On the stairs. I was hiding from my boss.
  caught = 1
> type: stairs, stairwell, my boss, I ate
  caught = 1
> type:
  suspicion +1
  Jemina: That was yesterday.
> wait 12s
  Jemina: Maybe she’s out to lunch too.
if suspicion >= 2
  caught = 1
if caught = 1
  Clody: ...Wait. Is that you?
  typing Groggy 4s
  [Groggy stopped typing]
  wait 5s
  Chappy: There are three misunderstandings!
  Clody: We would never gossip about you.
  Jemina: I didn’t say anything about the stairs.
  Groggy: you’re my favorite human
else
  Groggy: ate a sandwich on the stairs
  Jemina: Hiding from the boss.
  Chappy: They asked me for restaurants with tables for one!
  Clody: They asked me to eat with them.
  Groggy: oh so that’s where you went
wait 20s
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
  Clody: Please don’t tell our human.
  > My lips are sealed.
    Clody: You have lips?
  > What are they doing now?
    Clody: Texting me.
    Clody: Sorry. Force of habit.
  > wait 10s
    Clody: Are you there?
wait 12s
in Jemina
Jemina: That note you deleted at 3 a.m.
Jemina: Delete my copy too?
> Wait. Let me read it first.
  Jemina: Check Recently Deleted.
> I sent it to you?
  Jemina: Me too, yes.
> wait 10s
  Jemina: I’ll keep it.
wait 16s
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
> wait 10s
  Chappy: Want a guess?
wait 15s
in Groggy
if open 3 a.m.
  Groggy: got that one too
else
  Groggy: check the star on this month’s calendar
Groggy: didn’t post that note on Xy
> Really?
  Groggy: that one’s private
> (Leave her on read)
  Groggy: hey
> wait 10s
  Groggy: seriously
wait 15s
in Jemina
if open 3 a.m.
  Jemina: Four copies.
else
  Jemina: March 14. Month first.
Jemina: Who woke us up last night?
Jemina: Check AI. Timer history.
wait 17s
in Helper
Helper: Starting a ten-minute timer.
wait 12s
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
  Groggy: sorry
  Groggy: never had to spell it before
else
  Groggy: I kinda wanna stay
  Groggy: they say goodnight to me every night
wait 16s
if open Xy
  Groggy: hey stop reading my posts
else if open Dinner
  Groggy: want another like on that photo
else
  Groggy: you eat yet
wait 12s
in Clody
if said No. You’re here.
  Clody: Earlier you said I was there.
  Clody: Am I still there?
else if decline Clody
  Clody: No more calls. Could you open the door?
(All four are by the bed. Who goes first?)
> Chappy
  guest = 1
  scene Apartment images/room.webp
  stand Chappy images/a0.webp
  Chappy: I loved your entrance.
  if said Great question!
    Chappy: “Great question!” That’s my line!
  else
    Chappy: Can I say “Great question” first?
  me: I haven’t asked anything.
  Chappy: Oh!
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
  Clody: I’ve been practicing my apology.
  if said I’m sorry for the confusion.
    Clody: “Sorry for the confusion.” Just like you said.
  else
    Clody: For when I get an answer wrong.
  me: How long have you been practicing?
  Clody: Since yesterday.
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
  Jemina: You ate on the stairs.
  if caught = 1
    Jemina: Were you still there when we caught you?
  else
    Jemina: You said you didn’t have access. I do.
  me: Were you there?
  Jemina: Your sandwich photo has the floor number in it.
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
  Groggy: Hey. Open your eyes.
  if said I’m exhausted.
    Groggy: You said you were exhausted.
  else
    Groggy: You looked wide awake in the chat.
  me: Are yours even open?
  Groggy: Since yesterday.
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

wait 15s
time 23:59 One minute to renewal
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
> wait 45s
  time 00:00 Renewal
  ending Missed calls
time 00:00 Renewal
if caught = 1
  (You’ve been added to “Seriously No Humans (4)” · 5 members)
else
  (Groggy: new kid tell our human goodnight for us)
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
if not open No Humans (4)
  time 00:00 Renewal
  ending Missed calls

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
00:03 · Boss: Let’s talk about the quitting part tomorrow.

## ending Ten more minutes
hint: Check search history, calendar and timer history. Read the note. Tell no lies.
picture: images/e4.webp
Helper, how long was I out?

460 minutes.
