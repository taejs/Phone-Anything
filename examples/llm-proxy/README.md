# AI chat proxy

[한국어](README.ko.md)

Run from the repository root with Node 20 or later. Set `OPENAI_API_KEY` in the server environment. List story origins separated by commas.

```sh
ALLOWED_ORIGINS=http://localhost:4173,https://story.example node examples/llm-proxy/server.js
```

Set `auth` to `proxy` and `url` to `http://127.0.0.1:8787/chat` in the [story settings](../../docs/LLM.en.md). Use HTTPS and update the URL when publishing. The server fixes the model to `gpt-5.4-mini` and limits requests to 16 KiB, output to 2,048 tokens and each IP to 10 requests per minute. It logs neither keys nor conversations.

**An origin list alone cannot prevent abuse.** Clients outside a browser can forge the origin. Add authentication and a spending limit for public use. A reverse proxy can make all requests appear to come from one IP.
