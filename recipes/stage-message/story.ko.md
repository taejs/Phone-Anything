# 면접
lang: ko
start: 2026-05-06 19:00
about: 면접관이 낯익다.
## messages
### 동료
동료: 면접관 얼굴 봤어?
## when start
scene 회의실
stand 유 images/yu.svg left
유: 우리 회사에 왜 오셨죠?
in 동료
동료: 그분이 어제 네가 해고한 사람이야.
in stage
유: 어제는 제가 이쪽에 앉아 있었죠.
> (명함을 확인한다)
  scene off
  in 동료
  동료: 명함 뒤에 뭐라고 써 있어?
  > 내일 다시 보자
    ending 재회
## ending 재회
hint: 명함 뒤를 읽는다.
내일은 내가 면접관이다.
