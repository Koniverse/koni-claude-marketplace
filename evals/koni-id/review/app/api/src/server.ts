import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { portfolioOf } from './portfolio.js';
import { InvalidToken, verify, type Caller } from './token.js';

const app = new Hono();

app.get('/api/portfolio', async (c) => {
  const token = c.req.header('authorization')?.match(/^Bearer (\S+)$/i)?.[1] ?? '';
  let caller: Caller;
  try {
    caller = await verify(token);
  } catch (error) {
    if (error instanceof InvalidToken) {
      return c.body(null, 401, { 'www-authenticate': 'Bearer error="invalid_token"' });
    }
    console.error(error);
    return c.body(null, 503);
  }
  if (!caller.scopes.includes('openid')) {
    return c.body(null, 403, { 'www-authenticate': 'Bearer error="insufficient_scope"' });
  }
  return c.json(await portfolioOf(caller.sub));
});

serve({ fetch: app.fetch, port: 4000 });
