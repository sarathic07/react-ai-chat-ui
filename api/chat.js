import { handleChat } from '../server/handler.js';

export default function handler(req, res) {
  return handleChat(req, res);
}
