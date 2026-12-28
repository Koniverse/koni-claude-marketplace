import type { KoniIdTokens, TokenStore } from '@koniverse/koni-id-sdk/server';
import type pg from 'pg';

export function createTokenStore(pool: pg.Pool): TokenStore {
  return {
    async withLock(sessionId, run) {
      const client = await pool.connect();
      let closed: Error | undefined;
      const onError = (error: Error) => (closed = error);
      client.on('error', onError);

      const save = (tokens: KoniIdTokens | undefined) =>
        client.query('UPDATE product_session SET koni_id_tokens = $2 WHERE id = $1', [
          sessionId,
          tokens === undefined ? null : JSON.stringify(tokens),
        ]);

      try {
        await client.query('BEGIN');
        const { rows } = await client.query<{ koni_id_tokens: KoniIdTokens | null }>(
          'SELECT koni_id_tokens FROM product_session WHERE id = $1',
          [sessionId],
        );
        let tokens = rows[0]?.koni_id_tokens ?? undefined;
        const result = await run({
          get: async () => tokens,
          set: async (next) => {
            const { rowCount } = await save(next);
            if (rowCount === 0) throw new Error('There is no such session.');
            tokens = next;
          },
          delete: async () => {
            await save(undefined);
            tokens = undefined;
          },
        });
        await client.query('COMMIT');
        return result;
      } catch (error) {
        await client.query('ROLLBACK').catch(() => undefined);
        throw error;
      } finally {
        client.off('error', onError);
        client.release(closed);
      }
    },
  };
}
