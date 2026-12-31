# 접힌 페이지

lang: ko
by: Phone-Anything
about: 사흘 뒤면 문을 닫는 헌책방. 마지막 상자를 싸는 동안 두 사람이 자꾸 말을 건다.
start: 2026-11-18 16:00
battery: 62%
cover: images/cover.png
stats: 세리 0, 도겸 0

// 무대와 폰을 오가는 예제다. scene으로 무대에 들어가고 scene off로 폰에 돌아온다.
// 무대에서도 in 세리처럼 방 이름을 적으면 메시지는 폰으로 간다.

## messages

### 세리
[11월 17일 화요일 21:10]
세리: 내일 네 시에 갈게요.
세리: 상자 스물두 개 맞죠.
me: 네 맞아요

### 도겸
[11월 12일 목요일 23:40]
도겸: 오늘은 못 갔네요.
도겸: 구석 자리 비워 뒀죠.
me: 늘 비워 둬요

## notes

### 주문 장부
date: 11월 10일
단골 주문만 따로 적는 공책이다.
이번 주 책 한 권씩, 2년.
7월 넷째 주 빼고 다 나갔다.
받는 사람 칸에는 번호만 적혀 있다.
끝자리 7014.

### 셔터 내리는 법
date: 11월 2일
왼쪽 고리를 먼저 건다.
비 오는 날은 두 번 당긴다.

## when start
scene 접힌 책방 images/shop.webp
(사흘 뒤면 이 자리에 다른 간판이 걸린다.)
stand 세리 images/seri-calm.webp right
세리: 스물둘.
세리: 상자요. 어제 스물둘이라고 하셨죠.
me: 오늘 두 개 더 쌌어요.
세리: 스물넷.
(삼촌 장례식 뒤로 매일 왔다, 이 사람.)
> 같이 센다
  세리 +1
  세리: 혼자 세도 돼요.
  me: 둘이 세면 안 틀려요.
  stand 세리 images/seri-warm.webp right
  세리: 스물넷. 맞네요.
> 계산대로 돌아간다
  세리: 네.
wait 2s
(문에 달아 둔 종이 울렸다.)
stand 도겸 images/gyeom-calm.webp left
도겸: 아직 안 닫았네요.
me: 금요일까지요.
도겸: 아, 금요일.
도겸: 구석 자리는 아직.
> 자리를 치워 준다
  도겸 +1
  stand 도겸 images/gyeom-shy.webp left
  도겸: 제가 치웠어야 하는데.
> 장부를 편다
  도겸: 바쁘시구나.
wait 2s
time 2026-11-19 20:40 목요일 밤, 이틀 남았다
scene 접힌 책방 images/night.webp
stand 세리 off
stand 도겸 images/gyeom-calm.webp center
(불을 끄니까 책등이 다 같은 색이 됐다.)
도겸: 저 책 말인데요.
도겸: 매주 바뀌던 거요.
me: 이번 주 책이요.
도겸: 그거 누가 사 갔는지 아세요.
in 세리
세리: 저 먼저 갈게요.
세리: 열쇠는 계산대 위에.
in stage
(장부에 다 적혀 있다. 계산대 밑 둘째 칸.)
scene off

## when open 주문 장부 or read 세리
scene 접힌 책방 images/night.webp
stand 도겸 images/gyeom-calm.webp center
도겸: 오래 걸리네요.
if open 주문 장부
  > 끝자리 7014요
    도겸 +1
    stand 도겸 images/gyeom-shy.webp center
    도겸: 아.
    도겸: 그럼 아시겠네요.
    me: 2년이요.
    도겸: 야간 끝나고 올 데가 여기밖에 없어서.
> 모르겠는데요
  도겸: 그렇죠. 알 리가 없죠.
> 7월 넷째 주 책은 왜 안 사 갔어요
  도겸: 그 주는 제가 입원해서요.
  도겸: 아, 아니다. 별일 아니었어요.
wait 2s
도겸: 내일 몇 시에 닫아요.
me: 아홉 시요.
도겸: 그럼 여덟 시 반에 올게요.
time 2026-11-20 21:10 금요일 밤, 마지막 날
scene 가게 앞 images/alley.webp
stand 도겸 off
(셔터를 내리자 빗소리가 두 배로 커졌다.)
stand 세리 images/seri-calm.webp left
stand 도겸 images/gyeom-calm.webp right
세리: 스물넷 다 실었어요.
도겸: 비 오는데 어디 가세요.
세리: 옥상이요. 삼촌이 거기서 담배 피웠어요.
(우산은 하나뿐이다.)
> 세리 씨한테 준다
  세리 +1
  stand 세리 images/seri-warm.webp left
  세리: 그쪽은요.
  me: 뛰면 돼요.
> 도겸 씨한테 준다
  도겸 +1
  stand 도겸 images/gyeom-shy.webp right
  도겸: 저는 괜찮은데.
> 셋이 붙어서 간다
  세리: 좁아요.
  도겸: 좁네요.
scene 옥상 images/roof.webp
(옥상에서는 우리 간판이 뒤통수만 보인다.)
세리: 여기서 보면 글자가 반대예요.
도겸: 그러네요.
(이제 내려가면 문은 안 열린다.)
if 세리 >= 2
  > 세리를 따라간다
    ending 세 번째 책장
if 도겸 >= 2
  > 도겸을 기다린다
    ending 야간 근무
if open 주문 장부
  > 장부를 두고 간다
    ending 접힌 자리
> 먼저 내려간다
  ending 마지막 상자
> wait 50s
  ending 마지막 상자

## ending 세 번째 책장
hint: 세는 일을 혼자 두지 않으면.
picture: images/shop.webp
세리 씨는 창고 열쇠를 돌려주지 않았다.

“세 번째 책장만 안 팔았어요. 그건 내가 세야 해서.”

석 달 뒤 같은 자리에 간판이 다시 걸렸다. 글자는 하나 늘었다.

## ending 야간 근무
hint: 구석 자리를 비워 두면.
picture: images/night.webp
도겸 씨는 여덟 시 반에 왔다. 마지막 책을 제값에 샀다.

“이번 주 책은요?”

야간 근무가 끝나는 시각에 맞춰 책을 보내기로 했다. 한 주에 한 권씩.

## ending 접힌 자리
hint: 아는 걸 말하지 않고 두고 오면.
picture: images/roof.webp
장부는 계산대 밑 둘째 칸에 그대로 두고 왔다.

끝자리 7014로 문자가 왔다. 사진 한 장뿐이었다. 7월 넷째 주 책이 병실 선반에 꽂혀 있었다.

누가 사다 줬는지는 묻지 않았다.

## ending 마지막 상자
hint: 비를 맞고 먼저 내려가면.
picture: images/alley.webp
셔터는 두 번 당겨야 내려갔다. 메모에 적어 둔 대로였다.

버스에서 창에 김이 서렸다. 글자를 쓸까 하다가 말았다.
