import type { KoniIdUser } from '@koniverse/koni-id-sdk/server';
import { pool } from './db.js';

/** The user who signed in, made at their first sign-in. Answers their id. */
export async function signedInWithKoni(user: KoniIdUser): Promise<string> {
  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO app_user (koni_sub, email, name)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE
       SET koni_sub = EXCLUDED.koni_sub, name = EXCLUDED.name
     RETURNING id`,
    [user.sub, user.email, user.name ?? null],
  );
  return rows[0]!.id;
}
