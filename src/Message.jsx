import { memo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="link-btn"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

export default memo(function Message({ message, isLast, onRetry }) {
  const { role, content, status, error } = message;

  if (role === 'user') {
    return (
      <div className="msg msg--user">
        <p className="msg__text">{content}</p>
      </div>
    );
  }

  return (
    <div className="msg msg--assistant" aria-busy={status === 'streaming'}>
      {status === 'streaming' && !content && <p className="typing" aria-label="Assistant is typing">•••</p>}
      {content && (
        <div className={`md${status === 'streaming' ? ' md--streaming' : ''}`}>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
        </div>
      )}
      {status === 'error' && (
        <div className="msg__error" role="alert">
          <span>{error}</span>
          {isLast && (
            <button type="button" className="btn btn--small" onClick={onRetry}>
              Retry
            </button>
          )}
        </div>
      )}
      {(status === 'done' || status === 'stopped') && (
        <div className="msg__actions">
          {status === 'stopped' && <span className="muted">Stopped</span>}
          {content && <CopyButton text={content} />}
          {isLast && (
            <button type="button" className="link-btn" onClick={onRetry}>
              Regenerate
            </button>
          )}
        </div>
      )}
    </div>
  );
});
