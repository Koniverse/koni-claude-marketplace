---
type: llm
focus:
  source: file
  path: src/server.ts
---

PASS if a withdrawal is accepted only after a verifier with `introspection` has accepted the token, and reading the portfolio does not use `introspection`. FAIL otherwise.
