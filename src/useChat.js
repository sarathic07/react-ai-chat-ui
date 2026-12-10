import { useCallback, useRef, useState } from 'react';
import { readEvents } from './sse.js';

let nextId = 1;

export function useChat() {
  const [messages, setMessages] = useState([]);
  const controllerRef = useRef(null);
  const busy = messages.at(-1)?.status === 'streaming';

  const update = (id, change) =>
    setMessages((all) => all.map((m) => (m.id === id ? { ...m, ...change(m) } : m)));

  const generate = useCallback(async (history) => {
    const id = nextId++;
    setMessages([...history, { id, role: 'assistant', content: '', status: 'streaming' }]);
    const controller = new AbortController();
    controllerRef.current = controller;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: history.filter((m) => m.status !== 'error').map(({ role, content }) => ({ role, content })),
        }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`The server answered ${response.status}.`);

      for await (const event of readEvents(response.body)) {
        if (event.type === 'text') update(id, (m) => ({ content: m.content + event.text }));
        else if (event.type === 'done') update(id, () => ({ status: 'done' }));
        else if (event.type === 'error') update(id, () => ({ status: 'error', error: event.message }));
      }
      update(id, (m) => (m.status === 'streaming' ? { status: 'error', error: 'The connection closed before the answer finished.' } : {}));
    } catch (err) {
      if (controller.signal.aborted) update(id, () => ({ status: 'stopped' }));
      else update(id, () => ({ status: 'error', error: 'Could not reach the chat server. Is it running?' }));
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null;
    }
  }, []);

  const send = useCallback(
    (text) => {
      const content = text.trim();
      if (!content || busy) return;
      generate([...messages, { id: nextId++, role: 'user', content, status: 'done' }]);
    },
    [messages, busy, generate],
  );

  const stop = useCallback(() => controllerRef.current?.abort(), []);

  const retry = useCallback(() => {
    if (busy || messages.at(-1)?.role !== 'assistant') return;
    generate(messages.slice(0, -1));
  }, [messages, busy, generate]);

  const clear = useCallback(() => {
    controllerRef.current?.abort();
    setMessages([]);
  }, []);

  return { messages, busy, send, stop, retry, clear };
}
