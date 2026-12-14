import { createServer } from 'node:http';
import { handleChat } from './handler.js';
import { streamMock } from './mock.js';

const PORT = 8787;
const live = process.argv.includes('--live');
const stream = live ? (await import('./claude.js')).streamClaude : streamMock;

createServer((req, res) => {
  if (req.url !== '/api/chat') {
    res.writeHead(404).end();
    return;
  }
  handleChat(req, res, stream);
}).listen(PORT, () => {
  console.log(`Chat server on http://localhost:${PORT} (${live ? 'live: Claude API' : 'mock mode: no API calls'})`);
});
