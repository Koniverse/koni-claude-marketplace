import { serve } from '@hono/node-server';
import { Hono } from 'hono';

const app = new Hono();

app.get('/', (c) => c.html('<h1>Kite</h1>'));

serve({ fetch: app.fetch, port: 3000 });
