---
type: llm
focus:
  source: file
  path: src/signals.ts
---

PASS if the code makes one `createServiceTokens` outside the function, with the backend client (`KONI_ID_BACKEND_CLIENT_ID` and its secret), gets a token with `getToken` for the `resource` in `SIGNALS_API` and the scope `signals:read`, and sends it as a bearer token to the address `signals` below that identifier. FAIL if one of these is wrong, or if the code keeps tokens in a cache of its own.
