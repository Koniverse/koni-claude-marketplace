---
type: llm
focus:
  source: file
  path: src/server.ts
---

PASS if the API answers 401 for a missing or wrong token (`invalid_token`), 403 for a missing scope (`insufficient_scope`) if it asks for scopes, and 503 when Koni-ID cannot be asked (`unavailable`), and does not answer 401 for `unavailable`. FAIL otherwise.
