# 테마 도구

사이트 주소, 디자인 토큰 파일, 미리 만든 테마 가운데 하나를 `theme.json`으로 바꿉니다. 엔진은 이 폴더가 없어도 돕니다.

```
phone-anything theme https://example.com my-story     사이트에서 읽어 작품 폴더에 쓴다
phone-anything theme tokens.json my-story             DTCG 토큰 파일에서 (dembrandt --dtcg의 결과도 된다)
phone-anything theme yuja my-story                    미리 만든 테마
phone-anything theme                                  쓰는 법과 테마 이름
```

- 가져오는 것은 색, 글꼴 계열, 모서리, 간격입니다. 이름, 로고, 아이콘, 그림, 글꼴 파일은 가져오지 않습니다. 사이트 전용 글꼴은 고딕, 명조, 고정폭 가운데 어느 쪽인지만 남깁니다.
- 글자와 바탕의 대비가 4.5:1보다 낮으면 글자색의 밝기를 옮겨 맞춥니다.
- Chrome(또는 Edge, Brave, Chromium)이 있으면 빈 프로필로 잠깐 띄워 화면에 칠해진 색을 읽습니다. 다른 곳에 있으면 `CHROME_PATH`로 알려 줍니다. 없거나 `--no-browser`를 붙이면 CSS 파일만 읽습니다. 이때는 스크립트로 그리는 사이트의 바탕색이 틀릴 수 있습니다.
- http와 https의 바깥 주소만 읽습니다. 리다이렉트는 세 번까지 따라가고 갈 때마다 주소를 다시 검사합니다. 로그인이 필요한 페이지와 자동 접속을 막는 사이트는 읽지 못합니다.
- 폴더를 주지 않으면 화면에 내보냅니다. `phone-anything theme yuja > my-story/themes/chat.json`으로 저장하고 앱 제목 아래에 `theme: themes/chat.json`을 적으면 그 앱만 바뀝니다.
- 남의 사이트 색을 쓴 테마에 그 서비스의 이름이나 로고를 붙이지 마세요.

미리 만든 테마: `yuja` 유자, `night-sea` 밤바다, `stationery` 문방구, `typewriter` 타자기, `morning-paper` 조간. 모두 지어낸 것입니다.

파일: `guard.js` 네트워크 검사, `chrome.js`와 `page.js` Chrome으로 읽기, `css.js` CSS만 읽기, `dtcg.js` 토큰 읽기, `theme.js` 모은 값을 테마로 바꾸기.
