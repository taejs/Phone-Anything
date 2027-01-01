# Last percent
lang: en
start: 2026-05-06 19:00
about: One outlet. Two phones.
battery: 2%
## messages
### Kit
Kit: Found the charger.
## when start
battery 1%
Kit: Ten seconds. Yours or mine?
> Mine
  battery 3%
  ending Generous
> wait 10s
  battery 0%
  ending Blackout
## ending Generous
hint: Reply first.
Kit used my phone to call his mother.
## ending Blackout
hint: Let ten seconds pass.
Kit used the last outlet for the rice cooker.
