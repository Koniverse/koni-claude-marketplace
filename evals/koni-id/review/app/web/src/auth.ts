import { createKoniId, KoniIdError } from '@koniverse/koni-id-sdk/server';
import { config } from './config.js';
import { cookie, cookieOf, SIGN_IN, SIGN_OUT } from './cookies.js';
import { pool } from './db.js';
import {
  createSession,
  endSession,
  noSession,
  sessionOf,
  setUnanswered,
  type Session,
} from './sessions.js';
import { createTokenStore } from './token-store.js';
import { signedInWithKoni } from './users.js';

const WITHOUT_KONI_ID_MS = 60 * 60 * 1000;

export const koniId = createKoniId({
  issuer: config.issuer,
  clientId: config.clientId,
  clientSecret: config.clientSecret,
  redirectUri: `${config.origin}/auth/callback`,
  postLogoutRedirectUri: `${config.origin}/signed-out`,
  tokenStore: createTokenStore(pool),
});

function redirect(url: string, ...cookies: string[]): Response {
  const headers = new Headers({ location: url });
  for (const each of cookies) headers.append('set-cookie', each);
  return new Response(null, { status: 303, headers });
}

function signInFailed(error: unknown): Response {
  if (!(error instanceof KoniIdError)) throw error;
  const page = (status: number, html: string) => {
    const headers = new Headers({ 'content-type': 'text/html; charset=utf-8' });
    headers.append('set-cookie', cookie(SIGN_IN, '', 0));
    return new Response(html, { status, headers });
  };
  switch (error.code) {
    case 'unavailable':
      return page(503, 'Signing in does not work right now. Please try again in a minute.');
    case 'misconfigured':
      console.error(error);
      return page(500, 'Signing in does not work. We have been told.');
    default:
      return page(400, 'Not signed in. <a href="/auth/sign-in">Please sign in again.</a>');
  }
}

export async function signIn(): Promise<Response> {
  try {
    const { url, transaction } = await koniId.startSignIn();
    return redirect(url, cookie(SIGN_IN, transaction, 600));
  } catch (error) {
    return signInFailed(error);
  }
}

export async function callback(request: Request): Promise<Response> {
  let signedIn;
  try {
    signedIn = await koniId.finishSignIn({
      callbackUrl: request.url,
      transaction: cookieOf(request, SIGN_IN),
    });
  } catch (error) {
    return signInFailed(error);
  }
  const userId = await signedInWithKoni(signedIn.user);
  const before = await sessionOf(request);
  const session = await createSession(userId);
  await koniId.saveTokens(session.id, signedIn.tokens);
  if (before) {
    await koniId.discardTokens(before.id);
    await endSession(before.id);
  }
  return redirect('/', cookie(SIGN_IN, '', 0), session.cookie);
}

export async function currentSession(request: Request): Promise<Session | undefined> {
  const session = await sessionOf(request);
  if (!session) return undefined;
  try {
    await koniId.getAccessToken(session.id);
    if (session.unansweredSince) await setUnanswered(session.id, null);
    return session;
  } catch (error) {
    if (!(error instanceof KoniIdError)) throw error;
    if (error.code === 'unavailable') {
      const since = session.unansweredSince ?? new Date();
      if (!session.unansweredSince) await setUnanswered(session.id, since);
      return Date.now() - since.getTime() < WITHOUT_KONI_ID_MS ? session : undefined;
    }
    if (error.code !== 'signed_out') throw error;
    await endSession(session.id);
    return undefined;
  }
}

export async function signOut(request: Request): Promise<Response> {
  const session = await sessionOf(request);
  if (!session) return redirect('/');
  try {
    const { url, state } = await koniId.startSignOut(session.id);
    return redirect(url, cookie(SIGN_OUT, state, 600), noSession);
  } catch (error) {
    if (!(error instanceof KoniIdError)) throw error;
    return redirect('/', noSession);
  } finally {
    await endSession(session.id);
  }
}

export function signedOut(request: Request): Response {
  const forget = cookie(SIGN_OUT, '', 0);
  try {
    koniId.finishSignOut({ callbackUrl: request.url, state: cookieOf(request, SIGN_OUT) });
  } catch {
    return redirect('/', forget);
  }
  return new Response('You are signed out.', { headers: { 'set-cookie': forget } });
}
