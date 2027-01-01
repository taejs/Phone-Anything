# AI 대화 중계

[English](README.md)

저장소 루트에서 Node 20 이상으로 실행합니다. 서버 환경에 `OPENAI_API_KEY`를 설정하고 이야기 사이트의 출처를 쉼표로 나눠 적습니다.

```sh
ALLOWED_ORIGINS=http://localhost:4173,https://story.example node examples/llm-proxy/server.js
```

[작품 설정](../../docs/LLM.md)에서 `auth`는 `proxy`, `url`은 `http://127.0.0.1:8787/chat`입니다. 공개할 때는 HTTPS로 연결하고 주소를 바꾸세요. 서버는 `gpt-5.4-mini`로 고정하고 본문 16 KiB, 출력 2,048토큰, IP당 매분 10번까지 받습니다. 키와 대화를 기록하지 않습니다.

**출처 목록만으로는 남용을 막을 수 없습니다.** 브라우저 밖에서는 출처를 꾸밀 수 있습니다. 공개 서비스에는 사용자 인증과 비용 한도를 두세요. 앞에 다른 서버가 있으면 모든 요청이 같은 IP로 보일 수 있습니다.
