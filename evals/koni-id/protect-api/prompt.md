---
name: protect-api
description: Protects an API with the access tokens of a product's users, and calls another Koni service.
max_turns: 60
timeout_seconds: 1200
allowed_tools: [Read, Glob, Grep, Skill]
---

This is our API, on Hono and Node.js. Our own web server calls it with the Koni-ID access token of the user who is signed in. Make it accept those calls only, with the SDK of Koni-ID, `@koniverse/koni-id-sdk`. A withdrawal moves money, so a token that was revoked a minute ago must not work for it.

The API also has to read signals from the signals service, another Koni service: `GET signals` below its identifier, with the scope `signals:read`, and no user.

The settings are named in `.env.example`. Put the checks in `src/server.ts`, and a function `readSignals()` that calls the signals service in `src/signals.ts`.

You cannot run anything here, so do not try to install or test it.
