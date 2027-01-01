# Two seats
lang: en
start: 2026-05-06 19:00
about: I have a ticket. Where am I sitting?
stats: trust 0
## messages
### Mae
Mae: Coming to my show?
## when start
Mae: Last time you got my name wrong.
> Sorry, Mae
  trust +1
> Sorry, May
Mae: Will you stay till the end?
> Through the curtain call
  trust +1
> Until the last bus
if trust >= 2
  ending Front row
else
  ending Back row
## ending Front row
hint: Win her over twice.
Flowers waited by the seat with my name on it.
## ending Back row
hint: Miss a beat.
A broom by the exit had my name on it.
