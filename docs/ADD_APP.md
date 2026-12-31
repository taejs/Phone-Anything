# 앱 추가하기

[English](ADD_APP.en.md)

산책 장소를 고르면 약속이 보이는 앱을 만든다. 아래 코드는 두 언어의 문서에서 그대로 읽어 테스트한다.

## 1. 화면과 아이콘

`src/player/apps/steps/index.js`를 만든다. 폴더 이름과 등록할 이름, 이야기의 앱 ID를 맞춘다. 화면이 커지면 같은 폴더에서 `screen.js`와 `icon.js`로 나눠도 된다.

```js
import { h } from '../../dom.js'
import { appIcon, ground } from '../../icons.js'
import { nav, title } from '../../ui.js'
import { how, locked, prose, visible } from '../../bits.js'
import { isOpen } from '../../../engine.js'

export const steps = {
  name: { ko: '산책', en: 'Walks' },
  icon: () => appIcon(ground('#a2e6c2', '#318d65'), 'place'),
  screen(app, path, own) {
    const name = app.words.apps.steps
    if (path === own.id) {
      return h('div', { class: 'walks' }, title(name),
        visible(app, own.items).map((item) =>
          h('button', { key: item.id, ...how(app, item) }, item.name)))
    }
    const item = app.game.items.get(path)
    if (!isOpen(app.game, app.s, path)) return locked(app, path, item.name)
    return h('article', { class: 'walks' },
      nav(app.words, name), title(item.name), prose(app, item))
  },
}
```

홈에서 앱을 누르면 `path`는 `steps`다. `own`은 이야기의 앱 데이터다. `visible`은 공개 조건을 확인한다. `how`는 잠금 여부에 따라 `data-do`에 `open`이나 `pad`를 넣는다. 상세 화면에서 `prose`는 글, 그림, 조건, 버튼을 그린다. 화면을 그릴 때 상태를 바꾸지 않는다.

아이콘은 60칸 그림과 24칸 선 아이콘을 쓴다. 기본 테마에서는 첫 그림이 보인다. 색을 바꾸면 `place`가 보인다.

## 2. 스타일

같은 폴더에 `style.css`를 만든다. 다른 앱에 번지지 않도록 `.walks` 안에만 규칙을 쓴다.

```css
.walks > button, .walks > p { padding: 16px }
.walks > button { border-bottom: 1px solid var(--line) }
```

## 3. 등록

`src/player/registry.js`의 import 목록에 한 줄을 더한다.

```js
import { steps } from './apps/steps/index.js'
```

기존 `apps` 선언을 다음 줄로 바꾼다.

```js
export const apps = ordered({ messages, phone, calendar, photos, notes, map, insta, tweets, ai, browser, steps })
```

홈에 놓이는 차례는 `src/apps.js`의 목록을 따르고, 그 목록에 없는 앱은 뒤에 붙는다. 이제 빌드가 `apps/steps/style.css`를 자동으로 읽는다. 작품의 홈 화면은 `story.apps`를 따른다. 독에 넣으려면 앱에 `dock` 순위를 준다. 작은 수부터 네 개를 고른다.

## 4. 데이터로 실행하기

파서는 `src/apps.js`에 적힌 열 앱을 읽는다. `## steps`를 쓰려면 그 목록과 글 형식을 함께 고쳐야 한다. 여기서는 `parse`가 돌려준 `story`에 직접 넣는다. `load(story)`나 `storyScript`를 호출하기 전에 다음 코드를 실행한다.

```js
story.apps.push({
  id: 'steps',
  items: [{ id: 'steps/park', name: 'Park', body: [{ k: 'text', text: 'Meet at the gate.' }] }],
})
```

저장이나 이어하기를 쓰려면 각 언어의 이야기에서 같은 순서로 항목을 넣는다. 화면만 확인하려면 `npm test`를 실행한다. `test/modules.test.js`가 임시 폴더에 앱을 등록하고 두 언어의 홈, 목록, 상세 화면과 빌드 결과를 확인한다.

## 기존 앱 고치기

메모의 글꼴만 바꾸려면 `apps/notes/style.css`에서 `.note`를 찾는다. 글을 그리는 `bits.js`의 `prose`는 여러 앱이 공유한다. 작품 하나에서만 색을 바꾸려면 [형식 안내](FORMAT.md)의 앱별 테마를 쓴다.
