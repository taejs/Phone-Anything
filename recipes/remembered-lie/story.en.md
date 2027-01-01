# Business trip
lang: en
start: 2026-05-06 19:00
about: Jo wants help moving tonight.
## messages
### Jo
Jo: Help me move tonight?
## when start
Jo: Where are you?
> Away on business
> At home
time +20m
Jo: I’m outside your place.
Jo: I can hear you singing in the bar downstairs.
if said Away on business
  Jo: Funny. Your hotel sounds like our karaoke bar.
  ending Encore
else
  Jo: Let’s start with the fridge.
  ending Backache
## ending Encore
hint: Lie.
Jo unplugged my mic.
## ending Backache
hint: Tell the truth.
Jo’s new place is my place.
