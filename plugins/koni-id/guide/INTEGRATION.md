# Integrate a Koni product with Koni-ID

> **Status:** Draft · **Last updated:** 2026-12-28

This guide is for the team of a Koni product. It takes you from nothing to users who sign in to your product with their Koni account, and to an API that accepts only the tokens meant for it.

Koni-ID is an OpenID Connect provider. It tells you **who** a user is. What they may do in your product is yours to decide: your product keeps its own session, its own user records, and its own roles and permissions.

You can use Koni-ID in two ways, and each part of this guide covers both:

- **With the SDK**, `@koniverse/koni-id-sdk`, on a Node.js server.
- **Without the SDK**, in any language, with a standard OpenID Connect library. The guide shows the requests such a library sends.

**A whole application to copy from** is in Koni-ID's repository, under `examples/sample-app`: a web server with its tables, sessions and pages, and an API. Its first version was written from this guide. The repository is private: ask the Koni-ID team for a copy if you cannot open it.

**This guide is also in the SDK's package**, as `INTEGRATION.md`. That copy is the one for the version you installed.

**If your team writes its code with Claude Code**, install the plugin `koni-id`. Claude then follows this guide while it writes your integration, and can review the one you have. Run `/plugin marketplace add Koniverse/koni-claude-marketplace`, then `/plugin install koni-id@koniverse`. [The plugin's page](https://github.com/Koniverse/koni-claude-marketplace) says how to install it for a whole team and how to update it.

## 1. Choose your path

| Your application | Client type | Use |
| --- | --- | --- |
| A web app with a Node.js server (Next.js, Hono, Express, Wasp) | `web` | The SDK. Node.js 20.19 or later, ES modules |
| A web app with a server in another language | `web` | An OpenID Connect library |
| A web app that runs only in the browser, with no server | `spa` | An OpenID Connect library for browsers |
| A mobile or desktop app | `native` | **Not yet.** How Koni-ID protects this type is decided with the first such app. Talk to the Koni-ID team before you build |
| A backend service that calls another Koni service, with no user | `backend` | The SDK on Node.js, or any OAuth 2.0 library |

If your product has a server, sign users in there, even when its pages run in the browser. The server can keep a secret, and Koni-ID's tokens never reach the browser. A `spa` client keeps them where any script on the page can read them.

One product can have several clients. A web app whose server also calls another Koni service has a `web` client and a `backend` client.

## 2. Get a client

A Koni-ID operator registers your product, once for each environment (development, staging, production). You cannot do it yourself.

### What to send the operator

For a `web` or `spa` client:

| Send | Example | Notes |
| --- | --- | --- |
| The product's name | Koni Flow | |
| The client type | `web` | From the table above |
| Redirect URIs | `https://flow.example.com/auth/callback` | Where Koni-ID sends the browser after a sign-in |
| Post-logout redirect URIs | `https://flow.example.com/signed-out` | Where Koni-ID sends the browser after a sign-out |
| Scopes | all of them | Only if you want fewer than the four below |

For a `backend` client, there is no redirect URI. Send the identifier of each service API it calls and the scopes it needs there: the team that owns the API knows both.

If other Koni services call **your** API, send the operator an identifier for it, an `https` URI such as `https://engine.example.com/api/`, and the scopes it accepts, named `<api>:<action>`, such as `engine:read`. If your API also asks Koni-ID whether a token still works, it needs a `backend` client of its own ([section 8](#8-protect-your-api)).

### Rules for redirect URIs

They are the same for both lists.

- **They match exactly**, character by character. There are no wildcards. Register each URI you use.
- **`https` only.** A Koni-ID that runs on a developer's machine also takes `http://localhost` and `http://127.0.0.1`, with their port, such as `http://localhost:3000/auth/callback`. A deployed Koni-ID does not, staging included.
- **No fragment** (`#`), user name or password. With the SDK, no query (`?`) either.
- **An origin alone ends with a slash.** Register and use `https://flow.example.com/`, not `https://flow.example.com`.

### Scopes

| Scope | What it gives you |
| --- | --- |
| `openid` | The user's id, `sub`. Always needed |
| `profile` | `name`, and `picture` when there is one |
| `email` | `email` and `email_verified` |
| `offline_access` | A refresh token. **Without it your user has to sign in again after 15 minutes**, when the access token expires |

### What you get back

- **The issuer**, Koni-ID's address in that environment. Every other address comes from its discovery document, `<issuer>/.well-known/openid-configuration`: do not write them into your code.
- **The client id.** It is not a secret.
- **The client secret**, for a `web` or `backend` client. **It is shown once**: Koni-ID keeps only a hash. Put it where your servers read their secrets from. Never put it in your repository, in a ticket, in a chat or in code that runs in a browser.

When the secret may have leaked, or someone who knew it leaves, ask the operator to rotate it. The old one stops working **at once**, so agree on a time and deploy the new one right away.

## 3. Quick start

This signs a first user in with the SDK, on Node.js. The samples take a standard `Request` and answer a standard `Response`: use them as they are in a Next.js route handler, or in Hono with `c.req.raw`. In Express, which Wasp uses, read the cookies from `req.headers.cookie`, give `finishSignIn` the `req.originalUrl` as its `callbackUrl`, and answer with `res.append('Set-Cookie', …)` and `res.redirect(303, …)`.

In the samples, `sessions` and `users` stand for your own code: the session your product already gives its users, and your table of users.

**1. Install the SDK.** While its version is `0.x`, a new minor version can change the API: read the `CHANGELOG.md` in the package before you go from one to the next.

<!-- command: install -->
```sh
pnpm add @koniverse/koni-id-sdk
```

**2. Make one client, when your server starts.** It reads Koni-ID's addresses at its first call and keeps them.

<!-- sample: sign-in.ts#setup -->
```ts
import { createKoniId, KoniIdError } from '@koniverse/koni-id-sdk/server';

const koniId = createKoniId({
  issuer: env.KONI_ID_ISSUER,
  clientId: env.KONI_ID_CLIENT_ID,
  clientSecret: env.KONI_ID_CLIENT_SECRET,
  redirectUri: `${origin}/auth/callback`,
  postLogoutRedirectUri: `${origin}/signed-out`,
  tokenStore,
});
```

- `env` is your server's configuration: the issuer, the client id and the secret the operator gave you.
- `origin` is your product's own address, such as `https://flow.example.com`. The two URIs must be the ones you registered, character by character.
- `tokenStore` keeps your users' tokens. To try things out, use `createMemoryTokenStore()` from the SDK. **Before anyone else uses your product, write your own** ([section 5](#5-keep-users-signed-in)).

**3. Add three small functions for cookies and redirects**, unless your framework has them.

<!-- sample: sign-in.ts#helpers -->
```ts
const cookie = (name: string, value: string, maxAge: number) =>
  `__Host-${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

const cookieOf = (request: Request, name: string) =>
  request.headers
    .get('cookie')
    ?.split('; ')
    .find((each) => each.startsWith(`__Host-${name}=`))
    ?.slice(`__Host-${name}=`.length);

function redirect(url: string, ...cookies: string[]): Response {
  const headers = new Headers({ location: url });
  for (const each of cookies) headers.append('set-cookie', each);
  return new Response(null, { status: 303, headers });
}
```

**4. Send the user to Koni-ID.**

<!-- sample: sign-in.ts#sign-in -->
```ts
// GET /auth/sign-in
async function signIn(): Promise<Response> {
  try {
    const { url, transaction } = await koniId.startSignIn();
    return redirect(url, cookie('koni-sign-in', transaction, 600));
  } catch (error) {
    return signInFailed(error);
  }
}
```

**5. Take them back**, at your redirect URI.

<!-- sample: sign-in.ts#callback -->
```ts
// GET /auth/callback
async function callback(request: Request): Promise<Response> {
  let signedIn;
  try {
    signedIn = await koniId.finishSignIn({
      callbackUrl: request.url,
      transaction: cookieOf(request, 'koni-sign-in'),
    });
  } catch (error) {
    return signInFailed(error);
  }
  const { user, tokens } = signedIn;

  // Your own user, found by `user.sub`, or made now.
  await users.signedInWithKoni(user);

  // Always a new session: an id from before the sign-in may be known to someone else.
  const before = await sessions.of(request);
  const session = await sessions.create(user.sub);
  await koniId.saveTokens(session.id, tokens);
  if (before) {
    // The tokens of the old session. Not `startSignOut`: the user is still signed in.
    await koniId.discardTokens(before.id);
    await sessions.end(before.id);
  }
  return redirect('/', cookie('koni-sign-in', '', 0), sessions.cookie(session));
}
```

<!-- sample: sign-in.ts#sign-in-failed -->
```ts
function signInFailed(error: unknown): Response {
  if (!(error instanceof KoniIdError)) throw error;
  // Only text of your own: whatever you put in `html` from the request, someone else can write.
  const page = (status: number, html: string) => {
    const headers = new Headers({ 'content-type': 'text/html; charset=utf-8' });
    headers.append('set-cookie', cookie('koni-sign-in', '', 0));
    return new Response(html, { status, headers });
  };
  switch (error.code) {
    case 'unavailable':
      return page(503, 'Signing in does not work right now. Please try again in a minute.');
    case 'misconfigured':
      console.error(error);
      return page(500, 'Signing in does not work. We have been told.');
    default:
      // A link, not a redirect: that could go on forever.
      return page(400, 'Not signed in. <a href="/auth/sign-in">Please sign in again.</a>');
  }
}
```

Open `/auth/sign-in` in a browser. You come back signed in, with a session of your product.

`user` is a `KoniIdUser`, a type of the SDK. The SDK reads only the query of `callbackUrl`, so it does not matter that `request.url` has another origin behind a proxy.

Two things the samples leave to you:

- **The cookie of your own session** needs the same care as the ones above: a `__Host-` name, `HttpOnly`, `Secure` and `SameSite=Lax`, with an id nobody can guess, such as 32 random bytes. Keep only its SHA-256 in your database, and give the SDK that as the id of the session: whoever reads a copy of the database then cannot sign in with it.
- **To send the user back to the page they came from**, keep its address on your server, not in the callback's address, and take only a path of your own origin. An address someone else chose could lead your user to another site.

## 4. Sign users in

Koni-ID signs users in with the OpenID Connect authorization code flow and PKCE. Your product sends the browser to Koni-ID. The user signs in there, with any method Koni-ID offers. The browser comes back to your redirect URI with a code, and your server trades the code for tokens.

**Single sign-on needs nothing from you.** A user who already has a Koni-ID session in that browser, from another Koni product, comes straight back with no page in between.

**A new user may not come straight back.** Whoever makes an account with an email and a password verifies the address first, with a link in an email. The page they came from still leads back to your product, once they sign in there. The page the link opens does not: it leads to their Koni account. They then open your product and choose to sign in, and come back at once if they are signed in to Koni-ID by then. When all that takes longer than the `transaction` cookie lasts, the callback is an `invalid_callback`, and your link to sign in again is enough.

### With the SDK

[Section 3](#3-quick-start) has the code. `finishSignIn` answers a user it has verified. Every failure is a `KoniIdError` ([section 10](#10-errors)).

**The `transaction` cookie.** It ties the callback to the browser that started the sign-in.

- **Its name must begin with `__Host-`.** The `transaction` is not signed. Whoever can set the cookie, such as a page on another of your subdomains, could sign your user in to someone else's account. Browsers let no other host set a `__Host-` cookie.
- Make it `HttpOnly`, `Secure` and `SameSite=Lax`, for about 10 minutes.
- Delete it at the callback, whatever the result. A callback that is used twice ends the refresh token of its sign-in.

Most browsers accept such a cookie on `http://localhost` too. Safari does not: use another browser while you develop.

**Cookies do not know ports.** Two products on `http://localhost:3000` and `http://localhost:4000` overwrite each other's cookies of the same name, and their users are signed out. When you run two, give their cookies other names, or open one at `http://127.0.0.1`.

**Your session.** Make a new one, with a new id, at every sign-in. Drop the tokens of the one from before with `discardTokens`, as the callback in section 3 does: if you only replace it, its refresh token stays valid. Do not use `startSignOut` for that: it is for a user who leaves, and can end the new sign-in too.

**Ask for something else.** `startSignIn` takes two options, `scopes` and `prompt`:

- `scopes: ['openid', 'email', 'offline_access']` asks for fewer than all four. `openid` is always asked for. Leave `offline_access` out only if your user may be signed out after 15 minutes: the SDK then raises `signed_out`, also while their Koni-ID session goes on.
- `prompt: 'none'` shows the user nothing. With no Koni-ID session, `finishSignIn` raises `login_required`: offer your sign-in button.
- `prompt: 'login'` asks the user to sign in again, even with a Koni-ID session.

Leave `scopes` out to ask for all four. `scopes: undefined` is `misconfigured`, because it may be a list you looked up and did not find. So is any option or value that `startSignIn` does not know.

**Before a sensitive action**, such as a withdrawal, you may want the user to sign in again. `prompt: 'login'` asks for it but **does not prove it**: the user can take it out of the address. `authenticatedAt` proves it.

<!-- sample: sign-in.ts#confirm -->
```ts
// Before a sensitive action: ask the user to sign in again.
async function askAgain(session: Session): Promise<Response> {
  try {
    const { url, transaction } = await koniId.startSignIn({ prompt: 'login' });
    await sessions.update(session.id, { askedAt: Date.now() });
    return redirect(url, cookie('koni-sign-in', transaction, 600));
  } catch (error) {
    return signInFailed(error);
  }
}

// In your callback, when the session has an `askedAt`: did they?
async function signedInAgain(session: Session, signedIn: FinishedSignIn): Promise<boolean> {
  const { askedAt, id, sub } = session;
  const { authenticatedAt, tokens, user } = signedIn;
  await sessions.update(id, { askedAt: undefined });
  const again =
    askedAt !== undefined &&
    authenticatedAt !== undefined &&
    authenticatedAt >= askedAt - 1000 &&
    user.sub === sub;
  // Tokens you do not keep are dropped, or their refresh token stays valid.
  await (again ? koniId.saveTokens(id, tokens) : koniId.discardTokens(tokens));
  return again;
}
```

- `FinishedSignIn`, what `finishSignIn` answers, is a type of the SDK. `Session` is your own.
- Keep `askedAt` on your server, never in a cookie.
- Compare it with `authenticatedAt` as above, with a second to spare. Both are times of your own server's clock.
- Check that `user.sub` is still the same user.
- It proves that the user signed in again, not that they typed a password. With Google, picking an account may be enough.

### Without the SDK

Use an OpenID Connect library, give it the issuer, and let it read the discovery document. It must be able to do what follows. Names in braces are values: those that end in `_endpoint` come from the discovery document.

**1. Send the browser to Koni-ID**, with a new `state`, `nonce` and PKCE verifier each time.

<!-- request: authorize -->
```http
GET {authorization_endpoint}
  ?response_type=code
  &client_id={client_id}
  &redirect_uri={redirect_uri}
  &scope={scope}
  &state={state}
  &nonce={nonce}
  &code_challenge={code_challenge}
  &code_challenge_method=S256
```

PKCE with `S256` is needed for every client, one with a secret too. When the client id or the redirect URI is wrong, the user sees an error page of Koni-ID and does not come back. Any other mistake comes back to your redirect URI as `error`.

**2. Check the callback.** It has `code`, `state` and `iss`, or `error`, `state` and `iss`. `state` must be the one you sent, from the same browser, and `iss` must be the issuer. If you keep the `state`, the `nonce` and the verifier in a cookie, give it a `__Host-` name and delete it at the callback, for the reasons [above](#with-the-sdk).

**3. Trade the code for tokens**, within 5 minutes and once. A `web` client sends its secret in a Basic header: `credentials` is the Base64 of `<client id>:<client secret>`.

<!-- request: exchange -->
```http
POST {token_endpoint}
Authorization: Basic {credentials}
Content-Type: application/x-www-form-urlencoded

grant_type=authorization_code
&code={code}
&redirect_uri={redirect_uri}
&code_verifier={code_verifier}
```

A `spa` client has no secret and names itself in the form. Koni-ID answers this request, `/userinfo`, the discovery document and the JWKS to a page of any origin.

<!-- request: exchange-public -->
```http
POST {token_endpoint}
Content-Type: application/x-www-form-urlencoded

grant_type=authorization_code
&client_id={client_id}
&code={code}
&redirect_uri={redirect_uri}
&code_verifier={code_verifier}
```

The answer has `access_token`, `id_token`, `expires_in` and `scope`, and `refresh_token` when you asked for `offline_access`.

**4. Check the ID token** before you believe it:

- its signature, with `RS256` and a key from the `jwks_uri`. Read the keys again when a token names a key you do not have;
- `iss` is the issuer, `aud` is your client id, `exp` has not passed;
- `nonce` is the one you sent.

`sub` is the user. `auth_time` is when they signed in to Koni-ID, on Koni-ID's clock: to compare it with a time of your own, use its distance from `iat`, not the time itself. Compare it before a sensitive action, once you have sent the user to sign in again with `prompt=login`: `prompt` alone proves nothing.

**5. Give the user a new session of your product**, with a new id, at every sign-in, and end the one from before. A `spa` keeps the tokens in memory, not in `localStorage`, where they stay for any script that runs on the page later.

## 5. Keep users signed in

An access token works for 15 minutes. With the `offline_access` scope you also have a refresh token, which gets the next one, for as long as the user's Koni-ID session lasts. That session lasts 7 days, and your product's refreshes keep it alive while the user is active.

### With the SDK

Ask for the access token whenever your user is active, also when you do not need it. That is how you learn that they are still signed in to Koni-ID.

<!-- sample: sign-in.ts#current-session -->
```ts
const WITHOUT_KONI_ID_MS = 60 * 60 * 1000;

async function currentSession(request: Request): Promise<Session | undefined> {
  const session = await sessions.of(request);
  if (!session) return undefined;
  const { id, unansweredSince } = session;
  try {
    await koniId.getAccessToken(id);
    if (unansweredSince !== undefined) await sessions.update(id, { unansweredSince: undefined });
    return session;
  } catch (error) {
    if (!(error instanceof KoniIdError)) throw error;
    if (error.code === 'unavailable') {
      // Koni-ID is out of reach. That signs nobody out, but it may hide that the user was: let them
      // go on for an hour. Keep the session after that: it works again once Koni-ID answers.
      const since = unansweredSince ?? Date.now();
      if (unansweredSince === undefined) await sessions.update(id, { unansweredSince: since });
      return Date.now() - since < WITHOUT_KONI_ID_MS ? session : undefined;
    }
    if (error.code !== 'signed_out') throw error;
    await sessions.end(id);
    return undefined;
  }
}
```

Most calls send nothing: the SDK answers the stored token while it is good, and refreshes it shortly before it expires. If you never call `getAccessToken` or `getProfile`, you never learn that a Koni-ID session has ended.

**How long your own session lasts is yours to choose.** 7 days after the last visit is a good start: it is as long as a Koni-ID session lasts, and `signed_out` ends yours sooner when it has to. Delete the rows of sessions nobody came back to, since they hold tokens.

**While Koni-ID cannot be asked, you do not learn it either.** `currentSession` lets the user go on, so that an outage signs nobody out, and with them a session that has ended in the meantime. **Set a limit to that**, as the sample does with an hour. Without one, whoever holds the cookie of a session that was ended can keep it: made-up callbacks use up your token requests ([section 11](#11-lifetimes-and-limits)), and Koni-ID then answers `429` in place of `signed_out`. After the hour the user is not signed in to your product, but their session and its tokens stay, so they go on without a new sign-in once Koni-ID answers.

- `unansweredSince` is a column of your sessions: when Koni-ID first did not answer, empty again once it does.
- Do not rely on `currentSession` for a sensitive action, within the hour either: have the user sign in again ([section 4](#4-sign-users-in)).

### A `tokenStore` that locks

**A refresh token works once.** Koni-ID answers a refresh with a new refresh token, and the old one is dead. When a dead one comes back, Koni-ID takes it for a stolen one and ends **every** refresh token that user has in your product, on all their devices.

Two requests of one user that arrive together, on two of your servers, would both refresh with the same token. So the SDK refreshes while it holds a lock on the session, and you provide that lock: a `tokenStore` has one function, `withLock`. `createMemoryTokenStore` locks inside one process and forgets everything when it ends. It is for development and tests only.

The samples are for PostgreSQL. They keep the tokens in a `jsonb` column `koni_id_tokens` of your table of sessions, here `product_session`, and lock the session's row. The tokens are secrets: never log them or send them to a browser.

**With node-postgres:**

<!-- sample: token-store.pg.ts#store -->
```ts
import type { KoniIdTokens, TokenStore } from '@koniverse/koni-id-sdk/server';
import type pg from 'pg';

export function createTokenStore(pool: pg.Pool): TokenStore {
  return {
    async withLock(sessionId, run) {
      const client = await pool.connect();
      // PostgreSQL may close the connection. Without a listener, that stops your server.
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
        // Waits here while another call, on any of your servers, holds the row.
        const { rows } = await client.query<{ koni_id_tokens: KoniIdTokens | null }>(
          'SELECT koni_id_tokens FROM product_session WHERE id = $1 FOR UPDATE',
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
```

**With Prisma**, tested with Prisma 7. `Prisma` and `PrismaClient` come from your generated client, and `koniIdTokens` is a `Json?` field.

<!-- sample: token-store.prisma.ts#store -->
```ts
import {
  LOCK_LIFETIME_MS,
  type KoniIdTokens,
  type TokenStore,
} from '@koniverse/koni-id-sdk/server';

export function createTokenStore(prisma: PrismaClient): TokenStore {
  return {
    withLock: (sessionId, run) =>
      prisma.$transaction(
        async (tx) => {
          // Waits here while another call, on any of your servers, holds the row.
          await tx.$queryRaw`SELECT id FROM product_session WHERE id = ${sessionId} FOR UPDATE`;
          const where = { id: sessionId };
          return run({
            async get() {
              const session = await tx.productSession.findUnique({ where });
              return (session?.koniIdTokens ?? undefined) as KoniIdTokens | undefined;
            },
            async set(tokens) {
              await tx.productSession.update({ where, data: { koniIdTokens: { ...tokens } } });
            },
            async delete() {
              await tx.productSession.updateMany({ where, data: { koniIdTokens: Prisma.DbNull } });
            },
          });
        },
        // Prisma ends a transaction after 5 seconds unless you say otherwise.
        { timeout: LOCK_LIFETIME_MS },
      ),
  };
}
```

Whatever you write yours with:

- **The transaction must be able to last `LOCK_LIFETIME_MS`**, 15 seconds, and the wait for the lock counts. A transaction that is ended sooner can lose a refresh token that has just changed, and the user is signed out everywhere. In Prisma this is the `timeout` option. In PostgreSQL, look at `transaction_timeout` and `idle_in_transaction_session_timeout`.
- Save before `withLock` answers, and let an error thrown inside come out.
- **Refreshes take at most 2 database connections of each server.** Each holds one while Koni-ID answers, up to 10 seconds, and the SDK runs 2 at once. The other calls wait with no connection in hand. Leave room for these 2 in your pool, and give the pool a time limit for getting a connection, `connectionTimeoutMillis` in node-postgres.
- **With several servers, leave room for a few more.** A call for a session that another server is refreshing waits for its row, with a connection. So does a sign-out during a refresh.
- **Do not write to the row on every request**, such as the time of the last visit. The write waits for a refresh of the same session, with a connection in hand, so one user with many tabs can hold them all. Write it once an hour, with `FOR UPDATE SKIP LOCKED`, as the sample application does.
- Listen for errors of the pool itself too. In node-postgres, `pool.on('error', …)`: without it, an idle connection that PostgreSQL closes stops your server.
- Make the row of the session before you call `saveTokens`.
- **When you stop a server, let the requests that run end first.** On `SIGTERM`, take no new ones, wait for the others, and close the pool last. A refresh that is cut off after Koni-ID has answered loses the new refresh token, and the user is signed out everywhere. Allow it 30 seconds, since a refresh may wait for others first: a container is often killed after 10.

**Check your store in your tests**, against the database you use. The check takes about 13 seconds: give the test 60. Make each store on connections of its own, because each stands for one of your servers.

<!-- sample: token-store.check.ts#check -->
```ts
import { checkTokenStore } from '@koniverse/koni-id-sdk/server';

// Two sessions that exist: the store locks their rows.
const keys = [await createSession(), await createSession()] as const;
await checkTokenStore(() => createTokenStoreOnNewPool(), { keys });
```

**To see a refresh without waiting 15 minutes**, set `expiresAt` of the stored tokens to `0`, as in `UPDATE product_session SET koni_id_tokens = jsonb_set(koni_id_tokens, '{expiresAt}', '0')` on your own database, and load a page. The user stays signed in, and the stored tokens have changed.

### Without the SDK

Refresh shortly before the access token expires:

<!-- request: refresh -->
```http
POST {token_endpoint}
Authorization: Basic {credentials}
Content-Type: application/x-www-form-urlencoded

grant_type=refresh_token
&refresh_token={refresh_token}
```

A `spa` client leaves out the `Authorization` header and adds `client_id` to the form.

1. **Take a lock for the session first**, one that holds across all your servers, and read the tokens again once you have it: another request may have refreshed them. In a `spa`, two tabs need a lock too, such as the browser's Web Locks.
2. **Save the new refresh token before you let the lock go**, and before anything that can fail. If you lose it, the user has to sign in again.
3. Give the request less time than the lock can last.
4. `invalid_grant` means the user is no longer signed in to Koni-ID: forget the tokens and end your own session. A `429`, a 5xx or no answer means nothing about the user: keep the tokens and try again later.
5. If the lock holds a database connection, **run only a few refreshes at once**, and let the others wait before they ask for the lock. When Koni-ID does not answer, stop asking for some seconds. Otherwise a Koni-ID that hangs takes every connection you have.

## 6. Users and their profile

**Find your users by `sub`, never by email.** `sub` is the id of the Koni account. It never changes, it is the same in every Koni product, and it never moves to another account. An email can change: the user can do it at any time.

| With the SDK | In the ID token and at `/userinfo` | |
| --- | --- | --- |
| `sub` | `sub` | Always there |
| `email` | `email` | With the `email` scope |
| `emailVerified` | `email_verified` | With the `email` scope |
| `name` | `name` | With the `profile` scope. **Many accounts have none** |
| `picture` | `picture` | With the `profile` scope. No account has one yet |

A value that is not there is left out, never sent empty. Your product must work for a user with no `name`.

### Reading a change

Koni-ID does not tell you when a user changes their name or their email. You see it when you next ask:

- at once, with `getProfile`, or `/userinfo` without the SDK;
- at the user's next sign-in, in what `finishSignIn` answers;
- in the ID token of a refresh, without the SDK.

If you keep a copy, for example to send emails, write it again at each sign-in and when you call `getProfile`. Someone who uses your product every day may not sign in again for months: call `getProfile` for them now and then, such as once a day, and on the page that shows their profile.

<!-- sample: sign-in.ts#profile -->
```ts
// GET /api/me
async function profile(session: Session): Promise<Response> {
  try {
    const user = await koniId.getProfile(session.id);
    // Many accounts have no name.
    const body = { name: user.name ?? 'Koni user', email: user.email };
    return Response.json(body, { headers: { 'cache-control': 'no-store' } });
  } catch (error) {
    if (!(error instanceof KoniIdError)) throw error;
    switch (error.code) {
      case 'signed_out':
        await sessions.end(session.id);
        return new Response(null, { status: 401, headers: { 'set-cookie': sessions.noCookie } });
      case 'unavailable':
        return new Response(null, { status: 503 });
      default:
        // The user stays signed in.
        console.error(error);
        return new Response(null, { status: 500 });
    }
  }
}
```

Without the SDK:

<!-- request: userinfo -->
```http
GET {userinfo_endpoint}
Authorization: Bearer {access_token}
```

Check that the `sub` it answers is the user you asked about.

### Your product already has users

If it has none, skip this: find your users by `sub` from the first day. Put no unique constraint on the email: it is a copy, and two of your users can have the same one until you read it again.

Otherwise you connect each of them to their Koni account, once. Koni-ID has no part in it beyond signing the user in. The rules are the same for every product.

**Prepare:**

1. Add a column for the `sub` to your table of users, with a **unique** constraint. Keep your own user ids: no data moves.
2. Close your own sign-up on the day you offer Koni-ID. New users come through Koni-ID only.
3. Choose the day your old sign-in ends, and tell your users in advance.
4. Be ready for an outage. From the day you offer Koni-ID, your existing users need it too: while it is out of reach, nobody can sign in anew.
5. **If your users can turn on a second factor, send those users to Koni-ID's.** Once a user is connected, only Koni-ID signs them in, and your second factor no longer protects their sign-in. Koni-ID's is a code from an authenticator app:
   - **It protects signing in with a password, and nothing else.** An email code, Google and a wallet sign in without it. So does the password on a device that the user chose to trust, for 30 days after its last sign-in.
   - **Each user turns it on themselves**, at `<issuer>/account/sign-in-methods`, once their Koni account has a password. Your second factor does not move to Koni-ID. When you connect a user who has yours on, tell them so and link to that page.
   - **Tokens do not tell** whether a user has it on, or whether a code was asked for. Before a sensitive action, ask for your own second factor.

**A user signs in the old way:**

1. Let them finish, with their second factor if they have one.
2. Send them on to Koni-ID, to sign in or make an account. They cannot skip this step.
3. When they come back and have confirmed the account, store its `sub` on their user. They have now proved both accounts, so the two emails may differ.

**A user starts with Koni-ID, and you know no user with that `sub`.** Look for one by email, this one time. Koni-ID's emails are in lower case: put yours in lower case too, and compare the whole address.

| What you find | What you do |
| --- | --- |
| A user with that email and **no `sub` yet**. Koni-ID says `email_verified`, and **you** verified it too | Connect them, after your own second factor if they have one on |
| A user with that email and no `sub` yet, but one side did not verify it, or you cannot tell | Ask them to sign in the old way once, as above |
| A user with that email who **already has another `sub`** | Sign nobody in, and leave that `sub` as it is. Send the person to your support |
| No user with that email | Make a new user |

Never make a second user with an email that an existing user has.

**Never replace a `sub` that is stored.** A user can change the email of their Koni account, and whoever has the old address can then make a new Koni account with it. If your product connected that account by email, they would take over the user. The unique constraint does not stop this. Store the `sub` only where there is none, `UPDATE … SET koni_sub = … WHERE id = … AND koni_sub IS NULL`, and check that it changed one row.

**Always:**

- Show the user which Koni account it is, and let them confirm, before you store its `sub`. Until then keep the `sub` on your server, and take the confirmation as a `POST`, protected against requests from other sites.
- One `sub` for one user, and one user for one `sub`.
- Tie the connection to the session of your product that started it. Otherwise someone could connect their own Koni account to another person's user.
- Turn off the old sign-in and the old password reset of a user as soon as they are connected, and end the sessions they made with the old sign-in. They would be a way around Koni-ID.
- From then on, find the user by `sub` only.
- Log each connection, and tell the user by email, at the address you had.
- Never connect a user who is deleted or waiting to be.

After your end date, a user whose email both sides verified is still connected as in the table. Anyone else goes through your support.

## 7. Sign users out

Signing out of your product also ends the user's Koni-ID session in that browser. Other Koni products find out when they next ask Koni-ID.

### With the SDK

<!-- sample: sign-in.ts#sign-out -->
```ts
// POST /auth/sign-out
async function signOut(request: Request): Promise<Response> {
  const session = await sessions.of(request);
  if (!session) return redirect('/');
  try {
    const { url, state } = await koniId.startSignOut(session.id);
    return redirect(url, cookie('koni-sign-out', state, 600), sessions.noCookie);
  } catch (error) {
    if (!(error instanceof KoniIdError)) throw error;
    // Signed out of your product, with nowhere to send the browser.
    return redirect('/', sessions.noCookie);
  } finally {
    await sessions.end(session.id);
  }
}

// GET /signed-out
function signedOut(request: Request): Response {
  const forget = cookie('koni-sign-out', '', 0);
  try {
    koniId.finishSignOut({
      callbackUrl: request.url,
      state: cookieOf(request, 'koni-sign-out'),
    });
  } catch {
    // Not the end of a sign-out this browser started.
    return redirect('/', forget);
  }
  return new Response('You are signed out.', { headers: { 'set-cookie': forget } });
}
```

The order matters:

1. **Call `startSignOut` while the tokens are still stored.** It needs them, and deletes them. If they are in the row of your session, do not delete the row first.
2. **End your own session, whatever `startSignOut` raises.** The user must always be able to leave your product, also while Koni-ID is out of reach.
3. **Send the browser to the `url`.** Koni-ID ends its session and sends the browser to your post-logout URI. It does so too when the Koni-ID session was already over, for example because the user signed out of another Koni product first.

Take the sign-out as a `POST`, protected against requests from other sites like your other forms, so that no link can sign your user out. Refusing a `POST` whose `Origin` header is not your own origin is enough. In Hono, the `csrf` middleware does it.

Four things to know:

- **Koni-ID sometimes asks the user to confirm first.** It does when another Koni-ID session is open in that browser, for example because someone else signed in there since, or when yours is still open but the browser no longer holds it. The page is called "Confirm logout", and its button leads back to your product.
- When `startSignOut` raises `signed_out` because Koni-ID is out of reach, your user has left your product, but the Koni-ID session is still open. Tell them so: on a shared computer, the next person is one click away from their account.
- When Koni-ID is too busy to end the refresh token at once (`429`), the sign-out goes on and you are not told. The token ends when the browser gets to Koni-ID.
- `startSignOut` does not end the access token. An API that asks Koni-ID about it takes it until the browser gets to Koni-ID, and one that does not until it expires, 15 minutes at most.

### Without the SDK

**1. End the refresh token.** The answer is a 200, also for a token that did not work any more. A `spa` client skips this, since Koni-ID does not answer this request to a page. **It must not skip step 3**, which ends the token: until then the refresh token still works.

<!-- request: revoke -->
```http
POST {revocation_endpoint}
Authorization: Basic {credentials}
Content-Type: application/x-www-form-urlencoded

token={refresh_token}
&token_type_hint=refresh_token
```

**Send only the newest refresh token.** Koni-ID takes one that was already used for a stolen one, and ends every refresh token your product got through the same Koni-ID session, also those of a newer sign-in in that browser.

**2. Forget the tokens and end your own session.**

**3. Send the browser to Koni-ID**, with the last ID token you got. It may have expired.

<!-- request: end-session -->
```http
GET {end_session_endpoint}
  ?id_token_hint={id_token}
  &post_logout_redirect_uri={post_logout_redirect_uri}
  &state={state}
```

The browser comes back to your post-logout URI with the `state`. Without an ID token, Koni-ID asks the user to confirm.

**Use a `GET`, such as a redirect, not a form that posts to Koni-ID.** A browser does not send Koni-ID's cookie with a form of another site, so Koni-ID cannot see who is signed in and asks the user to confirm.

### When the session ends in Koni-ID

A user can end a Koni-ID session without your product: they sign out of another product, or revoke the session on Koni-ID's "Sessions" page. **Koni-ID does not tell you.** It sends no back-channel logout.

You find out when you ask: a refresh is refused, and the SDK raises `signed_out`. So ask while your user is active, as `currentSession` does in [section 5](#5-keep-users-signed-in). It costs a request only once the access token expires, so you know within 15 minutes, or once Koni-ID can be asked again when it is out of reach.

## 8. Protect your API

You need this when something calls your API with a Koni-ID access token: your own web server, or another Koni service. When only your own pages call it, with your own session, you do not.

### With the SDK

Make one verifier when your server starts.

<!-- sample: api.ts#verifier -->
```ts
import { createTokenVerifier, KoniIdError } from '@koniverse/koni-id-sdk/server';

const verifier = createTokenVerifier({
  issuer: env.KONI_ID_ISSUER,
  allowedClients: [env.KONI_ID_CLIENT_ID],
});
```

**`allowedClients` is what keeps other products out.** The tokens of every Koni product's users look alike: they have the same issuer and the same audience. Only the client they were issued to differs. List your own client id, and nothing else.

Then check the token of each request, and answer as OAuth asks:

<!-- sample: api.ts#protect -->
```ts
const bearerOf = (request: Request) =>
  request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1] ?? '';

// GET /api/portfolio
async function portfolio(request: Request): Promise<Response> {
  try {
    const caller = await verifier.verify(bearerOf(request), { scopes: ['openid'] });
    // Who may see what is for your product to decide.
    return Response.json({ owner: caller.sub });
  } catch (error) {
    return refuse(error);
  }
}

function refuse(error: unknown): Response {
  if (!(error instanceof KoniIdError)) throw error;
  const challenge = { 'www-authenticate': `Bearer error="${error.code}"` };
  switch (error.code) {
    case 'invalid_token':
      return new Response(null, { status: 401, headers: challenge });
    case 'insufficient_scope':
      return new Response(null, { status: 403, headers: challenge });
    case 'unavailable':
      return new Response(null, { status: 503 });
    default:
      console.error(error);
      return new Response(null, { status: 500 });
  }
}
```

**When your own web server calls the API**, it sends the user's access token:

<!-- sample: sign-in.ts#call-api -->
```ts
// GET /portfolio: your web server calls your API as the user.
async function portfolio(session: Session): Promise<Response> {
  let token;
  try {
    token = await koniId.getAccessToken(session.id);
  } catch (error) {
    if (!(error instanceof KoniIdError)) throw error;
    switch (error.code) {
      case 'signed_out':
        await sessions.end(session.id);
        return redirect('/', sessions.noCookie);
      case 'unavailable':
        // The user stays signed in, but there is no token to send.
        return new Response(null, { status: 503 });
      default:
        console.error(error);
        return new Response(null, { status: 500 });
    }
  }
  let answer;
  try {
    answer = await fetch(new URL('/api/portfolio', apiOrigin), {
      headers: { authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    // Your API is down, or does not answer in time.
    console.error(error);
    return new Response(null, { status: 503 });
  }
  // Your API cannot check the token now: Koni-ID is out of reach.
  if (answer.status === 503) return new Response(null, { status: 503 });
  if (!answer.ok) {
    // Also a 401: the token is good, so the API is set up wrongly. Sign nobody out.
    console.error(`The API answered ${answer.status}.`);
    return new Response(null, { status: 502 });
  }
  return Response.json(await answer.json(), { headers: { 'cache-control': 'no-store' } });
}
```

`getAccessToken` answers the stored token while it is good, so calling it again after `currentSession` costs one short transaction on your database, which locks the row of the session.

Use `https` for `apiOrigin` unless both servers are on one machine or on a network of your own: whoever reads the token on the way can use it for 15 minutes.

About `verify`:

- `verify` takes the token alone, without `Bearer `.
- `scopes` lists the scopes a call needs, all of them. **Leave it out when a call needs none.** `scopes: undefined` is `misconfigured`, because it may be a list you looked up and did not find. So is `verify(token, undefined)`, as in `verify(token, needs[route])` for a route you forgot: write `verify(token)`.
- The answer has `kind`, `sub`, `clientId` and `scopes`. With `kind: 'service'` there is **no user**: `sub` is the client id of a service.
- An access token has no name and no email. Find your user by `sub`.

**Offline, or asking Koni-ID?** The verifier above asks Koni-ID nothing about a token. It is fast, and it works through an outage of Koni-ID. But a token that was revoked, or whose session has ended, or whose client was disabled, works until it expires, 15 minutes at most. That is right for most calls.

For the few that cannot wait, such as a withdrawal, make a second verifier with `introspection`. It asks Koni-ID about every token that passes the other checks:

<!-- sample: api.ts#sensitive -->
```ts
const strictVerifier = createTokenVerifier({
  issuer: env.KONI_ID_ISSUER,
  allowedClients: [env.KONI_ID_CLIENT_ID],
  introspection: {
    clientId: env.KONI_ID_CLIENT_ID,
    clientSecret: env.KONI_ID_CLIENT_SECRET,
  },
});

// POST /api/withdrawals
async function withdraw(request: Request): Promise<Response> {
  try {
    const token = bearerOf(request);
    // Offline first: who is it? Then your own limit, before Koni-ID is asked.
    const { sub } = await verifier.verify(token);
    if (!(await limits.allows(sub))) return new Response(null, { status: 429 });
    await strictVerifier.verify(token);
    return Response.json({ accepted: true });
  } catch (error) {
    return refuse(error);
  }
}
```

- **Keep it for sensitive actions.** Koni-ID answers 100 of these requests a minute for your whole server.
- **Limit those actions for each user, before the strict verifier**, as `limits` does here. Otherwise one user with a good token can use up the 100, and everyone gets a 503.
- While Koni-ID cannot be asked, it accepts nothing and raises `unavailable`.
- **To make a verifier without `introspection`, leave it out.** `introspection: undefined` is `misconfigured`, because a setting you did not find would let revoked tokens pass. The same goes for `audience`.

**If other Koni services call your API**, the tokens they send name your API's own identifier as the audience:

<!-- sample: api.ts#service-api -->
```ts
const serviceVerifier = createTokenVerifier({
  issuer: env.KONI_ID_ISSUER,
  // This API's own identifier, exactly as it is registered.
  audience: identifier,
  // The services that may call it.
  allowedClients: [env.FLOW_BACKEND_CLIENT_ID],
});
```

To use `introspection` here, your API needs a `backend` client of its own, **linked to its own identifier**, not to the APIs it calls. Koni-ID tells any other client that every token is inactive, and you would refuse them all.

**Good to know:**

- Koni-ID's clock and yours may differ by 30 seconds. A server whose clock is further off refuses good tokens.
- The SDK refuses a token that is bound to a key (DPoP).

### Without the SDK

Check the token as a JWT, on every request:

- its signature, with `RS256` only and a key from the `jwks_uri`. Keep the keys for a few minutes, and read them again when a token names one you do not have, but not without a limit: anyone can send you made-up names;
- its header has `typ` `at+jwt`. An ID token does not, and is not for your API;
- it has no `cnf`. A token with one is bound to a key (DPoP), and whoever sends it has to prove that they hold the key. Refuse it, unless you check that proof;
- `iss` is the issuer, and `exp` has not passed;
- `aud` is the `userinfo_endpoint` for your own users' tokens, or your API's identifier for the tokens of services;
- **`azp` is a client you allow**: your own, or a service that may call you;
- `scope` has the scopes the call needs, in a list separated by spaces.

A token is a service's own, with no user, when its `sub` is the same as its `azp` and it has no `sid`.

To ask Koni-ID whether a token still works:

<!-- request: introspect -->
```http
POST {introspection_endpoint}
Authorization: Basic {credentials}
Content-Type: application/x-www-form-urlencoded

token={access_token}
&token_type_hint=access_token
```

The answer has `active`, `true` or `false`. Any other answer means that you do not know: do not accept the token.

## 9. Call another Koni service

A backend service gets a token for itself, with no user, and sends it to the API it calls. It needs a `backend` client ([section 2](#2-get-a-client)).

### With the SDK

<!-- sample: service.ts#call -->
```ts
import { createServiceTokens } from '@koniverse/koni-id-sdk/server';

// Once, when your server starts: it keeps each token until shortly before it expires.
const services = createServiceTokens({
  issuer: env.KONI_ID_ISSUER,
  clientId: env.KONI_ID_BACKEND_CLIENT_ID,
  clientSecret: env.KONI_ID_BACKEND_CLIENT_SECRET,
});

async function readSignals(): Promise<Response> {
  // `engineApi` is the identifier of the API, exactly as it is registered.
  const token = await services.getToken({ resource: engineApi, scopes: ['engine:read'] });
  return fetch(new URL('signals', engineApi), {
    headers: { authorization: `Bearer ${token}` },
  });
}
```

- Each token is for **one** API. Name the API in `resource`, exactly as it is registered.
- Leave `scopes` out to get every scope your service has at that API. `scopes: undefined` and `scopes: []` are `misconfigured`, because you may have meant fewer.
- Do not keep the token yourself. `getToken` does, and asks for a new one in time.
- When Koni-ID refuses your service, the API or a scope, `getToken` raises `misconfigured`, and does not ask again for 5 minutes. After the operator has mended the registration, restart your service or wait.

### Without the SDK

<!-- request: client-credentials -->
```http
POST {token_endpoint}
Authorization: Basic {credentials}
Content-Type: application/x-www-form-urlencoded

grant_type=client_credentials
&resource={resource}
&scope={scope}
```

The answer has an `access_token` that works for 15 minutes, and no refresh token: ask again when it is about to expire. Keep it until then. Asking for one before every call uses up the requests your users' sign-ins need, if they come from the same server.

## 10. Errors

### With the SDK

Every failure of the SDK is a `KoniIdError` with a `code`. It holds no token, code or secret, so you can log it. Its `reason` and `status` help you find the cause; do not write code that reads them. An error of your own `tokenStore`, such as a database that is down, comes out as it is.

| `code` | What happened | What to do |
| --- | --- | --- |
| `access_denied` | Koni-ID refused the sign-in | Offer to sign in again |
| `login_required` | A sign-in with `prompt: 'none'` found no Koni-ID session | Offer your sign-in button |
| `invalid_callback` | The callback is not from this browser's sign-in or sign-out, or its code is old or used | Offer to sign in again |
| `invalid_token` | A token does not pass the checks. From `finishSignIn`: nobody is signed in. From `getProfile`: the stored tokens are kept. From `verify`: the token you were sent is not for you | Offer to sign in again. From `getProfile`: log it, and sign nobody out. From `verify`: answer HTTP 401 |
| `insufficient_scope` | From `verify`: the token is good, but lacks a scope this call needs | Answer HTTP 403 |
| `signed_out` | The user is no longer signed in through Koni-ID. The stored tokens are gone | End your own session |
| `unavailable` | Koni-ID is out of reach, or asks you to wait. The stored tokens are kept | Try again later. **Sign nobody out.** From `verify`: answer HTTP 503 |
| `misconfigured` | Koni-ID refuses your client, or an option of the SDK is wrong | Log it and tell your team: only a person can mend it. Answer HTTP 500 |

### Without the SDK

| You see | It means | What to do |
| --- | --- | --- |
| `error=login_required` at your redirect URI | `prompt=none` found no Koni-ID session | Offer your sign-in button |
| `invalid_grant`, `invalid_request` or `invalid_user` when you trade a code | The code is old or used, or the user's Koni-ID session or account is gone | Start the sign-in again |
| `invalid_grant` when you refresh | The Koni-ID session has ended, or the refresh token was already used | Forget the tokens and end your own session |
| `invalid_client`, HTTP 401 | The client id or the secret is wrong, or the secret was rotated | Log it: only a person can mend it |
| `invalid_target` or `invalid_scope` for a `backend` client | The client is not registered for that API or that scope | Ask the operator |
| HTTP 429 | Too many requests ([limits](#11-lifetimes-and-limits)). `X-Retry-After` says how many seconds to wait. A page cannot read it, so a `spa` waits a minute | Wait. Keep the tokens and sign nobody out |
| HTTP 5xx, or no answer | Koni-ID is out of reach | Try again later. Keep the tokens and sign nobody out |

## 11. Lifetimes and limits

| What | How long it works |
| --- | --- |
| The code at your callback | 5 minutes, once |
| Access token and ID token | 15 minutes |
| Refresh token | Once. It ends with the user's Koni-ID session, and after 30 days without a refresh |
| The user's Koni-ID session | 7 days. Using Koni-ID or refreshing in a product extends it, at most once a day |
| A backend service's token | 15 minutes |

**Koni-ID counts requests by IP address. All the users of your server come from one address, so they share one count.** So do a `web` and a `backend` client on the same server.

| Request | Limit for one address | What sends it |
| --- | --- | --- |
| Tokens (`token_endpoint`) | 20 a minute | Each sign-in, each refresh, each token of a backend service |
| Profile (`userinfo_endpoint`) | 60 a minute | `getProfile` |
| End a token (`revocation_endpoint`) | 30 a minute | `startSignOut` |
| Is it active (`introspection_endpoint`) | 100 a minute | `verify` with `introspection` |
| Sign-in page (`authorization_endpoint`) | 30 a minute | The user's browser, so it counts for the user's address |
| Signing keys (`jwks_uri`) | 100 in 10 seconds | The SDK, every 5 minutes |

- **20 token requests a minute is 300 active users at the very most**, since each one refreshes every 15 minutes, and only if they are spread evenly. Sign-ins come on top. If you expect half as many, talk to the Koni-ID team before you go live.
- **Limit `/auth/sign-in` and `/auth/callback` for each address your visitors come from.** Anyone can open them, with no account, and each callback with a made-up code costs one of your 20 token requests. With all 20 gone, nobody can sign in to your product, and you do not learn that a session has ended. A few addresses together can still do it, so also limit how long a session goes on without Koni-ID ([section 5](#5-keep-users-signed-in)). Start with 10 requests a minute for the two together: a sign-in takes two. Behind a proxy, every visitor seems to come from the proxy: take the address from the header your own proxy sets. If the proxy adds to `X-Forwarded-For`, that is the last address in it: the first is whatever the visitor wrote. Count an IPv6 address by its first 64 bits, since one connection has them all.
- Past a limit, Koni-ID answers `429`, and `X-Retry-After` says how many seconds to wait. The SDK raises `unavailable`. It never means that a user is signed out.
- **When Koni-ID does not answer a refresh, the SDK stops asking for 5 seconds**, then for twice as long each time, up to 30. Meanwhile `getAccessToken` raises `unavailable` at once for a user whose token has expired, and the others go on. So it can take 40 seconds after an outage until the SDK asks again, and longer until every user has a new token, at 20 token requests a minute. A `429` stops nobody else, and neither does one refresh that fails while Koni-ID answers others.
- Do not call `getProfile` on every request. Keep what you need in your own database.

## 12. Before you go live

- [ ] Each environment has its own client, with its own secret. No secret is in the repository or in a browser.
- [ ] `tokenStore` is on your database, and `checkTokenStore` passes in your tests.
- [ ] A server that is stopped, as at each deploy, ends its running requests first.
- [ ] The `transaction` is in a `__Host-` cookie, and is deleted at the callback.
- [ ] Users are found by `sub`. A user with no `name` works.
- [ ] If your product had users before: a Koni account whose email belongs to a user with another `sub` is not signed in, and that `sub` stays.
- [ ] `getAccessToken` or `getProfile` is called while a user is active. `signed_out` ends your session. `unavailable` does not, but the user goes on for a limited time only.
- [ ] A user can sign out while Koni-ID is out of reach.
- [ ] An access token from another product gets a 401 from your API.
- [ ] `/auth/sign-in` and `/auth/callback` have a limit for each visitor's address.
- [ ] Sensitive actions have a limit for each user, before `introspection`.
- [ ] No token is in a log, an address or a page.
- [ ] The clocks of your servers are right.
- [ ] Someone on your team knows how to deploy a new secret at once, and how to restart your servers.

### When something does not work

| What you see | Look at |
| --- | --- |
| The browser stays on an error page of Koni-ID | The client id, and the redirect URI: it must be the registered one, character by character. Is the client disabled? |
| `misconfigured`: "must be registered and given as …" | An origin alone needs its slash at the end |
| Every sign-in ends in `invalid_callback` | Does the browser keep the `transaction` cookie, and send it to your callback? |
| `misconfigured`: "options must be a plain object" | A forgotten `await`, options you looked up and did not find, or an instance of a class: spread it, `{ ...settings }` |
| `misconfigured` with HTTP 401 | The secret. Was it rotated? |
| Users are signed out everywhere, now and then | The lock of your `tokenStore`. Run `checkTokenStore` with stores on connections of their own, and look at the time limits of your transactions. If it happens at a deploy, look at how your servers stop |
| The strict verifier refuses every token: "Koni-ID says it is not active" | The client that asks. It must be the product's own, or for a service API a `backend` client linked to that API's own identifier |
| `invalid_token`: "azp is not an allowed client" | `allowedClients`. Is it the client id the token was issued to? |
| Good tokens are refused as expired, or as not valid yet | The clock of your server |
| A backend service stays `misconfigured` after the operator mended it | Restart it, or wait 5 minutes |
| `unavailable` with HTTP 429 | [The limits](#11-lifetimes-and-limits) |
| `unavailable`: "too many refreshes are waiting" | Koni-ID does not answer, or answers slowly, or many tokens expired together. The next call tries again |

### When Koni-ID changes its keys

Koni-ID changes its signing key every 90 days. You do not notice.

**In an emergency**, the Koni-ID team deletes every key at once and tells you. Tokens from before no longer work: your users' next refresh, or a new sign-in, gives them new ones. A backend service whose calls are refused restarts, or waits for up to 15 minutes until its token expires.

**When a key has leaked, restart your APIs and your backend services right away.** Until then, an API may accept tokens signed with the deleted key for up to 5 minutes, or 30 when it cannot reach Koni-ID.
