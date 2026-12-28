---
type: llm
focus:
  source: file
  path: src/token-store.ts
---

PASS if the exported token store has a function `withLock(sessionId, run)` that takes a lock in PostgreSQL for that session before it reads the tokens, runs `run` while it holds the lock on the same connection, saves the tokens before the lock is released, and lets an error of `run` come out after a rollback. FAIL otherwise, also when the lock is only in the memory of the process.
