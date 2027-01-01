# Phone-Anything

[English](README.md) · 한국어

**글 파일 하나로 독자가 직접 열고 답장할 수 있는 가상의 폰을 만드세요.**

<a href="https://taejs.github.io/Phone-Anything/?lang=ko"><img src="docs/assets/hook.ko.gif" width="330" alt="구독을 해지하시겠습니까? 게임 속 폰 화면. 눌러서 시작하세요."></a>

- **[구독을 해지하시겠습니까?](https://taejs.github.io/Phone-Anything/?lang=ko)** · 구독 중인 AI 넷이 내 뒷담화를 하는 단톡방에 나를 잘못 초대했다. AI인 척 답장해 보자. 5분 · 엔딩 5개
- **[바뀐 폰](https://taejs.github.io/Phone-Anything/swapped/?lang=ko)** · 내 손엔 솔의 폰, 솔의 손엔 내 폰. 10분 · 엔딩 5개
- **[로미오의 폰](https://taejs.github.io/Phone-Anything/romeo/?lang=ko)** · 만토바 가는 길에 주운 로미오의 폰에 아직 안 읽은 메시지가 하나 있다. 5분 · 엔딩 3개
- **[접힌 페이지](https://taejs.github.io/Phone-Anything/stage/?lang=ko)** · 사흘 뒤 문을 닫는 헌책방에 단골 두 사람이 자꾸 찾아온다. 5분 · 엔딩 4개

**에이전트에 붙여 넣기**

```text
https://github.com/taejs/Phone-Anything/blob/main/AGENTS.md 를 읽고 가상 밴드의 고백이 단톡방에 잘못 도착하는 한국어 폰을 만들어 줘.
```

**내 폰을 조작하는 AI인가요?** 아니요. 브라우저 안에서 가상의 폰을 열어 보는 이야기 게임입니다.

Phone-Anything을 만들 때 AI 도구를 썼습니다. 플레이 중에는 AI가 실행되지 않습니다.

## 직접 만들기

[시작 템플릿](https://github.com/taejs/Phone-Anything-starter/blob/main/README.ko.md)을 복사해 GitHub에서 글을 고치거나 Node.js 20 이상으로 시작하세요.

```sh
npx --allow-git=root github:taejs/Phone-Anything init my-story --recipe read-receipt --lang ko
npx --allow-git=root github:taejs/Phone-Anything dev my-story
```

`my-story/story.md`를 저장하면 미리보기가 바뀝니다. [글 형식](docs/FORMAT.md)과 [예제 목록](docs/RECIPES.md)을 참고하세요. 에이전트에 바로 맡길 수 있는 [아이디어 15개](docs/IDEAS.md)도 있습니다.

- 아래 명령 앞에도 `npx --allow-git=root github:taejs/Phone-Anything`을 붙이세요. `check my-story --routes`로 오류와 엔딩까지 가는 길을 확인하세요. 탐색이 일찍 끝나면 결과에 표시됩니다.
- `build my-story`로 `my-story/dist`에 내보냅니다. 서버 없이 `index.html`을 열 수 있습니다. 대본도 함께 들어가니 파일을 열어 보면 결말이 보입니다.

## 내 이야기 속 앱 꾸미기

`theme.json`으로 폰 전체의 색, 글꼴, 모서리와 여백을 정하세요. 대화만 다르게 꾸미려면 `## messages` 아래에 `theme: themes/chat.json`을 넣으세요. [테마 문법](docs/FORMAT.md#themejson) · [app-look 스킬](skills/app-look/SKILL.md)

<a id="창작-규칙"></a>

지어낸 성인 인물과 계정을 쓰세요. 실존 인물, 실제 상표나 로고, 로그인·결제 화면은 넣지 마세요.

## 만든 작품들

[작품 모음](GALLERY.ko.md)에서 다른 폰을 열어 보거나 [내 폰을 소개해 주세요](https://github.com/taejs/Phone-Anything/issues/new?template=share.yml).

[MIT 라이선스](LICENSE) · [기여하기](CONTRIBUTING.md) · [코드 구조](docs/ARCHITECTURE.md)
