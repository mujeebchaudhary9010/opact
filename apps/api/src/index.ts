import { serve } from '@hono/node-server';
import { getServerApp } from './bootstrap';

const port = Number(process.env.PORT || 8787);

async function main() {
  const { app, driver } = await getServerApp();
  serve({ fetch: app.fetch, port }, (info) => {
    console.log(
      `OPACT API listening on http://localhost:${info.port} (driver: ${driver})`,
    );
  });
}

main().catch((err) => {
  console.error('Failed to start OPACT API:', err);
  process.exit(1);
});
