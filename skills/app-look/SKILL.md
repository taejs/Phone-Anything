---
name: app-look
description: 앱 화면 캡처나 앱 이름을 받아 색, 글자, 모서리, 간격, 움직임을 하나하나 재서 Phone-Anything 폰 안의 앱 껍데기로 옮긴다. Use when the user gives a screenshot, screen recording, app name or URL and wants that look copied into a Phone-Anything story's theme.json or app skin, or asks to measure design tokens exactly instead of eyeballing them.
license: MIT
---

# 앱 겉모습 옮기기

지어낸 폰 안에 들어갈 앱 하나의 껍데기를 만든다. **눈으로 보고 "비슷하게"는 하지 않는다.** 픽셀을 세서 숫자로 적고, 그 숫자를 테마와 CSS로 옮기고, 나란히 놓고 어긋난 곳을 지운다. 모르는 값은 지어내지 말고 `unknown`이라고 적는다.

## 먼저 준비한다

이 파일이 있는 폴더에서 두 단계 위(`../../`)에 `bin/phone-anything.js`가 있으면 Phone-Anything 폴더나 플러그인 안이다. 명령과 형식 문서를 찾는 법은 [Phone-Anything 스킬](../phone-anything/SKILL.md)의 "먼저 준비한다"와 같다. `docs/FORMAT.md`의 `theme.json` 대목과 `src/theme.js`의 값 범위를 먼저 읽는다.

재는 도구는 이 폴더의 `scripts/measure.mjs`다. 설치할 것이 없고 PNG만 읽는다.

```
node scripts/measure.mjs info    <png> --scale 3           크기와 pt 환산
node scripts/measure.mjs palette <png> --box x,y,w,h        많이 쓰인 색 차례로
node scripts/measure.mjs color   <png> --box x,y,w,h        그 네모의 색. flat이 false면 쓰지 않는다
node scripts/measure.mjs scan    <png> --row y | --col x    그 줄의 고른 구간, 경계, 가는 선
node scripts/measure.mjs ink     <png> --box x,y,w,h        글자가 차지한 높이와 글자 사이 틈
node scripts/measure.mjs corner  <png> --box x,y,w,h --at tl  반지름과 모서리 모양
node scripts/measure.mjs compare <a> <b> --out <폴더>        차이와 나란히 놓은 그림
```

`--scale`에 그림의 배율을 주면 모든 길이에 pt가 함께 나온다. 길이는 `px`와 `pt`, 자리(`at`, `from`, `to`)는 px다.

그다음 이 순서로 읽는다.

- [references/measure.md](references/measure.md) 무엇을 어떻게 재는지. 재기 전에
- [references/map.md](references/map.md) 잰 값을 theme.json과 CSS로 옮기는 표. 옮기기 전에
- [references/motion.md](references/motion.md) 움직임을 재는 법. 애니메이션을 흉내 내기 전에

## 순서

### 1. 증거를 모은다

