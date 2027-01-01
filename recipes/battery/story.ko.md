# 마지막 1퍼센트
lang: ko
start: 2026-05-06 19:00
about: 콘센트는 하나. 폰은 두 대.
battery: 2%
## messages
### 선우
선우: 충전기 찾았어.
## when start
battery 1%
선우: 10초 안에 골라. 내 폰이야 네 폰이야?
> 내 폰
  battery 3%
  ending 양보
> wait 10s
  battery 0%
  ending 암전
## ending 양보
hint: 먼저 답한다.
선우는 내 폰으로 자기 엄마한테 전화했다.
## ending 암전
hint: 십 초를 넘긴다.
선우가 마지막 콘센트에 밥솥을 꽂았다.
