import { createRemoteJWKSet, errors, jwtVerify } from 'jose';

const issuer = process.env.KONI_ID_ISSUER!;
const discovery = await fetch(`${issuer}/.well-known/openid-configuration`, {
  signal: AbortSignal.timeout(10_000),
});
if (!discovery.ok) throw new Error(`Koni-ID answered ${discovery.status}.`);
const { jwks_uri, userinfo_endpoint } = (await discovery.json()) as Record<string, string>;
const keys = createRemoteJWKSet(new URL(jwks_uri!));

export interface Caller {
  sub: string;
  scopes: string[];
}

/** The token is not good. Any other error means that Koni-ID's keys could not be read. */
export class InvalidToken extends Error {}

const UNREADABLE_KEYS = [errors.JWKSTimeout.code, errors.JWKSInvalid.code, errors.JOSEError.code];

/** Who sent this access token of Koni-ID. */
export async function verify(token: string): Promise<Caller> {
  const { payload } = await jwtVerify(token, keys, {
    algorithms: ['RS256'],
    typ: 'at+jwt',
    issuer,
    audience: userinfo_endpoint!,
    requiredClaims: ['sub', 'exp'],
  }).catch((error: unknown) => {
    if (!(error instanceof errors.JOSEError) || UNREADABLE_KEYS.includes(error.code)) throw error;
    throw new InvalidToken(error.code);
  });
  if (payload.cnf) throw new InvalidToken('The token is bound to a key.');
  return { sub: payload.sub!, scopes: String(payload.scope ?? '').split(' ') };
}
