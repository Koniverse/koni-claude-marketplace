---
type: llm
focus:
  source: file
  path: src/auth.ts
---

PASS if every sign-in makes a new session of the product with a new random id, and, when the browser had a session before, ends that one and drops its Koni-ID tokens (`discardTokens`). FAIL if a session id is reused, if the old session stays, or if its tokens are only forgotten.
