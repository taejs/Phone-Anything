# Interview
lang: en
start: 2026-05-06 19:00
about: I know that face.
## messages
### Colleague
Colleague: Seen the interviewer yet?
## when start
scene Boardroom
stand Yu images/yu.svg left
Yu: Why do you want to work here?
in Colleague
Colleague: That’s the person you fired yesterday.
in stage
Yu: Yesterday I was in your chair.
> (Check the card)
  scene off
  in Colleague
  Colleague: What’s on the back?
  > See you tomorrow
    ending Reunion
## ending Reunion
hint: Read the back.
Tomorrow it’s my turn to interview Yu.
