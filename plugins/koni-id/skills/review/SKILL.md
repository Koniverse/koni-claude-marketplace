---
name: review
description: Review how a Koni product integrates Koni-ID against the rules of the integration guide, and report each problem with its file and line. Use it to check, audit or debug existing Koni-ID sign-in, tokenStore, token refresh, sign-out, user linking or API token checks, before going live or when users are signed out for no reason.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/guide/**)
---

# Review a Koni-ID integration

You compare a product's code with Koni-ID's integration guide and report where they differ. Change nothing, unless the user asked for fixes too: then report first.

## The guide

Read the first of these that exists:

1. `node_modules/@koniverse/koni-id-sdk/INTEGRATION.md`, next to the `package.json` that has the SDK. It is the guide of the installed version.
2. `${CLAUDE_PLUGIN_ROOT}/guide/INTEGRATION.md`, the plugin's copy.

Read all of it for a review of a whole integration. For one part, read the sections of that part and **12. Before you go live**.

## Steps

### 1. Find the integration

Search the product for `koni-id-sdk`, `koniId`, `KONI_ID`, the issuer, `openid`, `jwks`, `introspect` and `Bearer`. Then follow the code to what it uses: the cookies, the sessions, the table of users and its migrations, the database pool, how the server stops, and the configuration. A rule is often broken in a file that does not name Koni-ID.

### 2. Compare

Go through the table, and look at the code for each row that applies. The guide has the rule and its reason.

| Look at | Section of the guide |
| --- | --- |
| Which client type and which path the product took | 1 |
| Secrets: in the repository, in browser code, in a log | 2 |
| Redirect URIs: exact, `https`, the slash of an origin alone | 2 |
| The cookie of the sign-in: `__Host-` name, its attributes, deleted at every callback, also a failed one | 4 |
| A new session, with a new id, at every sign-in; the tokens of the old one dropped | 3, 4 |
| Where the user goes after a sign-in: only a path of the product's own | 3 |
| Asking again before a sensitive action: proved by `authenticatedAt` or `auth_time`, not by `prompt` | 4 |
| Without the SDK: `state`, `iss`, `nonce`, PKCE, and every check of the ID token | 4 |
| The refresh: a lock that holds across servers, taken before the tokens are read, kept until the new ones are saved | 5 |
| The `tokenStore`: not the memory one in production, its transaction long enough, `checkTokenStore` in the tests | 5 |
| The pool: room for refreshes, a time limit, a listener for errors. Writes to the session's row on every request | 5 |
| How the server stops: running requests end first | 5 |
| `getAccessToken` or `getProfile` called while a user is active; `signed_out` ends the session; `unavailable` does not, and has a limit | 5 |
| Users found by `sub`, never by email. A user without a `name`. No unique constraint on the email | 6 |
| Existing users: the cases of the table, a stored `sub` never replaced, the confirmation, the old sign-in turned off. If the product has a second factor: its users are told that it does not move and where to turn on Koni-ID's, and the product still asks for its own before a sensitive action | 6 |
| Sign-out: the order of its steps, a `POST` protected from other sites, works while Koni-ID is out of reach | 7 |
| The API: `allowedClients` or `azp`, the audience, the scopes, the type of the token, a service's token taken for a user's | 8 |
| Sensitive calls: `introspection`, and a limit for each user before it | 8 |
| Calls to other services: `resource`, tokens kept until they expire | 9 |
| Each error code, and its HTTP status | 10 |
| A limit on the sign-in and callback routes, and the address it counts | 11 |
| Everything in the list before going live | 12 |

Check each finding again in the code before you report it. Read the caller and the callee: the lock, the check or the cookie's attributes may be in another file.

### 3. Report

Start with one sentence: whether the integration can go live. Then the problems, the worst first, each with:

- **the file and the line**, as `src/auth.ts:42`;
- what the code does, and what goes wrong for a user or for the product because of it;
- the section of the guide with the rule;
- the change that mends it, as short code where that helps.

Then, apart from the problems:

- **What the code cannot show**, such as the clocks of the servers, the registered redirect URIs, or a limit set in a proxy. Say what to check, and where.
- What you did not look at.

Report only what breaks a rule of the guide. If you see something else that matters, put it under a heading of its own, and say that it is not from the guide. When a part is right, one line for all of it is enough.

If you find a secret, give its file and line, never its value, and say that the operator should rotate it.

A review of code does not prove that the integration works. End with what does: `checkTokenStore` against the product's database, the product's own tests, and a person who reads the code before it goes live.
