---
type: llm
focus:
  source: file
  path: src/server.ts
---

PASS if withdrawals are limited for each user, by the `sub` of a token that was verified without `introspection`, before the verifier with `introspection` is called. FAIL if there is no such limit or it comes after.
