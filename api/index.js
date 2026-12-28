import { createRequestHandler } from '../src/server.js';

const handler = createRequestHandler();

export default async function vercelHandler(req, res) {
  return handler(req, res);
}
