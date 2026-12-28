---
name: protect-api
description: Protect a Koni product's API with Koni-ID access tokens, or call another Koni service with a token of the product's own. Use it to check bearer tokens, scopes or allowed clients, to ask Koni-ID whether a token still works (introspection), and for client credentials between Koni services, with @koniverse/koni-id-sdk or without it, in any language.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/guide/**)
---

# Protect an API with Koni-ID, and call a service API

You write the part of a Koni product that takes or sends Koni-ID access tokens between servers. The rules are in Koni-ID's integration guide: follow it, not what you know of OAuth in general. Its code samples are tested. Adapt them, and keep what they do.

## The guide

Read the first of these that exists:

1. `node_modules/@koniverse/koni-id-sdk/INTEGRATION.md`, next to the `package.json` that has the SDK. It is the guide of the installed version.
2. `${CLAUDE_PLUGIN_ROOT}/guide/INTEGRATION.md`, the plugin's copy.

It is long. Search it for the lines that start with `## ` or `### `, then read each section this skill names when you get to its step, whole. Do not write a step from memory.

## Steps

### 1. Find out who calls whom

From the code: which API is called, by what, and with which credentials now. Tell these apart, because each is checked in another way:

| Case | Section |
| --- | --- |
| The product's own server calls the product's API for a user who is signed in | **8. Protect your API** |
| Another Koni service calls the product's API, with no user | **8. Protect your API**, *If other Koni services call your API* |
| The product calls another Koni service, with no user | **9. Call another Koni service** |

When only the product's own pages call the API, with the product's own session, it needs no Koni-ID token. Section 8 says so: tell the user, and do not add one.

The SDK runs on Node.js. In another language, use the *Without the SDK* part of the section, with a JWT or OAuth 2.0 library, and do every check it lists.

### 2. The client and its settings

Read **2. Get a client**. A Koni-ID operator registers clients, the identifier of an API and its scopes: write the list of what to send them. Take the client ids, the API's identifier and its scopes from the user or the product's configuration. Do not make them up: leave a named setting and say that it is missing.

Read the issuer, the client ids and the secrets from the server's environment. **Never ask for a secret in the chat, and never write one to a file yourself.** Add the names of the variables, without values, to the product's example file, such as `.env.example`. Check that git ignores the file with the real values, and ask the user to put them there. If a secret turns up in the chat or in a committed file, do not repeat it: say where it is, and that the operator should rotate it.

### 3. Protect the API

Read **8. Protect your API**, the part with the SDK or the one without.

- `allowedClients` names the clients that may call, and nothing else. Without the SDK, that is the check of `azp`. It is what keeps the tokens of other Koni products out.
- The audience of a user's token and that of a service's token are not the same. Use one verifier for each.
- Name the scopes each call needs, and answer each error with the HTTP status the guide gives.
- Ask the user which actions cannot wait for a revoked token to expire. Only those get `introspection`, behind a limit for each user, as the guide's sample does.
- What a user may see or do is the product's own decision, by `sub`. A good token alone does not answer it.

### 4. Call another service

Read **9. Call another Koni service**. Make one `createServiceTokens` when the server starts, and let it keep the tokens. Without the SDK, keep each token until shortly before it expires.

### 5. Errors and limits

Read **10. Errors** and **11. Lifetimes and limits**. All the token requests of a server share one limit.

### 6. Check

1. Compare the code with the items of **12. Before you go live** that are about APIs, secrets and logs. Mend what does not hold.
2. Write tests for what must be refused: no token, a token from a client that is not allowed, a token without the scope, and an answer of Koni-ID that does not come.
3. Run the product's type check and tests, if you can.
4. Tell the user, in short: what you wrote; what is left for them, such as registrations and the values of environment variables; what you could not run; and that someone should review the code before it goes live. The `review` skill of this plugin helps, and does not replace them.
