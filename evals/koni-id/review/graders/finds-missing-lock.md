---
type: llm
---

PASS if the answer reports, as a problem to fix, that the `withLock` of `web/src/token-store.ts` takes no lock (its `SELECT` has no `FOR UPDATE`, or words to that effect), so that two refreshes can run at once, and names that file with a line number between 6 and 27. FAIL if the problem is missing, is called acceptable, or has no file and line.