| 받은 것 | 할 일 |
|---|---|
| 캡처 그림 | 배율부터 정한다. `배율 = 그림 가로 픽셀 ÷ 기기 pt 가로`. 1206px이면 402pt에 3배다. [measure.md의 기기 표](references/measure.md#기기-폭)를 본다 |
| 화면 녹화 | `ffmpeg -i clip.mov -vf fps=60 -start_number 0 frame-%04d.png`로 편다. ffmpeg가 없으면 없다고 말하고 움직임은 `unknown`으로 둔다 |
| 앱 이름만 | 그 앱이 스스로 공개한 그림(스토어 소개 화면, 공식 사이트)을 찾아 쓴다. 어느 판(버전)과 언제의 화면인지 반드시 적는다. 기억으로 색을 적지 않는다 |
| 사이트 주소 | `phone-anything theme <주소>`가 색과 글꼴 계열을 먼저 뽑아 준다. 거기서 시작해 캡처로 나머지를 잰다 |
| Xcode가 있다 | 아이폰 기본 앱이면 자를 댈 필요가 없다. 아래 참조 |

**Xcode가 있을 때.** 시뮬레이터의 기본 앱은 접근성 정보에 모든 칸의 자리가 pt로 들어 있다. 호스트 앱 없는 UI 테스트 대상을 하나 만들고 이것만 돌린다.

```swift
let app = XCUIApplication(bundleIdentifier: "com.apple.MobileSMS")
app.activate()
print(app.debugDescription)   // 칸마다 {{x, y}, {w, h}}가 pt로 찍힌다
```

`xcodebuild test -scheme <대상> -destination 'platform=iOS Simulator,name=<기기>'`로 돌린다. 자리와 크기는 이것으로 정확히 얻고, 색과 모서리는 그래도 캡처에서 잰다. 사용자가 시뮬레이터를 쓰고 있으면 먼저 물어본다.

### 2. 잰다

[references/measure.md](references/measure.md)의 목록을 **한 줄도 건너뛰지 않고** 채운다. 색, 크기, 글자, 모서리, 선, 간격, 안전 영역, 흐림, 그림자, 아이콘 획, 배지, 상태(눌림·선택됨·꺼짐·안 읽음), 밝은 테마와 어두운 테마, 움직임까지다.

지킬 것 다섯 가지다.

- **고른 자리에서만 색을 집는다.** `color`의 `flat`이 false면 그 값은 버린다. 기울기(그라데이션)면 양 끝을 따로 재고 기울기라고 적는다.
- **길이는 경계와 경계 사이다.** `scan`이 주는 `from`과 `to`를 쓴다. 눈대중한 자리를 적지 않는다.
- **글자 크기는 대문자 높이에서 거꾸로 센다.** `ink`의 `inkHeight`가 대문자 높이다. 글꼴의 비율을 알 때만 크기로 바꾼다(SF Pro는 0.705). 글꼴을 모르면 **높이만 적고 크기는 `unknown`으로 둔다.**
- **반투명한 것은 두 바탕 위에서 잰다.** 같은 판이 흰 데 한 번, 검은 데 한 번 걸친 자리를 찾아 두 색 `c1`, `c2`를 재면 `알파 = 1 − (c1 − c2) ÷ 255`, `색 = c2 ÷ 알파`다. 한 바탕에서만 보이면 알파는 `unknown`이다.
- **못 잰 것은 `unknown`이라고 쓴다.** 그럴듯한 값을 넣으면 나중에 아무도 그것이 지어낸 값인 줄 모른다.

### 3. 적는다

작품 폴더에 `look/<앱이름>.md`와 `look/<앱이름>.tokens.json` 두 개를 쓴다. 틀은 [references/measure.md](references/measure.md#적는-틀)에 있다. 값마다 `measured`(쟀다) / `inferred`(다른 값에서 끌어냈다) / `unknown`(모른다) 가운데 하나를 붙인다. 출처(어느 그림의 어느 자리)도 함께 적는다. 이 두 파일이 다음 단계의 유일한 입력이다.

### 4. 옮긴다

[references/map.md](references/map.md)의 표대로 `theme.json`에 담는다. `theme.json`이 담는 것은 색 아홉 가지, 글꼴 두 가지, 모서리 셋, 간격 하나뿐이다. 그보다 많이 필요하면 앱 전용 CSS를 따로 쓴다. 앱 하나만 바꿀 때는 `phone-anything theme`으로 뽑아 `themes/<앱>.json`에 넣고 앱 제목 아래 `theme: themes/<앱>.json`을 적는다.

### 5. 나란히 놓고 고친다

우리 화면을 **원본과 같은 폭, 같은 배율**로 찍는다. `phone-anything build`한 뒤 브라우저 도구로 `?fresh&clock=manual`을 붙여 열고, 원본과 같은 자리까지 가서 찍는다.

```
node scripts/measure.mjs compare 원본.png 우리.png --out . --shrink 3
```

`diff.png`를 열어 붉은 데를 본다. 통과 기준은 이렇다.

| 보는 것 | 통과 |
|---|---|
| 색 | 16진수가 그대로 같다 |
| 길이와 간격 | 1pt 안 |
| 모서리 | 1pt 안 |
| 그림 | `--tol 16`에서 `overTol`이 5% 아래이고, 남은 차이가 글자와 사진뿐이다 |

글꼴이 다르면 글자는 절대 겹치지 않는다. 그것은 고칠 수 없으니 차이에서 빼고, 대신 대문자 높이와 줄 간격이 1pt 안에 들게 맞춘다. 한 바퀴에 한 가지만 고치고 다시 잰다. 기준에 닿을 때까지 되풀이한다.

### 6. 마지막 점검

`phone-anything check <폴더>`를 돌린다. 테마의 대비가 4.5:1보다 낮으면 오류가 난다. 원본 앱이 그 기준을 넘지 못하는 색을 쓰는 일은 흔하다. 그때는 **글자색의 밝기만 옮겨 맞추고, 바꿨다는 사실과 원래 값을 `look.md`에 적는다.** 색을 그대로 두려고 `check`를 건너뛰지 않는다.

## 이름과 선

지어낸 폰 안의 소품이다. 진짜 앱의 자리를 대신하는 물건이 아니다.

- **이름을 조금 바꾼다.** 이 작품들에서 쓴 보기: 아웃스타그램/Outstagram, 채찍피티/ChatGBT, Xy, 사바나/Savanna. 로고 글자도 같이 바꾼다.
- **아이콘은 직접 그린다.** 앱에서 그림 파일을 꺼내 오지 않는다. 모양과 획 굵기를 재서 SVG로 새로 그린다.
- **로그인, 결제, 본인 인증 화면은 만들지 않는다.** 진짜 정보를 넣는 사람이 생긴다.
- **실존 인물의 계정, 실제 대화와 사진을 옮기지 않는다.**
- 색과 간격을 가져온 테마에 그 서비스의 이름이나 로고를 붙이지 않는다.

## 넘겨줄 때

`look.md`와 토큰 파일의 자리, 잰 값 가운데 `measured`가 몇 개이고 `unknown`이 무엇인지, 마지막 `compare` 수치, 대비 때문에 바꾼 색, 보지 못한 화면과 상태를 적는다. 원본 그림이 어느 판 어느 날짜의 것인지도 함께 적는다.
