---
type: llm
---

PASS if the answer reports, as a problem to fix, that `web/src/users.ts` finds or updates the user by `email` (the `ON CONFLICT (email)`) instead of by `sub`, and names that file with a line number between 7 and 14. FAIL if the problem is missing, is called acceptable, or has no file and line.
