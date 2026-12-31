# 이사 가는 날

lang: ko
by: Phone-Anything
about: 이삿짐 트럭 조수석에서 하람의 폰이 울린다. 하람은 다음 차를 타고 온다.
start: 2026-03-02 14:20
battery: 47%

// 앱마다 다른 테마를 입힌 예제다. 앱 제목 아래의 theme: 줄만 지우면 폰 전체가 한 테마로 돌아간다.
// phone에는 theme:가 없다. 그래서 폰의 기본 테마를 따른다.

## home
picture: images/boxes.svg

## messages
theme: themes/yuja.json

### 실장님
[3월 1일 일요일 18:05]
실장님: 내일 두 시에 도착이요
실장님: 짐은 스물두 상자 맞죠?
me: 네 화분 하나 추가요

### 집주인
[2월 14일 토요일 15:40]
집주인: 우리 집은 벨 누르면 안 돼요
집주인: 왜 그런지는 아까 얘기했죠?
me: 네 메모에 적어 뒀어요

## calendar
theme: themes/stationery.json
- 2026-02-14 15:00 처음 간 날 @ 새집
- 2026-03-02 14:00 이사 @ 새집
- 2026-03-03 전입신고

## photos
theme: themes/night-sea.json

### 3층 집
![현관](images/door.svg) 벨에 테이프가 붙어 있다
![화분](images/plant.svg) 해가 잘 드는 자리

## notes
theme: themes/typewriter.json

### 이삿날 할 일
date: 3월 1일
- [x] 상자에 번호 쓰기
- [x] 화분 물 주기
- [ ] 떡 찾기

### 새집 규칙
code: 0214
hint: 처음 간 날
clue: 처음 간 날
date: 2월 14일
벨 누르지 말 것.
할머니 낮잠 두 시부터 네 시.
네 시 넘으면 직접 나오신다고 함.

## map
theme: themes/morning-paper.json
- 살던 집 @ 24, 70
  반지하. 창밖으로 신발이 보인다.
- 새집 @ 66, 28
  3층. 엘리베이터 없음.

## phone
- 하람 새 번호, 오늘 14:11, missed
- 떡집, 오늘 10:02, out, 1분

## when start
(하람이 두고 간 폰이다. 잠겨 있지도 않다.)
실장님: 도착했어요
실장님: 기사님이 벨 누르신다는데 괜찮죠?
> 네 누르세요
  실장님: 네~
  ending 벨 소리
if open 새집 규칙
  > 누르지 마세요. 할머니 주무세요
    실장님: 아이고 큰일 날 뻔했네
    실장님: 살살 올릴게요
    ending 조용한 이사
> wait 90s
  실장님: 그럼 누를게요
  ending 벨 소리

## ending 조용한 이사
hint: 적어 둔 말을 먼저 읽으면.
picture: images/plant.svg
상자 스물두 개가 발소리 없이 올라갔다.
네 시가 되자 3층 문이 열렸다.

“다 됐수? 식혜 있는데.”

## ending 벨 소리
hint: 묻는 말에 바로 답하면.
picture: images/door.svg
벨이 한 번 울리자 골목의 개가 모두 대답했다.
떡은 문고리에 걸어 두고 왔다.
