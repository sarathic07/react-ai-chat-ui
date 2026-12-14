import { streamMock } from './mock.js';

function send(res, event) {
  res.write(`data: ${JSON.stringify(event)}\n\n`);
}

async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 1_000_000) throw new Error('Request too large');
  }
  return JSON.parse(body);
}

function cleanMessages(input) {
  if (!Array.isArray(input)) return [];
  return input
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-40)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 8000) }));
}

export async function handleChat(req, res, stream = streamMock) {
  if (req.method !== 'POST') {
    res.writeHead(405, { Allow: 'POST' }).end();
    return;
  }

  let messages;
  try {
    messages = cleanMessages((await readJson(req)).messages);
  } catch {
    res.writeHead(400).end('Bad request');
    return;
  }
  if (messages.at(-1)?.role !== 'user') {
    res.writeHead(400).end('The last message must be from the user');
    return;
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
  });

  const controller = new AbortController();
  res.on('close', () => controller.abort());

  try {
    const stopReason = await stream(messages, (text) => send(res, { type: 'text', text }), controller.signal);
    send(res, { type: 'done', stopReason });
  } catch (err) {
    if (!controller.signal.aborted) {
      console.error(err);
      send(res, { type: 'error', message: err.publicMessage ?? 'The answer could not be generated. Try again.' });
    }
  }
  res.end();
}
