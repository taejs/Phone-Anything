# The Folded Page

lang: en
by: Phone-Anything
about: A used bookshop closes in three days. Two people keep talking to you while you pack the last box.
start: 2026-11-18 16:00
battery: 62%
cover: images/cover.jpg
stats: Seri 0, Dogyeom 0

// This example moves between a stage and the phone. scene walks on, scene off goes back to the phone.
// On stage, a line like in Seri still sends the message to the phone.

## messages

### Seri
[Tuesday, November 17, 21:10]
Seri: I'll be there at four tomorrow.
Seri: Twenty-two boxes, right.
me: yes that's right

### Dogyeom
[Thursday, November 12, 23:40]
Dogyeom: Didn't make it tonight.
Dogyeom: You kept the corner seat.
me: always do

## notes

### Order book
date: November 10
The notebook for standing orders only.
One copy of the book of the week, two years.
All picked up but the fourth week of July.
The pickup column has a number, no name.
Last four: 7014.

### How to close the shutter
date: November 2
Hook the left side first.
Two pulls when it rains.

## when start
scene The Folded Page images/shop.webp
(In three days a different sign hangs here.)
stand Seri images/seri-calm.webp right
Seri: Twenty-two.
Seri: Boxes. That was your count yesterday.
me: I packed two more today.
Seri: Twenty-four.
(She has come in every day since her uncle's funeral.)
> count with her
  Seri +1
  Seri: I can count alone.
  me: Two of us, no mistakes.
  stand Seri images/seri-warm.webp right
  Seri: Twenty-four. It checks out.
> go back to the counter
  Seri: Fine.
wait 2s
(The bell I hung on the door went off.)
stand Dogyeom images/gyeom-calm.webp left
Dogyeom: Still open.
me: Until Friday.
Dogyeom: Ah. Friday.
Dogyeom: The corner seat, is it.
> clear the seat for him
  Dogyeom +1
  stand Dogyeom images/gyeom-shy.webp left
  Dogyeom: I should have cleared it.
> open the order book
  Dogyeom: You're busy.
wait 2s
time 2026-11-19 20:40 Thursday night, two days left
scene The Folded Page images/night.webp
stand Seri off
stand Dogyeom images/gyeom-calm.webp center
(With the lights off every spine is the same colour.)
Dogyeom: About that book.
Dogyeom: The one that changed weekly.
me: The book of the week.
Dogyeom: Do you know who bought them.
in Seri
Seri: I'm heading off.
Seri: Key is on the counter.
in stage
(It is all in the order book. Second shelf under the counter.)
scene off

## when open Order book or read Seri
scene The Folded Page images/night.webp
stand Dogyeom images/gyeom-calm.webp center
Dogyeom: That took a while.
if open Order book
  > Last four, 7014
    Dogyeom +1
    stand Dogyeom images/gyeom-shy.webp center
    Dogyeom: Ah.
    Dogyeom: Then you know.
    me: Two years.
    Dogyeom: Nowhere else to go after a night shift.
> I wouldn't know
  Dogyeom: Of course. How would you.
> Why skip the fourth week of July
  Dogyeom: I was in a hospital bed that week.
  Dogyeom: No, forget it. It was nothing.
wait 2s
Dogyeom: What time do you close tomorrow.
me: Nine.
Dogyeom: Then I'll come at half eight.
time 2026-11-20 21:10 Friday night, the last one
scene Outside the shop images/alley.webp
stand Dogyeom off
(The rain doubled in volume the moment the shutter came down.)
stand Seri images/seri-calm.webp left
stand Dogyeom images/gyeom-calm.webp right
Seri: All twenty-four are loaded.
Dogyeom: Where is anyone going in this.
Seri: The roof. My uncle smoked up there.
(There is one umbrella.)
> give it to Seri
  Seri +1
  stand Seri images/seri-warm.webp left
  Seri: And you.
  me: I'll run.
> give it to Dogyeom
  Dogyeom +1
  stand Dogyeom images/gyeom-shy.webp right
  Dogyeom: I'm fine, really.
> all three under it
  Seri: Tight.
  Dogyeom: Tight.
scene The roof images/roof.webp
(From up here our sign shows only its back.)
Seri: The letters run backwards from here.
Dogyeom: So they do.
(Go down now and the door stays shut.)
if Seri >= 2
  > follow Seri
    ending The third case
if Dogyeom >= 2
  > wait for Dogyeom
    ending Night shift
if open Order book
  > leave the order book
    ending The folded place
> go down first
  ending The last box
> wait 50s
  ending The last box

## ending The third case
hint: If you don't leave the counting to one person.
picture: images/shop.webp
Seri never gave the storeroom key back.

"I didn't sell the third case. That one I have to count myself."

Three months later a sign hung in the same place. One letter longer.

## ending Night shift
hint: If you keep the corner seat open.
picture: images/night.webp
Dogyeom came at half eight. He paid full price for the last book.

"What's the book of the week?"

We settled on sending one a week, timed to the end of a night shift.

## ending The folded place
hint: If you leave what you know where you found it.
picture: images/roof.webp
The order book stayed on the second shelf under the counter.

A text came from a number ending 7014. One photo, nothing else. The fourth week of July, shelved in a hospital room.

I never asked who had brought it.

## ending The last box
hint: If you take the rain and go down first.
picture: images/alley.webp
The shutter needed two pulls. Exactly as the note said.

The bus window fogged up. I thought about writing something and didn't.
