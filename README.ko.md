# Phone-Anything

**나만의 이야기를 폰 속에.**

[English](README.md) · 한국어

글 파일 하나가 폰 한 대가 됩니다. 잠금화면이 있고, 톡이 실시간으로 오고, 앱 열 개에 단서가 흩어져 있습니다. 무슨 말을 했느냐에 따라 엔딩이 달라집니다. 서버 없이 브라우저에서 돌아갑니다.

<a href="https://taejs.github.io/Phone-Anything/ko/"><img src="docs/assets/hook.ko.gif" width="330" alt="23시 40분의 잠금화면. 솔이 “우리 폰 바뀐 것 같아, 그때까지 아무것도 열어보지 마”라고 보낸다. 비밀번호를 풀고 앱을 뒤진다."></a>

### ▶ 바로 플레이하기

| | 어떤 폰인가 | |
|---|---|---|
| **[바뀐 폰](https://taejs.github.io/Phone-Anything/ko/)** | 데이트하고 집에 왔는데 주머니에 든 게 솔의 폰이다. 내 폰은 솔이 갖고 있다. | 10분, 엔딩 5개 |
| **[로미오의 폰](https://taejs.github.io/Phone-Anything/romeo/?lang=ko)** | 만토바 가는 길에서 주웠다. 제일 중요한 메시지 하나가 아직 안 읽혔다. | 5분, 엔딩 3개 |
| **[접힌 페이지](https://taejs.github.io/Phone-Anything/stage/?lang=ko)** | 배경과 인물이 나오는 미연시. 사흘 뒤 문을 닫는 헌책방에 두 사람이 자꾸 온다. | 5분, 엔딩 4개 |

다음은 누구 폰이면 좋을지 [알려 주세요](https://github.com/taejs/Phone-Anything/issues/new?template=phone.yml). 직접 만들어도 됩니다.

## 만들어 보기

**AI 에이전트로.** Claude Code나 Codex처럼 명령을 실행할 수 있는 에이전트에 붙여 넣습니다.

```text
https://github.com/taejs/Phone-Anything 의 스킬을 설치하고, 이 이야기를 폰으로 만들어 줘: <줄거리 두 문장>
```

**브라우저에서.** [시작 템플릿](https://github.com/taejs/Phone-Anything-starter/blob/main/README.ko.md)을 복사해 GitHub 웹에서 글 파일을 고치면 내 주소가 생깁니다. 설치할 것이 없고 코딩을 몰라도 됩니다.

**내 컴퓨터에서.** [Node.js](https://nodejs.org) 20 이상이 필요합니다.

```
npx --allow-git=root github:taejs/Phone-Anything init my-story --lang ko
npx --allow-git=root github:taejs/Phone-Anything dev my-story
```

`my-story/story.md`를 고치면 저장할 때마다 폰이 바뀝니다. `check`는 이야기를 스스로 플레이해 보고 닿을 수 없는 엔딩을 알려 줍니다. `build`는 어디에나 올릴 수 있는 폴더를 만듭니다.

## For agents

[AGENTS.md](AGENTS.md) 또는 [llms.txt](llms.txt)부터 읽으세요. [예제](docs/RECIPES.md)를 골라 `phone-anything init my-story --recipe read-receipt --lang ko`로 시작합니다. `phone-anything recipes --json`으로 예제 목록과 앱별 항목을 볼 수 있습니다.

## 글 파일과 화면

<table>
<tr>
<td>

```
typing 솔 5s
솔: …너
if read J ♥
  솔: 제이 거 읽었지
  wait 1s
  솔: 1이 사라졌어
> 응 다 봤어
  신뢰 +1
> 뭐가
```

</td>
<td><img src="docs/assets/chat.ko.png" width="330" alt="같은 장면의 폰 화면. 솔의 메시지와 고를 수 있는 답 두 개가 보인다."></td>
</tr>
</table>

J의 메시지를 열어 본 사람에게만 솔이 이렇게 말합니다. `>`는 플레이어가 고를 답이고, `신뢰`는 플레이어에게 보이지 않는 숫자입니다. 쓸 수 있는 것은 [형식 문서](docs/FORMAT.md) 한 장에 모두 있습니다.

## 들어 있는 것

![폰 화면 열 장. 잠금화면, 홈, 메시지, 사진 피드, 짧은 글, 챗봇, 캘린더, 사진, 지도, 브라우저](docs/assets/apps.ko.png)

- **진짜 폰 같은 느낌.** 크기, 색, 간격을 실제 iOS 화면에서 쟀고, 앱은 용수철처럼 열리고 닫힙니다. 아이콘은 모두 직접 그렸습니다.
- **앱 열 개.** 메시지, 전화, 캘린더, 사진, 메모, 지도, 그리고 어디서 본 듯한 아웃스타그램, Xy, 채찍피티, 사바나.
- **앱을 오가는 단서.** 비밀번호는 캘린더에, 날짜는 사진에, 이유는 지운 메모에 있습니다.
- **잠금화면 꾸미기.** 길게 누르면 배경, 시계 글꼴, 색을 바꿀 수 있습니다.
- **미연시 모드.** 배경, 서 있는 인물, 대사창을 같은 파일에 씁니다. [장면 쓰는 법](docs/FORMAT.md)
- **앱마다 다른 모양.** 앱 하나에만 [테마](docs/FORMAT.md#themejson)를 입히거나, `theme` 명령으로 웹사이트의 색을 가져옵니다. [예제](https://taejs.github.io/Phone-Anything/moving/)
- **주소 하나에 두 언어**, 저장, 엔딩 도감, 체험판.

<img src="docs/assets/novel.ko.png" width="620" alt="미연시 장면. 헌책방에 두 사람이 서 있고 대사창과 선택지가 보인다. 옆은 목요일 20시 40분으로 넘어가는 화면.">

## 어떤 앱이든 모양 옮기기

[app-look 스킬](skills/app-look/SKILL.md)에 캡처나 앱 이름을 줍니다. 픽셀을 세어 색, 크기, 모서리를 모두 적고, 폰 안의 앱 하나에 입힐 껍데기로 바꿉니다. 에이전트가 없으면 [마스터 프롬프트](docs/MASTER-PROMPT.md)를 아무 AI 대화창에 붙여 넣으세요.

Claude Code에서는 스킬 두 개를 플러그인으로 넣습니다.

```
/plugin marketplace add taejs/Phone-Anything
/plugin install phone-anything@phone-anything
```

## 조각만 가져다 쓰기

앱 하나는 폴더 하나이고, 프레임워크가 필요 없습니다. 필요한 것만 가져가세요.

```js
import { glassButton, tabBar } from 'phone-anything/ui'
import { spring } from 'phone-anything/motion'
import { appIcon } from 'phone-anything/icons'
```

- [앱 추가하기](docs/ADD_APP.md): 폴더 하나, 등록 한 줄
- [내 프로젝트에서 쓰기](docs/REUSE.md)
- [코드 구조](docs/ARCHITECTURE.md)

## 알아 둘 것

- 나오는 말은 전부 작가가 쓴 것입니다. 플레이하는 동안 AI를 부르지 않습니다.
- 완성된 이야기는 바깥으로 요청을 보내지 않습니다. 대본은 내보낸 파일에 들어 있어서 마음먹으면 먼저 읽을 수 있습니다.
- 소리와 화면 편집기는 없습니다.
- 아직 npm에 없습니다. npm 12부터 GitHub 설치를 기본으로 막기 때문에 `--allow-git=root`를 붙입니다.

<a id="창작-규칙"></a>

**창작 규칙 세 가지:** 실존 인물, 실제 로고와 상표, 로그인·결제 화면은 넣지 마세요. 진짜로 믿는 사람이 생깁니다.

이 프로젝트는 Apple이나 앱들이 닮은 어떤 서비스와도 관계가 없습니다.

## 비슷한 도구

[A Normal Lost Phone](https://store.steampowered.com/app/523210/A_Normal_Lost_Phone/)과 [SIMULACRA](https://store.steampowered.com/app/712730/SIMULACRA/)가 훨씬 먼저 나왔습니다. 화면 49개가 필요하면 [FoundPhone-Studio](https://github.com/keoyyo85/FoundPhone-Studio)를 보세요. [Wimo](https://www.wimouniv.com/pota-revolution/guide)는 웹 양식으로 폰을 만들고, [Glasstale](https://github.com/Glasstale/docs)은 Godot용입니다.

## 라이선스

[MIT](LICENSE). 쓴 이야기는 쓴 사람의 것입니다. 함께 고치려면 [CONTRIBUTING.md](CONTRIBUTING.md)를 보세요.
