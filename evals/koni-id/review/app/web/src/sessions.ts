import { createHash, randomBytes } from 'node:crypto';
import { cookie, cookieOf, SESSION } from './cookies.js';
import { pool } from './db.js';

const DAYS_7 = 7 * 24 * 60 * 60;
const hash = (secret: string) => createHash('sha256').update(secret).digest('hex');

export interface Session {
  id: string;
  userId: string;
  unansweredSince: Date | null;
}

export async function createSession(userId: string) {
  const secret = randomBytes(32).toString('base64url');
  const id = hash(secret);
  await pool.query(
    `INSERT INTO product_session (id, user_id, expires_at) VALUES ($1, $2, now() + interval '7 days')`,
    [id, userId],
  );
  return { id, cookie: cookie(SESSION, secret, DAYS_7) };
}

export async function sessionOf(request: Request): Promise<Session | undefined> {
  const secret = cookieOf(request, SESSION);
  if (!secret) return undefined;
  const { rows } = await pool.query<Session>(
    `SELECT id, user_id AS "userId", unanswered_since AS "unansweredSince"
     FROM product_session WHERE id = $1 AND expires_at > now()`,
    [hash(secret)],
  );
  return rows[0];
}

export const setUnanswered = (id: string, since: Date | null) =>
  pool.query('UPDATE product_session SET unanswered_since = $2 WHERE id = $1', [id, since]);

export const endSession = (id: string) =>
  pool.query('DELETE FROM product_session WHERE id = $1', [id]);

export const deleteOldSessions = () =>
  pool.query('DELETE FROM product_session WHERE expires_at < now()');

export const noSession = cookie(SESSION, '', 0);
