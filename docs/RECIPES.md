# 예제

플레이어가 할 일부터 고른다. 폴더마다 1분 안팎의 작품 한 편이 있다. 두 언어의 길은 같다. `phone-anything recipes typing --lang ko`로 글만 읽거나 `phone-anything init draft --recipe typing --lang ko`로 그림까지 복사한다. 저장소에서는 phone-anything 대신 `node bin/phone-anything.js`를 쓴다.

이름, 조건, 엔딩을 고칠 때마다 `phone-anything check draft --routes --read`로 길과 대본을 본다. `phone-anything build draft`로 만든 draft/dist/index.html을 연다. 두 언어를 한꺼번에 보려면 `phone-anything check recipes/typing --routes`를 쓴다. [문법](FORMAT.md) · [앱별 항목](../llms.txt)

길게 쓰려면 read-receipt의 `## when read 원장` 뒤에 remembered-lie의 선택지를 붙여 본다. 조건에 적은 방 이름과 답장도 맞춘다. 제목과 시작 시각은 하나씩 둔다. 엔딩에 닿으면 끝나므로 다음 사건을 먼저 넣고 `## when said 출장 중` 같은 조건으로 잇는다.

| ID | 제목 | 쓰는 때 | 앱 | 장치 |
|---|---|---|---|---|
| affection | 두 자리 | 숨은 호감도에 따라 초대가 달라지게 할 때 | messages | stats, if, choice |
| battery | 마지막 1퍼센트 | 배터리 표시와 답장 제한 시간을 맞출 때 | messages | battery, timeout |
| calendar-code | 첫 출근 | 일정의 날짜로 메모를 열 때 | calendar, notes | code, clue, unlock, open |
| comment-war | 공동 작품 | 사진 한 장을 두고 댓글에서 다투게 할 때 | insta | comments, open, choice |
| confession | 사과문 | 챗봇에 남긴 질문으로 범인을 밝힐 때 | ai | history, open |
| deleted-note | 퇴사 면담 | 최근 삭제된 메모에서 초안을 찾게 할 때 | notes | deleted, open |
| free-text | 오늘의 메뉴 | 직접 쓴 답에서 낱말을 찾고 나머지도 받을 때 | messages | type, fallback |
| gallery | 동창회 | 갈림길마다 도감에 힌트를 남길 때 | map, tweets | open, choice, ending |
| group-chat | 송별회 | 비공개 단체방을 뒤늦게 보여 줄 때 | messages | with, show, open |
| photo-code | 세탁소 | 사진 속 숫자를 암호로 쓸 때 | photos, notes | code, clue, unlock, open |
| read-receipt | 병가 | 읽는 순간 들키게 할 때 | messages | read, choice |
| remembered-lie | 출장 | 예전 답장을 나중에 다시 물을 때 | messages | said, if, time |
| search-history | 빈 손 | 검색 순서로 거짓말을 드러낼 때 | browser | open, show |
| stage-message | 면접 | 무대 위에서 몰래 문자를 받고 폰으로 돌아갈 때 | messages | scene, stand, in, choice |
| time-skip | 내일부터 | 한밤의 약속을 다음 날로 넘길 때 | messages | time, choice |
| typing | 긴 답장 | 답장 없이 입력 중 표시만 남길 때 | messages | typing, wait |
| voicemail | 빈집 | 전화를 놓쳐도 음성 메시지로 단서를 줄 때 | phone | call, decline, show, voicemail, open |
| wrong-reply | 동명이인 | 같은 이름의 두 방을 오갈 때 | messages | in, choice |
