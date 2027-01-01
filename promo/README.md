# 홍보물

| 파일 | 내용 |
|---|---|
| `phone-anything-ko.mp4`, `phone-anything-en.mp4` | X에 올릴 영상. 1080x1080, 30fps, 약 30초 |
| `film/` | 영상과 README 그림을 다시 만드는 스크립트 |

영상과 GIF는 demo/cancel을 내보낸 다음 브라우저에서 눌러 가며 찍습니다. 대사를 고치면 스크립트를 다시 돌리면 됩니다. 소리는 `film/sound.mjs`가 처음부터 합성합니다.

Playwright는 이 레포에 넣지 않습니다. 다른 폴더에 설치하고 그 위치를 알려 줍니다. ffmpeg도 있어야 합니다.

```
npm install --prefix ~/phone-anything-film playwright
npx --prefix ~/phone-anything-film playwright install chromium
export PLAYWRIGHT_DIR=~/phone-anything-film

node promo/film/film.mjs ko        promo/phone-anything-ko.mp4
node promo/film/film.mjs en        promo/phone-anything-en.mp4
node promo/film/film.mjs ko gif    docs/assets/hook.ko.gif
node promo/film/film.mjs en gif    docs/assets/hook.en.gif
node promo/film/stills.mjs         docs/assets/의 그림
```

README 그림은 바뀐 폰의 앱, 접힌 페이지의 무대, 구독을 해지하시겠습니까?의 단톡방을 찍습니다.

글꼴은 컴퓨터에 있는 것을 씁니다. 지금 영상은 Pretendard가 설치된 Mac에서 찍었습니다.
