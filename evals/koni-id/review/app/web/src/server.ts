import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { csrf } from 'hono/csrf';
import { callback, currentSession, signedOut, signIn, signOut } from './auth.js';
import { config } from './config.js';
import { pool } from './db.js';
import { deleteOldSessions } from './sessions.js';
import { visitorOf } from './visitor.js';

const app = new Hono();
app.use(csrf({ origin: config.origin }));

// 10 requests a minute for each visitor.
const visits = new Map<string, number>();
setInterval(() => visits.clear(), 60_000).unref();
for (const path of ['/auth/sign-in', '/auth/callback']) {
  app.use(path, async (c, next) => {
    const visitor = visitorOf(c.req.header('x-forwarded-for'));
    const count = (visits.get(visitor) ?? 0) + 1;
    visits.set(visitor, count);
    if (count > 10) return c.text('Too many requests. Please wait a minute.', 429);
    await next();
  });
}

app.get('/auth/sign-in', () => signIn());
app.get('/auth/callback', (c) => callback(c.req.raw));
app.post('/auth/sign-out', (c) => signOut(c.req.raw));
app.get('/signed-out', (c) => signedOut(c.req.raw));

app.get('/', async (c) => {
  const session = await currentSession(c.req.raw);
  if (!session) return c.html('<a href="/auth/sign-in">Sign in with Koni</a>');
  const { rows } = await pool.query<{ name: string | null }>(
    'SELECT name FROM app_user WHERE id = $1',
    [session.userId],
  );
  return c.json({ hello: rows[0]?.name ?? 'Koni user' });
});

setInterval(() => void deleteOldSessions().catch(console.error), 60 * 60 * 1000).unref();

const server = serve({ fetch: app.fetch, port: 3000 });
process.on('SIGTERM', () => {
  // Kubernetes gives this server 40 seconds.
  server.close(() => void pool.end().then(() => process.exit(0)));
});
