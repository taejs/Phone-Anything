# AI chat

[한국어](LLM.md)

AI chat starts off. Even with `llm.json` and a room’s `persona:` in place, the first request waits until the player turns on **AI chat** and sends a message. Tap the battery at the top of the phone to open settings.

## Who answers?

```
## messages
### Lee
persona: Use short sentences. You know when the library closes. You have no idea where Jo is.
Lee: Coming with me?

## ai
### Book search
persona: You’re a librarian. Ask for the author if the title is unclear.
me: Find me a book about the sea.
ai: Are you looking for a novel?
```

Put the persona on one line just below the room heading. In Messages, the room name is the speaker. With `with:`, the first person speaks. For two languages, add a persona to the corresponding room in each file.

**Players can read the persona, locked text, future events and endings in the exported files.** Keep secrets out of the persona. The request contains the persona, conversation so far in the open room, visible choices and the new message. Pictures contribute only their descriptions. Other rooms, lock details and future events stay out of the request.

## Add llm.json beside story.md

```json
{
  "provider": "openai-compatible",
  "model": "gpt-5.4-mini",
  "auth": "proxy",
  "url": "http://127.0.0.1:8787/chat",
  "maxTurns": 8
}
```

- **Your server** uses `proxy` and a full endpoint URL. The [example proxy](../examples/llm-proxy/README.md) fixes the model on the server. The browser sends `{"input":"…"}` and receives `{"text":"…"}`. Tell players which provider receives their messages from your server.
- **Player key** uses `player`. Omit `url` for the provider’s default endpoint. The player’s key stays in this tab’s `sessionStorage`. They must consent again on reload and can clear the key in settings.
- **Local model** uses `none`, `openai-compatible` and a model such as `qwen3:4b`. The default URL is `http://localhost:11434/v1/chat/completions`. Install the model on the player’s computer. [Ollama models](https://ollama.com/library/qwen3) · [Compatibility](https://docs.ollama.com/api/openai-compatibility)

Use a full HTTPS URL. Proxies and local models may use HTTP on `localhost` or `127.0.0.1`. Only these two hosts work with `none`. Leave user names, passwords, queries and fragments out of URLs. Keep keys outside the work folder. `build` rejects unknown fields and settings that look like keys.

## Requests and replies

- `openai-compatible` sends `model`, `messages` (system, user) and `max_completion_tokens` to `POST https://api.openai.com/v1/chat/completions`. Local requests use `max_tokens`. Direct calls add `Authorization: Bearer …`. Read the reply from `choices[0].message.content`. [Request](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create) · [gpt-5.4-mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini)
- `anthropic` sends `model`, `system`, `messages` (user) and `max_tokens` to `POST https://api.anthropic.com/v1/messages`. Direct calls add `x-api-key`, `anthropic-version: 2026-10-21` and `anthropic-dangerous-direct-browser-access: true`. Read the first text block. One model is `claude-haiku-5-5`. [Request](https://platform.claude.com/docs/en/api/messages/create) · [Models](https://platform.claude.com/docs/en/models/overview) · [Browser header](https://github.com/anthropics/anthropic-sdk-typescript/blob/main/src/client.ts)

Direct browser calls require CORS permission for the page origin, POST, JSON and authentication headers. A `file://` page may have a `null` origin. Preview with `dev` and add the origin to `OLLAMA_ORIGINS` if needed. Scripts on the same site can read browser keys. Use a proxy for public stories. [OpenAI key safety](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety) · [Anthropic SDK](https://github.com/anthropics/anthropic-sdk-typescript) · [Ollama FAQ](https://docs.ollama.com/faq)

## How the story continues

The model returns one JSON object. `{"choice":2}` selects the second visible choice. Counting starts at one and the engine checks the choice again. For an ambiguous message, `{"reply":"Where should we meet?"}` adds a conversation and leaves choices available. Free chat sets no `typed`, `said` or `read` conditions. AI chat takes over the input field in enabled rooms. Turn it off to use scripted `> type:` replies.

Messages allow 160 characters and replies 240. `maxTurns` counts successful turns across all rooms in one playthrough, including matched choices. The default is 8 and the maximum is 20. Errors and the 18-second timeout leave the draft in place. Choices stay available while waiting.

The save records both sides of a free conversation or the selected choice number. Continue codes and shared links carry the conversation too. Rewind and resume replay the record. `check` explores routes available with AI off.
