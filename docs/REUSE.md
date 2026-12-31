# 다른 프로젝트에서 쓰기

[English](REUSE.en.md)

Node 20 이상에서 프로젝트 루트에 `npm install /경로/phone-anything`을 실행한다. 패키지 이름 뒤에 필요한 모듈을 붙인다. 자바스크립트 모듈은 Node에서 바로 불러올 수 있다. CSS는 브라우저가 읽는다.

## 엔진만 쓰기

다음 코드를 `walk.mjs`에 넣고 `node walk.mjs`로 실행한다. `load`는 이야기에서 항목을 찾을 표를 만든다. `begin`이 첫 상태를 만든다. `act`와 `advance`는 다음 상태를 돌려준다. 시간은 밀리초다.

```js
import { parse } from 'phone-anything/parse'
import { load, begin, act, advance } from 'phone-anything/engine'

const { story, problems } = parse('# Walk\nlang: en\nstart: 2026-04-10 20:05\n## notes\n### Park\nMeet at the gate.')
if (problems.some((p) => p.level === 'error')) throw Error('Invalid story')
const game = load(story)
const start = begin(game)
const opened = act(game, start, { do: 'open', id: 'notes/Park' })
const later = advance(game, opened, 1000)
console.log(later.facts['open:notes/Park'])
```

열어 본 기록은 `facts`에 남는다. `choices(game, later)`로 선택지를 읽는다. 저장한 행동을 다시 돌릴 때는 `replay(game, log, time)`을 쓴다.

## 브라우저에서 함께 쓰기

아래 두 파일을 Phone-Anything 저장소 루트에 둔다. 그 폴더를 정적 서버로 열고 `demo.html`을 방문한다. 다른 프로젝트에서는 `./src/`를 설치한 패키지의 `src/`가 있는 주소로 바꾼다. import map이 브라우저에서 패키지 이름을 파일에 연결한다.

`demo.html`

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<link rel="stylesheet" href="./src/player/tokens.css">
<link rel="stylesheet" href="./src/player/ui.css">
<link rel="stylesheet" href="./src/player/look.css">
<style>
  #demo { position: relative; container-type: size; width: 320px; height: 540px;
    --page: var(--background); --tint: var(--accent-ink) }
  .preview { position: relative; padding-top: 80px }
</style>
<script type="importmap">
{
  "imports": {
    "phone-anything/dom": "./src/player/dom.js",
    "phone-anything/icons": "./src/player/icons.js",
    "phone-anything/ui": "./src/player/ui.js",
    "phone-anything/look": "./src/player/look.js",
    "phone-anything/motion": "./src/player/motion.js",
    "phone-anything/theme": "./src/theme.js"
  }
}
</script>
<div id="demo"></div>
<script type="module" src="./demo.js"></script>
</html>
```

`demo.js`

```js
import { h, render } from 'phone-anything/dom'
import { icon } from 'phone-anything/icons'
import { avatar, glassButton, nav, searchBar, tools } from 'phone-anything/ui'
import { PLAIN, wallpaper, lockTime } from 'phone-anything/look'
import { spring } from 'phone-anything/motion'
import { DEFAULT_THEME, variables } from 'phone-anything/theme'

const root = document.querySelector('#demo')
for (const [name, value] of Object.entries(variables(DEFAULT_THEME))) {
  document.documentElement.style.setProperty(name, value)
}

const clock = { look: { ...PLAIN, paper: '2' } }
render(root, [
  wallpaper(clock, 'lock'),
  h('div', { class: 'preview' },
    nav({ back: 'Back' }, 'Home', avatar('Lee'), glassButton('plus', 'Add')),
    lockTime(clock, '09:41'),
    tools(searchBar('Search'), icon('heart'))),
])

root.querySelector('.round-button').onclick = () => {
  const frames = Array.from({ length: 31 }, (_, i) => ({
    transform: `scale(${1 + 0.25 * spring(i / 60, 0.35, 0.8)})`,
  }))
  root.querySelector('.avatar').animate(frames, { duration: 500 })
}
```

더하기 단추를 누르면 프로필이 커졌다가 돌아온다. `spring`의 인자는 지난 초, 반응 시간, 감쇠다. 감쇠가 1이면 목표를 넘지 않는다. `move`, `lift`, `pull`은 폰의 DOM 구조를 쓰므로 독립적인 움직임에는 `spring`만 있으면 된다.

## 필요한 부분만 고르기

- `phone-anything/dom`의 `h`가 노드를 만든다. `render(root, [node])`는 같은 루트를 다시 쓴다. 처음에는 빈 루트를 쓴다. 형제 순서가 바뀌면 고유한 `key`를 붙인다. 글은 HTML로 해석하지 않는다.
- `phone-anything/icons`의 `icon('heart')`는 24칸 SVG다. 꾸밈용이므로 버튼에 이름을 준다. `appIcon`은 60칸 그림과 테마용 선 아이콘을 받는다.
- `phone-anything/ui`에서 `glassButton`, `nav`, `tabBar`, `tools`, `searchBar`, `avatar`를 가져온다. `searchBar`는 꾸밈용이다. 뒤로 가기는 `data-do="back"`을 쓴다. 클릭 처리는 직접 연결한다.
- `phone-anything/look`의 `wallpaper`와 `lockTime`은 `{ look }`을 받는다. `PLAIN`을 복사해서 `paper`, `font`, `color`, `solid`, `size`를 바꾼다. 시계 크기는 컨테이너 너비를 따른다.
- CSS는 `phone-anything/tokens.css`, `phone-anything/ui.css`, 필요하면 `phone-anything/look.css` 순이다. UI 스타일은 문서 전체의 여백과 단추 모양을 초기화한다. `phone-anything/theme`의 `variables`로 색과 글꼴을 지정한다. 기본 폰 색을 쓰려면 `html`에 `stock` 클래스를 붙인다.
