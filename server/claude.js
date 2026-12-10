import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic();

const SYSTEM = 'You are a helpful assistant in a chat app. Answer clearly and concisely. Use Markdown for lists, tables and code.';

export async function streamClaude(messages, onText, signal) {
  const stream = client.beta.messages.stream(
    {
      model: 'claude-opus-5-5',
      max_tokens: 64000,
      output_config: { effort: 'low' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM,
      messages,
    },
    { signal },
  );

  stream.on('text', (text) => onText(text));

  try {
    const message = await stream.finalMessage();
    if (message.stop_reason === 'refusal') {
      onText('\n\n_I can\'t help with that request._');
    }
    return message.stop_reason;
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) {
      err.publicMessage = 'The server has no valid Claude credentials. Run `ant auth login` or set ANTHROPIC_API_KEY, then restart.';
    } else if (err instanceof Anthropic.RateLimitError) {
      err.publicMessage = 'Too many requests right now. Wait a moment and try again.';
    } else if (err instanceof Anthropic.APIConnectionError) {
      err.publicMessage = 'The server could not reach the Claude API. Check the network and try again.';
    }
    throw err;
  }
}
