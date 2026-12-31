# 코드 구조

[English](ARCHITECTURE.en.md)

## 글에서 폰까지

`bin/phone-anything.js`가 `src/cli.js`를 부른다. CLI는 `work.js`로 작품 폴더를 읽는다. `parse.js`가 글을 이야기 데이터와 문제 목록으로 바꾼다. `explore.js`는 엔진을 돌려 엔딩에 닿는 길을 찾는다.

`build.js`가 네 파일을 쓴다. `index.html`은 테마를 정하고 스크립트 둘을 읽는다. `story.js`가 `window.PHONE_ANYTHING`에 이야기를 넣는다. `player.js`가 화면을 띄운다. `player.css`에 스타일을 모은다. 그림과 글꼴도 같은 폴더에 담는다. `dev.js`도 같은 함수로 미리보기를 만든다.

## 코드 지도

화살표는 import 방향이다. 아래 경로는 `src/player` 기준이다.

```
main.js → controller/gestures.js → controller/actions.js
actions.js → navigation.js → flow.js → display.js
display.js → views.js → home.js → registry.js
registry.js → apps/<id>/index.js → screen.js, icon.js
화면 → bits.js → ui.js → icons.js → dom.js
bits.js → ../engine.js → ../text.js
```

컨트롤러는 `storage.js`로 저장하고 `motion.js`로 화면을 움직인다. `look.js`는 배경, 시계, 꾸미기 화면을 그린다. `words.js`는 공통 문구와 날짜 표기를 맡는다. `skin.js`는 테마를 고른다. `social.js`는 글쓴이와 프로필을 찾는다.

엔진은 Node에서도 돌아간다. 렌더러는 `render`를 부를 때만 문서가 필요하다. 화면은 `h`로 만든 트리를 돌려준다. 화면에서 컨트롤러나 등록부를 불러오지 않는다. `test/modules.test.js`가 순환 import를 검사한다.

## 메모를 한 번 누르면

1. 메모 단추에는 `data-do="open"`과 `data-id="notes/…"`가 있다. `actions.js`가 루트에서 클릭을 받고 가장 가까운 동작을 찾는다. 폼 제출도 같은 길로 간다.
2. `navigation.js`가 공개 조건과 잠금을 확인한다. 잠겨 있으면 암호판을 띄운다. 열 수 있으면 `perform`을 부른다.
3. `flow.js`는 시각을 50ms 단위로 올림하고 엔진을 진행한다. `act`가 새 상태를 돌려준다. 상태가 바뀌면 행동을 기록하고 저장한다.
4. `go`가 화면 경로를 정한다. `display.js`가 `view`와 `render`를 부른다. 렌더러는 같은 부모 아래에서 태그와 키가 맞는 노드를 찾아 고친다. 글은 텍스트 노드에 넣는다. `land`가 새 화면에 초점을 둔다.

컨트롤러는 객체 하나인 `p`를 공유한다. `p.game`과 `p.story`는 언어를 따라간다. `p.s`는 이야기 상태다. `p.ui`에는 경로, 암호판, 메뉴 같은 화면 상태가 있다. 엔진이 다음 일을 처리하기 전에는 `p.now`가 `p.s.t`보다 앞설 수 있다. `p.log`에는 행동을 기록한다. `storage.js`는 기록을 다시 돌려 복원한다. 잠금화면 꾸미기는 따로 저장한다.

## 앱과 겹치는 화면

`registry.js`가 ID마다 화면, 아이콘, 두 언어의 이름을 연결한다. 홈은 이야기의 앱 순서와 등록부의 독 순위, 배지를 쓴다. `bits.js`에는 `visible`과 `prose` 같은 이야기 전용 함수가 있다. [앱 추가하기](ADD_APP.md)를 참고한다.

`views.js`의 `phone()`은 폰 본체, 통화, 시간 넘기기를 나란히 돌려준다. 폰을 덮는 무대도 이 자리에 둔다. `views.js` 옆에 `stage.js`와 `stage.css`를 둔다. `covered` 조건에 무대를 넣으면 본체를 누를 수 없게 된다. `playerCss()`에서 앱 스타일 뒤에 무대 스타일을 넣는다.

CSS는 토큰, UI, 폰 틀, 잠금화면 꾸미기, 홈, 등록 순서의 앱 스타일 순으로 읽는다. 앱의 선택자는 그 앱 안으로 좁힌다. 공통 규칙을 바꾸면 기본 테마와 사용자 테마를 모두 확인한다.

번들러는 이름이 있는 import와 `export const`, `export function` 같은 선언을 읽는다. import는 작은따옴표로 한 줄에 쓴다. 파일마다 범위와 모듈 번호가 따로 있다. 결과는 `file://`에서 열린다.
