# AI 대화

[English](LLM.en.md)

기본은 꺼져 있습니다. 작가가 `llm.json`을 넣고 방에 `persona:`를 적어도, 플레이어가 설정에서 **AI 대화**를 켜고 직접 보내야 첫 요청이 나갑니다. 설정은 폰 위쪽의 배터리를 누르면 열립니다.

## 어느 방에서 답할까

```
## messages
### 수아
persona: 짧은 반말을 쓴다. 도서관이 닫는 시간은 안다. 누리가 어디 있는지는 모른다.
수아: 같이 갈래?

## ai
### 책 찾기
persona: 도서관 사서다. 책 제목이 모호하면 저자를 묻는다.
me: 바다에 관한 책 좀 찾아줘.
ai: 소설을 찾으세요?
```

방 제목 바로 아래에 한 줄로 적습니다. 메시지에서는 방 이름으로 답합니다. `with:`가 있으면 첫 번째 사람이 답합니다. 두 언어라면 같은 방에 각각 적으세요.

**내보낸 파일을 열면 플레이어가 인물 설정, 잠긴 글, 아직 안 나온 사건과 엔딩까지 읽을 수 있습니다.** 인물 설정에는 비밀을 넣지 마세요. 요청에는 이 설정과 현재 방에 나온 말, 현재 보이는 선택지, 새로 쓴 말만 담습니다. 그림은 설명만 보냅니다. 다른 방, 잠금 정보, 앞으로 일어날 일은 보내지 않습니다.

## 작품 폴더에 llm.json 넣기

```json
{
  "provider": "openai-compatible",
  "model": "gpt-5.4-mini",
  "auth": "proxy",
  "url": "http://127.0.0.1:8787/chat",
  "maxTurns": 8
}
```

- **내 서버**는 `proxy`와 전체 주소를 씁니다. [중계 예제](../examples/llm-proxy/README.ko.md)는 서버에서 모델을 고정합니다. 브라우저는 `{"input":"…"}`을 보내고 `{"text":"…"}`을 받습니다. 서버가 대화를 어느 제공자에게 넘기는지도 플레이어에게 알려 주세요.
- **플레이어 키**는 `player`입니다. `url`을 빼면 제공자의 기본 주소를 씁니다. 플레이어가 넣은 키는 이 탭의 `sessionStorage`에 기억합니다. 새로 열면 다시 동의해야 합니다. 설정에서 지울 수 있습니다.
- **내 컴퓨터**는 `none`, `openai-compatible`, 예를 들어 `qwen3:4b`를 씁니다. `url`을 빼면 `http://localhost:11434/v1/chat/completions`입니다. 플레이어의 컴퓨터에 모델이 있어야 합니다. [Ollama 모델](https://ollama.com/library/qwen3) · [호환 API](https://docs.ollama.com/api/openai-compatibility)

주소는 HTTPS 전체 주소입니다. `localhost`와 `127.0.0.1`은 중계와 로컬 모델에서 HTTP도 됩니다. `none`은 이 두 호스트만 허용합니다. 주소에 사용자 이름, 암호, 쿼리, 조각을 넣지 마세요. 키는 작품 폴더에 두지 마세요. `build`는 알 수 없는 항목과 키처럼 보이는 설정을 거절합니다.

## 요청과 답

- `openai-compatible`은 `POST https://api.openai.com/v1/chat/completions`에 `model`, `messages`(system, user), `max_completion_tokens`를 보냅니다. 로컬에서는 `max_tokens`를 씁니다. 직접 호출할 때는 `Authorization: Bearer …`를 붙입니다. 답은 `choices[0].message.content`에서 읽습니다. [요청](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create) · [gpt-5.4-mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini)
- `anthropic`은 `POST https://api.anthropic.com/v1/messages`에 `model`, `system`, `messages`(user), `max_tokens`를 보냅니다. 직접 호출할 때는 `x-api-key`, `anthropic-version: 2026-10-21`, `anthropic-dangerous-direct-browser-access: true`를 붙입니다. 첫 번째 `text` 블록을 읽습니다. 모델 예시는 `claude-haiku-5-5`입니다. [요청](https://platform.claude.com/docs/en/api/messages/create) · [모델](https://platform.claude.com/docs/en/models/overview) · [브라우저 헤더](https://github.com/anthropics/anthropic-sdk-typescript/blob/main/src/client.ts)

브라우저에서 직접 보내려면 서버가 페이지 출처와 POST, JSON 및 인증 헤더를 CORS로 허용해야 합니다. `file://`는 출처가 `null`일 수 있습니다. 미리보기는 `dev`로 열고 Ollama는 필요할 때 `OLLAMA_ORIGINS`에 출처를 추가하세요. 브라우저에서는 같은 사이트의 스크립트가 키를 읽을 수 있습니다. 공개 작품에는 중계를 권합니다. [OpenAI 키 안내](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety) · [Anthropic SDK](https://github.com/anthropics/anthropic-sdk-typescript) · [Ollama FAQ](https://docs.ollama.com/faq)

## 이야기는 어떻게 이어지나

답은 JSON 한 개입니다. `{"choice":2}`면 지금 보이는 두 번째 선택지를 누릅니다. 번호는 1부터 세고 엔진에서 다시 확인합니다. 뜻이 모호하면 `{"reply":"어디서 만날까?"}`처럼 대화만 남기고 선택지는 그대로 둡니다. 자유 대화는 `typed`, `said`, `read` 조건을 만들지 않습니다. AI 대화를 켠 방에서는 입력칸을 AI가 씁니다. `> type:`에 필요한 답은 AI를 끄고 보낼 수 있습니다.

한 번에 입력 160자, 답 240자까지입니다. `maxTurns`는 한 판에서 모든 방을 합친 성공 횟수입니다. 기본 8, 최대 20입니다. 선택지 맞추기도 한 번입니다. 18초 안에 답이 없거나 오류가 나면 입력을 남깁니다. 기다리는 동안에도 선택지를 누를 수 있습니다.

자유 대화는 입력과 답을, 맞춘 선택지는 고른 번호를 저장합니다. 이어하기 코드와 공유 링크에도 대화가 들어갑니다. 되감기와 이어하기는 기록을 다시 씁니다. `check`는 AI 없이 갈 수 있는 길을 찾습니다.
