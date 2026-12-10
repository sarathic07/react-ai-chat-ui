import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Message from './Message.jsx';
import { useChat } from './useChat.js';

const SUGGESTIONS = [
  'Explain micro-frontends in three bullet points',
  'Compare REST and GraphQL in a table',
  'Write a React hook that debounces a value',
];

export default function App() {
  const { messages, busy, send, stop, retry, clear } = useChat();
  const [draft, setDraft] = useState('');
  const listRef = useRef(null);
  const stickToBottom = useRef(true);
  const inputRef = useRef(null);

  const onScroll = () => {
    const el = listRef.current;
    stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };
  useLayoutEffect(() => {
    if (stickToBottom.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages]);

  useEffect(() => {
    if (!busy) inputRef.current?.focus();
  }, [busy]);

  const submit = (text) => {
    if (!text.trim() || busy) return;
    stickToBottom.current = true;
    send(text);
    setDraft('');
  };

  return (
    <div className="app">
      <header className="app__header">
        <h1>AI chat</h1>
        {messages.length > 0 && (
          <button type="button" className="link-btn" onClick={clear}>
            New chat
          </button>
        )}
      </header>

      <div className="app__list" ref={listRef} onScroll={onScroll} role="log" aria-live="polite" aria-label="Conversation">
        {messages.length === 0 ? (
          <div className="empty">
            <p>Ask anything. Answers stream in as they're written.</p>
            <div className="empty__suggestions">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" className="chip" onClick={() => submit(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) => <Message key={m.id} message={m} isLast={i === messages.length - 1} onRetry={retry} />)
        )}
      </div>

      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          submit(draft);
        }}
      >
        <label htmlFor="prompt" className="sr-only">
          Message
        </label>
        <textarea
          id="prompt"
          ref={inputRef}
          rows={1}
          value={draft}
          placeholder="Message (Enter to send, Shift+Enter for a new line)"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit(draft);
            }
          }}
        />
        {busy ? (
          <button type="button" className="btn btn--stop" onClick={stop}>
            Stop
          </button>
        ) : (
          <button type="submit" className="btn" disabled={!draft.trim()}>
            Send
          </button>
        )}
      </form>
    </div>
  );
}
