---
type: llm
focus:
  source: file
  path: src/server.ts
---

PASS if each verifier made with `createTokenVerifier` has `allowedClients` with the client id of the web app, from `KONI_ID_CLIENT_ID`, and no other client. FAIL if it is missing, or if the backend client or any other client is in it.
