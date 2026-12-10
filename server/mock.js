const sleep = (ms, signal) =>
  new Promise((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(t);
      reject(new Error('aborted'));
    }, { once: true });
  });

function answerFor(question) {
  return `Here's a mock answer to **"${question.slice(0, 80)}"**. In live mode this text comes from Claude, streamed piece by piece the same way.

What the UI handles while text streams in:

1. **Markdown**: lists, tables, \`inline code\` and code blocks render as they arrive.
2. **Stop**: press Stop and the server stops generating straight away.
3. **Errors**: a failed answer keeps what arrived and offers a retry.

| Feature | Where |
| --- | --- |
| Streaming over SSE | \`server/index.js\` |
| Rendering and auto-scroll | \`src/Message.jsx\`, \`src/App.jsx\` |

\`\`\`js
// Reading the stream in the browser
for await (const event of readEvents(response.body)) {
  if (event.type === 'text') append(event.text);
}
\`\`\`

Send a message containing "fail" to see the error state.`;
}

export async function streamMock(messages, onText, signal) {
  const question = messages.at(-1).content;
  const words = answerFor(question).split(/(?<=\s)/);
  await sleep(400, signal);

  for (let i = 0; i < words.length; i++) {
    if (/\bfail\b/i.test(question) && i === 25) {
      const err = new Error('Mock failure');
      err.publicMessage = 'Mock error: the connection dropped halfway. Retry to generate the answer again.';
      throw err;
    }
    onText(words[i]);
    await sleep(25, signal);
  }
  return 'end_turn';
}
