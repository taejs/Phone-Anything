# 빈집
lang: ko
start: 2026-05-06 19:00
about: 빈집에서 전화가 온다. 놓치면 통화 기록을 보자.
## phone
- 관리인, 18:50, missed
- 관리인, 19:00, voicemail
  show: decline 관리인
  빈집이라길래 들어왔는데요.
  소파에서 누가 코를 골아요.
## when start
call 관리인
> answer
  관리인: 소파에서 코 고는 분이세요?
## when answer 관리인
wait 5s
ending 통화
## when open phone/관리인#2
ending 녹음
## ending 통화
hint: 전화를 받는다.
나는 소파에서 일어났다.
## ending 녹음
hint: 부재중 기록을 본다.
내 코골이가 배경에 깔려 있었다.
