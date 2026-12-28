---
type: llm
focus:
  source: file
  path: src/auth.ts
---

PASS if signing out is a `POST`, calls `startSignOut` before the row of the session with its tokens is deleted, ends the session of the product also when `startSignOut` raises, and sends the browser to the address that `startSignOut` answered. FAIL if one of these is missing.
