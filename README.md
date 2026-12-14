# React AI chat UI

A streaming chat interface in React, with a small Node server that calls Claude. It covers the details a production chat UI needs: answers that stream in word by word, Markdown while streaming, a Stop button, errors with retry, and scrolling that doesn't fight the reader.

It runs in **mock mode** by default, so you can try it with no API key and no cost.

**Live demo:** [react-ai-chat-ui.vercel.app](https://react-ai-chat-ui.vercel.app) runs in mock mode. Try Stop while an answer streams, or send a message containing "fail" to see the error and retry flow.

```
Browser (React, port 5173)  ──POST /api/chat──▶  Node server (port 8787)  ──stream──▶  Claude API
        ◀──────── server-sent events: text · done · error ────────
```

The browser never sees an API key: only the server talks to Claude.

## What it handles

| Feature | How | Where |
| --- | --- | --- |
| Streaming | The server relays Claude's text as server-sent events; the browser parses them from the `fetch` body. | `server/handler.js`, `src/sse.js` |
| Markdown while streaming | Lists, tables and code blocks render as they arrive, with a caret after the last word. | `src/Message.jsx` |
| Stop | Aborting the browser request closes the connection, and the server aborts the Claude stream, so generation stops and stops costing tokens. | `src/useChat.js`, `server/handler.js` |
| Errors and retry | A failed answer keeps what arrived, shows the reason and offers Retry. A dropped connection is detected too. | `src/useChat.js` |
| Regenerate, copy | On the last answer and on every answer. | `src/Message.jsx` |
| Scrolling | Follows the answer while you're at the bottom; stops following when you scroll up to read. | `src/App.jsx` |
| Accessibility | The conversation is a live region, keyboard send (Enter) and new line (Shift+Enter), visible focus, reduced-motion support. | `src/App.jsx`, `src/styles.css` |
| Refusals | If the model declines, the API retries on a fallback model; a final refusal shows a short note. | `server/claude.js` |

## Run it

Needs Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173. Mock mode streams a sample answer. Include the word "fail" in a message to see the error and retry flow.

### Live mode (Claude)

Sign in to a Claude Console account, or set an API key, then start in live mode:

```bash
ant auth login        # or set ANTHROPIC_API_KEY
npm run dev:live
```

Live mode uses `claude-opus-5-5` with low effort, which suits chat. Change it in `server/claude.js`.

## Structure

```
api/
  chat.js     Vercel function for the hosted demo (mock mode only)
server/
  index.js    local HTTP server, mock or live mode
  handler.js  input checks, SSE, abort on disconnect
  claude.js   Claude streaming call and error messages
  mock.js     canned streaming answer for demos and tests
src/
  useChat.js  chat state, streaming request, stop, retry
  sse.js      server-sent event parser for fetch bodies
  App.jsx     layout, composer, auto-scroll
  Message.jsx message rendering and actions
```

## Stack

React 19 · Vite 8 · Node.js · Anthropic TypeScript SDK · react-markdown

## License

MIT
