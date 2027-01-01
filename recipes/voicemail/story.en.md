# Empty house
lang: en
start: 2026-05-06 19:00
about: A call from an empty house. Miss it and check the call log.
## phone
- Caretaker, 18:50, missed
- Caretaker, 19:00, voicemail
  show: decline Caretaker
  You said the house was empty.
  Someone’s snoring on the sofa.
## when start
call Caretaker
> answer
  Caretaker: Are you the one snoring on the sofa?
## when answer Caretaker
wait 5s
ending Live
## when open phone/Caretaker#2
ending Recording
## ending Live
hint: Pick up.
I sat up on the sofa.
## ending Recording
hint: Check the call log.
I could hear myself snoring in the background.
