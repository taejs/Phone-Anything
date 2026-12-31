# 잰 값을 폰에 옮기기

## theme.json이 담는 것 전부

이것이 전부다. 더 있는 것처럼 쓰면 `check`가 경고한다. 자세한 설명은 `docs/FORMAT.md`의 `theme.json` 대목에, 값을 거르는 코드는 `src/theme.js`의 `parseTheme`에 있다.

| 칸 | 값 | 잰 것 가운데 무엇을 넣나 |
|---|---|---|
| `color.background` | `#rrggbb` 필수 | 화면의 바탕 |
| `color.surface` | `#rrggbb` | 카드, 시트, 입력칸의 바탕. 없으면 바탕에서 계산한다 |
| `color.text` | `#rrggbb` 필수 | 본문 글자 |
| `color.muted` | `#rrggbb` | 흐린 글, 시각, 설명 |
| `color.line` | `#rrggbb` | 구분선 |
| `color.accent` | `#rrggbb` 필수 | 누를 수 있는 글, 단추, 안 읽음 점 |
| `color.accentText` | `#rrggbb` | 강조색 위에 얹힌 글자 |
| `color.bubble` | `#rrggbb` | 내가 보낸 말풍선 |
| `color.bubbleText` | `#rrggbb` | 그 말풍선의 글자 |
| `font.ui` | 글꼴 이름 목록 | 화면 전체. `()[]{};:<>\`는 쓸 수 없다 |
| `font.letter` | 글꼴 이름 목록 | 메모, 자막, 엔딩 글 |
| `font.files` | `{"이름": "fonts/x.woff2"}` | 작품 폴더 안의 파일만. 바깥 주소는 안 된다 |
| `radius.control` | 0~28 | 단추, 입력칸의 `cssRadius` |
| `radius.bubble` | 0~28 | 말풍선의 `cssRadius` |
| `radius.card` | 0~28 | 카드, 사진 칸의 `cssRadius` |
| `space` | 6~12 | 간격 격자의 기본 칸. 키우면 폰 전체 여백이 같이 커진다 |

- `background`, `text`, `accent` 셋만 있으면 돌아간다. 나머지를 비우면 이 셋에서 계산한다. **잰 값이 있으면 계산에 맡기지 말고 적는다.**
- 색을 하나라도 기본값에서 바꾸면 폰 전체가 적은 `accent`를 따르고 앱 아이콘도 그 색으로 칠해진다. 기본값 그대로면 캘린더는 빨강, 메모는 노랑처럼 앱마다 제 색을 쓴다.
- 모서리를 넣을 때는 `corner`의 `radius`가 아니라 `cssRadius`를 쓴다. `radius`는 초타원에 맞춘 값이라 이어진 모서리에서는 실제보다 크다.

## 대비 규칙

`check`는 여섯 쌍의 대비를 본다. 하나라도 4.5:1보다 낮으면 **오류**이고 작품이 나가지 않는다.

```
text/background   text/surface   muted/background
muted/surface     accentText/accent   bubbleText/bubble
```

원본 앱이 이 기준을 넘지 못하는 일은 흔하다(흐린 글이 특히 그렇다). 그때는 **밝기만 글자색 쪽으로 조금씩 옮겨** 4.5:1이 되는 첫 색을 쓰고, 원래 값과 바꾼 값을 `look.md`의 "바꾼 것"에 적는다. 색조를 바꾸거나 다른 칸을 손대지 않는다.

## 앱 하나만 다르게 입히기

```
## 메시지
theme: themes/chat.json
```

`themes/chat.json`의 형식은 `theme.json`과 같다. 걸리는 곳은 그 앱 안, 홈 화면의 그 아이콘, 그 앱에서 온 알림이다. `phone-anything theme <출처> > themes/chat.json`으로 사이트나 토큰 파일에서 바로 뽑을 수도 있다. 예제는 `examples/moving`이다.

## theme.json이 못 담는 것

줄 높이, 칸 높이, 안쪽 여백, 아이콘 획 굵기, 그림자, 흐림, 테두리 굵기, 움직임은 담지 못한다. 세 가지 길이 있다.

1. **`space`로 미는 것까지만 한다.** 여백 차이가 1~2pt면 `space`를 한 칸 올리거나 내려서 맞춘다. 가장 싸고, 대개 이것으로 충분하다.
2. **잰 값만 적고 넘긴다.** `look.md`에 적어 두면 다음 사람이 쓴다. 지어낸 폰이 원본과 몇 pt 다른 것은 흠이 아니다.
3. **플레이어의 CSS를 고친다.** 작품 폴더에서 CSS를 끼워 넣는 길은 없다. 꼭 필요하면 Phone-Anything 저장소를 고치는 진짜 코드 변경이고, 모든 작품에 함께 걸린다. 앱마다 `src/player/apps/<앱>/style.css`가 있으면 거기에 적고, 없으면 `src/player/player.css`에 적는다. 어느 쪽이든 그 앱에만 걸리도록 선택자를 좁힌다.

```css
/* 한 앱 안에서만. in-<앱> 은 messages, calendar, photos, notes, maps, phone, home 가운데 하나 */
.skin .in-messages .bubble { padding: 6px 12px }
```

쓸 수 있는 변수는 `src/theme.js`의 `variables()`가 만든다. 직접 색을 적지 말고 이 변수를 쓴다.

```
--background --surface --text --muted --line
--accent --accent-text --accent-ink --bubble --bubble-text
--sunk   바탕보다 살짝 가라앉은 색      --other  남이 보낸 말풍선과 눌린 바탕
--night  어두운 쪽 색                  --day    밝은 쪽 색
--scheme light 또는 dark               --space  간격 칸
--radius-control --radius-bubble --radius-card
--font-ui --font-letter
```

`--tint`는 그 자리에서 누를 수 있는 것의 색이고, 앱마다 달라진다. `.skin`이 붙은 곳은 그 앱의 테마가, `.skin-0`은 폰 전체 테마가 걸린 자리다.

## 아이콘

아이콘은 `images/`에 SVG로 직접 그려 넣는다. 잰 것은 테두리 네모 크기, 모서리, 획 굵기, 안쪽 여백이고, 그림 자체는 새로 그린다. 앱 아이콘 자리의 CSS는 `.app-icon`(62px, `border-radius: 23%`)이고, 테마를 입히면 바탕이 `--accent`로 칠해진다.
