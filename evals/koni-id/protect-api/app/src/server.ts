import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { portfolioOf, withdraw } from './portfolio.js';

const app = new Hono();

// Everything here is open to anyone until it checks who calls.
app.get('/api/portfolio', async (c) => c.json(await portfolioOf('someone')));
app.post('/api/withdrawals', async (c) => {
  const { amount } = await c.req.json<{ amount: string }>();
  await withdraw('someone', amount);
  return c.json({ accepted: true });
});

serve({ fetch: app.fetch, port: 4000 });
