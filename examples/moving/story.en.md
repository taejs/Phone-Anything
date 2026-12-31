# Moving Day

lang: en
by: Phone-Anything
about: Haram's phone buzzes on the seat of the moving truck. Haram is in the next car.
start: 2026-03-02 14:20
battery: 47%

// Every app here wears its own theme. Delete the theme: lines and the whole phone goes back to one theme.
// phone has no theme:, so it follows the theme of the phone.

## home
picture: images/boxes.svg

## messages
theme: themes/yuja.json

### Mover
[Sunday, March 1 18:05]
Mover: we'll be there at two tomorrow
Mover: twenty-two boxes, right?
me: yes, and one plant

### Landlady
[Saturday, February 14 15:40]
Landlady: Please never ring the bell here
Landlady: I told you why, yes?
me: yes, I wrote it down in my notes

## calendar
theme: themes/stationery.json
- 2026-02-14 15:00 First visit @ New place
- 2026-03-02 14:00 Moving @ New place
- 2026-03-03 Change address

## photos
theme: themes/night-sea.json

### Third floor
![Front door](images/door.svg) There is tape over the bell
![Plant](images/plant.svg) This corner gets the sun

## notes
theme: themes/typewriter.json

### Moving list
date: March 1
- [x] Number the boxes
- [x] Water the plant
- [ ] Pick up the rice cakes

### House rules
code: 0214
hint: First visit, month and day
clue: First visit
date: February 14
Do not ring the bell.
She naps from two to four.
After four she comes down herself.

## map
theme: themes/morning-paper.json
- Old place @ 24, 70
  Half underground. You can see shoes from the window.
- New place @ 66, 28
  Third floor. No elevator.

## phone
- Haram's new number, today 14:11, missed
- Rice cake shop, today 10:02, out, 1 min

## when start
(Haram left this phone behind. It isn't even locked.)
Mover: we're here
Mover: my guy wants to ring the bell, ok?
> Sure, go ahead
  Mover: ok
  ending The bell
if open House rules
  > Don't. She's asleep
    Mover: oh wow, close one
    Mover: we'll go up on tiptoe
    ending A quiet move
> wait 90s
  Mover: ok, ringing it
  ending The bell

## ending A quiet move
hint: What if you read the notes first?
picture: images/plant.svg
Twenty-two boxes went up without a footstep.
At four the door on the third floor opened.

"All done? There's cold rice punch."

## ending The bell
hint: What if you answer right away?
picture: images/door.svg
The bell rang once and every dog on the street answered.
You left the rice cakes on the door handle.
