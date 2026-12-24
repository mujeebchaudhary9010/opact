import type { IncomingMessage, ServerResponse } from 'node:http';
import { getRequestListener } from '@hono/node-server';
import { getServerApp } from '../apps/api/src/bootstrap';

export const config = {
  api: {
    bodyParser: false,
  },
};

let cachedListener: ReturnType<typeof getRequestListener> | null = null;

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
) {
  if (!cachedListener) {
    const { app } = await getServerApp();
    cachedListener = getRequestListener(app.fetch);
  }
  return cachedListener(req, res);
}
