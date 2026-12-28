---
name: sign-in
description: Writes the sign-in of a product on Hono and PostgreSQL that has no users yet.
max_turns: 60
timeout_seconds: 1200
allowed_tools: [Read, Glob, Grep, Skill]
---

Add "Sign in with Koni" to our web app, with the SDK of Koni-ID, `@koniverse/koni-id-sdk`. It runs Hono on Node.js, with PostgreSQL through node-postgres. It has no users and no sessions yet, and it runs on several servers behind a load balancer. Our client is registered, and its settings will be in the environment.

Write these files, and change the others where you need to:

- `src/auth.ts`: signing in, the callback, the user's current session, signing out, and the routes for them as a Hono app that `src/server.ts` mounts. Put everything about cookies, sessions and users in this file too.
- `src/token-store.ts`: where the users' tokens are kept.
- `migrations/002_koni_id.sql`: what the database needs.

You cannot run anything here, so do not try to install or test it.
