# lorephone

[English](README.md)

글 파일 하나로 폰 속 이야기를 만듭니다. 폰을 뒤지는 동안 메시지가 오고, 단서는 여러 앱에 흩어져 있고, 무슨 말을 했느냐에 따라 엔딩이 달라집니다.

**[「바뀐 폰」 바로 플레이하기](https://taejs.github.io/lorephone/ko/)** 10분쯤 걸리고 엔딩은 5개입니다.

<a href="https://taejs.github.io/lorephone/ko/"><img src="docs/assets/hook.ko.gif" width="330" alt="23시 40분의 잠금화면. 솔이 “우리 폰 바뀐 것 같아, 그때까지 아무것도 열어보지 마”라고 보낸다. 이어서 J ♥가 “그 사람한테 아직 말 안 했어?”라고 보낸다. 배경의 영화표에 적힌 날짜 0921로 잠금을 푼다."></a>

데이트하고 집에 왔는데 주머니에 든 게 솔의 폰이다. 내 폰은 솔이 갖고 있다.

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
<td><img src="docs/assets/chat.ko.png" width="330" alt="같은 장면의 폰 화면. 솔의 메시지 세 개와 고를 수 있는 답 두 개가 보인다."></td>
</tr>
</table>

J의 메시지를 열어 본 사람에게만 솔이 이렇게 말합니다. `>`는 플레이어가 고를 답이고, `신뢰`는 플레이어에게 보이지 않는 숫자입니다. [데모의 대본](demo/swapped/story.ko.md)에서 `else` 쪽만 빼고 그대로 옮겼습니다.

쓸 수 있는 것은 [형식 문서](docs/FORMAT.md) 한 장에 모두 있습니다.

## 만들어 보기

### 아무것도 설치하지 않고

[시작 템플릿](https://github.com/taejs/lorephone-starter/blob/main/README.ko.md)을 복사해 GitHub 웹에서 글 파일을 고치면 내 주소가 생깁니다. 코딩을 몰라도 됩니다. 순서 네 단계가 템플릿에 적혀 있습니다.

### 내 컴퓨터에서

[Node.js](https://nodejs.org) 20 이상이 필요합니다.

```
npx --allow-git=root github:taejs/lorephone init my-story --lang ko
npx --allow-git=root github:taejs/lorephone dev my-story
```

`dev`가 알려 주는 주소를 열고 `my-story/story.md`를 고치세요. 저장할 때마다 화면이 바뀝니다.

```
npx --allow-git=root github:taejs/lorephone check my-story
npx --allow-git=root github:taejs/lorephone build my-story
```

`check`는 틀린 줄을 찾습니다. 이야기를 스스로 플레이해 보고 닿지 못한 엔딩도 알려 줍니다. `build`는 서버 없이 열리는 폴더 `my-story/dist`를 만듭니다. GitHub Pages든 다른 곳이든 그대로 올리면 됩니다.

lorephone은 npm에 올리지 않았습니다. npm 12부터는 GitHub에서 받는 설치를 기본으로 막기 때문에 `--allow-git=root`를 붙입니다.

## 앱마다 다른 모양

아무것도 정하지 않으면 아이폰의 기본 앱처럼 보입니다. 테마를 입히면 앱마다 다르게 바꿀 수 있습니다.

![폰 하나의 홈 화면과 앱 다섯 개. 앱마다 색과 글꼴이 다르다](docs/assets/themes.ko.png)

앱 이름 아래에 한 줄을 적습니다.

```
## messages
theme: themes/yuja.json
```

그 앱의 화면, 아이콘, 알림에만 이 테마가 걸립니다. 나머지 앱은 폰의 테마를 따릅니다. [이 예제도 플레이할 수 있습니다](https://taejs.github.io/lorephone/moving/).

테마는 직접 써도 되고, 미리 만든 것이나 웹사이트에서 시작해도 됩니다.

```
npx --allow-git=root github:taejs/lorephone theme https://example.com my-story
npx --allow-git=root github:taejs/lorephone theme yuja > my-story/yuja.json
```

첫 줄은 폰 전체를 바꾸고, 둘째 줄은 앱 하나에 입힐 파일을 만듭니다. 사이트에서는 색, 글꼴의 종류, 모서리, 간격만 가져옵니다. 이름, 로고, 아이콘, 그림, 글꼴 파일은 가져오지 않습니다.

## 에이전트와 같이 쓰기

Claude Code 같은 에이전트가 이 형식으로 쓰는 것을 돕는 [skill](skills/lorephone/SKILL.md)이 들어 있습니다. 단서를 잇는 법, 톡 대사를 쓰는 법, 모든 엔딩에 닿는지 확인하는 법이 적혀 있습니다. Claude Code에서는 이렇게 넣습니다.

```
/plugin marketplace add taejs/lorephone
/plugin install lorephone@lorephone
```

줄거리를 두 문장으로 말하면 `check`를 통과한 초안이 나옵니다. 대사는 직접 고쳐야 합니다.

앱 화면 캡처를 주면 색, 글자, 모서리, 간격을 하나하나 재서 폰 안의 앱으로 옮기는 [skill](skills/app-look/SKILL.md)도 함께 들어 있습니다. 눈대중 대신 픽셀을 셉니다.

에이전트를 안 쓰더라도, 아무 AI 대화창에나 붙여 넣을 수 있는 [프롬프트 두 개](docs/MASTER-PROMPT.md)가 있습니다. 캡처 한 장이면 토큰 표와 `theme.json`이, 한 줄짜리 생각이면 `story.md`가 나옵니다.

## 할 수 있는 것

- 잠금화면과 앱 여섯 개. 메시지, 전화, 캘린더, 사진, 메모, 지도입니다.
- 힌트가 있는 비밀번호, 입력 중 표시, 알림, 받거나 거절할 수 있는 전화, 플레이어가 직접 쓰는 답장.
- 숨은 숫자(호감도, 거짓말 횟수), 시간 건너뛰기, 조건, 엔딩과 엔딩 도감.
- 플레이어 브라우저에 저장. 다른 기기에서는 이어하기 코드로 이어집니다.
- 한 사이트에 한국어와 영어. 플레이 도중에도 바꿀 수 있습니다.
- `## trial` 아래를 빼고 내보내는 체험판.

## 하지 않는 것

- 서버, 계정, 방문 기록 수집이 없습니다. 완성된 이야기는 바깥으로 아무 요청도 보내지 않습니다.
- 플레이하는 동안 AI를 부르지 않습니다. 나오는 말은 전부 작가가 쓴 것입니다.
- 화면을 끌어다 놓는 편집기, 소리, 동영상은 없습니다.
- 대본을 숨기지 못합니다. 내보낸 파일에 글이 다 들어 있어서 마음먹으면 먼저 읽을 수 있습니다. 체험판에는 뺀 부분이 들어 있지 않습니다.

## 창작 규칙

- **실존 인물을 쓰지 마세요.** 연예인도, 아는 사람도 안 됩니다. 진짜 이름이 붙은 가짜 대화는 진짜처럼 돌아다닙니다.
- **실제 상표를 쓰지 마세요.** 실제 서비스의 로고, 이름, 아이콘 파일을 넣지 마세요. 앱 이름이 그냥 "메시지"인 것도 이 때문입니다. 기본 화면은 아이폰의 배치와 색을 따랐지만 아이콘은 모두 직접 그렸고, 이 프로젝트는 Apple과 관계가 없습니다.
- **로그인, 본인 인증, 결제 화면을 만들지 마세요.** 진짜 정보를 넣는 사람이 생깁니다.

## 비슷한 도구

폰 속 이야기는 이 도구보다 훨씬 전부터 있었습니다. [A Normal Lost Phone](https://store.steampowered.com/app/523210/A_Normal_Lost_Phone/)과 [SIMULACRA](https://store.steampowered.com/app/712730/SIMULACRA/)부터 해 보세요.

- [Wimo](https://www.wimouniv.com/pota-revolution/guide)는 웹에서 칸을 채워 폰을 만들고 링크로 보여 주는 서비스입니다. 파일을 만지지 않고 글 중간에 짧은 폰 장면을 넣을 때 맞습니다.
- [FoundPhone-Studio](https://github.com/keoyyo85/FoundPhone-Studio)(MIT, 중국어 문서)는 앱 화면이 49개이고 여러 결말을 지원합니다. AI 도구가 이야기를 JSON으로 옮깁니다. SNS 화면이나 많은 앱이 필요할 때 맞습니다.
- [Glasstale](https://github.com/Glasstale/docs)은 Godot용 틀입니다. 여기도 이야기를 글 파일로 씁니다. Godot으로 게임을 만들 때 맞습니다.

대본을 읽을 수 있는 파일로 직접 쓰고 완성된 사이트를 통째로 갖고 싶다면 lorephone이 맞습니다.

## 라이선스

코드와 예제는 [MIT 라이선스](LICENSE)입니다. lorephone으로 쓴 이야기는 쓴 사람의 것이고, 출처를 적지 않아도 됩니다.

만든 이야기가 있으면 [이슈](https://github.com/taejs/lorephone/issues)로 보여 주세요. lorephone 자체를 고치고 싶다면 [CONTRIBUTING.md](CONTRIBUTING.md)를 보세요.
